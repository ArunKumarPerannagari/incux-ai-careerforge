import React, { useEffect, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker.js?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker.js?worker';
import { Play, Send, Lightbulb, CheckCircle2, Code2, Shield } from 'lucide-react';

(self as unknown as { MonacoEnvironment?: { getWorker: (_: unknown, label: string) => Worker } }).MonacoEnvironment = {
  getWorker(_: unknown, label: string) {
    if (label === 'typescript' || label === 'javascript') {
      return new tsWorker();
    }
    if (label === 'json') {
      return new jsonWorker();
    }
    return new editorWorker();
  },
};

loader.config({ monaco });
import { apiRequest, ApiError } from '../../lib/api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Select } from '../../components/ui/Primitives';

interface ProblemListItem {
  _id: string;
  slug: string;
  title: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  solved: boolean;
}

interface ProblemDetail extends ProblemListItem {
  description: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  starterCode: Record<string, string>;
  solutionExplanation: string;
  supportedLanguages: string[];
}

interface ExecutionResult {
  executionEngine: 'judge0' | 'simulated_practice';
  status: string;
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  memoryKb: number;
  stderr: string;
  notice: string;
  results: Array<{
    caseIndex: number;
    passed: boolean;
    input: string;
    expectedOutput: string;
    actualOutput: string;
  }>;
}

interface SubmissionHistory {
  _id: string;
  language: string;
  status: string;
  executionEngine: string;
  passedCases: number;
  totalCases: number;
  runtimeMs?: number;
  createdAt: string;
}

export function CodingArenaPage() {
  const { theme } = useTheme();
  const { toast } = useToast();

  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [activeProblem, setActiveProblem] = useState<ProblemDetail | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionHistory[]>([]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execution, setExecution] = useState<ExecutionResult | null>(null);
  const [engineMode, setEngineMode] = useState<'judge0' | 'simulated_practice'>('simulated_practice');
  const [hintText, setHintText] = useState('');
  const [hintMode, setHintMode] = useState<'gemini' | 'local_practice' | null>(null);
  const [showSolution, setShowSolution] = useState(false);

  const loadProblems = async () => {
    try {
      const res = await apiRequest<{ problems: ProblemListItem[] }>('/coding/problems');
      setProblems(res.problems);
      if (res.problems.length > 0 && !activeProblem) {
        openProblem(res.problems[0].slug);
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load coding problems', 'error');
    }
  };

  useEffect(() => {
    loadProblems();
    apiRequest<{ codeExecutionMode: 'judge0' | 'simulated_practice' }>('/health')
      .then((h) => setEngineMode(h.codeExecutionMode))
      .catch(() => {});
  }, []);

  const openProblem = async (slug: string) => {
    try {
      const res = await apiRequest<{ problem: ProblemDetail; submissions: SubmissionHistory[] }>(
        `/coding/problems/${slug}`
      );
      setActiveProblem(res.problem);
      setSubmissions(res.submissions);
      setCode(res.problem.starterCode[language] || '// Write solution');
      setExecution(null);
      setHintText('');
      setHintMode(null);
      setShowSolution(false);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load coding problem', 'error');
    }
  };

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    if (activeProblem) {
      setCode(activeProblem.starterCode[newLang] || '');
    }
  };

  const handleRun = async () => {
    if (!activeProblem) return;
    setRunning(true);
    try {
      const res = await apiRequest<{ execution: ExecutionResult }>(
        `/coding/problems/${activeProblem.slug}/run`,
        {
          method: 'POST',
          body: JSON.stringify({ language, code }),
        }
      );
      setExecution(res.execution);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Run failed', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeProblem) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ execution: ExecutionResult; submission: SubmissionHistory }>(
        `/coding/problems/${activeProblem.slug}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ language, code }),
        }
      );
      setExecution(res.execution);
      toast(
        res.execution.passedCases === res.execution.totalCases
          ? 'All test cases passed!'
          : `${res.execution.passedCases}/${res.execution.totalCases} test cases passed`,
        res.execution.passedCases === res.execution.totalCases ? 'success' : 'info'
      );
      openProblem(activeProblem.slug);
      loadProblems();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Submit failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHint = async () => {
    if (!activeProblem) return;
    try {
      const res = await apiRequest<{ hint: string; mode: 'gemini' | 'local_practice' }>(
        `/coding/problems/${activeProblem.slug}/hint`,
        {
          method: 'POST',
          body: JSON.stringify({ language, code }),
        }
      );
      setHintText(res.hint);
      setHintMode(res.mode);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to generate hint', 'error');
    }
  };

  const monacoLang = language === 'cpp' || language === 'c' ? 'cpp' : language;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="indigo">
              <Code2 className="h-3 w-3" /> Isolated Sandbox Workspace
            </Badge>
            <Badge variant={engineMode === 'judge0' ? 'success' : 'neutral'}>
              {engineMode === 'judge0' ? 'Live Judge0 Container' : 'Simulated Practice Runner (Static Check)'}
            </Badge>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold">Coding Arena</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {problems.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => openProblem(p.slug)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeProblem?.slug === p.slug
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
              }`}
            >
              {p.solved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
              {p.title}
            </button>
          ))}
        </div>
      </div>

      {activeProblem && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Panel: Problem Statement */}
          <Card className="space-y-4 lg:col-span-5 lg:max-h-[78vh] lg:overflow-y-auto">
            <div className="flex items-center justify-between">
              <Badge variant="violet">{activeProblem.topic}</Badge>
              <Badge
                variant={
                  activeProblem.difficulty === 'easy'
                    ? 'success'
                    : activeProblem.difficulty === 'medium'
                    ? 'warning'
                    : 'danger'
                }
                className="capitalize"
              >
                {activeProblem.difficulty}
              </Badge>
            </div>
            <h2 className="font-display text-xl font-bold">{activeProblem.title}</h2>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {activeProblem.description}
            </p>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Examples</h3>
              {activeProblem.examples.map((ex, i) => (
                <div key={i} className="rounded-xl bg-slate-100 p-3 font-mono text-xs dark:bg-slate-900">
                  <div><strong>Input:</strong> {ex.input}</div>
                  <div><strong>Output:</strong> {ex.output}</div>
                  <div className="mt-1 font-sans text-slate-500">{ex.explanation}</div>
                </div>
              ))}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Constraints</h3>
              <ul className="mt-1.5 space-y-1 font-mono text-xs text-slate-600 dark:text-slate-400">
                {activeProblem.constraints.map((c, i) => <li key={i}>• {c}</li>)}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={handleHint}>
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" /> AI Hint
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowSolution((s) => !s)}
              >
                {showSolution ? 'Hide Solution Approach' : 'Solution Explanation'}
              </Button>
            </div>

            {hintText && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
                <div className="mb-1 flex items-center justify-between">
                  <strong>AI Hint</strong>
                  {hintMode && (
                    <span className="text-[10px] uppercase opacity-75">
                      {hintMode === 'gemini' ? 'Gemini AI' : 'Local Practice Mode'}
                    </span>
                  )}
                </div>
                {hintText}
              </div>
            )}

            {showSolution && (
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-300">
                <strong>Optimal Approach:</strong> {activeProblem.solutionExplanation}
              </div>
            )}

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent Submissions</h3>
              <div className="mt-2 space-y-1.5">
                {submissions.length === 0 ? (
                  <p className="text-xs text-slate-500">No submissions yet.</p>
                ) : (
                  submissions.slice(0, 5).map((sub) => (
                    <div key={sub._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-900">
                      <span className="font-mono uppercase">{sub.language}</span>
                      <span>{sub.passedCases}/{sub.totalCases} cases</span>
                      <Badge variant={sub.passedCases === sub.totalCases ? 'success' : 'warning'}>
                        {sub.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>

          {/* Right Panel: Monaco Editor + Output */}
          <div className="space-y-4 lg:col-span-7">
            <Card className="p-0 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <Select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="w-40 py-1.5 text-xs"
                >
                  <option value="python">Python 3</option>
                  <option value="javascript">JavaScript</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                  <option value="c">C</option>
                </Select>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" loading={running} onClick={handleRun}>
                    <Play className="h-3.5 w-3.5" /> Run Tests
                  </Button>
                  <Button size="sm" loading={submitting} onClick={handleSubmit}>
                    <Send className="h-3.5 w-3.5" /> Submit
                  </Button>
                </div>
              </div>
              <div className="h-[360px]">
                <Editor
                  height="100%"
                  language={monacoLang}
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                  <Shield className="h-4 w-4 text-indigo-500" /> Execution Output
                </span>
                {execution && (
                  <Badge variant={execution.executionEngine === 'judge0' ? 'success' : 'indigo'}>
                    {execution.executionEngine === 'judge0' ? 'Isolated Judge0' : 'Simulated Practice Runner'}
                  </Badge>
                )}
              </div>

              {execution ? (
                <div className="space-y-2.5 text-xs">
                  <p className="text-slate-500 dark:text-slate-400">{execution.notice}</p>
                  <div className="flex flex-wrap gap-4 font-mono">
                    <span>Passed: {execution.passedCases}/{execution.totalCases}</span>
                    <span>Runtime: {execution.runtimeMs} ms</span>
                    <span>Memory: {execution.memoryKb} KB</span>
                  </div>
                  {execution.stderr && (
                    <pre className="rounded-lg bg-rose-500/10 p-2.5 text-rose-400 whitespace-pre-wrap">
                      {execution.stderr}
                    </pre>
                  )}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {execution.results.map((r) => (
                      <div
                        key={r.caseIndex}
                        className={`rounded-lg border p-2.5 font-mono ${
                          r.passed
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="font-bold">Case #{r.caseIndex}: {r.passed ? 'PASS' : 'FAIL'}</div>
                        <div className="mt-1 truncate">Expected: {r.expectedOutput}</div>
                        <div className="truncate">Actual: {r.actualOutput}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Click <strong>Run Tests</strong> to validate visible cases or <strong>Submit</strong> to evaluate all cases and update your Coding Readiness score.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
