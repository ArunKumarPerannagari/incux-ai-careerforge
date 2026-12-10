import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { env, hasGeminiKey } from '../config/env.js';
import { Question } from '../models/Question.js';
import { recordAudit } from '../middleware/audit.js';

const genAI = hasGeminiKey ? new GoogleGenerativeAI(env.GEMINI_API_KEY) : null;

const mcqListSchema = z.array(
  z.object({
    prompt: z.string().min(10),
    options: z.array(z.string().min(1)).min(4).max(4),
    correctIndex: z.number().int().min(0).max(3),
    explanation: z.string().min(10),
    topic: z.string().min(2),
  })
);

const interviewEvalSchema = z.object({
  technicalAccuracy: z.number().min(0).max(100),
  relevance: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  examplesScore: z.number().min(0).max(100),
  feedback: z.string().min(10),
  improvedAnswer: z.string().min(10),
  followUpQuestion: z.string().optional(),
});

const resumeAiSchema = z.object({
  extractedSkills: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  skillGaps: z.array(z.string()),
  improvementSuggestions: z.array(z.string()),
  generatedSummary: z.string(),
});

const roadmapAiSchema = z.object({
  summary: z.string(),
  milestones: z.array(
    z.object({
      title: z.string(),
      weekNumber: z.number().int().positive(),
      focusArea: z.string(),
      tasks: z.array(
        z.object({
          title: z.string(),
          type: z.enum(['subject', 'assessment', 'coding', 'interview', 'project']),
          estimatedMinutes: z.number().int().positive(),
        })
      ),
    })
  ),
});

async function callGeminiJson<T>(
  prompt: string,
  schema: z.ZodSchema<T>,
  actorId?: string,
  feature = 'gemini_call'
): Promise<T | null> {
  if (!genAI) return null;

  try {
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    });

    const runOnce = async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Gemini API request timed out')), 15000);
      });
      return Promise.race([model.generateContent(prompt), timeoutPromise]).finally(() => {
        if (timer) clearTimeout(timer);
      });
    };

    let response;
    try {
      response = await runOnce();
    } catch (firstErr) {
      const msg = (firstErr as Error).message || '';
      if (msg.includes('fetch failed') || msg.includes('timed out')) {
        response = await runOnce();
      } else {
        throw firstErr;
      }
    }
    const rawText = response.response.text();
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsedJson = JSON.parse(cleaned);
    const validated = schema.safeParse(parsedJson);

    await recordAudit({
      actorId,
      actorRole: 'student',
      action: `ai:${feature}`,
      resourceType: 'GeminiAPI',
      metadata: { model: env.GEMINI_MODEL, validated: validated.success },
    });

    return validated.success ? validated.data : null;
  } catch (err) {
    console.warn(`Gemini fallback triggered for ${feature}:`, (err as Error).message);
    return null;
  }
}

export async function generateAssessmentQuestions(params: {
  userId: string;
  category: 'technical' | 'aptitude' | 'communication';
  subject: string;
  topic: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  count: number;
  targetRole: string;
  useGemini?: boolean;
}) {
  const prompt = `Generate ${params.count} multiple-choice practice questions for placement preparation.
Subject: ${params.subject}
Topic: ${params.topic}
Category: ${params.category}
Difficulty: ${params.difficulty}
Target Role: ${params.targetRole}
Return strictly a JSON array of objects with keys: prompt (string), options (array of 4 strings), correctIndex (0..3), explanation (string), topic (string).`;

  const aiResult =
    params.useGemini !== false
      ? await callGeminiJson(prompt, mcqListSchema, params.userId, 'assessment_generate')
      : null;
  if (aiResult && aiResult.length > 0) {
    return {
      source: 'gemini' as const,
      questions: aiResult.slice(0, params.count),
    };
  }

  // Fallback to curated MongoDB Question Bank + deterministic topic variants (Local Practice Mode)
  const dbQuestions = await Question.find({
    category: params.category,
    $or: [{ subject: new RegExp(params.subject, 'i') }, { topic: new RegExp(params.topic, 'i') }],
  })
    .limit(params.count)
    .lean();

  const pool =
    dbQuestions.length > 0
      ? dbQuestions
      : await Question.find({ category: params.category }).limit(params.count).lean();

  const mapped = pool.map((q) => ({
    prompt: q.prompt,
    options: q.options.slice(0, 4),
    correctIndex: q.correctIndex,
    explanation: q.explanation,
    topic: q.topic || params.topic,
  }));

  while (mapped.length < params.count) {
    const idx = mapped.length + 1;
    mapped.push({
      prompt: `[Local Practice #${idx}] In ${params.subject} (${params.topic}) for a ${params.targetRole} role at ${params.difficulty} level, which practice best improves reliability and clarity?`,
      options: [
        'Validate edge cases, analyze complexity/trade-offs, and document assumptions clearly',
        'Skip input validation and rely on implicit defaults',
        'Optimize prematurely without measuring bottlenecks',
        'Avoid modular decomposition and combine all logic in one routine',
      ],
      correctIndex: 0,
      explanation: `Validating edge cases, understanding complexity or reasoning steps, and structuring modular solutions are core ${params.subject} expectations.`,
      topic: params.topic,
    });
  }

  return {
    source: 'local_practice' as const,
    questions: mapped.slice(0, params.count),
  };
}

export async function generateNextInterviewQuestion(params: {
  userId: string;
  category: string;
  targetRole: string;
  targetCompany?: string;
  difficulty: string;
  questionNumber: number;
  previousTurn?: { question: string; answer: string };
  useGemini: boolean;
}): Promise<{ question: string; isFollowUp: boolean; mode: 'gemini' | 'local_practice' }> {
  if (params.useGemini && genAI) {
    const schema = z.object({ question: z.string().min(10), isFollowUp: z.boolean() });
    const prompt = params.previousTurn
      ? `You are an ethical, structured technical/career interviewer. Ask question #${params.questionNumber} for a ${params.difficulty} ${params.category} interview targeting ${params.targetRole}${
          params.targetCompany ? ` at ${params.targetCompany}` : ''
        }. Previous Q: "${params.previousTurn.question}". Candidate Answer: "${params.previousTurn.answer}". Ask an intelligent follow-up or next core question. Never infer personality from protected traits. Return JSON { "question": string, "isFollowUp": boolean }.`
      : `Ask the opening question for a ${params.difficulty} ${params.category} mock interview targeting ${params.targetRole}${
          params.targetCompany ? ` at ${params.targetCompany}` : ''
        }. Return JSON { "question": string, "isFollowUp": false }.`;

    const res = await callGeminiJson(prompt, schema, params.userId, 'interview_question');
    if (res) {
      return { question: res.question, isFollowUp: res.isFollowUp, mode: 'gemini' };
    }
  }

  // Deterministic Local Practice question progression
  const banks: Record<string, string[]> = {
    technical: [
      `Walk me through a technical project you built relevant to ${params.targetRole}. What architectural trade-offs did you make?`,
      `How would you design and optimize a data pipeline or API endpoint when latency spikes under high concurrency?`,
      `Explain how indexing, transactions, and normalization work together in relational databases, and when you might denormalize.`,
      `Describe a challenging bug you diagnosed recently. How did you isolate the root cause and verify the fix?`,
      `Compare two data structures you frequently use in ${params.targetRole} work and explain their time/space trade-offs.`,
    ],
    hr: [
      `Introduce yourself concisely, highlighting your academic foundation, key technical strengths, and why ${params.targetRole} excites you.`,
      `What motivates you to pursue ${params.targetCompany || 'a high-ownership engineering team'}, and what do you hope to learn in your first 90 days?`,
      `Tell me about a time you received critical feedback on your work. How did you respond and apply it?`,
      `How do you prioritize competing deadlines between coursework, project deliverables, and interview preparation?`,
      `Where do you see your technical growth over the next two years, and what habits are you building to reach it?`,
    ],
    behavioral: [
      `Using the STAR method, describe a situation where a team project faced a scope change or blocker. What action did you take?`,
      `Tell me about a time you disagreed with a teammate on a technical or design decision. How did you reach resolution?`,
      `Describe an instance where you had to learn an unfamiliar technology quickly to ship a deliverable.`,
      `Share an example of taking initiative beyond your assigned responsibilities to improve team quality or reliability.`,
      `Tell me about a mistake or missed edge case in a project. What did you change afterward to prevent recurrence?`,
    ],
    role_specific: [
      `For a ${params.targetRole} role, how do you ensure code quality, automated testing, and maintainability before shipping features?`,
      `Walk through how you structure authentication, input validation, and error handling in a full-stack service.`,
      `How do you measure and improve frontend responsiveness and API performance in production applications?`,
      `Explain a system design decision you would make for scaling a student assessment platform to 50,000 concurrent users.`,
      `What metrics or observability signals would you monitor first after deploying a new release?`,
    ],
    company_oriented: [
      `Preparing for ${params.targetCompany || 'enterprise technology'} placements: how do you explain your core engineering strengths in under two minutes?`,
      `How do your skills in problem solving, OOP, and SQL align with delivery expectations at ${params.targetCompany || 'global consulting and tech firms'}?`,
      `Describe how you collaborate across cross-functional teams when requirements evolve mid-sprint.`,
      `Walk through how you approach debugging an unfamiliar legacy codebase safely.`,
      `Why should ${params.targetCompany || 'the hiring team'} invest in your candidacy as a fresh graduate?`,
    ],
  };

  const list = banks[params.category] || banks.technical;
  const baseQ = list[(params.questionNumber - 1) % list.length];
  if (params.previousTurn && params.questionNumber % 2 === 0 && params.previousTurn.answer.length > 20) {
    const snippet = params.previousTurn.answer.slice(0, 65).replace(/\s+/g, ' ');
    return {
      question: `Following up on your earlier point ("${snippet}..."): ${baseQ}`,
      isFollowUp: true,
      mode: 'local_practice',
    };
  }
  return { question: baseQ, isFollowUp: false, mode: 'local_practice' };
}

export async function evaluateInterviewAnswer(params: {
  userId: string;
  question: string;
  answer: string;
  targetRole: string;
  category: string;
  useGemini: boolean;
}) {
  if (params.useGemini && genAI) {
    const prompt = `Evaluate this mock interview response objectively (never infer personality or protected traits).
Role: ${params.targetRole}
Category: ${params.category}
Question: ${params.question}
Candidate Answer: ${params.answer}
Return JSON: { "technicalAccuracy": 0-100, "relevance": 0-100, "clarity": 0-100, "examplesScore": 0-100, "feedback": string, "improvedAnswer": string }.`;

    const aiEval = await callGeminiJson(prompt, interviewEvalSchema, params.userId, 'interview_evaluate');
    if (aiEval) return aiEval;
  }

  // Deterministic Local Practice evaluation rubric
  const words = params.answer.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasExampleCue = /(project|built|implemented|for example|situation|result|because|improved|reduced|latency|api|database|star)/i.test(
    params.answer
  );
  const hasTechnicalDepth = /(complexity|time|space|index|schema|async|cache|test|security|modular|oop|sql|react|node|python|java)/i.test(
    params.answer
  );

  const lengthScore = Math.min(92, Math.max(38, Math.round(wordCount * 1.4)));
  const technicalAccuracy = Math.min(95, (hasTechnicalDepth ? 76 : 55) + Math.min(18, Math.floor(wordCount / 8)));
  const relevance = Math.min(94, Math.max(45, lengthScore + (wordCount > 25 ? 8 : -5)));
  const clarity = Math.min(94, wordCount >= 18 && wordCount <= 220 ? 80 : 62);
  const examplesScore = hasExampleCue ? Math.min(92, 74 + Math.min(16, Math.floor(wordCount / 10))) : 52;

  return {
    technicalAccuracy,
    relevance,
    clarity,
    examplesScore,
    feedback:
      wordCount < 25
        ? 'Your answer is concise but needs deeper technical context and a concrete example with measurable outcomes.'
        : hasExampleCue
        ? 'Good structure and relevant example cues. Sharpen the measurable impact and explicit trade-offs for an even stronger response.'
        : 'Clear explanation overall. Add a specific real project example (Situation, Action, Result) to substantiate your claim.',
    improvedAnswer: `For a ${params.targetRole} question like this, frame your response in 3 parts: (1) direct core principle, (2) concrete project example where you applied it (e.g., optimizing query latency or modularizing a service), and (3) verifiable outcome or lesson learned.`,
  };
}

export async function analyzeResumeWithAi(params: {
  userId: string;
  resumeText: string;
  targetRole: string;
  jobDescription?: string;
  useGemini: boolean;
}) {
  const knownSkills = [
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'Python', 'Java', 'C++', 'C',
    'SQL', 'MongoDB', 'PostgreSQL', 'Git', 'Docker', 'AWS', 'REST API', 'Tailwind CSS',
    'Data Structures', 'Algorithms', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks',
    'Machine Learning', 'HTML', 'CSS', 'Vitest', 'Playwright', 'System Design',
  ];

  const lowerText = params.resumeText.toLowerCase();
  const detectedSkills = knownSkills.filter((skill) => lowerText.includes(skill.toLowerCase()));

  const jdTokens = (params.jobDescription || '')
    .split(/[^a-zA-Z0-9+#.]+/)
    .filter((w) => w.length > 2);
  const jdMatchedKnown = knownSkills.filter(
    (s) =>
      (params.jobDescription || '').toLowerCase().includes(s.toLowerCase()) ||
      jdTokens.some((t) => t.toLowerCase() === s.toLowerCase())
  );

  const missingFromJd = jdMatchedKnown.filter(
    (s) => !detectedSkills.some((d) => d.toLowerCase() === s.toLowerCase())
  );
  const baselineRoleKeywords = ['Data Structures', 'SQL', 'Git', 'REST API', 'React', 'Python'];
  const fallbackMissing =
    missingFromJd.length > 0
      ? missingFromJd
      : baselineRoleKeywords.filter((k) => !detectedSkills.includes(k));

  if (params.useGemini && genAI) {
    const prompt = `Analyze this student resume for a ${params.targetRole} role${
      params.jobDescription ? ` against JD: ${params.jobDescription.slice(0, 1500)}` : ''
    }.
Resume excerpt: ${params.resumeText.slice(0, 4000)}
Return JSON: { "extractedSkills": string[], "missingKeywords": string[], "skillGaps": string[], "improvementSuggestions": string[], "generatedSummary": string }.`;

    const aiRes = await callGeminiJson(prompt, resumeAiSchema, params.userId, 'resume_analyze');
    if (aiRes) {
      return { ...aiRes, mode: 'gemini' as const };
    }
  }

  return {
    mode: 'local_practice' as const,
    extractedSkills: detectedSkills.length > 0 ? detectedSkills : ['Problem Solving', 'Academic Coursework'],
    missingKeywords: fallbackMissing.slice(0, 8),
    skillGaps: fallbackMissing.slice(0, 5).map((k) => `Add demonstrable project or coursework evidence for ${k}`),
    improvementSuggestions: [
      'Quantify project outcomes using concrete metrics (e.g., latency reduction, test coverage, user count).',
      'Lead bullet points with strong action verbs (Engineered, Architected, Automated, Optimized).',
      'Include a dedicated Technical Skills section grouped by Languages, Frameworks, Databases, and Tools.',
      'Tailor your summary and top 2 projects directly to the target role keywords.',
    ],
    generatedSummary: `Motivated ${params.targetRole} candidate with hands-on experience in ${
      (detectedSkills.length > 0 ? detectedSkills : ['software development', 'problem solving']).slice(0, 5).join(', ')
    }. Focused on building reliable, well-tested applications and strengthening core computer science fundamentals for high-impact engineering teams.`,
  };
}

export async function generateCareerRoadmapWithAi(params: {
  userId: string;
  targetRole: string;
  currentSkills: string[];
  skillGaps: string[];
  weeklyHours: number;
  useGemini: boolean;
}) {
  if (params.useGemini && genAI) {
    const prompt = `Create a 4-week structured job-readiness roadmap for ${params.targetRole}.
Current skills: ${params.currentSkills.join(', ') || 'Foundational CS'}.
Gaps: ${params.skillGaps.join(', ') || 'DSA, System Design, Mock Interviews'}.
Weekly hours available: ${params.weeklyHours}.
Return JSON: { "summary": string, "milestones": [{ "title": string, "weekNumber": 1..4, "focusArea": string, "tasks": [{ "title": string, "type": "subject"|"assessment"|"coding"|"interview"|"project", "estimatedMinutes": number }] }] }.`;

    const aiRes = await callGeminiJson(prompt, roadmapAiSchema, params.userId, 'roadmap_generate');
    if (aiRes) return { ...aiRes, mode: 'gemini' as const };
  }

  const gapText = params.skillGaps[0] || 'Core Data Structures & Algorithms';
  return {
    mode: 'local_practice' as const,
    summary: `4-week adaptive preparation plan for ${params.targetRole} (${params.weeklyHours} hrs/week), prioritizing ${gapText} alongside timed assessments and mock interviews.`,
    milestones: [
      {
        title: 'Week 1: Core Foundations & Baseline Diagnostics',
        weekNumber: 1,
        focusArea: 'Technical Core & Resume Alignment',
        tasks: [
          { title: 'Complete OOP & Complexity Fundamentals module', type: 'subject' as const, estimatedMinutes: 45 },
          { title: 'Take 10-question Technical Diagnostic Assessment', type: 'assessment' as const, estimatedMinutes: 20 },
          { title: 'Solve 2 Array & Hashing challenges in Coding Arena', type: 'coding' as const, estimatedMinutes: 50 },
          { title: 'Upload resume and resolve missing keyword gaps', type: 'project' as const, estimatedMinutes: 30 },
        ],
      },
      {
        title: 'Week 2: Algorithmic Fluency & Aptitude Speed',
        weekNumber: 2,
        focusArea: 'DSA & Quantitative Reasoning',
        tasks: [
          { title: 'Study Trees, Graphs & DBMS Indexing lessons', type: 'subject' as const, estimatedMinutes: 60 },
          { title: 'Complete timed Quantitative Aptitude drill', type: 'assessment' as const, estimatedMinutes: 25 },
          { title: 'Solve 2 Medium Coding Arena problems', type: 'coding' as const, estimatedMinutes: 60 },
        ],
      },
      {
        title: 'Week 3: Interview Articulation & Company Tracks',
        weekNumber: 3,
        focusArea: 'Mock Interviews & STAR Method',
        tasks: [
          { title: 'Practice STAR behavioral framework lesson', type: 'subject' as const, estimatedMinutes: 30 },
          { title: 'Complete 1 Technical AI Mock Interview', type: 'interview' as const, estimatedMinutes: 30 },
          { title: 'Review target company preparation track', type: 'subject' as const, estimatedMinutes: 40 },
        ],
      },
      {
        title: 'Week 4: Full-Stack Readiness Sprint & Applications',
        weekNumber: 4,
        focusArea: 'Portfolio Polish & Job Applications',
        tasks: [
          { title: 'Build or document measurable metrics on flagship project', type: 'project' as const, estimatedMinutes: 90 },
          { title: 'Complete 1 Role-Specific Mock Interview', type: 'interview' as const, estimatedMinutes: 30 },
          { title: 'Apply to matched fresher/intern roles in Job Portal', type: 'project' as const, estimatedMinutes: 35 },
        ],
      },
    ],
  };
}

export async function generateCareerMentorReply(params: {
  userId: string;
  message: string;
  studentContext: string;
  useGemini: boolean;
}): Promise<{ reply: string; mode: 'gemini' | 'local_practice' }> {
  if (params.useGemini && genAI) {
    const schema = z.object({ reply: z.string().min(10) });
    const prompt = `You are IncuX AI Career Mentor. Help the student strictly with their own preparation data below. Never expose confidential info or speculate about other students.
Student Progress Summary: ${params.studentContext}
Student Question: ${params.message}
Return JSON { "reply": string } with concise, actionable, encouraging guidance.`;
    const res = await callGeminiJson(prompt, schema, params.userId, 'mentor_chat');
    if (res) return { reply: res.reply, mode: 'gemini' };
  }

  return {
    mode: 'local_practice',
    reply: `Based on your current progress (${params.studentContext}), here is a focused strategy for "${params.message.slice(0, 80)}":\n\n1. Prioritize one weak readiness dimension first—completing a 10-question assessment or 2 coding challenges raises your evaluated evidence quickly.\n2. When answering technical or HR questions, pair the core concept with a concrete project example and measurable outcome (STAR method).\n3. Use the Resume Studio JD comparison to align your project bullet points before applying in Job Discovery.`,
  };
}

export async function generateCodingHint(params: {
  userId: string;
  problemTitle: string;
  problemDescription: string;
  language: string;
  currentCode: string;
  useGemini: boolean;
}): Promise<{ hint: string; mode: 'gemini' | 'local_practice' }> {
  if (params.useGemini && genAI) {
    const schema = z.object({ hint: z.string().min(10) });
    const prompt = `Give a helpful, non-spoiler algorithmic hint for "${params.problemTitle}" in ${params.language}.
Problem: ${params.problemDescription.slice(0, 1000)}
Student snippet: ${params.currentCode.slice(0, 1000)}
Return JSON { "hint": string }.`;
    const res = await callGeminiJson(prompt, schema, params.userId, 'coding_hint');
    if (res) return { hint: res.hint, mode: 'gemini' };
  }

  return {
    mode: 'local_practice',
    hint: `Break "${params.problemTitle}" into 3 steps: (1) identify the brute-force O(n²) check first, (2) see what lookup structure (hash map, two pointers, stack, or prefix state) eliminates repeated scanning, and (3) test empty, single-element, and duplicate edge cases in ${params.language}.`,
  };
}
