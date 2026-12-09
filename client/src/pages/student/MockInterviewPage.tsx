import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Send, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Select, Input, Textarea, ProgressBar } from '../../components/ui/Primitives';

interface TurnEvaluation {
  technicalAccuracy: number;
  relevance: number;
  clarity: number;
  examplesScore: number;
  feedback: string;
  improvedAnswer: string;
}

interface InterviewTurn {
  questionNumber: number;
  question: string;
  isFollowUp: boolean;
  answer?: string;
  evaluation?: TurnEvaluation;
}

interface InterviewSessionItem {
  _id: string;
  category: string;
  targetRole: string;
  targetCompany?: string;
  difficulty: string;
  mode: string;
  status: 'in_progress' | 'completed';
  maxQuestions: number;
  turns: InterviewTurn[];
  createdAt: string;
  report?: InterviewReportItem | null;
}

interface InterviewReportItem {
  overallScore: number;
  dimensionAverages: {
    technicalAccuracy: number;
    relevance: number;
    clarity: number;
    examplesScore: number;
  };
  strengths: string[];
  areasToImprove: string[];
  recommendations: string[];
  summary: string;
}

export function MockInterviewPage() {
  const { toast } = useToast();
  const [category, setCategory] = useState('technical');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [targetCompany, setTargetCompany] = useState('');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [maxQuestions, setMaxQuestions] = useState('4');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [session, setSession] = useState<InterviewSessionItem | null>(null);
  const [report, setReport] = useState<InterviewReportItem | null>(null);
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [history, setHistory] = useState<InterviewSessionItem[]>([]);

  const loadHistory = async () => {
    try {
      const res = await apiRequest<{ sessions: InterviewSessionItem[] }>('/interviews/history');
      setHistory(res.sessions);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load interview history', 'error');
    }
  };

  const openSession = async (id: string) => {
    try {
      const res = await apiRequest<{ session: InterviewSessionItem; report: InterviewReportItem | null }>(
        `/interviews/${id}`
      );
      setSession(res.session);
      setReport(res.report);
      setAnswer('');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load interview session', 'error');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentAccepted) {
      toast('Please accept the AI data-handling disclosure first.', 'error');
      return;
    }
    setStarting(true);
    setReport(null);
    try {
      const res = await apiRequest<{ session: InterviewSessionItem }>('/interviews/start', {
        method: 'POST',
        body: JSON.stringify({
          category,
          targetRole,
          targetCompany: targetCompany || undefined,
          difficulty,
          consentAccepted: true,
          maxQuestions: Number(maxQuestions),
        }),
      });
      setSession(res.session);
      setAnswer('');
      toast('Mock interview started', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to start interview', 'error');
    } finally {
      setStarting(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast('Voice input is not supported in this browser; please type your response.', 'info');
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);
    setUsedVoice(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || answer.trim().length < 5) {
      toast('Please provide a substantive answer before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ session: InterviewSessionItem; report: InterviewReportItem | null }>(
        `/interviews/${session._id}/answer`,
        {
          method: 'POST',
          body: JSON.stringify({ answer, inputMode: usedVoice ? 'voice' : 'text' }),
        }
      );
      setSession(res.session);
      setAnswer('');
      setUsedVoice(false);
      if (res.report) {
        setReport(res.report);
        loadHistory();
        toast('Interview completed! Full report generated.', 'success');
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not submit answer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingTurn = session?.turns[session.turns.length - 1];

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet">
          <Sparkles className="h-3 w-3" /> Adaptive AI Interviewer
        </Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Mock Interview Platform
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Practice technical, HR, behavioral, and company-oriented interviews with dynamic follow-ups and structured scoring.
        </p>
      </div>

      {!session && !report && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <h2 className="font-display text-base font-bold">Configure Interview Session</h2>
            <form onSubmit={handleStart} className="mt-4 space-y-4">
              <Select label="Interview Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="technical">Technical Interview</option>
                <option value="hr">HR Interview</option>
                <option value="behavioral">Behavioral (STAR) Interview</option>
                <option value="role_specific">Role-Specific Interview</option>
                <option value="company_oriented">Company-Oriented Practice</option>
              </Select>
              <Input label="Target Role" required value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              <Input
                label="Target Company (Optional)"
                placeholder="e.g. TCS, Infosys, Deloitte"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
                <Select label="Questions" value={maxQuestions} onChange={(e) => setMaxQuestions(e.target.value)}>
                  <option value="3">3 Questions</option>
                  <option value="4">4 Questions</option>
                  <option value="5">5 Questions</option>
                  <option value="6">6 Questions</option>
                </Select>
              </div>

              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 font-semibold text-indigo-500">
                  <ShieldCheck className="h-4 w-4" /> Data Handling & Ethical AI Notice
                </div>
                <p className="mt-1 leading-relaxed">
                  Your text/transcribed responses may be processed by Google Gemini (when enabled) to generate follow-ups and improvement feedback. Completed records are visible to authorized placement administrators. No facial expression or protected-attribute profiling is ever performed.
                </p>
                <label className="mt-2.5 flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  I understand and consent to AI mock interview processing.
                </label>
              </div>

              <Button type="submit" className="w-full" loading={starting}>
                Start Mock Interview
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-6">
            <h2 className="font-display text-base font-bold">Past Mock Interview Sessions</h2>
            <div className="mt-4 space-y-3">
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No completed mock interviews yet.</p>
              ) : (
                history.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold capitalize">
                        {s.category.replace('_', ' ')} — {s.targetRole}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.turns.length} questions · {s.mode === 'gemini' ? 'Gemini AI' : 'Local Practice'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.report ? (
                        <Badge variant="success">{s.report.overallScore}%</Badge>
                      ) : (
                        <Badge variant="neutral">{s.status.replace('_', ' ')}</Badge>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openSession(s._id)}>
                        {s.status === 'in_progress' ? 'Resume' : 'Review'}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Active Session */}
      {session && session.status === 'in_progress' && pendingTurn && (
        <div className="space-y-4">
          <Card className="border-indigo-500/30 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo">
                  Question {pendingTurn.questionNumber} of {session.maxQuestions}
                </Badge>
                {pendingTurn.isFollowUp && <Badge variant="violet">Follow-Up Question</Badge>}
                <Badge variant="neutral">
                  {session.mode === 'gemini' ? 'Gemini AI' : 'Local Practice Mode'}
                </Badge>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSession(null);
                  setReport(null);
                  loadHistory();
                }}
              >
                Back to History
              </Button>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {pendingTurn.question}
            </h2>

            <form onSubmit={handleSubmitAnswer} className="space-y-3">
              <Textarea
                rows={5}
                label="Your Response"
                placeholder="Structure your answer clearly (principles, project example, measurable outcome)..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleVoiceInput}>
                  {listening ? <MicOff className="h-4 w-4 text-rose-500" /> : <Mic className="h-4 w-4" />}
                  {listening ? 'Listening...' : 'Optional Voice Input'}
                </Button>
                <Button type="submit" loading={submitting}>
                  <Send className="h-4 w-4" /> Submit Response
                </Button>
              </div>
            </form>
          </Card>

          {/* Show feedback for previously answered turns */}
          {session.turns
            .filter((t) => t.answer && t.evaluation)
            .map((t) => (
              <Card key={t.questionNumber} className="space-y-2 bg-slate-50/70 dark:bg-slate-900/60">
                <p className="text-xs font-bold text-indigo-500">Q{t.questionNumber}: {t.question}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Feedback:</strong> {t.evaluation?.feedback}
                </p>
                <p className="text-xs text-emerald-500">
                  <strong>Suggested Improved Framing:</strong> {t.evaluation?.improvedAnswer}
                </p>
              </Card>
            ))}
        </div>
      )}

      {/* Final Interview Report */}
      {report && (
        <Card className="space-y-5 border-emerald-500/30 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge variant="success">
                <CheckCircle2 className="h-3.5 w-3.5" /> Interview Report Ready
              </Badge>
              <h2 className="mt-2 font-display text-2xl font-bold">
                Overall Practice Score: {report.overallScore}%
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{report.summary}</p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setSession(null);
                setReport(null);
              }}
            >
              Start Another Interview
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: 'Technical Accuracy', val: report.dimensionAverages.technicalAccuracy },
              { label: 'Relevance', val: report.dimensionAverages.relevance },
              { label: 'Clarity', val: report.dimensionAverages.clarity },
              { label: 'Examples (STAR)', val: report.dimensionAverages.examplesScore },
            ].map((dim) => (
              <div key={dim.label} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-500">{dim.label}</p>
                <p className="mt-1 font-display text-xl font-bold">{dim.val}%</p>
                <ProgressBar value={dim.val} className="mt-2" />
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-emerald-500/10 p-4">
              <h3 className="text-xs font-bold uppercase text-emerald-500">Strengths</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                {report.strengths.map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-amber-500/10 p-4">
              <h3 className="text-xs font-bold uppercase text-amber-500">Areas Requiring Improvement</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                {report.areasToImprove.map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
          </div>

          {session && (
            <div className="space-y-3 pt-2">
              <h3 className="font-display text-sm font-bold">Question-Wise Evaluation & Improved Answers</h3>
              {session.turns.map((t) => (
                <div key={t.questionNumber} className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800 space-y-1.5">
                  <p className="font-semibold text-slate-900 dark:text-white">Q{t.questionNumber}: {t.question}</p>
                  <p className="text-slate-600 dark:text-slate-400"><strong>Your Answer:</strong> {t.answer}</p>
                  <p className="text-indigo-400"><strong>Coach Feedback:</strong> {t.evaluation?.feedback}</p>
                  <p className="text-emerald-500"><strong>Suggested Answer:</strong> {t.evaluation?.improvedAnswer}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
