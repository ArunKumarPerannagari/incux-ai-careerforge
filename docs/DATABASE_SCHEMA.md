# IncuX AI CareerForge — Database Schema Design (MongoDB + Mongoose)

All schemas enable `{ timestamps: true }` (`createdAt`, `updatedAt`) and enforce strict ownership and index strategies.

## Collections (18)

1. **`User`** (`users`)
   - `email` (String, unique, lowercase, indexed)
   - `passwordHash` (String, `select: false`)
   - `role` (Enum: `'student' | 'admin'`, immutable after creation)
   - `fullName` (String, required)
   - `status` (Enum: `'active' | 'suspended' | 'pending'`, default `'active'`)
   - `onboardingCompleted` (Boolean, default `false`)
   - `aiConsentGranted` (Boolean, default `false`)
   - `aiConsentUpdatedAt` (Date)
   - `resetTokenHash` (String, `select: false`), `resetTokenExpiresAt` (Date, `select: false`)
   - `lastLoginAt` (Date)

2. **`StudentProfile`** (`studentprofiles`)
   - `userId` (ObjectId ref `User`, unique, indexed)
   - `college`, `degree`, `specialization`, `graduationYear` (Number)
   - `technicalSkills` ([String]), `preferredLanguages` ([String])
   - `targetRole` (String), `targetCompanies` ([String])
   - `preparationLevel` (Enum: `'beginner' | 'intermediate' | 'advanced'`)
   - `dailyGoalMinutes` (Number, default 45), `weeklyHoursAvailable` (Number, default 10)
   - `streakDays` (Number, default 0), `longestStreakDays` (Number, default 0), `lastActiveDate` (String YYYY-MM-DD)
   - `completedLessonIds` ([ObjectId] ref `Lesson`)

3. **`LearningModule`** (`learningmodules`)
   - `slug` (unique), `title`, `category` (`'technical' | 'aptitude' | 'communication'`), `subject`, `description`, `level` (`'beginner' | 'intermediate' | 'advanced'`), `order` (Number), `estimatedHours` (Number), `isPublished` (Boolean)

4. **`Lesson`** (`lessons`)
   - `moduleId` (ObjectId ref `LearningModule`, indexed)
   - `title`, `slug`, `level`, `order`, `summary`, `contentMarkdown`, `codeExamples` ([{ language, title, code, explanation }]), `practiceQuestions` ([{ prompt, options, correctIndex, explanation }]), `estimatedMinutes`

5. **`Question`** (`questions`)
   - `subject`, `topic`, `category` (`'technical' | 'aptitude' | 'communication'`), `difficulty` (`'beginner' | 'intermediate' | 'advanced'`), `prompt`, `options` ([String]), `correctIndex` (Number), `explanation`, `tags` ([String]), `source` (`'curated' | 'ai_generated'`), `requiresVerification` (Boolean), `createdBy` (ObjectId ref `User`)

6. **`Assessment`** (`assessments`)
   - `userId` (ObjectId ref `User`, indexed), `title`, `subject`, `topic`, `difficulty`, `targetRole`, `timed` (Boolean), `durationSeconds` (Number), `questionCount` (Number), `source` (`'curated' | 'gemini' | 'local_practice'`), `questionIds` ([ObjectId] ref `Question`), `inlineQuestions` ([Embedded validated MCQ snapshot])

7. **`AssessmentAttempt`** (`assessmentattempts`)
   - `assessmentId` (ObjectId ref `Assessment`, indexed), `userId` (ObjectId ref `User`, indexed), `category` (`'technical' | 'aptitude' | 'communication'`), `subject`, `topic`, `difficulty`
   - `answers` ([{ questionIndex, selectedIndex, isCorrect }]), `scorePercent` (Number), `correctCount`, `totalCount`, `timeTakenSeconds`, `autoSubmitted` (Boolean), `topicBreakdown` ([{ topic, correct, total, accuracy }]), `recommendations` ([String]), `completedAt` (Date)

8. **`InterviewSession`** (`interviewsessions`)
   - `userId` (ObjectId ref `User`, indexed), `category` (`'technical' | 'hr' | 'behavioral' | 'role_specific' | 'company_oriented'`), `targetRole`, `targetCompany`, `difficulty`, `consentAccepted` (Boolean), `mode` (`'gemini' | 'local_practice'`)
   - `status` (Enum: `'in_progress' | 'completed'`), `maxQuestions` (Number, default 5)
   - `turns` ([{ questionNumber, question, isFollowUp, answer, inputMode, evaluation: { technicalAccuracy, relevance, clarity, examplesScore, feedback, improvedAnswer }, answeredAt }])

9. **`InterviewReport`** (`interviewreports`)
   - `sessionId` (ObjectId ref `InterviewSession`, unique), `userId` (ObjectId ref `User`, indexed)
   - `overallScore` (Number 0-100), `dimensionAverages` ({ technicalAccuracy, relevance, clarity, examplesScore }), `strengths` ([String]), `areasToImprove` ([String]), `recommendations` ([String]), `summary` (String)

10. **`CodingProblem`** (`codingproblems`)
    - `slug` (unique), `title`, `topic`, `difficulty` (`'easy' | 'medium' | 'hard'`), `description`, `constraints` ([String]), `examples` ([{ input, output, explanation }]), `starterCode` (Map of language -> string), `testCases` ([{ input, expectedOutput, isHidden }]), `hints` ([String]), `solutionExplanation` (String), `supportedLanguages` ([String])

11. **`CodingSubmission`** (`codingsubmissions`)
    - `problemId` (ObjectId ref `CodingProblem`, indexed), `userId` (ObjectId ref `User`, indexed), `language`, `code`, `status` (`'accepted' | 'wrong_answer' | 'runtime_error' | 'compile_error' | 'simulated_pass'`), `executionEngine` (`'judge0' | 'simulated_practice'`), `passedCases`, `totalCases`, `runtimeMs`, `memoryKb`, `stdout`, `stderr`

12. **`Resume`** (`resumes`)
    - `userId` (ObjectId ref `User`, indexed), `fileName`, `mimeType`, `fileSizeBytes`, `extractedText` (String, private to owner), `targetRole`, `jobDescription` (String)
    - `estimatedAtsScore` (Number 0-100), `scoreDisclaimer` (String), `structureAnalysis` ({ hasContact, hasSummary, hasExperience, hasEducation, hasSkills, hasProjects, wordCount, feedback }), `extractedSkills` ([String]), `missingKeywords` ([String]), `skillGaps` ([String]), `improvementSuggestions` ([String]), `generatedSummary` (String)

13. **`CareerRoadmap`** (`careerroadmaps`)
    - `userId` (ObjectId ref `User`, indexed), `targetRole`, `weeklyHours`, `generationMode` (`'gemini' | 'local_practice'`), `summary`
    - `milestones` ([{ title, weekNumber, focusArea, status: 'pending' | 'in_progress' | 'completed', tasks: [{ id, title, type: 'subject' | 'assessment' | 'coding' | 'interview' | 'project', estimatedMinutes, completed }] }])

14. **`Job`** (`jobs`)
    - `title`, `company`, `location`, `workMode` (`'remote' | 'hybrid' | 'onsite'`), `employmentType` (`'internship' | 'full_time'`), `experienceLevel` (`'fresher' | 'junior' | 'mid'`), `description`, `requiredSkills` ([String]), `salaryRange`, `applyUrl`, `sourceType` (`'admin_verified' | 'external_search'`), `isActive` (Boolean), `postedBy` (ObjectId ref `User`)

15. **`JobApplication`** (`jobapplications`)
    - `jobId` (ObjectId ref `Job`, indexed), `userId` (ObjectId ref `User`, indexed) — compound unique index `{ jobId: 1, userId: 1 }`
    - `status` (`'saved' | 'applied' | 'interview_scheduled' | 'selected' | 'rejected'`), `notes`, `appliedAt`

16. **`ReadinessScore`** (`readinessscores`)
    - `userId` (ObjectId ref `User`, indexed), `overallScore` (Number or null when zero components available), `evaluatedWeightPercent` (Number)
    - `components`: `{ technical, coding, aptitude, mockInterview, communication, resume }` — each `{ score: Number | null, weight: Number, status: 'available' | 'not_assessed', evidenceCount: Number }`
    - `recommendations` ([String]), `calculatedAt` (Date)

17. **`Notification`** (`notifications`)
    - `userId` (ObjectId ref `User`, indexed), `title`, `message`, `type` (`'info' | 'achievement' | 'reminder' | 'system'`), `read` (Boolean, default false), `link` (String)

18. **`AuditLog`** (`auditlogs`)
    - `actorId` (ObjectId ref `User`, indexed), `actorRole` (`'student' | 'admin' | 'system'`), `action` (String, indexed), `resourceType` (String), `resourceId` (String), `metadata` (Mixed, scrubbed of secrets/PII hashes), `ipAddress` (String)
