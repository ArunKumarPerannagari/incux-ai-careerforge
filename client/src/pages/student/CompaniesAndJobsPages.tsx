import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Info, Sparkles, Briefcase, ExternalLink, Search, CheckCircle2 } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge, Button, Select, Input, Textarea } from '../../components/ui/Primitives';

interface CompanyPrepItem {
  _id: string;
  slug: string;
  companyName: string;
  overview: string;
  verifiedHiringNote: string;
  technicalTopics: string[];
  aptitudeFocus: string[];
  codingTopics: string[];
  interviewFocus: string[];
  practiceQuestions: Array<{
    category: string;
    prompt: string;
    options?: string[];
    correctIndex?: number;
    guidance: string;
    isAiPractice: boolean;
  }>;
}

export function CompanyPrepPage() {
  const { toast } = useToast();
  const [companies, setCompanies] = useState<CompanyPrepItem[]>([]);
  const [active, setActive] = useState<CompanyPrepItem | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [revealedGuidance, setRevealedGuidance] = useState<Record<number, boolean>>({});

  useEffect(() => {
    apiRequest<{ companies: CompanyPrepItem[] }>('/prep/companies')
      .then((res) => {
        setCompanies(res.companies);
        setActive(res.companies[0] || null);
      })
      .catch((err) => {
        toast(err instanceof ApiError ? err.message : 'Unable to load company tracks', 'error');
      });
  }, []);

  const selectCompany = (comp: CompanyPrepItem) => {
    setActive(comp);
    setSelectedAnswers({});
    setRevealedGuidance({});
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo">Employer Preparation Tracks</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Company-Oriented Preparation</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Focused preparation across major campus recruiters with transparent separation of verified guidance and AI practice drills.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {companies.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => selectCompany(c)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              active?.slug === c.slug
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
            }`}
          >
            {c.companyName}
          </button>
        ))}
      </div>

      {active && (
        <div className="space-y-5">
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-indigo-500" />
                <h2 className="font-display text-xl font-bold">{active.companyName}</h2>
              </div>
              <Link to="/interviews">
                <Button size="sm" variant="outline">
                  Practice {active.companyName.split(' ')[0]} Mock Interview
                </Button>
              </Link>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{active.overview}</p>
            <div className="flex items-start gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-indigo-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{active.verifiedHiringNote}</span>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Technical Topics', items: active.technicalTopics },
              { title: 'Aptitude Focus', items: active.aptitudeFocus },
              { title: 'Coding Focus', items: active.codingTopics },
              { title: 'Interview Focus', items: active.interviewFocus },
            ].map((col) => (
              <Card key={col.title}>
                <h3 className="font-display text-sm font-bold text-indigo-500">{col.title}</h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {col.items.map((it) => <li key={it}>• {it}</li>)}
                </ul>
              </Card>
            ))}
          </div>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold">Practice Prompts</h3>
              <Badge variant="violet">
                <Sparkles className="h-3 w-3" /> Practice Material (Not Official Past Papers)
              </Badge>
            </div>
            <div className="space-y-3">
              {active.practiceQuestions.map((pq, i) => {
                const picked = selectedAnswers[i];
                const hasOptions = Boolean(pq.options && pq.options.length > 0);
                const showGuide = hasOptions ? picked !== undefined : Boolean(revealedGuidance[i]);
                return (
                  <div key={i} className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Badge variant="neutral" className="capitalize">{pq.category}</Badge>
                      {!hasOptions && (
                        <button
                          type="button"
                          onClick={() => setRevealedGuidance((prev) => ({ ...prev, [i]: !prev[i] }))}
                          className="font-semibold text-indigo-500 hover:text-indigo-400"
                        >
                          {showGuide ? 'Hide Guidance' : 'Show Sample Guidance'}
                        </button>
                      )}
                    </div>
                    <p className="text-sm font-semibold">{pq.prompt}</p>
                    {hasOptions && pq.options && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {pq.options.map((opt, optIdx) => {
                          const isPicked = picked === optIdx;
                          const isCorrect = optIdx === pq.correctIndex;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [i]: optIdx }))}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                                picked !== undefined
                                  ? isCorrect
                                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                    : isPicked
                                    ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                                    : 'border-slate-200 dark:border-slate-800'
                                  : 'border-slate-200 hover:border-indigo-500 dark:border-slate-800'
                              }`}
                            >
                              <span>{opt}</span>
                              {picked !== undefined && isCorrect && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {showGuide && (
                      <p className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-400">
                        <strong>Guidance:</strong> {pq.guidance}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

interface JobItem {
  _id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  employmentType: string;
  experienceLevel: string;
  description: string;
  requiredSkills: string[];
  salaryRange?: string;
  applyUrl: string;
  sourceType: string;
  matchPercent: number;
  matchedSkills: string[];
  applicationStatus: string | null;
  applicationNotes?: string;
}

interface TrackedApplicationItem {
  _id: string;
  status: string;
  notes?: string;
  appliedAt?: string;
  updatedAt: string;
  jobId: {
    _id: string;
    title: string;
    company: string;
    location: string;
    workMode: string;
    applyUrl: string;
  } | null;
}

export function JobDiscoveryPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'discover' | 'tracked'>('discover');
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applications, setApplications] = useState<TrackedApplicationItem[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState('all');
  const [employmentType, setEmploymentType] = useState('all');
  const [experienceLevel, setExperienceLevel] = useState('all');

  const fetchJobs = async () => {
    try {
      const qs = new URLSearchParams({ q, location, workMode, employmentType, experienceLevel });
      const [jobsRes, appsRes] = await Promise.all([
        apiRequest<{ jobs: JobItem[] }>(`/jobs?${qs}`),
        apiRequest<{ applications: TrackedApplicationItem[] }>('/jobs/applications'),
      ]);
      setJobs(jobsRes.jobs);
      setApplications(appsRes.applications.filter((a) => a.jobId));
      const nextDrafts: Record<string, string> = {};
      for (const a of appsRes.applications) {
        if (a.jobId) nextDrafts[a.jobId._id] = a.notes || '';
      }
      setNotesDraft(nextDrafts);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load jobs', 'error');
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [workMode, employmentType, experienceLevel]);

  const updateStatus = async (jobId: string, status: string, notes?: string) => {
    try {
      await apiRequest(`/jobs/${jobId}/track`, {
        method: 'POST',
        body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
      });
      toast(`Application updated (${status.replace('_', ' ')})`, 'success');
      fetchJobs();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to update application', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="indigo">Verified & External Search Portal</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold">Job & Internship Discovery</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Skill-matched opportunities published by administrators or authorized external search links.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'discover'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
            }`}
          >
            Discover Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('tracked')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'tracked'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
            }`}
          >
            My Applications ({applications.length})
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-slate-700 dark:text-indigo-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <span>
          Listings labeled <strong>Admin Verified</strong> are curated by your placement team; listings labeled <strong>External Search</strong> link directly to official external career search portals. IncuX AI CareerForge never scrapes or fabricates live third-party openings.
        </span>
      </div>

      {tab === 'tracked' ? (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500">
              No tracked applications yet. Select a status (Saved, Applied, Interview Scheduled) on any job listing to track it here.
            </Card>
          ) : (
            applications.map((app) => {
              const job = app.jobId!;
              return (
                <Card key={app._id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-bold">{job.title}</h2>
                      <p className="text-xs text-slate-500">
                        {job.company} · {job.location} · {job.workMode}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={app.status}
                        onChange={(e) => updateStatus(job._id, e.target.value, notesDraft[job._id])}
                        className="w-44 py-1.5 text-xs"
                      >
                        <option value="saved">Saved</option>
                        <option value="applied">Applied</option>
                        <option value="interview_scheduled">Interview Scheduled</option>
                        <option value="selected">Selected</option>
                        <option value="rejected">Rejected</option>
                      </Select>
                      <a href={job.applyUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">
                          <ExternalLink className="h-3.5 w-3.5" /> Link
                        </Button>
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <Textarea
                        label="Application Notes"
                        rows={2}
                        placeholder="Add referral details, interview dates, or follow-up notes..."
                        value={notesDraft[job._id] ?? ''}
                        onChange={(e) => setNotesDraft((prev) => ({ ...prev, [job._id]: e.target.value }))}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus(job._id, app.status, notesDraft[job._id] ?? '')}
                    >
                      Save Notes
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        <>
          <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <Input placeholder="Search title, skill..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="lg:col-span-2">
              <Input placeholder="Location (e.g. Bengaluru)" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="lg:col-span-2">
              <Select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                <option value="all">All Work Modes</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </Select>
            </div>
            <div className="lg:col-span-2">
              <Select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
                <option value="all">All Types</option>
                <option value="internship">Internship</option>
                <option value="full_time">Full-time</option>
              </Select>
            </div>
            <div className="flex gap-2 lg:col-span-3">
              <Select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="flex-1">
                <option value="all">Any Experience</option>
                <option value="fresher">Fresher</option>
                <option value="junior">Junior</option>
              </Select>
              <Button size="md" onClick={fetchJobs} aria-label="Search jobs">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {jobs.map((job) => (
              <Card key={job._id} className="flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold">{job.title}</h2>
                      <p className="text-xs font-medium text-slate-500">
                        {job.company} · {job.location}
                      </p>
                    </div>
                    <Badge variant={job.matchPercent >= 60 ? 'success' : 'indigo'} className="shrink-0 whitespace-nowrap">
                      {job.matchPercent}% Skill Match
                    </Badge>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <Badge variant="neutral" className="capitalize">{job.workMode}</Badge>
                    <Badge variant="neutral" className="capitalize">{job.employmentType.replace('_', ' ')}</Badge>
                    <Badge variant="violet" className="capitalize">{job.experienceLevel}</Badge>
                    <Badge variant={job.sourceType === 'admin_verified' ? 'success' : 'default'}>
                      {job.sourceType === 'admin_verified' ? 'Admin Verified' : 'External Search'}
                    </Badge>
                    {job.salaryRange && <Badge variant="neutral">{job.salaryRange}</Badge>}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {job.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((sk) => (
                      <Badge
                        key={sk}
                        variant={job.matchedSkills.includes(sk) ? 'success' : 'default'}
                      >
                        {sk}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <Select
                    value={job.applicationStatus || ''}
                    onChange={(e) => e.target.value && updateStatus(job._id, e.target.value)}
                    className="w-44 py-1.5 text-xs"
                  >
                    <option value="">Track Status...</option>
                    <option value="saved">Saved</option>
                    <option value="applied">Applied</option>
                    <option value="interview_scheduled">Interview Scheduled</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </Select>
                  <a href={job.applyUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">
                      <Briefcase className="h-3.5 w-3.5" /> Apply Externally <ExternalLink className="h-3 w-3" />
                    </Button>
                  </a>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
