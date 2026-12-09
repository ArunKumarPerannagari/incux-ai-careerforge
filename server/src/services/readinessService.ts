import mongoose from 'mongoose';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { CodingSubmission } from '../models/CodingSubmission.js';
import { InterviewReport } from '../models/InterviewReport.js';
import { Resume } from '../models/Resume.js';
import { ReadinessScore, IComponentScore, IReadinessScore } from '../models/ReadinessScore.js';

export const READINESS_WEIGHTS = {
  technical: 25,
  coding: 20,
  aptitude: 15,
  mockInterview: 20,
  communication: 10,
  resume: 10,
} as const;

function buildComponent(
  scores: number[],
  weight: number
): IComponentScore {
  if (scores.length === 0) {
    return {
      score: null,
      weight,
      status: 'not_assessed',
      evidenceCount: 0,
    };
  }
  const avg = Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length);
  return {
    score: Math.max(0, Math.min(100, avg)),
    weight,
    status: 'available',
    evidenceCount: scores.length,
  };
}

/**
 * Deterministic readiness calculator.
 * Missing components stay null (`not_assessed`) and are excluded from the denominator
 * so unassessed areas are never falsely reported as a 0 score.
 */
export async function calculateAndSaveReadiness(userId: string): Promise<IReadinessScore> {
  const objectId = new mongoose.Types.ObjectId(userId);

  const [attempts, codingSubs, interviewReports, latestResume] = await Promise.all([
    AssessmentAttempt.find({ userId: objectId }).sort({ completedAt: -1 }).limit(30).lean(),
    CodingSubmission.find({ userId: objectId }).sort({ createdAt: -1 }).limit(30).lean(),
    InterviewReport.find({ userId: objectId }).sort({ createdAt: -1 }).limit(15).lean(),
    Resume.findOne({ userId: objectId }).sort({ createdAt: -1 }).lean(),
  ]);

  const technicalScores = attempts.filter((a) => a.category === 'technical').map((a) => a.scorePercent);
  const aptitudeScores = attempts.filter((a) => a.category === 'aptitude').map((a) => a.scorePercent);
  const communicationScores = attempts.filter((a) => a.category === 'communication').map((a) => a.scorePercent);

  // Coding performance: best score per distinct problem
  const problemBestMap = new Map<string, number>();
  for (const sub of codingSubs) {
    const passPct = sub.totalCases > 0 ? Math.round((sub.passedCases / sub.totalCases) * 100) : 0;
    const key = sub.problemId.toString();
    const prev = problemBestMap.get(key) ?? -1;
    if (passPct > prev) problemBestMap.set(key, passPct);
  }
  const codingScores = Array.from(problemBestMap.values());

  const interviewScores = interviewReports.map((r) => r.overallScore);
  const resumeScores = latestResume ? [latestResume.estimatedAtsScore] : [];

  const components = {
    technical: buildComponent(technicalScores, READINESS_WEIGHTS.technical),
    coding: buildComponent(codingScores, READINESS_WEIGHTS.coding),
    aptitude: buildComponent(aptitudeScores, READINESS_WEIGHTS.aptitude),
    mockInterview: buildComponent(interviewScores, READINESS_WEIGHTS.mockInterview),
    communication: buildComponent(communicationScores, READINESS_WEIGHTS.communication),
    resume: buildComponent(resumeScores, READINESS_WEIGHTS.resume),
  };

  let weightedSum = 0;
  let evaluatedWeightPercent = 0;
  const recommendations: string[] = [];

  for (const [key, comp] of Object.entries(components)) {
    if (comp.status === 'available' && comp.score !== null) {
      weightedSum += comp.score * comp.weight;
      evaluatedWeightPercent += comp.weight;
      if (comp.score < 70) {
        recommendations.push(`Strengthen ${key.replace(/([A-Z])/g, ' $1').toLowerCase()} (current average ${comp.score}%).`);
      }
    } else {
      recommendations.push(`Complete at least one ${key.replace(/([A-Z])/g, ' $1').toLowerCase()} activity to unlock this readiness signal.`);
    }
  }

  const overallScore =
    evaluatedWeightPercent > 0 ? Math.round(weightedSum / evaluatedWeightPercent) : null;

  return ReadinessScore.create({
    userId: objectId,
    overallScore,
    evaluatedWeightPercent,
    components,
    recommendations: recommendations.slice(0, 4),
    calculatedAt: new Date(),
  });
}
