import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, hasGeminiKey, hasJudge0Config } from './config/env.js';
import { getDatabaseMode } from './config/db.js';
import { csrfProtection } from './middleware/auth.js';
import { sanitizeRequestBody } from './middleware/validate.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/audit.js';

import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import prepRoutes from './routes/prep.js';
import assessmentRoutes from './routes/assessments.js';
import interviewRoutes from './routes/interviews.js';
import resumeRoutes from './routes/resumes.js';
import roadmapRoutes from './routes/roadmap.js';
import codingRoutes from './routes/coding.js';
import jobRoutes from './routes/jobs.js';
import mentorRoutes from './routes/mentor.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // Managed cleanly for Vite / Monaco assets
    })
  );

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN.split(',').map((s) => s.trim().replace(/\/$/, '')),
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));
  app.use(sanitizeRequestBody);
  app.use('/api', generalApiLimiter);
  app.use('/api', csrfProtection);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'IncuX AI CareerForge API',
      databaseMode: getDatabaseMode(),
      aiMode: hasGeminiKey ? 'gemini' : 'local_practice',
      codeExecutionMode: hasJudge0Config ? 'judge0' : 'simulated_practice',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/prep', prepRoutes);
  app.use('/api/assessments', assessmentRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/roadmap', roadmapRoutes);
  app.use('/api/coding', codingRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/mentor', mentorRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}
