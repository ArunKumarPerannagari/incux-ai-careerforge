import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, escapeRegex, validateObjectIdParam } from '../middleware/validate.js';
import { Job } from '../models/Job.js';
import { JobApplication } from '../models/JobApplication.js';
import { StudentProfile } from '../models/StudentProfile.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

router.get('/', async (req, res) => {
  const { q, location, workMode, employmentType, experienceLevel } = req.query as Record<
    string,
    string | undefined
  >;

  const filter: Record<string, unknown> = { isActive: true };
  if (workMode && workMode !== 'all') filter.workMode = workMode;
  if (employmentType && employmentType !== 'all') filter.employmentType = employmentType;
  if (experienceLevel && experienceLevel !== 'all') filter.experienceLevel = experienceLevel;
  if (location && location.trim()) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: rx }, { company: rx }, { requiredSkills: rx }, { description: rx }];
  }

  const [jobs, profile, applications] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).lean(),
    StudentProfile.findOne({ userId: req.auth!.userId }).lean(),
    JobApplication.find({ userId: req.auth!.userId }).lean(),
  ]);

  const studentSkills = new Set(
    [...(profile?.technicalSkills || []), ...(profile?.preferredLanguages || [])].map((s) =>
      s.toLowerCase()
    )
  );
  const appMap = new Map(applications.map((a) => [a.jobId.toString(), a]));

  const enriched = jobs.map((job) => {
    const reqSkills = job.requiredSkills || [];
    const matchedSkills = reqSkills.filter((s) => studentSkills.has(s.toLowerCase()));
    const matchPercent =
      reqSkills.length > 0 ? Math.round((matchedSkills.length / reqSkills.length) * 100) : 50;
    const app = appMap.get(job._id.toString());

    return {
      ...job,
      matchPercent,
      matchedSkills,
      applicationStatus: app?.status || null,
      applicationNotes: app?.notes || '',
    };
  });

  enriched.sort((a, b) => b.matchPercent - a.matchPercent);
  res.json({ jobs: enriched });
});

router.get('/applications', async (req, res) => {
  const applications = await JobApplication.find({ userId: req.auth!.userId })
    .populate('jobId')
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ applications });
});

router.post(
  '/:id/track',
  validateObjectIdParam('id'),
  validateBody(
    z.object({
      status: z.enum(['saved', 'applied', 'interview_scheduled', 'selected', 'rejected']),
      notes: z.string().max(1000).optional(),
    })
  ),
  async (req, res) => {
    const job = await Job.findById(req.params.id).lean();
    if (!job) {
      res.status(404).json({ error: 'Job listing not found.' });
      return;
    }

    const { status, notes } = req.body as {
      status: 'saved' | 'applied' | 'interview_scheduled' | 'selected' | 'rejected';
      notes?: string;
    };

    const application = await JobApplication.findOneAndUpdate(
      { jobId: job._id, userId: req.auth!.userId },
      {
        status,
        ...(notes !== undefined ? { notes } : {}),
        ...(status === 'applied' ? { appliedAt: new Date() } : {}),
      },
      { new: true, upsert: true }
    ).lean();

    res.json({ application });
  }
);

export default router;
