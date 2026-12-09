import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { Assessment } from '../models/Assessment.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { User } from '../models/User.js';
import { generateAssessmentQuestions } from '../services/geminiService.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';
import { updateStudentStreak } from './prep.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const generateSchema = z.object({
  category: z.enum(['technical', 'aptitude', 'communication']),
  subject: z.string().min(2).max(100),
  topic: z.string().min(2).max(120),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  questionCount: z.coerce.number().int().min(3).max(20).default(5),
  targetRole: z.string().min(2).max(120).default('Software Engineer'),
  timed: z.boolean().default(true),
});

const submitSchema = z.object({
  answers: z.array(
    z.object({
      questionIndex: z.number().int().min(0),
      selectedIndex: z.number().int().min(-1).max(5),
    })
  ),
  timeTakenSeconds: z.coerce.number().int().min(0).max(7200),
  autoSubmitted: z.boolean().default(false),
});

router.post('/generate', aiLimiter, validateBody(generateSchema), async (req, res) => {
  const input = req.body as z.infer<typeof generateSchema>;
  const userId = req.auth!.userId;
  const user = await User.findById(userId).select('aiConsentGranted').lean();

  const generated = await generateAssessmentQuestions({
    userId,
    category: input.category,
    subject: input.subject,
    topic: input.topic,
    difficulty: input.difficulty,
    count: input.questionCount,
    targetRole: input.targetRole,
    useGemini: Boolean(user?.aiConsentGranted),
  });

  const durationSeconds = input.timed ? input.questionCount * 75 : 0;

  const assessment = await Assessment.create({
    userId,
    title: `${input.subject}: ${input.topic} (${input.difficulty})`,
    category: input.category,
    subject: input.subject,
    topic: input.topic,
    difficulty: input.difficulty,
    targetRole: input.targetRole,
    timed: input.timed,
    durationSeconds,
    questionCount: generated.questions.length,
    source: generated.source,
    requiresVerification: true,
    inlineQuestions: generated.questions,
  });

  res.status(201).json({
    assessment: {
      id: assessment._id,
      title: assessment.title,
      category: assessment.category,
      subject: assessment.subject,
      topic: assessment.topic,
      difficulty: assessment.difficulty,
      timed: assessment.timed,
      durationSeconds: assessment.durationSeconds,
      source: assessment.source,
      requiresVerification: assessment.requiresVerification,
      questions: assessment.inlineQuestions.map((q, index) => ({
        index,
        prompt: q.prompt,
        options: q.options,
        topic: q.topic,
      })),
    },
  });
});

router.get('/history', async (req, res) => {
  const attempts = await AssessmentAttempt.find({ userId: req.auth!.userId })
    .sort({ completedAt: -1 })
    .limit(40)
    .lean();
  res.json({ attempts });
});

router.get('/:id', validateObjectIdParam('id'), async (req, res) => {
  const assessment = await Assessment.findOne({
    _id: req.params.id,
    userId: req.auth!.userId,
  }).lean();

  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }

  const existingAttempt = await AssessmentAttempt.findOne({
    assessmentId: assessment._id,
    userId: req.auth!.userId,
  }).lean();

  if (existingAttempt) {
    const answerMap = new Map(existingAttempt.answers.map((a) => [a.questionIndex, a]));
    const reviewQuestions = assessment.inlineQuestions.map((q, idx) => {
      const ans = answerMap.get(idx);
      return {
        index: idx,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        selectedIndex: ans?.selectedIndex ?? -1,
        isCorrect: Boolean(ans?.isCorrect),
        explanation: q.explanation,
        topic: q.topic,
      };
    });
    res.json({
      assessment,
      attempt: existingAttempt,
      reviewQuestions,
    });
    return;
  }

  res.json({
    assessment: {
      id: assessment._id,
      title: assessment.title,
      category: assessment.category,
      subject: assessment.subject,
      topic: assessment.topic,
      difficulty: assessment.difficulty,
      timed: assessment.timed,
      durationSeconds: assessment.durationSeconds,
      source: assessment.source,
      requiresVerification: assessment.requiresVerification,
      questions: assessment.inlineQuestions.map((q, index) => ({
        index,
        prompt: q.prompt,
        options: q.options,
        topic: q.topic,
      })),
    },
  });
});

router.post('/:id/submit', validateObjectIdParam('id'), validateBody(submitSchema), async (req, res) => {
  const userId = req.auth!.userId;
  const assessment = await Assessment.findOne({ _id: req.params.id, userId });
  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }

  const existing = await AssessmentAttempt.findOne({ assessmentId: assessment._id, userId }).lean();
  if (existing) {
    res.status(409).json({ error: 'This assessment has already been submitted.', attempt: existing });
    return;
  }

  const { answers, timeTakenSeconds, autoSubmitted } = req.body as z.infer<typeof submitSchema>;
  const answerMap = new Map(answers.map((a) => [a.questionIndex, a.selectedIndex]));

  let correctCount = 0;
  const topicStats = new Map<string, { correct: number; total: number }>();

  const gradedAnswers = assessment.inlineQuestions.map((q, idx) => {
    const selectedIndex = answerMap.get(idx) ?? -1;
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) correctCount++;

    const currentTopic = topicStats.get(q.topic) || { correct: 0, total: 0 };
    currentTopic.total += 1;
    if (isCorrect) currentTopic.correct += 1;
    topicStats.set(q.topic, currentTopic);

    return { questionIndex: idx, selectedIndex, isCorrect };
  });

  const totalCount = assessment.inlineQuestions.length;
  const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const topicBreakdown = Array.from(topicStats.entries()).map(([topic, stats]) => ({
    topic,
    correct: stats.correct,
    total: stats.total,
    accuracy: Math.round((stats.correct / stats.total) * 100),
  }));

  const recommendations: string[] = [];
  if (scorePercent < 60) {
    recommendations.push(`Revisit ${assessment.subject} foundational lessons in the Preparation Hub before retaking.`);
  } else if (scorePercent < 85) {
    recommendations.push(`Solid progress in ${assessment.topic}. Practice ${assessment.difficulty} timed drills to push past 85%.`);
  } else {
    recommendations.push(`Strong mastery of ${assessment.topic}! Advance to the next difficulty tier or apply concepts in the Coding Arena.`);
  }
  const weakTopics = topicBreakdown.filter((t) => t.accuracy < 70).map((t) => t.topic);
  if (weakTopics.length > 0) {
    recommendations.push(`Focus extra revision on: ${weakTopics.join(', ')}.`);
  }

  const attempt = await AssessmentAttempt.create({
    assessmentId: assessment._id,
    userId,
    category: assessment.category,
    subject: assessment.subject,
    topic: assessment.topic,
    difficulty: assessment.difficulty,
    answers: gradedAnswers,
    scorePercent,
    correctCount,
    totalCount,
    timeTakenSeconds,
    autoSubmitted,
    topicBreakdown,
    recommendations,
    completedAt: new Date(),
  });

  await updateStudentStreak(userId);
  await calculateAndSaveReadiness(userId);

  res.json({
    attempt,
    reviewQuestions: assessment.inlineQuestions.map((q, idx) => ({
      index: idx,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      selectedIndex: gradedAnswers[idx].selectedIndex,
      isCorrect: gradedAnswers[idx].isCorrect,
      explanation: q.explanation,
      topic: q.topic,
    })),
  });
});

export default router;
