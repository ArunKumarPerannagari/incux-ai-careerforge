import React, { useEffect, useState } from 'react';
import { FileText, Upload, Trash2, CheckCircle2, AlertTriangle, Sparkles, Copy, Wand2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Input, Textarea, ProgressBar } from '../../components/ui/Primitives';

interface ResumeAnalysisItem {
  _id?: string;
  id?: string;
  fileName: string;
  targetRole: string;
  estimatedAtsScore: number;
  scoreDisclaimer: string;
  structureAnalysis: {
    hasContact: boolean;
    hasSummary: boolean;
    hasExperience: boolean;
    hasEducation: boolean;
    hasSkills: boolean;
    hasProjects: boolean;
    wordCount: number;
    feedback: string[];
  };
  extractedSkills: string[];
  missingKeywords: string[];
  skillGaps: string[];
  improvementSuggestions: string[];
  generatedSummary: string;
  analysisMode: string;
  createdAt: string;
}

export function ResumeStudioPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [studioTab, setStudioTab] = useState<'analyze' | 'summary'>('analyze');
  const [file, setFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState(profile?.targetRole || 'Software Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [aiConsent, setAiConsent] = useState(Boolean(user?.aiConsentGranted));
  const [uploading, setUploading] = useState(false);

  const [summarySkills, setSummarySkills] = useState((profile?.technicalSkills || ['Python', 'SQL', 'React']).join(', '));
  const [summaryHighlights, setSummaryHighlights] = useState('');
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [standaloneSummary, setStandaloneSummary] = useState<{ text: string; mode: string } | null>(null);

  const [active, setActive] = useState<ResumeAnalysisItem | null>(null);
  const [history, setHistory] = useState<ResumeAnalysisItem[]>([]);

  const loadHistory = async () => {
    try {
      const res = await apiRequest<{ resumes: ResumeAnalysisItem[] }>('/resumes/history');
      setHistory(res.resumes);
      if (!active && res.resumes.length > 0) setActive(res.resumes[0]);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load resume history', 'error');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast('Please choose a PDF or DOCX resume file.', 'error');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('targetRole', targetRole);
      if (jobDescription.trim()) formData.append('jobDescription', jobDescription);
      formData.append('aiConsent', String(aiConsent));

      const res = await apiRequest<{ resume: ResumeAnalysisItem }>('/resumes/analyze', {
        method: 'POST',
        body: formData,
      });
      setActive(res.resume);
      setFile(null);
      await loadHistory();
      toast('Resume analyzed successfully', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Resume analysis failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summaryHighlights.trim().length < 10) {
      toast('Please provide at least 10 characters of project or experience highlights.', 'error');
      return;
    }
    setGeneratingSummary(true);
    try {
      const skills = summarySkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      const res = await apiRequest<{ generatedSummary: string; mode: string }>('/resumes/summary', {
        method: 'POST',
        body: JSON.stringify({
          targetRole,
          skills,
          highlights: summaryHighlights,
        }),
      });
      setStandaloneSummary({ text: res.generatedSummary, mode: res.mode });
      toast('Professional summary drafted', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to generate summary', 'error');
    } finally {
      setGeneratingSummary(false);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard', 'success');
    } catch {
      toast('Unable to copy automatically', 'info');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/resumes/${id}`, { method: 'DELETE' });
      toast('Resume removed from private history', 'info');
      if ((active?._id || active?.id) === id) setActive(null);
      loadHistory();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to delete resume', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo">
          <Sparkles className="h-3 w-3" /> Private Document Diagnostics
        </Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Resume Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Upload PDF or DOCX resumes privately for structural checks, JD keyword matching, skill gap insights, and summary drafting.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStudioTab('analyze')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            studioTab === 'analyze'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
          }`}
        >
          Resume Analyzer & JD Match
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('summary')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            studioTab === 'summary'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
          }`}
        >
          Professional Summary Generator
        </button>
      </div>

      {studioTab === 'summary' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-6">
            <h2 className="font-display text-base font-bold">Draft Tailored Professional Summary</h2>
            <form onSubmit={handleGenerateSummary} className="space-y-4">
              <Input label="Target Role" required value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              <Input
                label="Key Skills (comma-separated)"
                value={summarySkills}
                onChange={(e) => setSummarySkills(e.target.value)}
                placeholder="e.g. TypeScript, React, Node.js, MongoDB"
              />
              <Textarea
                label="Project & Experience Highlights"
                required
                rows={5}
                placeholder="Describe 2-3 measurable achievements, internships, or capstone projects..."
                value={summaryHighlights}
                onChange={(e) => setSummaryHighlights(e.target.value)}
              />
              <Button type="submit" className="w-full" loading={generatingSummary}>
                <Wand2 className="h-4 w-4" /> Generate Professional Summary
              </Button>
            </form>
          </Card>

          <Card className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Generated Summary</h2>
              {standaloneSummary && (
                <Badge variant={standaloneSummary.mode === 'gemini' ? 'violet' : 'indigo'}>
                  {standaloneSummary.mode === 'gemini' ? 'Gemini AI' : 'Local Practice Mode'}
                </Badge>
              )}
            </div>
            {standaloneSummary ? (
              <div className="space-y-3">
                <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {standaloneSummary.text}
                </p>
                <Button variant="outline" size="sm" onClick={() => copyText(standaloneSummary.text)}>
                  <Copy className="h-3.5 w-3.5" /> Copy Summary
                </Button>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your target role, skills, and measurable highlights on the left to generate a concise, recruiter-ready summary.
              </p>
            )}
          </Card>
        </div>
      ) : (
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-base font-bold">Upload & Compare</h2>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Resume File (PDF or DOCX, max 5MB)
              </label>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-900/60">
                <Upload className="h-6 w-6 text-indigo-500" />
                <span className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  {file ? file.name : 'Click to select PDF or DOCX resume'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <Input label="Target Role" required value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
            <Textarea
              label="Job Description Comparison (Optional)"
              rows={4}
              placeholder="Paste a job description to compare required skills and missing keywords..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => setAiConsent(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Allow AI-assisted skill gap & summary suggestions (stored privately to your account)
            </label>
            <Button type="submit" className="w-full" loading={uploading}>
              <FileText className="h-4 w-4" /> Analyze Resume
            </Button>
          </form>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Private Resume History</h3>
            <div className="mt-3 space-y-2">
              {history.length === 0 ? (
                <p className="text-xs text-slate-500">No resumes uploaded yet.</p>
              ) : (
                history.map((r) => {
                  const rid = r._id || r.id || '';
                  return (
                    <div
                      key={rid}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                    >
                      <button type="button" onClick={() => setActive(r)} className="min-w-0 flex-1 text-left">
                        <p className="truncate font-semibold">{r.fileName}</p>
                        <p className="text-[11px] text-slate-500">
                          {r.targetRole} · Est. {r.estimatedAtsScore}%
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rid)}
                        aria-label="Delete resume"
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </Card>

        <Card className="space-y-5 lg:col-span-7">
          {active ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-bold">{active.fileName}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Target Role: {active.targetRole}</span>
                    <span>· {active.structureAnalysis.wordCount} words</span>
                    <Badge variant={active.analysisMode === 'gemini' ? 'violet' : 'indigo'}>
                      {active.analysisMode === 'gemini' ? 'Gemini AI' : 'Local Practice Mode'}
                    </Badge>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-extrabold text-indigo-500">
                    {active.estimatedAtsScore}%
                  </p>
                  <p className="text-[11px] text-slate-500">Estimated Compatibility</p>
                </div>
              </div>

              <ProgressBar value={active.estimatedAtsScore} />

              <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-500">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{active.scoreDisclaimer}</span>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Structure Check</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
                  {[
                    ['Contact Info', active.structureAnalysis.hasContact],
                    ['Summary', active.structureAnalysis.hasSummary],
                    ['Experience', active.structureAnalysis.hasExperience],
                    ['Education', active.structureAnalysis.hasEducation],
                    ['Skills Section', active.structureAnalysis.hasSkills],
                    ['Projects', active.structureAnalysis.hasProjects],
                  ].map(([label, ok]) => (
                    <div
                      key={String(label)}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 dark:border-slate-800"
                    >
                      <CheckCircle2 className={`h-4 w-4 ${ok ? 'text-emerald-500' : 'text-slate-400'}`} />
                      <span>{String(label)}</span>
                    </div>
                  ))}
                </div>
                {active.structureAnalysis.feedback?.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {active.structureAnalysis.feedback.map((f, idx) => (
                      <li key={idx}>• {f}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-500">Extracted Skills</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.extractedSkills.map((s) => (
                      <Badge key={s} variant="success">{s}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500">Missing Keywords</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.missingKeywords.map((k) => (
                      <Badge key={k} variant="danger">{k}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              {active.skillGaps?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500">Skill Gaps</h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {active.skillGaps.map((gap, i) => (
                      <li key={i}>• {gap}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-500">
                    Generated Professional Summary
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => copyText(active.generatedSummary)}>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                </div>
                <p className="mt-2 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {active.generatedSummary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Actionable Improvements
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {active.improvementSuggestions.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <FileText className="h-10 w-10 text-indigo-500/50" />
              <h3 className="mt-3 font-display text-base font-bold">Upload a Resume to Begin</h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Your uploaded files are parsed securely in memory and diagnostics are saved privately to your account.
              </p>
            </div>
          )}
        </Card>
      </div>
      )}
    </div>
  );
}
