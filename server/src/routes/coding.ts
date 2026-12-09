import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { CodingProblem } from '../models/CodingProblem.js';
import { CodingSubmission } from '../models/CodingSubmission.js';
import { User } from '../models/User.js';
import { executeCodeSafely } from '../services/judge0Service.js';
import { generateCodingHint } from '../services/geminiService.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';
import { updateStudentStreak } from './prep.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const codeSchema = z.object({
  language: z.enum(['python', 'javascript', 'java', 'cpp', 'c']),
  code: z.string().min(1).max(30000),
});

router.get('/problems', async (req, res) => {
  const { topic, difficulty } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = {};
  if (topic && topic !== 'all') filter.topic = topic;
  if (difficulty && difficulty !== 'all') filter.difficulty = difficulty;

  const [problems, submissions] = await Promise.all([
    CodingProblem.find(filter).select('-testCases').sort({ difficulty: 1, title: 1 }).lean(),
    CodingSubmission.find({ userId: req.auth!.userId }).lean(),
  ]);

  const solvedSet = new Set(
    submissions
      .filter((s) => s.status === 'accepted' || s.status === 'simulated_pass')
      .map((s) => s.problemId.toString())
  );

  res.json({
    problems: problems.map((p) => ({
      ...p,
      solved: solvedSet.has(p._id.toString()),
    })),
  });
});

router.get('/problems/:slug', async (req, res) => {
  const problem = await CodingProblem.findOne({ slug: req.params.slug }).lean();
  if (!problem) {
    res.status(404).json({ error: 'Coding problem not found.' });
    return;
  }

  const submissions = await CodingSubmission.find({
    problemId: problem._id,
    userId: req.auth!.userId,
  })
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  res.json({
    problem: {
      ...problem,
      testCases: problem.testCases.filter((tc) => !tc.isHidden),
    },
    submissions,
  });
});

router.post('/problems/:slug/run', validateBody(codeSchema), async (req, res) => {
  const problem = await CodingProblem.findOne({ slug: req.params.slug }).lean();
  if (!problem) {
    res.status(404).json({ error: 'Coding problem not found.' });
    return;
  }

  const { language, code } = req.body as z.infer<typeof codeSchema>;
  const visibleCases = problem.testCases.filter((tc) => !tc.isHidden);
  const execution = await executeCodeSafely({
    language,
    code,
    testCases: visibleCases,
    problemSlug: problem.slug,
  });

  res.json({ execution });
});

router.post('/problems/:slug/submit', validateBody(codeSchema), async (req, res) => {
  const userId = req.auth!.userId;
  const problem = await CodingProblem.findOne({ slug: req.params.slug }).lean();
  if (!problem) {
    res.status(404).json({ error: 'Coding problem not found.' });
    return;
  }

  const { language, code } = req.body as z.infer<typeof codeSchema>;
  const execution = await executeCodeSafely({
    language,
    code,
    testCases: problem.testCases,
    problemSlug: problem.slug,
  });

  const submission = await CodingSubmission.create({
    problemId: problem._id,
    userId,
    language,
    code,
    status: execution.status,
    executionEngine: execution.executionEngine,
    passedCases: execution.passedCases,
    totalCases: execution.totalCases,
    runtimeMs: execution.runtimeMs,
    memoryKb: execution.memoryKb,
    stdout: execution.stdout,
    stderr: execution.stderr,
  });

  await updateStudentStreak(userId);
  await calculateAndSaveReadiness(userId);

  res.status(201).json({ submission, execution });
});

router.post('/problems/:slug/hint', aiLimiter, validateBody(codeSchema), async (req, res) => {
  const problem = await CodingProblem.findOne({ slug: req.params.slug }).lean();
  if (!problem) {
    res.status(404).json({ error: 'Coding problem not found.' });
    return;
  }

  const { language, code } = req.body as z.infer<typeof codeSchema>;
  const user = await User.findById(req.auth!.userId).select('aiConsentGranted').lean();
  const hint = await generateCodingHint({
    userId: req.auth!.userId,
    problemTitle: problem.title,
    problemDescription: problem.description,
    language,
    currentCode: code,
    useGemini: Boolean(user?.aiConsentGranted),
  });

  res.json({
    hint: hint.hint,
    mode: hint.mode,
    curatedHints: problem.hints,
  });
});

export default router;
