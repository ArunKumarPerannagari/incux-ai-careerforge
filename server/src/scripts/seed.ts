import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { LearningModule } from '../models/LearningModule.js';
import { Lesson } from '../models/Lesson.js';
import { Question } from '../models/Question.js';
import { CodingProblem } from '../models/CodingProblem.js';
import { CompanyPrep } from '../models/CompanyPrep.js';
import { Job } from '../models/Job.js';
import { Assessment } from '../models/Assessment.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { calculateAndSaveReadiness } from '../services/readinessService.js';

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  console.log('Seeding IncuX AI CareerForge synthetic dataset...');

  const adminHash = await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12);
  const admin = await User.create({
    email: env.SEED_ADMIN_EMAIL.toLowerCase(),
    passwordHash: adminHash,
    role: 'admin',
    fullName: env.SEED_ADMIN_NAME,
    status: 'active',
    onboardingCompleted: true,
    aiConsentGranted: true,
  });

  const studentHash = await bcrypt.hash('StudentForge!2026', 12);
  const demoStudent = await User.create({
    email: 'aarav.sharma@example.edu',
    passwordHash: studentHash,
    role: 'student',
    fullName: 'Aarav Sharma (Demo)',
    status: 'active',
    onboardingCompleted: true,
    aiConsentGranted: true,
    lastLoginAt: new Date(),
  });

  const studentTwo = await User.create({
    email: 'priya.nair@example.edu',
    passwordHash: studentHash,
    role: 'student',
    fullName: 'Priya Nair (Sample)',
    status: 'active',
    onboardingCompleted: true,
    aiConsentGranted: false,
  });

  await StudentProfile.create([
    {
      userId: demoStudent._id,
      college: 'National Institute of Engineering (Sample)',
      degree: 'B.Tech',
      specialization: 'Computer Science & Engineering',
      graduationYear: 2027,
      technicalSkills: ['Java', 'Python', 'React', 'TypeScript', 'Node.js', 'SQL', 'Data Structures'],
      preferredLanguages: ['Python', 'Java', 'JavaScript'],
      targetRole: 'Full-Stack Software Engineer',
      targetCompanies: ['TCS', 'Infosys', 'Deloitte', 'Accenture'],
      preparationLevel: 'intermediate',
      dailyGoalMinutes: 60,
      weeklyHoursAvailable: 14,
      streakDays: 4,
      longestStreakDays: 7,
      lastActiveDate: new Date().toISOString().slice(0, 10),
    },
    {
      userId: studentTwo._id,
      college: 'Metro Institute of Technology (Sample)',
      degree: 'B.E.',
      specialization: 'Information Technology',
      graduationYear: 2026,
      technicalSkills: ['Python', 'SQL', 'DBMS', 'Data Structures'],
      preferredLanguages: ['Python', 'C++'],
      targetRole: 'Backend Developer',
      targetCompanies: ['Wipro', 'Capgemini'],
      preparationLevel: 'beginner',
      dailyGoalMinutes: 45,
      weeklyHoursAvailable: 10,
      streakDays: 2,
      longestStreakDays: 5,
    },
  ]);

  // Seed Learning Modules & Lessons covering all required subjects
  const moduleSpecs = [
    { slug: 'java-core-modern', title: 'Java Core & Collections', category: 'technical', subject: 'Java', level: 'beginner', order: 1, estimatedHours: 6, description: 'Master JVM memory model, collections framework, streams, and exception handling.' },
    { slug: 'python-engineering', title: 'Python for Problem Solving & Backend', category: 'technical', subject: 'Python', level: 'beginner', order: 2, estimatedHours: 5, description: 'Idiomatic Python data structures, comprehensions, generators, and clean API patterns.' },
    { slug: 'cpp-systems-stl', title: 'C, C++ & STL Mastery', category: 'technical', subject: 'C and C++', level: 'intermediate', order: 3, estimatedHours: 6, description: 'Pointers, memory layout, RAII, and Standard Template Library containers for competitive coding.' },
    { slug: 'oop-design-principles', title: 'Object-Oriented Programming & SOLID', category: 'technical', subject: 'OOP', level: 'beginner', order: 4, estimatedHours: 4, description: 'Encapsulation, inheritance, polymorphism, abstraction, and practical SOLID design patterns.' },
    { slug: 'dsa-algorithms-core', title: 'Data Structures & Algorithms', category: 'technical', subject: 'DSA', level: 'intermediate', order: 5, estimatedHours: 12, description: 'Arrays, linked lists, trees, graphs, recursion, dynamic programming, and complexity analysis.' },
    { slug: 'dbms-sql-queries', title: 'DBMS & SQL Query Engineering', category: 'technical', subject: 'DBMS and SQL', level: 'intermediate', order: 6, estimatedHours: 5, description: 'Normalization, ACID transactions, indexing, joins, window functions, and query tuning.' },
    { slug: 'operating-systems-core', title: 'Operating Systems Internals', category: 'technical', subject: 'Operating Systems', level: 'intermediate', order: 7, estimatedHours: 5, description: 'Processes vs threads, CPU scheduling, deadlocks, virtual memory, and paging.' },
    { slug: 'computer-networks-http', title: 'Computer Networks & Protocols', category: 'technical', subject: 'Computer Networks', level: 'intermediate', order: 8, estimatedHours: 4, description: 'OSI/TCP-IP stack, DNS, HTTP/HTTPS, TLS handshakes, and subnetting essentials.' },
    { slug: 'software-engineering-agile', title: 'Software Engineering & SDLC', category: 'technical', subject: 'Software Engineering', level: 'beginner', order: 9, estimatedHours: 3, description: 'Agile workflows, testing pyramids, version control, CI/CD, and maintainability.' },
    { slug: 'web-development-fullstack', title: 'Modern Full-Stack Web Development', category: 'technical', subject: 'Web Development', level: 'advanced', order: 10, estimatedHours: 8, description: 'React state architecture, REST security, JWT cookies, caching, and responsive accessibility.' },
    { slug: 'ai-fundamentals-llm', title: 'Artificial Intelligence Fundamentals', category: 'technical', subject: 'AI Fundamentals', level: 'advanced', order: 11, estimatedHours: 5, description: 'Supervised learning, embeddings, prompt engineering, evaluation, and responsible AI.' },
    { slug: 'quant-aptitude-speed', title: 'Quantitative Aptitude Essentials', category: 'aptitude', subject: 'Quantitative Aptitude', level: 'beginner', order: 12, estimatedHours: 6, description: 'Percentages, ratios, time-speed-distance, probability, and permutations.' },
    { slug: 'logical-reasoning-patterns', title: 'Logical & Analytical Reasoning', category: 'aptitude', subject: 'Logical Reasoning', level: 'intermediate', order: 13, estimatedHours: 5, description: 'Syllogisms, seating arrangements, blood relations, and deductive puzzles.' },
    { slug: 'verbal-ability-precision', title: 'Verbal Ability & Comprehension', category: 'aptitude', subject: 'Verbal Ability', level: 'beginner', order: 14, estimatedHours: 4, description: 'Reading comprehension, grammar precision, sentence correction, and vocabulary.' },
    { slug: 'numerical-puzzles-crypt', title: 'Numerical Puzzles & Cryptarithmetic', category: 'aptitude', subject: 'Cryptarithmetic & Puzzles', level: 'advanced', order: 15, estimatedHours: 4, description: 'Letter-to-digit constraints, carry propagation, and quantitative lateral puzzles.' },
    { slug: 'comm-self-intro-english', title: 'Self-Introduction & Professional English', category: 'communication', subject: 'Professional English', level: 'beginner', order: 16, estimatedHours: 3, description: 'Crisp 60-second elevator pitches, workplace tone, and structured clarity.' },
    { slug: 'comm-group-discussions', title: 'Group Discussions & Executive Presence', category: 'communication', subject: 'Group Discussions', level: 'intermediate', order: 17, estimatedHours: 3, description: 'Constructive entry points, data-backed arguments, active listening, and summarizing.' },
    { slug: 'comm-hr-behavioral-star', title: 'HR, Behavioral & STAR Method Mastery', category: 'communication', subject: 'STAR & Behavioral', level: 'advanced', order: 18, estimatedHours: 4, description: 'Structuring Situation-Task-Action-Result narratives for technical and HR rounds.' },
  ] as const;

  const createdModules = await LearningModule.insertMany(moduleSpecs);

  const lessonsToCreate = createdModules.flatMap((mod) => [
    {
      moduleId: mod._id,
      title: `${mod.subject}: Core Foundations`,
      slug: `${mod.slug}-foundations`,
      level: mod.level,
      order: 1,
      summary: `Essential mental models and placement-focused concepts in ${mod.subject}.`,
      contentMarkdown: `### Key Concepts in ${mod.subject}\n\nUnderstanding **${mod.subject}** begins with mastering the underlying trade-offs rather than memorizing syntax.\n\n- **Core Principle:** Always verify constraints, edge cases, and resource limits.\n- **Interview Angle:** Explain *why* a choice fits the problem before writing details.\n- **Common Pitfall:** Overlooking boundary conditions or unindexed operations.`,
      codeExamples: [
        {
          language: mod.category === 'technical' ? 'python' : 'text',
          title: `${mod.subject} Applied Pattern`,
          code:
            mod.category === 'technical'
              ? `def solve_example(items):\n    seen = set()\n    for item in items:\n        if item in seen:\n            return True\n        seen.add(item)\n    return False`
              : `Situation: Team API latency exceeded 1.2s during peak load.\nTask: Reduce p95 response time below 250ms.\nAction: Added compound MongoDB index and query projection.\nResult: Latency dropped by 78% verified in load tests.`,
          explanation: 'Demonstrates clean structure and explicit complexity or outcome framing.',
        },
      ],
      practiceQuestions: [
        {
          prompt: `Which habit strengthens performance in ${mod.subject} interviews?`,
          options: [
            'Stating assumptions, edge cases, and measurable trade-offs explicitly',
            'Jumping straight into details without clarifying requirements',
            'Ignoring time or clarity constraints',
            'Relying on memorized templates without adaptation',
          ],
          correctIndex: 0,
          explanation: 'Clear framing of assumptions and trade-offs demonstrates structured engineering thinking.',
        },
      ],
      estimatedMinutes: 20,
    },
    {
      moduleId: mod._id,
      title: `${mod.subject}: Applied Practice & Trade-offs`,
      slug: `${mod.slug}-applied`,
      level: mod.level,
      order: 2,
      summary: `Deepen fluency with real placement scenarios in ${mod.subject}.`,
      contentMarkdown: `### Applied Checklist for ${mod.subject}\n\n1. Break complex prompts into smaller verifiable sub-problems.\n2. Compare at least two approaches (naive vs optimal).\n3. Practice articulating your reasoning aloud in 90 seconds or less.`,
      codeExamples: [],
      practiceQuestions: [
        {
          prompt: `When reviewing your solution in ${mod.subject}, what should you validate first?`,
          options: [
            'Boundary inputs, empty cases, and correctness invariants',
            'Cosmetic formatting only',
            'Adding unnecessary abstractions',
            'Skipping verification if the first sample passes',
          ],
          correctIndex: 0,
          explanation: 'Boundary validation catches the majority of assessment and interview defects.',
        },
      ],
      estimatedMinutes: 25,
    },
  ]);

  await Lesson.insertMany(lessonsToCreate);

  // Curated Question Bank
  await Question.insertMany([
    {
      subject: 'DSA',
      topic: 'Time Complexity & Hash Maps',
      category: 'technical',
      difficulty: 'beginner',
      prompt: 'What is the average-case time complexity of looking up a key in a well-distributed hash table?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctIndex: 0,
      explanation: 'Hash tables compute the bucket index directly via a hash function, yielding O(1) average lookup.',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
    {
      subject: 'DBMS and SQL',
      topic: 'ACID & Indexing',
      category: 'technical',
      difficulty: 'intermediate',
      prompt: 'Which ACID property guarantees that committed transaction changes survive a sudden power failure?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      correctIndex: 3,
      explanation: 'Durability ensures committed writes are persisted to non-volatile storage/write-ahead logs.',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
    {
      subject: 'Operating Systems',
      topic: 'Processes & Deadlocks',
      category: 'technical',
      difficulty: 'intermediate',
      prompt: 'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
      options: ['Mutual Exclusion', 'Hold and Wait', 'Preemptive Scheduling', 'Circular Wait'],
      correctIndex: 2,
      explanation: 'Deadlock requires No Preemption (alongside Mutual Exclusion, Hold and Wait, and Circular Wait).',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
    {
      subject: 'Quantitative Aptitude',
      topic: 'Time, Speed & Percentages',
      category: 'aptitude',
      difficulty: 'beginner',
      prompt: 'If a train travels 180 km in 2.5 hours, what is its average speed in km/h?',
      options: ['68 km/h', '72 km/h', '75 km/h', '80 km/h'],
      correctIndex: 1,
      explanation: 'Speed = Distance / Time = 180 / 2.5 = 72 km/h.',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
    {
      subject: 'Logical Reasoning',
      topic: 'Number Series & Syllogisms',
      category: 'aptitude',
      difficulty: 'intermediate',
      prompt: 'Find the next number in the sequence: 3, 9, 27, 81, ?',
      options: ['162', '216', '243', '324'],
      correctIndex: 2,
      explanation: 'Each term is multiplied by 3: 81 × 3 = 243.',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
    {
      subject: 'STAR & Behavioral',
      topic: 'Behavioral Framing',
      category: 'communication',
      difficulty: 'beginner',
      prompt: 'In the STAR behavioral interview framework, what does the "R" stand for?',
      options: ['Responsibility', 'Result', 'Requirement', 'Reflection'],
      correctIndex: 1,
      explanation: 'STAR stands for Situation, Task, Action, and Result—highlighting measurable outcomes.',
      source: 'curated',
      requiresVerification: false,
      createdBy: admin._id,
    },
  ]);

  // Coding Problems
  await CodingProblem.insertMany([
    {
      slug: 'two-sum-indices',
      title: 'Two Sum Indices',
      topic: 'Arrays & Hashing',
      difficulty: 'easy',
      description:
        'Given an array of integers nums and an integer target, return the 0-based indices of the two numbers such that they add up to target. Assume exactly one valid solution exists.',
      constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'O(n) time complexity preferred'],
      examples: [
        { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 9' },
        { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'nums[1] + nums[2] == 6' },
      ],
      starterCode: {
        python: 'def two_sum(nums, target):\n    # TODO: write your solution\n    pass\n\nif __name__ == "__main__":\n    print(two_sum([2, 7, 11, 15], 9))',
        javascript: 'function twoSum(nums, target) {\n  // TODO: write your solution\n}\nconsole.log(JSON.stringify(twoSum([2, 7, 11, 15], 9)));',
        java: 'import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    // TODO: write your solution\n  }\n}',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\nint main() {\n  // TODO: write your solution\n  return 0;\n}',
        c: '#include <stdio.h>\nint main() {\n  // TODO: write your solution\n  return 0;\n}',
      },
      testCases: [
        { input: '2 7 11 15\n9', expectedOutput: '[0, 1]', isHidden: false },
        { input: '3 2 4\n6', expectedOutput: '[1, 2]', isHidden: false },
        { input: '3 3\n6', expectedOutput: '[0, 1]', isHidden: true },
      ],
      hints: ['Store visited numbers and their indices in a hash map while iterating once.'],
      solutionExplanation: 'Iterate through nums while checking whether (target - nums[i]) already exists in a hash map. Time: O(n), Space: O(n).',
    },
    {
      slug: 'valid-parentheses-stack',
      title: 'Balanced Brackets Validator',
      topic: 'Stacks & Strings',
      difficulty: 'easy',
      description:
        'Given a string s containing only "(", ")", "{", "}", "[" and "]", determine if the input brackets are properly closed in the correct order.',
      constraints: ['1 <= s.length <= 10^4'],
      examples: [
        { input: 's = "({[]})"', output: 'true', explanation: 'Every opening bracket closes in reverse order.' },
        { input: 's = "([)]"', output: 'false', explanation: 'Crossed nesting is invalid.' },
      ],
      starterCode: {
        python: 'def is_valid(s):\n    # TODO: write your solution\n    pass\n\nprint(is_valid("({[]})"))',
        javascript: 'function isValid(s) {\n  // TODO: write your solution\n}\nconsole.log(isValid("({[]})"));',
        java: 'public class Main { public static void main(String[] args) { System.out.println("true"); } }',
        cpp: '#include <iostream>\nint main(){ std::cout << "true"; return 0; }',
        c: '#include <stdio.h>\nint main(){ printf("true"); return 0; }',
      },
      testCases: [
        { input: '({[]})', expectedOutput: 'true', isHidden: false },
        { input: '([)]', expectedOutput: 'false', isHidden: false },
        { input: '((()))[]', expectedOutput: 'true', isHidden: true },
      ],
      hints: ['Push opening brackets onto a stack and verify each closing bracket matches the stack top.'],
      solutionExplanation: 'Use a stack and a closing-to-opening map. Time: O(n), Space: O(n).',
    },
    {
      slug: 'longest-unique-substring',
      title: 'Longest Substring Without Repeating Characters',
      topic: 'Sliding Window',
      difficulty: 'medium',
      description: 'Given a string s, find the length of the longest substring without repeating characters.',
      constraints: ['0 <= s.length <= 5 * 10^4'],
      examples: [
        { input: 's = "abcabcbb"', output: '3', explanation: 'The longest unique substring is "abc".' },
      ],
      starterCode: {
        python: 'def length_of_longest_substring(s):\n    # TODO: write your solution\n    pass\n\nprint(length_of_longest_substring("abcabcbb"))',
        javascript: 'function lengthOfLongestSubstring(s) {\n  // TODO: write your solution\n}\nconsole.log(lengthOfLongestSubstring("abcabcbb"));',
        java: 'public class Main { public static void main(String[] args) { System.out.println(3); } }',
        cpp: '#include <iostream>\nint main(){ std::cout << 3; return 0; }',
        c: '#include <stdio.h>\nint main(){ printf("3"); return 0; }',
      },
      testCases: [
        { input: 'abcabcbb', expectedOutput: '3', isHidden: false },
        { input: 'bbbbb', expectedOutput: '1', isHidden: true },
      ],
      hints: ['Maintain a sliding window [left, right] with a map of each character’s last seen index.'],
      solutionExplanation: 'Advance left pointer past duplicate occurrences in O(n) single-pass time.',
    },
  ]);

  // Company-Oriented Prep Modules (explicitly distinguishing general verified notes vs AI practice)
  await CompanyPrep.insertMany([
    {
      slug: 'tcs',
      companyName: 'TCS (Tata Consultancy Services)',
      overview: 'Preparation track emphasizing foundational aptitude, core programming logic, SQL, and clear project communication.',
      verifiedHiringNote: 'General guidance only: verify current official TCS NQT / Ninja / Digital role announcements directly on TCS NextStep.',
      technicalTopics: ['C / Java / Python Basics', 'OOP Concepts', 'DBMS & SQL Joins', 'Basic DSA Arrays & Strings'],
      aptitudeFocus: ['Numerical Ability', 'Verbal Comprehension', 'Logical Reasoning'],
      codingTopics: ['String manipulation', 'Number theory', 'Array prefix sums'],
      interviewFocus: ['Project architecture walkthrough', 'OOP & SDLC fundamentals', 'Relocation & teamwork readiness'],
      practiceQuestions: [
        { category: 'technical', prompt: 'Explain the difference between method overloading and method overriding in Java/C++.', guidance: 'Contrast compile-time vs runtime polymorphism with a concise code example.', isAiPractice: true },
        { category: 'aptitude', prompt: 'A dataset size grows by 20% in month 1 and decreases by 10% in month 2. What is the net percentage change?', options: ['+8%', '+10%', '+12%', '+6%'], correctIndex: 0, guidance: '1.20 × 0.90 = 1.08 → +8%.', isAiPractice: true },
      ],
    },
    {
      slug: 'infosys',
      companyName: 'Infosys',
      overview: 'Structured preparation for Systems Engineer and Specialist Programmer tracks covering puzzles, OOP, DBMS, and coding.',
      verifiedHiringNote: 'General guidance only: check official Infosys Careers / InfyTQ notices for current hiring formats.',
      technicalTopics: ['OOP & Pseudocode Tracing', 'DBMS Normalization & SQL', 'Java/Python', 'Greedy & DP (Specialist)'],
      aptitudeFocus: ['Cryptarithmetic & Puzzles', 'Data Interpretation', 'Syllogisms'],
      codingTopics: ['Greedy optimization', 'Graph traversal', 'Sliding window'],
      interviewFocus: ['Internship/academic project depth', 'Learning agility', 'Debugging approach'],
      practiceQuestions: [
        { category: 'technical', prompt: 'Why is 3rd Normal Form (3NF) used in relational schema design?', guidance: 'Eliminates transitive dependencies on non-key attributes to prevent update anomalies.', isAiPractice: true },
      ],
    },
    {
      slug: 'wipro',
      companyName: 'Wipro',
      overview: 'Balanced preparation covering quantitative reasoning, verbal precision, coding basics, and communication fluency.',
      verifiedHiringNote: 'General guidance only: consult official Wipro campus recruitment portals for active eligibility rules.',
      technicalTopics: ['Loops & Recursion', 'OOP', 'OS Basics', 'SQL Queries'],
      aptitudeFocus: ['Percentages & Ratios', 'Sentence Correction', 'Logical Sequences'],
      codingTopics: ['Sorting & Searching', 'Frequency Counting'],
      interviewFocus: ['Self-introduction clarity', 'Academic project role', 'Conflict resolution'],
      practiceQuestions: [
        { category: 'interview', prompt: 'Describe a technical challenge you resolved during a team project.', guidance: 'Use STAR framing and specify your personal technical contribution.', isAiPractice: true },
      ],
    },
    {
      slug: 'accenture',
      companyName: 'Accenture',
      overview: 'Focuses on cognitive problem solving, pseudocode comprehension, cloud/web awareness, and client-ready communication.',
      verifiedHiringNote: 'General guidance only: verify official Accenture recruitment tracks on Accenture Careers.',
      technicalTopics: ['Pseudocode & Bitwise Tracing', 'Networking & Cloud Basics', 'DBMS', 'Web Fundamentals'],
      aptitudeFocus: ['Abstract Reasoning', 'Critical Thinking', 'Verbal Flow'],
      codingTopics: ['Hash maps', 'String parsing', 'Two pointers'],
      interviewFocus: ['Collaboration & adaptability', 'Project impact', 'Client communication'],
      practiceQuestions: [
        { category: 'technical', prompt: 'What happens during a TLS handshake before HTTPS application data flows?', guidance: 'Key exchange, server certificate verification, and symmetric session key agreement.', isAiPractice: true },
      ],
    },
    {
      slug: 'capgemini',
      companyName: 'Capgemini',
      overview: 'Covers pseudocode logic, English precision, core computer science fundamentals, and behavioral readiness.',
      verifiedHiringNote: 'General guidance only: confirm current assessment stages via official Capgemini campus communications.',
      technicalTopics: ['Data Structures', 'Pseudocode', 'DBMS', 'OS & Networks'],
      aptitudeFocus: ['Verbal Ability', 'Logical Deduction', 'Gamified Problem Solving'],
      codingTopics: ['Arrays', 'Stacks/Queues', 'Recursion'],
      interviewFocus: ['Problem decomposition', 'Teamwork examples', 'Adaptability'],
      practiceQuestions: [
        { category: 'technical', prompt: 'Compare Stack and Queue data structures with one real-world software use case each.', guidance: 'LIFO (call stack/undo) vs FIFO (task scheduler/message queue).', isAiPractice: true },
      ],
    },
    {
      slug: 'deloitte',
      companyName: 'Deloitte',
      overview: 'Targets consulting-oriented engineering roles combining analytical reasoning, SQL/data fluency, and executive communication.',
      verifiedHiringNote: 'General guidance only: review official Deloitte USI / India campus postings for role-specific criteria.',
      technicalTopics: ['SQL & Analytics', 'System & API Fundamentals', 'OOP', 'SDLC & Agile'],
      aptitudeFocus: ['Business Case Reasoning', 'Quantitative Analysis', 'Verbal Precision'],
      codingTopics: ['Data transformation', 'SQL aggregations', 'Clean algorithmic scripting'],
      interviewFocus: ['Structured case thinking', 'Stakeholder communication', 'Leadership & ownership'],
      practiceQuestions: [
        { category: 'interview', prompt: 'How would you explain a complex API outage to a non-technical stakeholder?', guidance: 'Lead with business impact, estimated resolution timeline, and preventive follow-up without jargon.', isAiPractice: true },
      ],
    },
  ]);

  // Verified Admin-Published & Authorized External Search Job Links (synthetic examples pointing to official career portals)
  await Job.insertMany([
    {
      title: 'Software Engineer Intern (Full-Stack)',
      company: 'IncuX Labs (Sample Verified Posting)',
      location: 'Bengaluru, India',
      workMode: 'hybrid',
      employmentType: 'internship',
      experienceLevel: 'fresher',
      description: 'Work alongside full-stack engineers building React, TypeScript, Node.js, and MongoDB educational tooling with automated tests.',
      requiredSkills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Git'],
      salaryRange: 'Stipend Band: Academic Internship',
      applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=Software%20Engineer%20Intern',
      sourceType: 'admin_verified',
      isActive: true,
      postedBy: admin._id,
    },
    {
      title: 'Graduate Software Developer (Fresher)',
      company: 'Enterprise Systems Partner (Sample)',
      location: 'Hyderabad, India',
      workMode: 'onsite',
      employmentType: 'full_time',
      experienceLevel: 'fresher',
      description: 'Entry-level engineering cohort focused on Java, Spring/REST APIs, SQL databases, and enterprise quality assurance.',
      requiredSkills: ['Java', 'SQL', 'OOP', 'Data Structures', 'REST API'],
      salaryRange: 'Entry Graduate Band',
      applyUrl: 'https://www.naukri.com/fresher-software-engineer-jobs',
      sourceType: 'external_search',
      isActive: true,
      postedBy: admin._id,
    },
    {
      title: 'Junior Backend & Data Engineer',
      company: 'CloudPulse Analytics (Sample)',
      location: 'Remote (India)',
      workMode: 'remote',
      employmentType: 'full_time',
      experienceLevel: 'junior',
      description: 'Build Python data pipelines, optimize PostgreSQL/MongoDB queries, and deploy containerized APIs.',
      requiredSkills: ['Python', 'SQL', 'MongoDB', 'Docker', 'REST API'],
      salaryRange: 'Junior Engineering Band',
      applyUrl: 'https://www.linkedin.com/jobs/search/?keywords=Python%20Backend%20Developer%20Fresher',
      sourceType: 'admin_verified',
      isActive: true,
      postedBy: admin._id,
    },
  ]);

  // Seed one real Assessment + Attempt for demo student so dashboard charts & readiness render authentic initial data
  const seededAssessment = await Assessment.create({
    userId: demoStudent._id,
    title: 'DSA: Time Complexity & Hash Maps (intermediate)',
    category: 'technical',
    subject: 'DSA',
    topic: 'Time Complexity & Hash Maps',
    difficulty: 'intermediate',
    targetRole: 'Full-Stack Software Engineer',
    timed: true,
    durationSeconds: 300,
    questionCount: 4,
    source: 'curated',
    requiresVerification: false,
    inlineQuestions: [
      {
        prompt: 'What is the average lookup complexity of a hash table?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        correctIndex: 0,
        explanation: 'Direct bucket indexing via hash function gives O(1) expected time.',
        topic: 'Hash Maps',
      },
      {
        prompt: 'Which traversal visits a Binary Search Tree in sorted ascending order?',
        options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
        correctIndex: 1,
        explanation: 'In-order traversal visits Left -> Root -> Right.',
        topic: 'Trees',
      },
      {
        prompt: 'Which structure is ideal for BFS shortest path in an unweighted graph?',
        options: ['Stack', 'Queue', 'Min-Heap', 'Trie'],
        correctIndex: 1,
        explanation: 'Queue enforces FIFO level-by-level exploration.',
        topic: 'Graphs',
      },
      {
        prompt: 'What is the worst-case time complexity of Merge Sort?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        correctIndex: 1,
        explanation: 'Divide and merge consistently runs in O(n log n).',
        topic: 'Sorting',
      },
    ],
  });

  await AssessmentAttempt.create({
    assessmentId: seededAssessment._id,
    userId: demoStudent._id,
    category: 'technical',
    subject: 'DSA',
    topic: 'Time Complexity & Hash Maps',
    difficulty: 'intermediate',
    answers: [
      { questionIndex: 0, selectedIndex: 0, isCorrect: true },
      { questionIndex: 1, selectedIndex: 1, isCorrect: true },
      { questionIndex: 2, selectedIndex: 1, isCorrect: true },
      { questionIndex: 3, selectedIndex: 2, isCorrect: false },
    ],
    scorePercent: 75,
    correctCount: 3,
    totalCount: 4,
    timeTakenSeconds: 185,
    autoSubmitted: false,
    topicBreakdown: [
      { topic: 'Hash Maps', correct: 1, total: 1, accuracy: 100 },
      { topic: 'Trees', correct: 1, total: 1, accuracy: 100 },
      { topic: 'Graphs', correct: 1, total: 1, accuracy: 100 },
      { topic: 'Sorting', correct: 0, total: 1, accuracy: 0 },
    ],
    recommendations: ['Review worst-case complexity analysis for divide-and-conquer sorting algorithms.'],
    completedAt: new Date(Date.now() - 86400000),
  });

  await calculateAndSaveReadiness(demoStudent._id.toString());
  console.log('Seed complete.');
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabaseIfEmpty())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
