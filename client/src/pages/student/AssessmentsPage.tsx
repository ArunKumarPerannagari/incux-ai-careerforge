import React, { useEffect, useState, useRef } from 'react';
import { ClipboardCheck, Clock, AlertTriangle, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Select, Input, ProgressBar } from '../../components/ui/Primitives';

interface GeneratedAssessment {
  id: string;
  title: string;
  category: string;
  subject: string;
  topic: string;
  difficulty: string;
  timed: boolean;
  durationSeconds: number;
  source: string;
  requiresVerification: boolean;
  questions: Array<{ index: number; prompt: string; options: string[]; topic: string }>;
}

interface ReviewQuestion {
  index: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number;
  isCorrect: boolean;
  explanation: string;
  topic: string;
}

interface AttemptHistoryItem {
  _id: string;
  assessmentId: string;
  subject: string;
  topic: string;
  difficulty: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  timeTakenSeconds: number;
  completedAt: string;
  recommendations: string[];
  topicBreakdown?: Array<{ topic: string; correct: number; total: number; accuracy: number }>;
}

export function AssessmentsPage() {
  const { toast } = useToast();
  const [category, setCategory] = useState<'technical' | 'aptitude' | 'communication'>('technical');
  const [subject, setSubject] = useState('DSA');
  const [topic, setTopic] = useState('Arrays & Hashing');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [questionCount, setQuestionCount] = useState('5');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [timed, setTimed] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [activeAssessment, setActiveAssessment] = useState<GeneratedAssessment | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [reviewResult, setReviewResult] = useState<{
    attempt: AttemptHistoryItem;
    reviewQuestions: ReviewQuestion[];
  } | null>(null);
  const [history, setHistory] = useState<AttemptHistoryItem[]>([]);

  const startTimeRef = useRef<number>(Date.now());
  const autoSubmittedRef = useRef(false);

  const loadHistory = async () => {
    try {
      const res = await apiRequest<{ attempts: AttemptHistoryItem[] }>('/assessments/history');
      setHistory(res.attempts);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load assessment history', 'error');
    }
  };

  const openAttemptReview = async (assessmentId: string) => {
    try {
      const res = await apiRequest<{ attempt: AttemptHistoryItem; reviewQuestions?: ReviewQuestion[] }>(
        `/assessments/${assessmentId}`
      );
      if (res.attempt && res.reviewQuestions) {
        setReviewResult({ attempt: res.attempt, reviewQuestions: res.reviewQuestions });
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load assessment review', 'error');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (!activeAssessment || !activeAssessment.timed || reviewResult) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmit(true);
      }
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, secondsLeft, reviewResult]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setReviewResult(null);
    autoSubmittedRef.current = false;
    try {
      const res = await apiRequest<{ assessment: GeneratedAssessment }>('/assessments/generate', {
        method: 'POST',
        body: JSON.stringify({
          category,
          subject,
          topic,
          difficulty,
          questionCount: Number(questionCount),
          targetRole,
          timed,
        }),
      });
      setActiveAssessment(res.assessment);
      setCurrentIdx(0);
      setAnswers({});
      setSecondsLeft(res.assessment.durationSeconds);
      startTimeRef.current = Date.now();
      toast('Assessment ready!', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not generate assessment', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (autoSubmitted = false) => {
    if (!activeAssessment || submitting) return;
    setSubmitting(true);
    try {
      const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const formattedAnswers = activeAssessment.questions.map((q) => ({
        questionIndex: q.index,
        selectedIndex: answers[q.index] ?? -1,
      }));
      const res = await apiRequest<{ attempt: AttemptHistoryItem; reviewQuestions: ReviewQuestion[] }>(
        `/assessments/${activeAssessment.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            answers: formattedAnswers,
            timeTakenSeconds: elapsed,
            autoSubmitted,
          }),
        }
      );
      setReviewResult(res);
      setActiveAssessment(null);
      loadHistory();
      toast(
        autoSubmitted ? 'Time expired — assessment auto-submitted.' : `Assessment graded: ${res.attempt.scorePercent}%`,
        'info'
      );
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Submission error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fmtTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo">
          <Sparkles className="h-3 w-3" /> Gemini + Curated Practice Engine
        </Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI-Powered Assessment Center
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Generate tailored timed or untimed assessments with server-side evaluation and topic-level recommendations.
        </p>
      </div>

      {/* Active Assessment Runner */}
      {activeAssessment && (
        <Card className="space-y-5 border-indigo-500/35 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-bold">{activeAssessment.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant={activeAssessment.source === 'gemini' ? 'violet' : 'indigo'}>
                  {activeAssessment.source === 'gemini' ? 'Gemini Generated' : 'Local Practice Mode'}
                </Badge>
                <span className="flex items-center gap-1 text-[11px] text-amber-500">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  AI-generated practice material may require independent verification.
                </span>
              </div>
            </div>

            {activeAssessment.timed && (
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 font-mono text-sm font-bold dark:bg-slate-900">
                <Clock className={`h-4 w-4 ${secondsLeft < 60 ? 'text-rose-500' : 'text-indigo-500'}`} />
                {fmtTime(secondsLeft)}
              </div>
            )}
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-2">
            {activeAssessment.questions.map((q, idx) => (
              <button
                key={q.index}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                  currentIdx === idx
                    ? 'bg-indigo-600 text-white'
                    : answers[q.index] !== undefined
                    ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40'
                    : 'border border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          {(() => {
            const q = activeAssessment.questions[currentIdx];
            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Question {currentIdx + 1} of {activeAssessment.questions.length}</span>
                  <span>Topic: {q.topic}</span>
                </div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">{q.prompt}</p>
                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.index] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers({ ...answers, [q.index]: optIdx })}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                            : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                        }`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current text-xs font-bold">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => i - 1)}
            >
              Previous
            </Button>
            <div className="flex gap-2">
              {currentIdx < activeAssessment.questions.length - 1 ? (
                <Button size="sm" onClick={() => setCurrentIdx((i) => i + 1)}>
                  Next Question
                </Button>
              ) : (
                <Button size="sm" loading={submitting} onClick={() => handleSubmit(false)}>
                  Submit Assessment
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Results Review */}
      {reviewResult && (
        <Card className="space-y-5 border-emerald-500/30 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge variant="success">Assessment Graded</Badge>
              <h2 className="mt-2 font-display text-2xl font-bold">
                Score: {reviewResult.attempt.scorePercent}% ({reviewResult.attempt.correctCount}/
                {reviewResult.attempt.totalCount})
              </h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => setReviewResult(null)}>
              Start New Assessment
            </Button>
          </div>
          <ProgressBar value={reviewResult.attempt.scorePercent} />
          {reviewResult.attempt.topicBreakdown && reviewResult.attempt.topicBreakdown.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {reviewResult.attempt.topicBreakdown.map((tb) => (
                <Badge key={tb.topic} variant={tb.accuracy >= 70 ? 'success' : 'warning'}>
                  {tb.topic}: {tb.correct}/{tb.total} ({tb.accuracy}%)
                </Badge>
              ))}
            </div>
          )}
          <div className="rounded-xl bg-indigo-500/10 p-4 text-xs text-indigo-300">
            <strong>Recommendations:</strong> {reviewResult.attempt.recommendations.join(' ')}
          </div>
          <div className="space-y-3">
            {reviewResult.reviewQuestions.map((rq) => (
              <div key={rq.index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{rq.index + 1}. {rq.prompt}</p>
                  {rq.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                  )}
                </div>
                <p className="mt-2 text-xs text-emerald-500">
                  Correct Answer: {rq.options[rq.correctIndex]}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{rq.explanation}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Generator & History */}
      {!activeAssessment && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-display text-base font-bold">Configure Practice Assessment</h2>
            <form onSubmit={handleGenerate} className="mt-4 space-y-4">
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'technical' | 'aptitude' | 'communication')}
              >
                <option value="technical">Technical Preparation</option>
                <option value="aptitude">Aptitude Preparation</option>
                <option value="communication">Communication & Behavioral</option>
              </Select>
              <Input label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
              <Input label="Specific Topic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
                <Select label="Questions" value={questionCount} onChange={(e) => setQuestionCount(e.target.value)}>
                  <option value="5">5 Questions</option>
                  <option value="10">10 Questions</option>
                  <option value="15">15 Questions</option>
                </Select>
              </div>
              <Input label="Target Job Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={timed}
                  onChange={(e) => setTimed(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Enable countdown timer & automatic submission
              </label>
              <Button type="submit" className="w-full" loading={generating}>
                <ClipboardCheck className="h-4 w-4" /> Generate & Start Assessment
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7">
            <h2 className="font-display text-base font-bold">Assessment History</h2>
            <div className="mt-4 space-y-3">
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No completed assessments yet.</p>
              ) : (
                history.map((att) => (
                  <div
                    key={att._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {att.subject} — {att.topic}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {att.difficulty} · {att.correctCount}/{att.totalCount} correct · {att.timeTakenSeconds}s
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={att.scorePercent >= 75 ? 'success' : att.scorePercent >= 50 ? 'warning' : 'danger'}>
                        {att.scorePercent}%
                      </Badge>
                      <Button size="sm" variant="outline" onClick={() => openAttemptReview(att.assessmentId)}>
                        Review
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
