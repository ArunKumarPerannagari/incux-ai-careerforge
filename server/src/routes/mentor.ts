import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { ReadinessScore } from '../models/ReadinessScore.js';
import { User } from '../models/User.js';
import { generateCareerMentorReply } from '../services/geminiService.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

router.post(
  '/chat',
  aiLimiter,
  validateBody(z.object({ message: z.string().min(2).max(2000) })),
  async (req, res) => {
    const userId = req.auth!.userId;
    const { message } = req.body as { message: string };

    const [user, profile, readiness] = await Promise.all([
      User.findById(userId).lean(),
      StudentProfile.findOne({ userId }).lean(),
      ReadinessScore.findOne({ userId }).sort({ calculatedAt: -1 }).lean(),
    ]);

    const contextSummary = [
      `Target Role: ${profile?.targetRole || 'Software Engineer'}`,
      `Prep Level: ${profile?.preparationLevel || 'beginner'}`,
      `Skills: ${(profile?.technicalSkills || []).slice(0, 8).join(', ') || 'None specified'}`,
      `Readiness Score: ${readiness?.overallScore ?? 'Not yet assessed'}`,
      `Streak: ${profile?.streakDays ?? 0} days`,
    ].join(' | ');

    const reply = await generateCareerMentorReply({
      userId,
      message,
      studentContext: contextSummary,
      useGemini: Boolean(user?.aiConsentGranted),
    });

    res.json(reply);
  }
);

export default router;
