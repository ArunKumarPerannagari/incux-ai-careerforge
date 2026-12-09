import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { CareerRoadmap } from '../models/CareerRoadmap.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { ReadinessScore } from '../models/ReadinessScore.js';
import { User } from '../models/User.js';
import { generateCareerRoadmapWithAi } from '../services/geminiService.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const generateSchema = z.object({
  targetRole: z.string().min(2).max(120).optional(),
  weeklyHours: z.coerce.number().int().min(2).max(60).optional(),
});

router.get('/', async (req, res) => {
  const roadmap = await CareerRoadmap.findOne({ userId: req.auth!.userId })
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ roadmap });
});

router.post('/generate', aiLimiter, validateBody(generateSchema), async (req, res) => {
  const userId = req.auth!.userId;
  const input = req.body as z.infer<typeof generateSchema>;

  const [user, profile, readiness] = await Promise.all([
    User.findById(userId).select('aiConsentGranted').lean(),
    StudentProfile.findOne({ userId }).lean(),
    ReadinessScore.findOne({ userId }).sort({ calculatedAt: -1 }).lean(),
  ]);

  const targetRole = input.targetRole || profile?.targetRole || 'Software Engineer';
  const weeklyHours = input.weeklyHours || profile?.weeklyHoursAvailable || 12;

  const skillGaps: string[] = [];
  if (readiness) {
    for (const [key, comp] of Object.entries(readiness.components)) {
      if (comp.status === 'not_assessed' || (comp.score !== null && comp.score < 70)) {
        skillGaps.push(key);
      }
    }
  }

  const generated = await generateCareerRoadmapWithAi({
    userId,
    targetRole,
    currentSkills: profile?.technicalSkills || [],
    skillGaps,
    weeklyHours,
    useGemini: Boolean(user?.aiConsentGranted),
  });

  const milestones = generated.milestones.map((m, mIdx) => ({
    title: m.title,
    weekNumber: m.weekNumber,
    focusArea: m.focusArea,
    status: mIdx === 0 ? ('in_progress' as const) : ('pending' as const),
    tasks: m.tasks.map((t) => ({
      id: crypto.randomUUID(),
      title: t.title,
      type: t.type,
      estimatedMinutes: t.estimatedMinutes,
      completed: false,
    })),
  }));

  await CareerRoadmap.deleteMany({ userId });
  const roadmap = await CareerRoadmap.create({
    userId,
    targetRole,
    weeklyHours,
    generationMode: generated.mode,
    summary: generated.summary,
    milestones,
  });

  res.status(201).json({ roadmap });
});

router.patch(
  '/tasks/:taskId',
  validateBody(z.object({ completed: z.boolean() })),
  async (req, res) => {
    const roadmap = await CareerRoadmap.findOne({ userId: req.auth!.userId });
    if (!roadmap) {
      res.status(404).json({ error: 'Career roadmap not found.' });
      return;
    }

    let found = false;
    for (const milestone of roadmap.milestones) {
      for (const task of milestone.tasks) {
        if (task.id === req.params.taskId) {
          task.completed = (req.body as { completed: boolean }).completed;
          found = true;
        }
      }
      const total = milestone.tasks.length;
      const done = milestone.tasks.filter((t) => t.completed).length;
      milestone.status = done === 0 ? 'pending' : done === total ? 'completed' : 'in_progress';
    }

    if (!found) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    await roadmap.save();
    res.json({ roadmap });
  }
);

export default router;
