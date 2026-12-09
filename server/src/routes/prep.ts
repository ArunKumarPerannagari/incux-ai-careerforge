import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { escapeRegex, validateObjectIdParam } from '../middleware/validate.js';
import { LearningModule } from '../models/LearningModule.js';
import { Lesson } from '../models/Lesson.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { CompanyPrep } from '../models/CompanyPrep.js';

const router = Router();
router.use(requireAuth);

export async function updateStudentStreak(userId: string): Promise<void> {
  const profile = await StudentProfile.findOne({ userId });
  if (!profile) return;

  const today = new Date().toISOString().slice(0, 10);
  if (profile.lastActiveDate === today) return;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (profile.lastActiveDate === yesterday) {
    profile.streakDays += 1;
  } else {
    profile.streakDays = 1;
  }
  profile.longestStreakDays = Math.max(profile.longestStreakDays, profile.streakDays);
  profile.lastActiveDate = today;
  await profile.save();
}

router.get('/modules', async (req, res) => {
  const { category, level, subject, search } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = { isPublished: true };

  if (category && category !== 'all') filter.category = category;
  if (level && level !== 'all') filter.level = level;
  if (subject && subject !== 'all') filter.subject = new RegExp(escapeRegex(subject), 'i');
  if (search) {
    const safeSearch = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: safeSearch },
      { subject: safeSearch },
      { description: safeSearch },
    ];
  }

  const modules = await LearningModule.find(filter).sort({ order: 1, title: 1 }).lean();
  const lessonCounts = await Lesson.aggregate([
    { $group: { _id: '$moduleId', count: { $sum: 1 }, lessonIds: { $push: '$_id' } } },
  ]);
  const countMap = new Map(lessonCounts.map((c) => [c._id.toString(), c]));

  const profile =
    req.auth!.role === 'student'
      ? await StudentProfile.findOne({ userId: req.auth!.userId }).lean()
      : null;
  const completedSet = new Set((profile?.completedLessonIds || []).map((id) => id.toString()));

  const enriched = modules.map((m) => {
    const info = countMap.get(m._id.toString());
    const ids: string[] = (info?.lessonIds || []).map((id: unknown) => String(id));
    const completedCount = ids.filter((id) => completedSet.has(id)).length;
    return {
      ...m,
      lessonCount: info?.count || 0,
      completedCount,
    };
  });

  res.json({ modules: enriched });
});

router.get('/modules/:slug', async (req, res) => {
  const mod = await LearningModule.findOne({ slug: req.params.slug }).lean();
  if (!mod) {
    res.status(404).json({ error: 'Learning module not found.' });
    return;
  }

  const lessons = await Lesson.find({ moduleId: mod._id }).sort({ order: 1 }).lean();
  const profile =
    req.auth!.role === 'student'
      ? await StudentProfile.findOne({ userId: req.auth!.userId }).lean()
      : null;
  const completedSet = new Set((profile?.completedLessonIds || []).map((id) => id.toString()));

  res.json({
    module: mod,
    lessons: lessons.map((l) => ({
      ...l,
      completed: completedSet.has(l._id.toString()),
    })),
  });
});

router.post('/lessons/:lessonId/complete', requireRole('student'), validateObjectIdParam('lessonId'), async (req, res) => {
  const lesson = await Lesson.findById(req.params.lessonId).lean();
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  await StudentProfile.findOneAndUpdate(
    { userId: req.auth!.userId },
    { $addToSet: { completedLessonIds: lesson._id } },
    { upsert: true }
  );
  await updateStudentStreak(req.auth!.userId);

  res.json({ ok: true, lessonId: lesson._id });
});

router.get('/companies', async (_req, res) => {
  const companies = await CompanyPrep.find().sort({ companyName: 1 }).lean();
  res.json({ companies });
});

export default router;
