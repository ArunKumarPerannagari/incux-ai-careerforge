import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { seedDatabaseIfEmpty } from '../src/scripts/seed.js';

process.env.NODE_ENV = 'test';

const app = createApp();

describe('IncuX AI CareerForge API Security & Functional Suite', () => {
  beforeAll(async () => {
    await connectDatabase();
    await seedDatabaseIfEmpty();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('reports healthy API status without leaking secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('JWT_SECRET');
  });

  it('prevents students from registering as admin or accessing admin routes', async () => {
    const regRes = await request(app)
      .post('/api/auth/student/register')
      .send({
        fullName: 'Test Learner',
        email: 'test.learner@example.edu',
        password: 'TestPassword1',
        role: 'admin',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('student');

    const cookies = regRes.headers['set-cookie'];
    const adminRes = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', cookies);

    expect(adminRes.status).toBe(403);
  });

  it('calculates deterministic readiness while keeping unassessed pillars null rather than 0', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });

    expect(login.status).toBe(200);
    const cookies = login.headers['set-cookie'];

    const readinessRes = await request(app)
      .get('/api/student/readiness')
      .set('Cookie', cookies);

    expect(readinessRes.status).toBe(200);
    expect(readinessRes.body.latest.overallScore).toBeNull();
    expect(readinessRes.body.latest.components.technical.status).toBe('not_assessed');
    expect(readinessRes.body.latest.components.technical.score).toBeNull();
  });

  it('generates and grades an assessment server-side and updates readiness', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });

    const cookies = login.headers['set-cookie'];
    const csrfToken = login.body.csrfToken;

    const genRes = await request(app)
      .post('/api/assessments/generate')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        category: 'technical',
        subject: 'DSA',
        topic: 'Hash Maps',
        difficulty: 'beginner',
        questionCount: 3,
        targetRole: 'Software Engineer',
        timed: true,
      });

    expect(genRes.status).toBe(201);
    expect(genRes.body.assessment.questions).toHaveLength(3);
    // Ensure answer key is not exposed prior to submission
    expect(genRes.body.assessment.questions[0].correctIndex).toBeUndefined();

    const submitRes = await request(app)
      .post(`/api/assessments/${genRes.body.assessment.id}/submit`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        answers: [
          { questionIndex: 0, selectedIndex: 0 },
          { questionIndex: 1, selectedIndex: 0 },
          { questionIndex: 2, selectedIndex: 0 },
        ],
        timeTakenSeconds: 45,
        autoSubmitted: false,
      });

    expect(submitRes.status).toBe(200);
    expect(typeof submitRes.body.attempt.scorePercent).toBe('number');
  });

  it('runs coding arena submissions via isolated/simulated engine and stores submission', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });

    const cookies = login.headers['set-cookie'];
    const csrfToken = login.body.csrfToken;

    const subRes = await request(app)
      .post('/api/coding/problems/two-sum-indices/submit')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        language: 'python',
        code: 'def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        if target - n in seen:\n            return [seen[target - n], i]\n        seen[n] = i\nprint(two_sum([2,7,11,15], 9))',
      });

    expect(subRes.status).toBe(201);
    expect(subRes.body.execution.executionEngine).toBe('simulated_practice');
    expect(subRes.body.execution.passedCases).toBe(subRes.body.execution.totalCases);
  });

  it('allows admin login and CSV report export while rejecting student logins on admin portal', async () => {
    const studentOnAdmin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });
    expect(studentOnAdmin.status).toBe(403);

    const adminLogin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: 'admin@incux.ai', password: 'AdminForge!2026' });
    expect(adminLogin.status).toBe(200);

    const adminCookies = adminLogin.headers['set-cookie'];
    const csvRes = await request(app)
      .get('/api/admin/reports/export?format=csv')
      .set('Cookie', adminCookies);

    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Full Name,Email,College');
    expect(csvRes.text).not.toContain('passwordHash');

    const pdfRes = await request(app)
      .get('/api/admin/reports/export?format=pdf')
      .set('Cookie', adminCookies);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });

  it('returns unauthenticated session safely without 401', async () => {
    const res = await request(app).get('/api/auth/session');
    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(false);
    expect(res.body.user).toBeNull();
  });

  it('enforces AI consent on mock interviews, runs a 3-turn session, and produces an InterviewReport', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });
    const cookies = login.headers['set-cookie'];
    const csrfToken = login.body.csrfToken;

    const denied = await request(app)
      .post('/api/interviews/start')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        category: 'technical',
        targetRole: 'Software Engineer',
        difficulty: 'beginner',
        consentAccepted: false,
        maxQuestions: 3,
      });
    expect(denied.status).toBe(400);

    const started = await request(app)
      .post('/api/interviews/start')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        category: 'technical',
        targetRole: 'Software Engineer',
        difficulty: 'beginner',
        consentAccepted: true,
        maxQuestions: 3,
      });
    expect(started.status).toBe(201);
    const sessionId = started.body.session._id;

    for (let i = 0; i < 3; i++) {
      const ans = await request(app)
        .post(`/api/interviews/${sessionId}/answer`)
        .set('Cookie', cookies)
        .set('x-csrf-token', csrfToken)
        .send({
          answer: `In my recent Node.js and MongoDB project, I added compound indexes and caching to reduce API latency by 45% across ${i + 1} endpoints.`,
          inputMode: 'text',
        });
      expect(ans.status).toBe(200);
      if (i === 2) {
        expect(ans.body.session.status).toBe('completed');
        expect(ans.body.report.overallScore).toBeGreaterThan(0);
      }
    }
  });

  it('validates resume file magic bytes and generates tailored summaries', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });
    const cookies = login.headers['set-cookie'];
    const csrfToken = login.body.csrfToken;

    const badUpload = await request(app)
      .post('/api/resumes/analyze')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .attach('resume', Buffer.from('not-a-real-pdf'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(badUpload.status).toBe(400);

    const summaryRes = await request(app)
      .post('/api/resumes/summary')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        targetRole: 'Backend Engineer',
        skills: ['Node.js', 'TypeScript', 'MongoDB'],
        highlights: 'Built a REST API platform with automated Vitest suites and reduced p95 latency.',
      });
    expect(summaryRes.status).toBe(200);
    expect(typeof summaryRes.body.generatedSummary).toBe('string');
    expect(summaryRes.body.generatedSummary.length).toBeGreaterThan(20);
  });

  it('generates career roadmap, toggles tasks, tracks jobs, and responds via AI mentor', async () => {
    const login = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });
    const cookies = login.headers['set-cookie'];
    const csrfToken = login.body.csrfToken;

    const roadmapRes = await request(app)
      .post('/api/roadmap/generate')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ targetRole: 'Full-Stack Developer', weeklyHours: 14 });
    expect(roadmapRes.status).toBe(201);
    const firstTaskId = roadmapRes.body.roadmap.milestones[0].tasks[0].id;

    const toggleRes = await request(app)
      .patch(`/api/roadmap/tasks/${firstTaskId}`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ completed: true });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.roadmap.milestones[0].tasks[0].completed).toBe(true);

    const jobsRes = await request(app).get('/api/jobs').set('Cookie', cookies);
    expect(jobsRes.status).toBe(200);
    expect(jobsRes.body.jobs.length).toBeGreaterThan(0);

    const trackRes = await request(app)
      .post(`/api/jobs/${jobsRes.body.jobs[0]._id}/track`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ status: 'applied', notes: 'Submitted via portfolio link' });
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.application.notes).toBe('Submitted via portfolio link');

    const mentorRes = await request(app)
      .post('/api/mentor/chat')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({ message: 'How should I prioritize DSA and system design?' });
    expect(mentorRes.status).toBe(200);
    expect(mentorRes.body.reply.length).toBeGreaterThan(20);
  });

  it('supports admin CRUD for modules, lessons, questions, and coding problems', async () => {
    const adminLogin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: 'admin@incux.ai', password: 'AdminForge!2026' });
    const cookies = adminLogin.headers['set-cookie'];
    const csrfToken = adminLogin.body.csrfToken;

    const modRes = await request(app)
      .post('/api/admin/content/modules')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        slug: 'distributed-systems-intro',
        title: 'Distributed Systems Intro',
        category: 'technical',
        subject: 'System Design',
        description: 'Core replication, consensus, and partitioning concepts.',
        level: 'advanced',
      });
    expect(modRes.status).toBe(201);
    const modId = modRes.body.module._id;

    const lessonRes = await request(app)
      .post('/api/admin/content/lessons')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        moduleId: modId,
        title: 'CAP Theorem Fundamentals',
        slug: 'cap-theorem',
        level: 'advanced',
        summary: 'Consistency, availability, and partition tolerance trade-offs.',
        contentMarkdown: '### CAP Theorem\n\nUnderstand network partitions.',
        estimatedMinutes: 25,
      });
    expect(lessonRes.status).toBe(201);
    const lessonId = lessonRes.body.lesson._id;

    const delLesson = await request(app)
      .delete(`/api/admin/content/lessons/${lessonId}`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken);
    expect(delLesson.status).toBe(200);

    const delMod = await request(app)
      .delete(`/api/admin/content/modules/${modId}`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken);
    expect(delMod.status).toBe(200);

    const cpRes = await request(app)
      .post('/api/admin/content/coding-problems')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken)
      .send({
        slug: 'sum-two-ints',
        title: 'Sum Two Integers',
        topic: 'Basics',
        difficulty: 'easy',
        description: 'Given two integers, return their sum.',
        testCases: [{ input: '2 3', expectedOutput: '5', isHidden: false }],
        solutionExplanation: 'Return a + b in O(1) time.',
      });
    expect(cpRes.status).toBe(201);

    const delCp = await request(app)
      .delete(`/api/admin/content/coding-problems/${cpRes.body.problem._id}`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrfToken);
    expect(delCp.status).toBe(200);
  });

  it('enforces multi-student data isolation, rejects wrong passwords, invalid IDs, and handles regex search safely', async () => {
    // 1. Incorrect password & unauthenticated guard
    const badPass = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'WrongPassword99' });
    expect(badPass.status).toBe(401);

    const unauth = await request(app).get('/api/student/dashboard');
    expect(unauth.status).toBe(401);

    // 2. Register a second isolated student and generate an assessment
    const regB = await request(app)
      .post('/api/auth/student/register')
      .send({
        fullName: 'Second Student',
        email: 'second.student@example.edu',
        password: 'SecondPassword1',
      });
    expect(regB.status).toBe(201);
    const cookiesB = regB.headers['set-cookie'];
    const csrfB = regB.body.csrfToken;

    const genB = await request(app)
      .post('/api/assessments/generate')
      .set('Cookie', cookiesB)
      .set('x-csrf-token', csrfB)
      .send({
        category: 'aptitude',
        subject: 'Quant',
        topic: 'Ratios',
        difficulty: 'beginner',
        questionCount: 3,
      });
    expect(genB.status).toBe(201);
    const assessmentBId = genB.body.assessment.id;

    // 3. First student cannot access or submit Student B's assessment
    const loginA = await request(app)
      .post('/api/auth/student/login')
      .send({ email: 'test.learner@example.edu', password: 'TestPassword1' });
    const cookiesA = loginA.headers['set-cookie'];
    const csrfA = loginA.body.csrfToken;

    const crossRead = await request(app)
      .get(`/api/assessments/${assessmentBId}`)
      .set('Cookie', cookiesA);
    expect(crossRead.status).toBe(404);

    // 4. Invalid ObjectId returns 400 (never 500)
    const badIdRes = await request(app)
      .get('/api/assessments/not-a-valid-object-id')
      .set('Cookie', cookiesA);
    expect(badIdRes.status).toBe(400);

    // 5. Regex metacharacters in search do not throw 500
    const regexSearch = await request(app)
      .get('/api/jobs?q=%5Binvalid(')
      .set('Cookie', cookiesA);
    expect(regexSearch.status).toBe(200);

    // 6. Untouched coding stub fails simulated check cleanly
    const stubRun = await request(app)
      .post('/api/coding/problems/two-sum-indices/run')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        language: 'python',
        code: 'def two_sum(nums, target):\n    # TODO: write your solution\n    pass\nprint(two_sum([2,7], 9))',
      });
    expect(stubRun.status).toBe(200);
    expect(stubRun.body.execution.status).toBe('wrong_answer');
    expect(stubRun.body.execution.passedCases).toBe(0);

    // 7. Admin deep-dive includes preparation progress, coding submissions & applications
    const adminLogin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: 'admin@incux.ai', password: 'AdminForge!2026' });
    const adminCookies = adminLogin.headers['set-cookie'];
    const studentAId = loginA.body.user.id;
    const deepDive = await request(app)
      .get(`/api/admin/students/${studentAId}`)
      .set('Cookie', adminCookies);
    expect(deepDive.status).toBe(200);
    expect(deepDive.body.preparationProgress).toBeDefined();
    expect(Array.isArray(deepDive.body.codingSubmissions)).toBe(true);
    expect(Array.isArray(deepDive.body.applications)).toBe(true);
    expect(deepDive.body.applications.length).toBeGreaterThanOrEqual(1);
  });
});
