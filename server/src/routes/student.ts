import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { InterviewReport } from '../models/InterviewReport.js';
import { CodingSubmission } from '../models/CodingSubmission.js';
import { Resume } from '../models/Resume.js';
import { JobApplication } from '../models/JobApplication.js';
import { ReadinessScore } from '../models/ReadinessScore.js';
import { Notification } from '../models/Notification.js';
import { CareerRoadmap } from '../models/CareerRoadmap.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const onboardingSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  college: z.string().min(2).max(160),
  degree: z.string().min(2).max(100),
  specialization: z.string().min(2).max(120),
  graduationYear: z.coerce.number().int().min(2020).max(2035),
  technicalSkills: z.array(z.string().min(1)).max(40),
  preferredLanguages: z.array(z.string().min(1)).min(1).max(10),
  targetRole: z.string().min(2).max(120),
  targetCompanies: z.array(z.string().min(1)).max(20),
  preparationLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  dailyGoalMinutes: z.coerce.number().int().min(15).max(360).optional(),
  weeklyHoursAvailable: z.coerce.number().int().min(1).max(70).optional(),
});

router.put('/onboarding', validateBody(onboardingSchema), async (req, res) => {
  const userId = req.auth!.userId;
  const data = req.body as z.infer<typeof onboardingSchema>;

  if (data.fullName) {
    await User.findByIdAndUpdate(userId, { fullName: data.fullName, onboardingCompleted: true });
  } else {
    await User.findByIdAndUpdate(userId, { onboardingCompleted: true });
  }

  const today = new Date().toISOString().slice(0, 10);
  const profile = await StudentProfile.findOneAndUpdate(
    { userId },
    {
      college: data.college,
      degree: data.degree,
      specialization: data.specialization,
      graduationYear: data.graduationYear,
      technicalSkills: data.technicalSkills,
      preferredLanguages: data.preferredLanguages,
      targetRole: data.targetRole,
      targetCompanies: data.targetCompanies,
      preparationLevel: data.preparationLevel,
      ...(data.dailyGoalMinutes ? { dailyGoalMinutes: data.dailyGoalMinutes } : {}),
      ...(data.weeklyHoursAvailable ? { weeklyHoursAvailable: data.weeklyHoursAvailable } : {}),
      lastActiveDate: today,
    },
    { new: true, upsert: true }
  ).lean();

  res.json({ onboardingCompleted: true, profile });
});

router.put('/profile', validateBody(onboardingSchema.partial()), async (req, res) => {
  const userId = req.auth!.userId;
  const data = req.body as Partial<z.infer<typeof onboardingSchema>>;

  if (data.fullName) {
    await User.findByIdAndUpdate(userId, { fullName: data.fullName });
  }

  const updateFields = { ...data };
  delete updateFields.fullName;

  const profile = await StudentProfile.findOneAndUpdate({ userId }, updateFields, {
    new: true,
    upsert: true,
  }).lean();

  res.json({ profile });
});

router.get('/dashboard', async (req, res) => {
  const userId = req.auth!.userId;

  const [
    user,
    profile,
    latestReadinessDoc,
    readinessHistory,
    recentAttempts,
    recentInterviews,
    latestResume,
    savedApps,
    codingSubs,
    roadmap,
    notifications,
  ] = await Promise.all([
    User.findById(userId).lean(),
    StudentProfile.findOne({ userId }).lean(),
    ReadinessScore.findOne({ userId }).sort({ calculatedAt: -1 }).lean(),
    ReadinessScore.find({ userId }).sort({ calculatedAt: 1 }).limit(12).lean(),
    AssessmentAttempt.find({ userId }).sort({ completedAt: -1 }).limit(8).lean(),
    InterviewReport.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
    Resume.findOne({ userId }).sort({ createdAt: -1 }).lean(),
    JobApplication.find({ userId, status: { $in: ['saved', 'applied', 'interview_scheduled'] } })
      .populate('jobId')
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
    CodingSubmission.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
    CareerRoadmap.findOne({ userId }).sort({ updatedAt: -1 }).lean(),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const readiness = latestReadinessDoc || (await calculateAndSaveReadiness(userId)).toObject();

  // Compute today's learning minutes dynamically from today's activity
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayAttempts = recentAttempts.filter(
    (a) => new Date(a.completedAt).toISOString().slice(0, 10) === todayStr
  );
  const todayCoding = codingSubs.filter(
    (c) => new Date(c.createdAt).toISOString().slice(0, 10) === todayStr
  );
  const todayMinutes =
    todayAttempts.reduce((acc, a) => acc + Math.max(5, Math.round(a.timeTakenSeconds / 60)), 0) +
    todayCoding.length * 15;

  const performanceTrend = recentAttempts
    .slice()
    .reverse()
    .map((a) => ({
      date: new Date(a.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: a.scorePercent,
      subject: a.subject,
    }));

  const readinessSeries = readinessHistory.map((r) => ({
    date: new Date(r.calculatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: r.overallScore ?? 0,
  }));

  const recommendedActivities = [
    ...(readiness.components.technical.status === 'not_assessed'
      ? [{ title: 'Take a Technical Diagnostic Assessment', href: '/assessments', category: 'Assessment' }]
      : []),
    ...(readiness.components.coding.status === 'not_assessed'
      ? [{ title: 'Solve your first Coding Arena challenge', href: '/coding', category: 'Coding' }]
      : []),
    ...(readiness.components.mockInterview.status === 'not_assessed'
      ? [{ title: 'Run an AI Mock Interview session', href: '/interviews', category: 'Interview' }]
      : []),
    ...(readiness.components.resume.status === 'not_assessed'
      ? [{ title: 'Analyze your Resume in Resume Studio', href: '/resume', category: 'Resume' }]
      : []),
    { title: `Explore ${profile?.targetRole || 'Software Engineer'} Prep Modules`, href: '/prep', category: 'Learn' },
  ].slice(0, 4);

  const recentActivities = [
    ...recentAttempts.slice(0, 3).map((a) => ({
      id: a._id,
      type: 'assessment',
      title: `${a.subject}: ${a.topic}`,
      detail: `Scored ${a.scorePercent}% (${a.correctCount}/${a.totalCount})`,
      timestamp: a.completedAt,
    })),
    ...recentInterviews.slice(0, 2).map((r) => ({
      id: r._id,
      type: 'interview',
      title: 'AI Mock Interview Report',
      detail: `Overall score ${r.overallScore}%`,
      timestamp: r.createdAt,
    })),
    ...codingSubs.slice(0, 2).map((c) => ({
      id: c._id,
      type: 'coding',
      title: `Coding Submission (${c.language})`,
      detail: `${c.passedCases}/${c.totalCases} cases (${c.status.replace('_', ' ')})`,
      timestamp: c.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  res.json({
    user: {
      fullName: user?.fullName,
      email: user?.email,
      aiConsentGranted: user?.aiConsentGranted,
    },
    profile,
    readiness,
    metrics: {
      overallReadiness: readiness.overallScore,
      evaluatedWeightPercent: readiness.evaluatedWeightPercent,
      technicalScore: readiness.components.technical.score,
      aptitudeScore: readiness.components.aptitude.score,
      mockInterviewScore: readiness.components.mockInterview.score,
      communicationScore: readiness.components.communication.score,
      codingScore: readiness.components.coding.score,
      resumeScore: latestResume?.estimatedAtsScore ?? null,
      streakDays: profile?.streakDays ?? 0,
      longestStreakDays: profile?.longestStreakDays ?? 0,
      dailyGoalMinutes: profile?.dailyGoalMinutes ?? 45,
      todayMinutes,
      completedLessonsCount: profile?.completedLessonIds?.length ?? 0,
      assessmentsCompleted: recentAttempts.length,
      interviewsCompleted: recentInterviews.length,
    },
    performanceTrend,
    readinessSeries,
    recommendedActivities,
    recentActivities,
    savedJobs: savedApps
      .filter((s) => s.jobId)
      .map((s) => ({ applicationId: s._id, status: s.status, job: s.jobId })),
    roadmapSummary: roadmap
      ? {
          id: roadmap._id,
          targetRole: roadmap.targetRole,
          totalTasks: roadmap.milestones.reduce((acc, m) => acc + m.tasks.length, 0),
          completedTasks: roadmap.milestones.reduce(
            (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
            0
          ),
        }
      : null,
    notifications,
  });
});

router.get('/readiness', async (req, res) => {
  const userId = req.auth!.userId;
  let latest = await ReadinessScore.findOne({ userId }).sort({ calculatedAt: -1 }).lean();
  if (!latest) {
    latest = (await calculateAndSaveReadiness(userId)).toObject();
  }
  const history = await ReadinessScore.find({ userId }).sort({ calculatedAt: 1 }).limit(20).lean();
  res.json({ latest, history });
});

router.post('/readiness/recalculate', async (req, res) => {
  const score = await calculateAndSaveReadiness(req.auth!.userId);
  res.json({ latest: score });
});

router.get('/notifications', async (req, res) => {
  const items = await Notification.find({ userId: req.auth!.userId }).sort({ createdAt: -1 }).limit(20).lean();
  res.json({ notifications: items });
});

router.patch('/notifications/:id/read', validateObjectIdParam('id'), async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.auth!.userId },
    { read: true }
  );
  res.json({ ok: true });
});

export default router;
