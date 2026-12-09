import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { User } from '../models/User.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { InterviewReport } from '../models/InterviewReport.js';
import {
  evaluateInterviewAnswer,
  generateNextInterviewQuestion,
} from '../services/geminiService.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';
import { updateStudentStreak } from './prep.js';
import { recordAudit } from '../middleware/audit.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const startSchema = z.object({
  category: z.enum(['technical', 'hr', 'behavioral', 'role_specific', 'company_oriented']),
  targetRole: z.string().min(2).max(120),
  targetCompany: z.string().max(120).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  consentAccepted: z.boolean(),
  maxQuestions: z.coerce.number().int().min(3).max(8).default(5),
});

const answerSchema = z.object({
  answer: z.string().min(5).max(5000),
  inputMode: z.enum(['text', 'voice']).default('text'),
});

router.post('/start', aiLimiter, validateBody(startSchema), async (req, res) => {
  const input = req.body as z.infer<typeof startSchema>;
  const userId = req.auth!.userId;

  if (!input.consentAccepted) {
    res.status(400).json({
      error: 'Please review the data-handling disclosure and accept consent before starting a mock interview.',
    });
    return;
  }

  await User.findByIdAndUpdate(userId, {
    aiConsentGranted: true,
    aiConsentUpdatedAt: new Date(),
  });

  const first = await generateNextInterviewQuestion({
    userId,
    category: input.category,
    targetRole: input.targetRole,
    targetCompany: input.targetCompany,
    difficulty: input.difficulty,
    questionNumber: 1,
    useGemini: true,
  });

  const session = await InterviewSession.create({
    userId,
    category: input.category,
    targetRole: input.targetRole,
    targetCompany: input.targetCompany,
    difficulty: input.difficulty,
    consentAccepted: true,
    mode: first.mode,
    status: 'in_progress',
    maxQuestions: input.maxQuestions,
    turns: [
      {
        questionNumber: 1,
        question: first.question,
        isFollowUp: false,
      },
    ],
  });

  await recordAudit({
    actorId: userId,
    actorRole: 'student',
    action: 'interview:started',
    resourceType: 'InterviewSession',
    resourceId: session._id.toString(),
  });

  res.status(201).json({ session });
});

router.post('/:id/answer', validateObjectIdParam('id'), aiLimiter, validateBody(answerSchema), async (req, res) => {
  const userId = req.auth!.userId;
  const session = await InterviewSession.findOne({ _id: req.params.id, userId });

  if (!session) {
    res.status(404).json({ error: 'Interview session not found.' });
    return;
  }

  if (session.status === 'completed') {
    res.status(400).json({ error: 'This interview session is already completed.' });
    return;
  }

  const currentTurn = session.turns[session.turns.length - 1];
  if (!currentTurn || currentTurn.answer) {
    res.status(400).json({ error: 'No pending interview question to answer.' });
    return;
  }

  const { answer, inputMode } = req.body as z.infer<typeof answerSchema>;
  const evaluation = await evaluateInterviewAnswer({
    userId,
    question: currentTurn.question,
    answer,
    targetRole: session.targetRole,
    category: session.category,
    useGemini: session.consentAccepted,
  });

  currentTurn.answer = answer;
  currentTurn.inputMode = inputMode;
  currentTurn.evaluation = evaluation;
  currentTurn.answeredAt = new Date();

  let report = null;

  if (session.turns.length >= session.maxQuestions) {
    session.status = 'completed';

    const answeredTurns = session.turns.filter((t) => t.evaluation);
    const avg = (key: 'technicalAccuracy' | 'relevance' | 'clarity' | 'examplesScore') =>
      Math.round(
        answeredTurns.reduce((sum, t) => sum + (t.evaluation?.[key] ?? 0), 0) /
          Math.max(1, answeredTurns.length)
      );

    const dimensionAverages = {
      technicalAccuracy: avg('technicalAccuracy'),
      relevance: avg('relevance'),
      clarity: avg('clarity'),
      examplesScore: avg('examplesScore'),
    };

    const overallScore = Math.round(
      (dimensionAverages.technicalAccuracy +
        dimensionAverages.relevance +
        dimensionAverages.clarity +
        dimensionAverages.examplesScore) /
        4
    );

    const strengths: string[] = [];
    const areasToImprove: string[] = [];
    if (dimensionAverages.technicalAccuracy >= 75) strengths.push('Strong technical accuracy and conceptual grounding.');
    else areasToImprove.push('Deepen core technical reasoning and edge-case analysis.');

    if (dimensionAverages.clarity >= 75) strengths.push('Clear, structured communication flow.');
    else areasToImprove.push('Organize answers into concise opening, supporting points, and conclusion.');

    if (dimensionAverages.examplesScore >= 75) strengths.push('Effective use of concrete project examples.');
    else areasToImprove.push('Support answers with specific STAR-method project outcomes and metrics.');

    if (dimensionAverages.relevance >= 75) strengths.push('Responses stayed closely aligned to the prompt.');
    else areasToImprove.push('Address the exact prompt constraints before expanding into background.');

    report = await InterviewReport.create({
      sessionId: session._id,
      userId,
      overallScore,
      dimensionAverages,
      strengths: strengths.length > 0 ? strengths : ['Consistent completion of all interview prompts.'],
      areasToImprove:
        areasToImprove.length > 0 ? areasToImprove : ['Continue practicing advanced role-specific follow-ups.'],
      recommendations: [
        `Review suggested improved answers for your ${session.category.replace('_', ' ')} session.`,
        `Practice 2 more ${session.targetRole} scenarios in the Preparation Hub.`,
      ],
      summary: `Completed ${session.turns.length}-question ${session.category.replace('_', ' ')} mock interview for ${session.targetRole} with an overall practice score of ${overallScore}%.`,
    });

    await updateStudentStreak(userId);
    await calculateAndSaveReadiness(userId);
  } else {
    const nextQ = await generateNextInterviewQuestion({
      userId,
      category: session.category,
      targetRole: session.targetRole,
      targetCompany: session.targetCompany,
      difficulty: session.difficulty,
      questionNumber: session.turns.length + 1,
      previousTurn: { question: currentTurn.question, answer },
      useGemini: session.consentAccepted,
    });

    session.turns.push({
      questionNumber: session.turns.length + 1,
      question: nextQ.question,
      isFollowUp: nextQ.isFollowUp,
    });
  }

  await session.save();
  res.json({ session, report });
});

router.get('/history', async (req, res) => {
  const userId = req.auth!.userId;
  const [sessions, reports] = await Promise.all([
    InterviewSession.find({ userId }).sort({ createdAt: -1 }).limit(25).lean(),
    InterviewReport.find({ userId }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);

  const reportMap = new Map(reports.map((r) => [r.sessionId.toString(), r]));
  res.json({
    sessions: sessions.map((s) => ({
      ...s,
      report: reportMap.get(s._id.toString()) || null,
    })),
  });
});

router.get('/:id', validateObjectIdParam('id'), async (req, res) => {
  const session = await InterviewSession.findOne({
    _id: req.params.id,
    userId: req.auth!.userId,
  }).lean();
  if (!session) {
    res.status(404).json({ error: 'Interview session not found.' });
    return;
  }
  const report = await InterviewReport.findOne({ sessionId: session._id }).lean();
  res.json({ session, report });
});

export default router;
