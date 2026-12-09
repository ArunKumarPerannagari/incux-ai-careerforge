import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { Resume } from '../models/Resume.js';
import { User } from '../models/User.js';
import {
  ALLOWED_RESUME_MIMES,
  analyzeResumeStructure,
  extractResumeText,
  validateResumeFileSignature,
} from '../services/resumeParserService.js';
import { analyzeResumeWithAi } from '../services/geminiService.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB strict cap
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_RESUME_MIMES.has(file.mimetype)) {
      cb(new Error('Only PDF and DOCX resume files are supported.'));
      return;
    }
    cb(null, true);
  },
});

router.post('/analyze', aiLimiter, upload.single('resume'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please upload a PDF or DOCX resume file.' });
      return;
    }

    if (!validateResumeFileSignature(file.buffer, file.mimetype)) {
      res.status(400).json({ error: 'File signature does not match a valid PDF or DOCX document.' });
      return;
    }

    const targetRole = String(req.body?.targetRole || 'Software Engineer').slice(0, 120);
    const jobDescription = req.body?.jobDescription ? String(req.body.jobDescription).slice(0, 5000) : undefined;
    const consentGiven = req.body?.aiConsent === 'true' || req.body?.aiConsent === true;

    const extractedText = await extractResumeText(file.buffer, file.mimetype);
    if (extractedText.length < 30) {
      res.status(400).json({ error: 'Could not extract readable text from this document. Avoid image-only scans.' });
      return;
    }

    const user = await User.findById(req.auth!.userId).lean();
    const { structureAnalysis, estimatedScore } = analyzeResumeStructure(extractedText);

    const aiAnalysis = await analyzeResumeWithAi({
      userId: req.auth!.userId,
      resumeText: extractedText,
      targetRole,
      jobDescription,
      useGemini: Boolean(consentGiven || user?.aiConsentGranted),
    });

    // Combine structural score and keyword alignment deterministically
    const keywordPenalty = Math.min(20, aiAnalysis.missingKeywords.length * 3);
    const combinedEstimate = Math.max(25, Math.min(96, estimatedScore - Math.floor(keywordPenalty / 2)));

    const resumeDoc = await Resume.create({
      userId: req.auth!.userId,
      fileName: file.originalname.slice(0, 160),
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      extractedText,
      targetRole,
      jobDescription,
      estimatedAtsScore: combinedEstimate,
      structureAnalysis,
      extractedSkills: aiAnalysis.extractedSkills,
      missingKeywords: aiAnalysis.missingKeywords,
      skillGaps: aiAnalysis.skillGaps,
      improvementSuggestions: aiAnalysis.improvementSuggestions,
      generatedSummary: aiAnalysis.generatedSummary,
      analysisMode: aiAnalysis.mode,
    });

    await calculateAndSaveReadiness(req.auth!.userId);

    res.status(201).json({
      resume: {
        id: resumeDoc._id,
        fileName: resumeDoc.fileName,
        targetRole: resumeDoc.targetRole,
        estimatedAtsScore: resumeDoc.estimatedAtsScore,
        scoreDisclaimer: resumeDoc.scoreDisclaimer,
        structureAnalysis: resumeDoc.structureAnalysis,
        extractedSkills: resumeDoc.extractedSkills,
        missingKeywords: resumeDoc.missingKeywords,
        skillGaps: resumeDoc.skillGaps,
        improvementSuggestions: resumeDoc.improvementSuggestions,
        generatedSummary: resumeDoc.generatedSummary,
        analysisMode: resumeDoc.analysisMode,
        createdAt: resumeDoc.createdAt,
      },
    });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message || 'Resume processing failed.' });
  }
});

router.post(
  '/summary',
  aiLimiter,
  validateBody(
    z.object({
      targetRole: z.string().min(2).max(120),
      skills: z.array(z.string()).max(20),
      highlights: z.string().min(10).max(1500),
    })
  ),
  async (req, res) => {
    const { targetRole, skills, highlights } = req.body as {
      targetRole: string;
      skills: string[];
      highlights: string;
    };

    const user = await User.findById(req.auth!.userId).select('aiConsentGranted').lean();
    const result = await analyzeResumeWithAi({
      userId: req.auth!.userId,
      resumeText: `${highlights}\nSkills: ${skills.join(', ')}`,
      targetRole,
      useGemini: Boolean(user?.aiConsentGranted),
    });

    res.json({
      generatedSummary: result.generatedSummary,
      mode: result.mode,
    });
  }
);

router.get('/history', async (req, res) => {
  const resumes = await Resume.find({ userId: req.auth!.userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  res.json({ resumes });
});

router.delete('/:id', validateObjectIdParam('id'), async (req, res) => {
  const deleted = await Resume.findOneAndDelete({
    _id: req.params.id,
    userId: req.auth!.userId,
  });
  if (!deleted) {
    res.status(404).json({ error: 'Resume record not found.' });
    return;
  }
  await calculateAndSaveReadiness(req.auth!.userId);
  res.json({ ok: true });
});

export default router;
