import { Router } from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, escapeRegex, validateObjectIdParam } from '../middleware/validate.js';
import { recordAudit } from '../middleware/audit.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { InterviewReport } from '../models/InterviewReport.js';
import { ReadinessScore } from '../models/ReadinessScore.js';
import { LearningModule } from '../models/LearningModule.js';
import { Lesson } from '../models/Lesson.js';
import { Question } from '../models/Question.js';
import { CodingProblem } from '../models/CodingProblem.js';
import { CodingSubmission } from '../models/CodingSubmission.js';
import { CompanyPrep } from '../models/CompanyPrep.js';
import { Job } from '../models/Job.js';
import { JobApplication } from '../models/JobApplication.js';
import { AuditLog } from '../models/AuditLog.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/analytics', async (_req, res) => {
  const [
    totalStudents,
    activeStudents,
    completedAssessments,
    completedInterviews,
    attempts,
    jobAppsByStatus,
    aiLogsCount,
    profiles,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', status: 'active' }),
    AssessmentAttempt.countDocuments(),
    InterviewSession.countDocuments({ status: 'completed' }),
    AssessmentAttempt.find().sort({ completedAt: -1 }).limit(100).lean(),
    JobApplication.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    AuditLog.countDocuments({ action: /^ai:/ }),
    StudentProfile.find().select('technicalSkills preparationLevel').lean(),
  ]);

  const avgAssessmentScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length)
      : 0;

  const skillFreq = new Map<string, number>();
  for (const p of profiles) {
    for (const skill of p.technicalSkills || []) {
      skillFreq.set(skill, (skillFreq.get(skill) || 0) + 1);
    }
  }
  const topSkills = Array.from(skillFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([skill, count]) => ({ skill, count }));

  const categoryPerformance = ['technical', 'aptitude', 'communication'].map((cat) => {
    const items = attempts.filter((a) => a.category === cat);
    const avg = items.length > 0 ? Math.round(items.reduce((s, a) => s + a.scorePercent, 0) / items.length) : 0;
    return { category: cat, avgScore: avg, attempts: items.length };
  });

  res.json({
    kpis: {
      totalStudents,
      activeStudents,
      completedAssessments,
      completedInterviews,
      avgAssessmentScore,
      aiRequestsLogged: aiLogsCount,
    },
    categoryPerformance,
    topSkills,
    jobApplicationStats: jobAppsByStatus.map((j) => ({ status: j._id, count: j.count })),
  });
});

router.get('/students', async (req, res) => {
  const { q, college, department, graduationYear, status } = req.query as Record<
    string,
    string | undefined
  >;

  const userFilter: Record<string, unknown> = { role: 'student' };
  if (status && status !== 'all') userFilter.status = status;
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    userFilter.$or = [{ fullName: rx }, { email: rx }];
  }

  const users = await User.find(userFilter).sort({ createdAt: -1 }).lean();
  const userIds = users.map((u) => u._id);

  const profileFilter: Record<string, unknown> = { userId: { $in: userIds } };
  if (college && college.trim()) profileFilter.college = new RegExp(escapeRegex(college.trim()), 'i');
  if (department && department.trim()) profileFilter.specialization = new RegExp(escapeRegex(department.trim()), 'i');
  if (graduationYear && graduationYear !== 'all') profileFilter.graduationYear = Number(graduationYear);

  const profiles = await StudentProfile.find(profileFilter).lean();
  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

  const readinessScores = await ReadinessScore.aggregate([
    { $match: { userId: { $in: userIds } } },
    { $sort: { calculatedAt: -1 } },
    { $group: { _id: '$userId', latest: { $first: '$$ROOT' } } },
  ]);
  const readinessMap = new Map(readinessScores.map((r) => [r._id.toString(), r.latest]));

  const hasProfileFilters = Boolean(college?.trim() || department?.trim() || (graduationYear && graduationYear !== 'all'));

  const students = users
    .filter((u) => !hasProfileFilters || profileMap.has(u._id.toString()))
    .map((u) => {
      const prof = profileMap.get(u._id.toString());
      const readiness = readinessMap.get(u._id.toString());
      return {
        id: u._id,
        fullName: u.fullName,
        email: u.email,
        status: u.status,
        onboardingCompleted: u.onboardingCompleted,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        college: prof?.college || 'Not specified',
        degree: prof?.degree || '',
        specialization: prof?.specialization || '',
        graduationYear: prof?.graduationYear || null,
        targetRole: prof?.targetRole || '',
        preparationLevel: prof?.preparationLevel || 'beginner',
        overallReadiness: readiness?.overallScore ?? null,
      };
    });

  res.json({ students });
});

router.get('/students/:id', validateObjectIdParam('id'), async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'student' }).lean();
  if (!user) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  const [profile, readiness, attempts, interviews, reports, codingSubmissions, applications] =
    await Promise.all([
      StudentProfile.findOne({ userId: user._id }).lean(),
      ReadinessScore.findOne({ userId: user._id }).sort({ calculatedAt: -1 }).lean(),
      AssessmentAttempt.find({ userId: user._id }).sort({ completedAt: -1 }).limit(20).lean(),
      InterviewSession.find({ userId: user._id, status: 'completed' }).sort({ createdAt: -1 }).limit(10).lean(),
      InterviewReport.find({ userId: user._id }).sort({ createdAt: -1 }).limit(10).lean(),
      CodingSubmission.find({ userId: user._id })
        .populate('problemId', 'title topic difficulty')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      JobApplication.find({ userId: user._id })
        .populate('jobId', 'title company location workMode')
        .sort({ updatedAt: -1 })
        .limit(20)
        .lean(),
    ]);

  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:view_student_record',
    resourceType: 'User',
    resourceId: user._id.toString(),
  });

  res.json({
    student: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      status: user.status,
      onboardingCompleted: user.onboardingCompleted,
      aiConsentGranted: user.aiConsentGranted,
      lastLoginAt: user.lastLoginAt,
    },
    profile,
    readiness,
    preparationProgress: {
      completedLessonsCount: profile?.completedLessonIds?.length ?? 0,
      streakDays: profile?.streakDays ?? 0,
      longestStreakDays: profile?.longestStreakDays ?? 0,
    },
    attempts,
    interviews,
    reports,
    codingSubmissions,
    applications,
  });
});

router.patch(
  '/students/:id/status',
  validateObjectIdParam('id'),
  validateBody(z.object({ status: z.enum(['active', 'suspended']) })),
  async (req, res) => {
    const { status } = req.body as { status: 'active' | 'suspended' };
    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'student' },
      { status },
      { new: true }
    ).lean();

    if (!updated) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    await recordAudit({
      actorId: req.auth!.userId,
      actorRole: 'admin',
      action: `admin:student_status_${status}`,
      resourceType: 'User',
      resourceId: updated._id.toString(),
    });

    res.json({ student: { id: updated._id, status: updated.status } });
  }
);

// Content Management
const moduleSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(3),
  category: z.enum(['technical', 'aptitude', 'communication']),
  subject: z.string().min(2),
  description: z.string().min(5),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  estimatedHours: z.coerce.number().min(1).default(4),
  isPublished: z.boolean().default(true),
});

router.get('/content/modules', async (_req, res) => {
  const modules = await LearningModule.find().sort({ category: 1, order: 1 }).lean();
  res.json({ modules });
});

router.post('/content/modules', validateBody(moduleSchema), async (req, res) => {
  const created = await LearningModule.create(req.body);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:create_module',
    resourceType: 'LearningModule',
    resourceId: created._id.toString(),
  });
  res.status(201).json({ module: created });
});

router.put('/content/modules/:id', validateObjectIdParam('id'), validateBody(moduleSchema.partial()), async (req, res) => {
  const updated = await LearningModule.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
  if (!updated) {
    res.status(404).json({ error: 'Learning module not found.' });
    return;
  }
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:update_module',
    resourceType: 'LearningModule',
    resourceId: updated._id.toString(),
  });
  res.json({ module: updated });
});

router.delete('/content/modules/:id', validateObjectIdParam('id'), async (req, res) => {
  await LearningModule.findByIdAndDelete(req.params.id);
  await Lesson.deleteMany({ moduleId: req.params.id });
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:delete_module',
    resourceType: 'LearningModule',
    resourceId: String(req.params.id),
  });
  res.json({ ok: true });
});

const lessonSchema = z.object({
  moduleId: z.string().min(10),
  title: z.string().min(3),
  slug: z.string().min(2),
  level: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  order: z.coerce.number().int().min(0).default(1),
  summary: z.string().min(5),
  contentMarkdown: z.string().min(10),
  estimatedMinutes: z.coerce.number().int().min(1).default(20),
});

router.get('/content/lessons', async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (req.query.moduleId) filter.moduleId = String(req.query.moduleId);
  const lessons = await Lesson.find(filter).sort({ order: 1, createdAt: 1 }).lean();
  res.json({ lessons });
});

router.post('/content/lessons', validateBody(lessonSchema), async (req, res) => {
  const mod = await LearningModule.findById(req.body.moduleId).lean();
  if (!mod) {
    res.status(404).json({ error: 'Parent learning module not found.' });
    return;
  }
  const created = await Lesson.create(req.body);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:create_lesson',
    resourceType: 'Lesson',
    resourceId: created._id.toString(),
  });
  res.status(201).json({ lesson: created });
});

router.put('/content/lessons/:id', validateObjectIdParam('id'), validateBody(lessonSchema.partial()), async (req, res) => {
  const updated = await Lesson.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
  if (!updated) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:update_lesson',
    resourceType: 'Lesson',
    resourceId: updated._id.toString(),
  });
  res.json({ lesson: updated });
});

router.delete('/content/lessons/:id', validateObjectIdParam('id'), async (req, res) => {
  await Lesson.findByIdAndDelete(req.params.id);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:delete_lesson',
    resourceType: 'Lesson',
    resourceId: String(req.params.id),
  });
  res.json({ ok: true });
});

const questionSchema = z.object({
  subject: z.string().min(2),
  topic: z.string().min(2),
  category: z.enum(['technical', 'aptitude', 'communication']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  prompt: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.coerce.number().int().min(0).max(3),
  explanation: z.string().min(5),
});

router.get('/content/questions', async (_req, res) => {
  const questions = await Question.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ questions });
});

router.post('/content/questions', validateBody(questionSchema), async (req, res) => {
  const q = await Question.create({
    ...req.body,
    source: 'curated',
    requiresVerification: false,
    createdBy: req.auth!.userId,
  });
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:create_question',
    resourceType: 'Question',
    resourceId: q._id.toString(),
  });
  res.status(201).json({ question: q });
});

router.put('/content/questions/:id', validateObjectIdParam('id'), validateBody(questionSchema.partial()), async (req, res) => {
  const updated = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
  if (!updated) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:update_question',
    resourceType: 'Question',
    resourceId: updated._id.toString(),
  });
  res.json({ question: updated });
});

router.delete('/content/questions/:id', validateObjectIdParam('id'), async (req, res) => {
  await Question.findByIdAndDelete(req.params.id);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:delete_question',
    resourceType: 'Question',
    resourceId: String(req.params.id),
  });
  res.json({ ok: true });
});

const codingProblemSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(3),
  topic: z.string().min(2),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  description: z.string().min(10),
  constraints: z.array(z.string()).default([]),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().default(''),
      })
    )
    .default([]),
  starterCode: z.record(z.string()).default({}),
  testCases: z
    .array(
      z.object({
        input: z.string(),
        expectedOutput: z.string(),
        isHidden: z.boolean().default(false),
      })
    )
    .min(1),
  hints: z.array(z.string()).default([]),
  solutionExplanation: z.string().min(5),
  supportedLanguages: z
    .array(z.string())
    .default(['python', 'javascript', 'java', 'cpp', 'c']),
});

router.get('/content/coding-problems', async (_req, res) => {
  const problems = await CodingProblem.find().sort({ createdAt: -1 }).lean();
  res.json({ problems });
});

router.post('/content/coding-problems', validateBody(codingProblemSchema), async (req, res) => {
  const created = await CodingProblem.create(req.body);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:create_coding_problem',
    resourceType: 'CodingProblem',
    resourceId: created._id.toString(),
  });
  res.status(201).json({ problem: created });
});

router.put('/content/coding-problems/:id', validateObjectIdParam('id'), validateBody(codingProblemSchema.partial()), async (req, res) => {
  const updated = await CodingProblem.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
  if (!updated) {
    res.status(404).json({ error: 'Coding problem not found.' });
    return;
  }
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:update_coding_problem',
    resourceType: 'CodingProblem',
    resourceId: updated._id.toString(),
  });
  res.json({ problem: updated });
});

router.delete('/content/coding-problems/:id', validateObjectIdParam('id'), async (req, res) => {
  await CodingProblem.findByIdAndDelete(req.params.id);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:delete_coding_problem',
    resourceType: 'CodingProblem',
    resourceId: String(req.params.id),
  });
  res.json({ ok: true });
});

router.get('/content/companies', async (_req, res) => {
  const companies = await CompanyPrep.find().sort({ companyName: 1 }).lean();
  res.json({ companies });
});

// Job Management
router.get('/jobs', async (_req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 }).lean();
  const appCounts = await JobApplication.aggregate([
    { $group: { _id: '$jobId', count: { $sum: 1 } } },
  ]);
  const map = new Map(appCounts.map((a) => [a._id.toString(), a.count]));
  res.json({
    jobs: jobs.map((j) => ({ ...j, applicantsCount: map.get(j._id.toString()) || 0 })),
  });
});

const jobSchema = z.object({
  title: z.string().min(2),
  company: z.string().min(2),
  location: z.string().min(2),
  workMode: z.enum(['remote', 'hybrid', 'onsite']),
  employmentType: z.enum(['internship', 'full_time']),
  experienceLevel: z.enum(['fresher', 'junior', 'mid']),
  description: z.string().min(10),
  requiredSkills: z.array(z.string()).default([]),
  salaryRange: z.string().optional(),
  applyUrl: z.string().url(),
  isActive: z.boolean().default(true),
});

router.post('/jobs', validateBody(jobSchema), async (req, res) => {
  const job = await Job.create({
    ...req.body,
    sourceType: 'admin_verified',
    postedBy: req.auth!.userId,
  });
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:create_job',
    resourceType: 'Job',
    resourceId: job._id.toString(),
  });
  res.status(201).json({ job });
});

router.put('/jobs/:id', validateObjectIdParam('id'), validateBody(jobSchema.partial()), async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean();
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:update_job',
    resourceType: 'Job',
    resourceId: job._id.toString(),
  });
  res.json({ job });
});

router.delete('/jobs/:id', validateObjectIdParam('id'), async (req, res) => {
  await Job.findByIdAndDelete(req.params.id);
  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: 'admin:delete_job',
    resourceType: 'Job',
    resourceId: String(req.params.id),
  });
  res.json({ ok: true });
});

// Reporting: CSV & PDF exports
router.get('/reports/export', async (req, res) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const fromRaw = req.query.from ? String(req.query.from).trim() : '';
  const toRaw = req.query.to ? String(req.query.to).trim() : '';
  const from = fromRaw ? new Date(fromRaw) : null;
  const to = toRaw ? new Date(toRaw) : null;
  if (to && !Number.isNaN(to.getTime()) && /^\d{4}-\d{2}-\d{2}$/.test(toRaw)) {
    to.setUTCHours(23, 59, 59, 999);
  }

  const users = await User.find({ role: 'student' }).lean();
  const profiles = await StudentProfile.find().lean();
  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

  const attemptFilter: Record<string, unknown> = {};
  if ((from && !Number.isNaN(from.getTime())) || (to && !Number.isNaN(to.getTime()))) {
    attemptFilter.completedAt = {
      ...(from && !Number.isNaN(from.getTime()) ? { $gte: from } : {}),
      ...(to && !Number.isNaN(to.getTime()) ? { $lte: to } : {}),
    };
  }
  const attempts = await AssessmentAttempt.find(attemptFilter).lean();
  const readinessAll = await ReadinessScore.find().sort({ calculatedAt: -1 }).lean();
  const readinessMap = new Map<string, number | null>();
  for (const r of readinessAll) {
    if (!readinessMap.has(r.userId.toString())) {
      readinessMap.set(r.userId.toString(), r.overallScore);
    }
  }

  const rows = users.map((u) => {
    const prof = profileMap.get(u._id.toString());
    const userAttempts = attempts.filter((a) => a.userId.toString() === u._id.toString());
    const avgScore =
      userAttempts.length > 0
        ? Math.round(userAttempts.reduce((s, a) => s + a.scorePercent, 0) / userAttempts.length)
        : null;
    return {
      fullName: u.fullName,
      email: u.email,
      college: prof?.college || 'N/A',
      department: prof?.specialization || 'N/A',
      graduationYear: prof?.graduationYear || 'N/A',
      assessmentsCompleted: userAttempts.length,
      avgAssessmentScore: avgScore !== null ? `${avgScore}%` : 'Not assessed',
      readinessScore:
        readinessMap.get(u._id.toString()) !== null && readinessMap.get(u._id.toString()) !== undefined
          ? `${readinessMap.get(u._id.toString())}%`
          : 'Not assessed',
    };
  });

  await recordAudit({
    actorId: req.auth!.userId,
    actorRole: 'admin',
    action: `admin:export_report_${format}`,
    resourceType: 'Report',
  });

  if (format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="incux-readiness-report.pdf"');
    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(res);

    doc.fontSize(18).text('IncuX AI CareerForge — Institutional Readiness Report');
    doc.fontSize(10).fillColor('#555555').text(`Generated: ${new Date().toISOString()}`);
    doc.moveDown(1);

    rows.forEach((r, idx) => {
      doc
        .fontSize(11)
        .fillColor('#111111')
        .text(`${idx + 1}. ${r.fullName} (${r.email})`)
        .fontSize(9)
        .fillColor('#444444')
        .text(
          `   College: ${r.college} | Dept: ${r.department} | Grad: ${r.graduationYear} | Assessments: ${r.assessmentsCompleted} (${r.avgAssessmentScore}) | Readiness: ${r.readinessScore}`
        );
      doc.moveDown(0.5);
    });

    doc.end();
    return;
  }

  const header = 'Full Name,Email,College,Department,Graduation Year,Assessments,Avg Score,Readiness Score\n';
  const csvBody = rows
    .map((r) =>
      [
        r.fullName,
        r.email,
        r.college,
        r.department,
        r.graduationYear,
        r.assessmentsCompleted,
        r.avgAssessmentScore,
        r.readinessScore,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="incux-readiness-report.csv"');
  res.send(header + csvBody);
});

router.get('/audit-logs', async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ logs });
});

export default router;
