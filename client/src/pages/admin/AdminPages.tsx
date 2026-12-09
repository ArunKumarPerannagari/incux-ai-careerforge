import React, { useEffect, useState } from 'react';
import {
  Users,
  ClipboardCheck,
  Mic,
  TrendingUp,
  Search,
  Download,
  Plus,
  Trash2,
  Eye,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { API_BASE_URL, apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  Button,
  Card,
  Badge,
  StatCard,
  Input,
  Select,
  Textarea,
  Modal,
  Skeleton,
} from '../../components/ui/Primitives';

interface AnalyticsPayload {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    completedAssessments: number;
    completedInterviews: number;
    avgAssessmentScore: number;
    aiRequestsLogged: number;
  };
  categoryPerformance: Array<{ category: string; avgScore: number; attempts: number }>;
  topSkills: Array<{ skill: string; count: number }>;
  jobApplicationStats: Array<{ status: string; count: number }>;
}

export function AdminDashboardPage() {
  const { toast } = useToast();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsPayload>('/admin/analytics')
      .then(setData)
      .catch((err) => toast(err instanceof ApiError ? err.message : 'Unable to load analytics', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="violet">Institutional Command Center</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Placement & Readiness Analytics</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Live cohort activity, assessment averages, AI telemetry, and application pipelines.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Registered Students"
          value={data.kpis.totalStudents}
          subtitle={`${data.kpis.activeStudents} active accounts`}
          icon={<Users className="h-5 w-5" />}
          accent="indigo"
        />
        <StatCard
          title="Completed Assessments"
          value={data.kpis.completedAssessments}
          subtitle={`Avg score: ${data.kpis.avgAssessmentScore}%`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          title="Mock Interviews"
          value={data.kpis.completedInterviews}
          subtitle="Completed reports"
          icon={<Mic className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          title="AI Calls Logged"
          value={data.kpis.aiRequestsLogged}
          subtitle="Gemini audit logs"
          icon={<Sparkles className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="mb-4 font-display text-base font-bold">Assessment Category Performance</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.12)' }}
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="avgScore" fill="#6366F1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-base font-bold">Top Cohort Technical Skills</h2>
          <div className="flex flex-wrap gap-2">
            {data.topSkills.map((s) => (
              <Badge key={s.skill} variant="indigo">
                {s.skill} ({s.count})
              </Badge>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <TrendingUp className="h-4 w-4 text-emerald-500" /> Job Application Funnel
            </h3>
            <div className="mt-2 space-y-2 text-xs">
              {data.jobApplicationStats.length === 0 ? (
                <p className="text-slate-500">No tracked student job applications yet.</p>
              ) : (
                data.jobApplicationStats.map((st) => (
                  <div key={st.status} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-900">
                    <span className="capitalize">{st.status.replace('_', ' ')}</span>
                    <span className="font-mono font-bold">{st.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

interface StudentRow {
  id: string;
  fullName: string;
  email: string;
  status: 'active' | 'suspended';
  college: string;
  specialization: string;
  graduationYear: number | null;
  targetRole: string;
  overallReadiness: number | null;
}

export function AdminStudentsPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [q, setQ] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState('all');
  const [detail, setDetail] = useState<{
    student: StudentRow;
    readiness?: { overallScore: number | null; evaluatedWeightPercent: number } | null;
    preparationProgress?: { completedLessonsCount: number; streakDays: number; longestStreakDays: number };
    attempts: Array<{ _id: string; subject: string; topic: string; scorePercent: number }>;
    reports: Array<{ _id: string; overallScore: number; summary: string }>;
    codingSubmissions?: Array<{
      _id: string;
      language: string;
      status: string;
      passedCases: number;
      totalCases: number;
      problemId?: { title: string; difficulty: string } | null;
    }>;
    applications?: Array<{
      _id: string;
      status: string;
      notes?: string;
      jobId?: { title: string; company: string; location: string } | null;
    }>;
  } | null>(null);

  const load = async () => {
    try {
      const qs = new URLSearchParams({ q, college, department, graduationYear });
      const res = await apiRequest<{ students: StudentRow[] }>(`/admin/students?${qs}`);
      setStudents(res.students);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load students', 'error');
    }
  };

  useEffect(() => {
    load();
  }, [graduationYear]);

  const toggleStatus = async (student: StudentRow) => {
    try {
      const next = student.status === 'active' ? 'suspended' : 'active';
      await apiRequest(`/admin/students/${student.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      toast(`Account ${next}`, 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to update status', 'error');
    }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await apiRequest<NonNullable<typeof detail>>(`/admin/students/${id}`);
      setDetail(res);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load student details', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo">Student Directory</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Student Management</h1>
      </div>

      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input placeholder="Name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Input placeholder="Filter college..." value={college} onChange={(e) => setCollege(e.target.value)} />
        <Input placeholder="Filter department..." value={department} onChange={(e) => setDepartment(e.target.value)} />
        <Select value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)}>
          <option value="all">All Grad Years</option>
          <option value="2026">2026</option>
          <option value="2027">2027</option>
          <option value="2028">2028</option>
        </Select>
        <Button onClick={load}>
          <Search className="h-4 w-4" /> Search
        </Button>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900/70">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">College & Dept</th>
              <th className="px-4 py-3">Grad</th>
              <th className="px-4 py-3">Readiness</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {students.map((st) => (
              <tr key={st.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{st.fullName}</div>
                  <div className="text-slate-500">{st.email}</div>
                </td>
                <td className="px-4 py-3">
                  <div>{st.college}</div>
                  <div className="text-slate-500">{st.specialization}</div>
                </td>
                <td className="px-4 py-3 font-mono">{st.graduationYear || '-'}</td>
                <td className="px-4 py-3 font-mono">
                  {st.overallReadiness !== null ? `${st.overallReadiness}%` : 'Not assessed'}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={st.status === 'active' ? 'success' : 'danger'}>{st.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button size="sm" variant="outline" onClick={() => openDetail(st.id)}>
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </Button>
                  <Button
                    size="sm"
                    variant={st.status === 'active' ? 'danger' : 'secondary'}
                    onClick={() => toggleStatus(st)}
                  >
                    {st.status === 'active' ? 'Suspend' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.student.fullName || 'Student Record'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-slate-500">{detail.student.email}</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="indigo">
                  Readiness: {detail.readiness?.overallScore !== null && detail.readiness?.overallScore !== undefined ? `${detail.readiness.overallScore}%` : 'Not assessed'}
                </Badge>
                <Badge variant="neutral">
                  {detail.preparationProgress?.completedLessonsCount ?? 0} lessons
                </Badge>
                <Badge variant="neutral">
                  {detail.preparationProgress?.streakDays ?? 0}d streak
                </Badge>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-indigo-500">Assessment Attempts ({detail.attempts.length})</h4>
              <div className="mt-1 space-y-1">
                {detail.attempts.length === 0 ? (
                  <p className="text-slate-500">No assessment attempts yet.</p>
                ) : (
                  detail.attempts.map((a) => (
                    <div key={a._id} className="flex justify-between rounded bg-slate-100 px-2.5 py-1.5 dark:bg-slate-900">
                      <span>{a.subject} — {a.topic}</span>
                      <span className="font-mono font-bold">{a.scorePercent}%</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-violet-500">Authorized Interview Reports ({detail.reports.length})</h4>
              <div className="mt-1 space-y-1">
                {detail.reports.length === 0 ? (
                  <p className="text-slate-500">No completed interview reports yet.</p>
                ) : (
                  detail.reports.map((r) => (
                    <div key={r._id} className="rounded bg-slate-100 p-2.5 dark:bg-slate-900">
                      <div className="font-bold">Score: {r.overallScore}%</div>
                      <p className="mt-0.5 text-slate-500">{r.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-emerald-500">
                Coding Arena Progress ({detail.codingSubmissions?.length ?? 0})
              </h4>
              <div className="mt-1 space-y-1">
                {!detail.codingSubmissions || detail.codingSubmissions.length === 0 ? (
                  <p className="text-slate-500">No coding submissions yet.</p>
                ) : (
                  detail.codingSubmissions.slice(0, 6).map((sub) => (
                    <div key={sub._id} className="flex justify-between rounded bg-slate-100 px-2.5 py-1.5 dark:bg-slate-900">
                      <span>{sub.problemId?.title || 'Problem'} ({sub.language})</span>
                      <span className="font-mono">
                        {sub.passedCases}/{sub.totalCases} · {sub.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-amber-500">
                Job Application Records ({detail.applications?.length ?? 0})
              </h4>
              <div className="mt-1 space-y-1">
                {!detail.applications || detail.applications.length === 0 ? (
                  <p className="text-slate-500">No tracked job applications yet.</p>
                ) : (
                  detail.applications.map((app) => (
                    <div key={app._id} className="flex justify-between rounded bg-slate-100 px-2.5 py-1.5 dark:bg-slate-900">
                      <span>{app.jobId?.title || 'Role'} · {app.jobId?.company || ''}</span>
                      <Badge variant="indigo" className="capitalize">{app.status.replace('_', ' ')}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function AdminContentPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'modules' | 'questions' | 'coding'>('modules');

  const [modules, setModules] = useState<Array<{ _id: string; title: string; slug: string; category: string; level: string }>>([]);
  const [lessons, setLessons] = useState<Array<{ _id: string; moduleId: string; title: string; slug: string; estimatedMinutes: number }>>([]);
  const [questions, setQuestions] = useState<Array<{ _id: string; subject: string; topic: string; prompt: string; difficulty: string }>>([]);
  const [problems, setProblems] = useState<Array<{ _id: string; slug: string; title: string; topic: string; difficulty: string }>>([]);

  // Module form
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<'technical' | 'aptitude' | 'communication'>('technical');
  const [subject, setSubject] = useState('DSA');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [description, setDescription] = useState('');

  // Lesson form
  const [lessonModuleId, setLessonModuleId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSlug, setLessonSlug] = useState('');
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonMarkdown, setLessonMarkdown] = useState('');

  // Question form
  const [qSubject, setQSubject] = useState('DSA');
  const [qTopic, setQTopic] = useState('Hash Maps');
  const [qCategory, setQCategory] = useState<'technical' | 'aptitude' | 'communication'>('technical');
  const [qDifficulty, setQDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrectIndex, setQCorrectIndex] = useState('0');
  const [qExplanation, setQExplanation] = useState('');

  // Coding Problem form
  const [cpSlug, setCpSlug] = useState('');
  const [cpTitle, setCpTitle] = useState('');
  const [cpTopic, setCpTopic] = useState('Arrays');
  const [cpDifficulty, setCpDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [cpDescription, setCpDescription] = useState('');
  const [cpInput, setCpInput] = useState('1 2');
  const [cpOutput, setCpOutput] = useState('3');
  const [cpExplanation, setCpExplanation] = useState('');

  const load = async () => {
    try {
      const [mRes, lRes, qRes, pRes] = await Promise.all([
        apiRequest<{ modules: typeof modules }>('/admin/content/modules'),
        apiRequest<{ lessons: typeof lessons }>('/admin/content/lessons'),
        apiRequest<{ questions: typeof questions }>('/admin/content/questions'),
        apiRequest<{ problems: typeof problems }>('/admin/content/coding-problems'),
      ]);
      setModules(mRes.modules);
      setLessons(lRes.lessons);
      setQuestions(qRes.questions);
      setProblems(pRes.problems);
      if (!lessonModuleId && mRes.modules.length > 0) {
        setLessonModuleId(mRes.modules[0]._id);
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load content bank', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createModule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/content/modules', {
        method: 'POST',
        body: JSON.stringify({ slug, title, category, subject, level, description }),
      });
      setTitle('');
      setSlug('');
      setDescription('');
      toast('Module published', 'success');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to create module', 'error');
    }
  };

  const deleteModule = async (id: string) => {
    try {
      await apiRequest(`/admin/content/modules/${id}`, { method: 'DELETE' });
      toast('Module removed', 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to delete module', 'error');
    }
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/content/lessons', {
        method: 'POST',
        body: JSON.stringify({
          moduleId: lessonModuleId,
          title: lessonTitle,
          slug: lessonSlug,
          level: 'beginner',
          summary: lessonSummary,
          contentMarkdown: lessonMarkdown,
          estimatedMinutes: 20,
        }),
      });
      setLessonTitle('');
      setLessonSlug('');
      setLessonSummary('');
      setLessonMarkdown('');
      toast('Lesson added to module', 'success');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to add lesson', 'error');
    }
  };

  const deleteLesson = async (id: string) => {
    try {
      await apiRequest(`/admin/content/lessons/${id}`, { method: 'DELETE' });
      toast('Lesson removed', 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to delete lesson', 'error');
    }
  };

  const createQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/content/questions', {
        method: 'POST',
        body: JSON.stringify({
          subject: qSubject,
          topic: qTopic,
          category: qCategory,
          difficulty: qDifficulty,
          prompt: qPrompt,
          options: [qOpt0, qOpt1, qOpt2, qOpt3],
          correctIndex: Number(qCorrectIndex),
          explanation: qExplanation,
        }),
      });
      setQPrompt('');
      setQOpt0('');
      setQOpt1('');
      setQOpt2('');
      setQOpt3('');
      setQExplanation('');
      toast('Curated question added', 'success');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to add question', 'error');
    }
  };

  const deleteQuestion = async (id: string) => {
    try {
      await apiRequest(`/admin/content/questions/${id}`, { method: 'DELETE' });
      toast('Question deleted', 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to delete question', 'error');
    }
  };

  const createCodingProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/content/coding-problems', {
        method: 'POST',
        body: JSON.stringify({
          slug: cpSlug,
          title: cpTitle,
          topic: cpTopic,
          difficulty: cpDifficulty,
          description: cpDescription,
          examples: [{ input: cpInput, output: cpOutput, explanation: 'Sample verification case' }],
          starterCode: {
            python: 'def solve():\n    # TODO: write your solution\n    pass\nprint(solve())',
            javascript: 'function solve() {\n  // TODO: write your solution\n}\nconsole.log(solve());',
          },
          testCases: [{ input: cpInput, expectedOutput: cpOutput, isHidden: false }],
          solutionExplanation: cpExplanation,
        }),
      });
      setCpSlug('');
      setCpTitle('');
      setCpDescription('');
      setCpExplanation('');
      toast('Coding problem published', 'success');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to publish coding problem', 'error');
    }
  };

  const deleteCodingProblem = async (id: string) => {
    try {
      await apiRequest(`/admin/content/coding-problems/${id}`, { method: 'DELETE' });
      toast('Coding problem removed', 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to remove coding problem', 'error');
    }
  };

  const selectedModuleLessons = lessons.filter((l) => l.moduleId === lessonModuleId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="indigo">Curriculum & Question Bank</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold">Content Management</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'modules' as const, label: `Modules & Lessons (${modules.length})` },
            { id: 'questions' as const, label: `Question Bank (${questions.length})` },
            { id: 'coding' as const, label: `Coding Arena (${problems.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'modules' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <h2 className="font-display text-base font-bold">Add Learning Module</h2>
              <form onSubmit={createModule} className="mt-4 space-y-3">
                <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
                <Input label="Slug" required placeholder="e.g. cloud-fundamentals" value={slug} onChange={(e) => setSlug(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as 'technical' | 'aptitude' | 'communication')}>
                    <option value="technical">Technical</option>
                    <option value="aptitude">Aptitude</option>
                    <option value="communication">Communication</option>
                  </Select>
                  <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </Select>
                </div>
                <Input label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
                <Textarea label="Description" required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
                <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Publish Module</Button>
              </form>
            </Card>

            <Card>
              <h2 className="font-display text-base font-bold">Add Lesson to Module</h2>
              <form onSubmit={createLesson} className="mt-4 space-y-3">
                <Select label="Module" value={lessonModuleId} onChange={(e) => setLessonModuleId(e.target.value)}>
                  {modules.map((m) => (
                    <option key={m._id} value={m._id}>{m.title}</option>
                  ))}
                </Select>
                <Input label="Lesson Title" required value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} />
                <Input label="Lesson Slug" required placeholder="e.g. intro-notes" value={lessonSlug} onChange={(e) => setLessonSlug(e.target.value)} />
                <Input label="Summary" required value={lessonSummary} onChange={(e) => setLessonSummary(e.target.value)} />
                <Textarea label="Content (Markdown)" required rows={3} value={lessonMarkdown} onChange={(e) => setLessonMarkdown(e.target.value)} />
                <Button type="submit" variant="outline" className="w-full"><Plus className="h-4 w-4" /> Add Lesson</Button>
              </form>
            </Card>
          </div>

          <Card className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-base font-bold">Published Modules ({modules.length})</h2>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {modules.map((m) => (
                <div key={m._id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <button type="button" onClick={() => setLessonModuleId(m._id)} className="text-left">
                    <span className="font-semibold">{m.title}</span>
                    <span className="ml-2 text-slate-500">({m.category} · {m.level})</span>
                  </button>
                  <button type="button" onClick={() => deleteModule(m._id)} aria-label="Delete module" className="text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase text-slate-500">
                Lessons in Selected Module ({selectedModuleLessons.length})
              </h3>
              <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                {selectedModuleLessons.map((l) => (
                  <div key={l._id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-900">
                    <div>
                      <span className="font-semibold">{l.title}</span>
                      <span className="ml-2 text-slate-500">({l.estimatedMinutes}m)</span>
                    </div>
                    <button type="button" onClick={() => deleteLesson(l._id)} aria-label="Delete lesson" className="text-slate-400 hover:text-rose-500">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'questions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-display text-base font-bold">Add Curated Question</h2>
            <form onSubmit={createQuestion} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Select label="Category" value={qCategory} onChange={(e) => setQCategory(e.target.value as 'technical' | 'aptitude' | 'communication')}>
                  <option value="technical">Technical</option>
                  <option value="aptitude">Aptitude</option>
                  <option value="communication">Communication</option>
                </Select>
                <Select label="Difficulty" value={qDifficulty} onChange={(e) => setQDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Subject" required value={qSubject} onChange={(e) => setQSubject(e.target.value)} />
                <Input label="Topic" required value={qTopic} onChange={(e) => setQTopic(e.target.value)} />
              </div>
              <Textarea label="Question Prompt" required rows={2} value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Option A" required value={qOpt0} onChange={(e) => setQOpt0(e.target.value)} />
                <Input label="Option B" required value={qOpt1} onChange={(e) => setQOpt1(e.target.value)} />
                <Input label="Option C" required value={qOpt2} onChange={(e) => setQOpt2(e.target.value)} />
                <Input label="Option D" required value={qOpt3} onChange={(e) => setQOpt3(e.target.value)} />
              </div>
              <Select label="Correct Option" value={qCorrectIndex} onChange={(e) => setQCorrectIndex(e.target.value)}>
                <option value="0">Option A</option>
                <option value="1">Option B</option>
                <option value="2">Option C</option>
                <option value="3">Option D</option>
              </Select>
              <Textarea label="Explanation" required rows={2} value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} />
              <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Add Question</Button>
            </form>
          </Card>

          <Card className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-base font-bold">Curated Question Bank ({questions.length})</h2>
            <div className="max-h-[34rem] space-y-2 overflow-y-auto">
              {questions.map((q) => (
                <div key={q._id} className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                  <div>
                    <span className="font-bold text-indigo-500">{q.subject} · {q.topic} ({q.difficulty}):</span>{' '}
                    <span>{q.prompt}</span>
                  </div>
                  <button type="button" onClick={() => deleteQuestion(q._id)} aria-label="Delete question" className="text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'coding' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <h2 className="font-display text-base font-bold">Add Coding Challenge</h2>
            <form onSubmit={createCodingProblem} className="mt-4 space-y-3">
              <Input label="Title" required value={cpTitle} onChange={(e) => setCpTitle(e.target.value)} />
              <Input label="Slug" required placeholder="e.g. array-max-profit" value={cpSlug} onChange={(e) => setCpSlug(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Topic" required value={cpTopic} onChange={(e) => setCpTopic(e.target.value)} />
                <Select label="Difficulty" value={cpDifficulty} onChange={(e) => setCpDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </Select>
              </div>
              <Textarea label="Problem Description" required rows={3} value={cpDescription} onChange={(e) => setCpDescription(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Sample Test Input" required value={cpInput} onChange={(e) => setCpInput(e.target.value)} />
                <Input label="Expected Output" required value={cpOutput} onChange={(e) => setCpOutput(e.target.value)} />
              </div>
              <Textarea label="Solution Explanation" required rows={2} value={cpExplanation} onChange={(e) => setCpExplanation(e.target.value)} />
              <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Publish Challenge</Button>
            </form>
          </Card>

          <Card className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-base font-bold">Coding Arena Problems ({problems.length})</h2>
            <div className="space-y-2">
              {problems.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <div>
                    <span className="font-semibold">{p.title}</span>
                    <span className="ml-2 text-slate-500">({p.topic} · {p.difficulty})</span>
                  </div>
                  <button type="button" onClick={() => deleteCodingProblem(p._id)} aria-label="Delete coding problem" className="text-slate-400 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminJobsPage() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Array<{ _id: string; title: string; company: string; location: string; applicantsCount: number; isActive: boolean; experienceLevel?: string }>>([]);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('Bengaluru, India');
  const [workMode, setWorkMode] = useState<'remote' | 'hybrid' | 'onsite'>('hybrid');
  const [employmentType, setEmploymentType] = useState<'internship' | 'full_time'>('full_time');
  const [skills, setSkills] = useState('Java, SQL, React');
  const [applyUrl, setApplyUrl] = useState('https://www.linkedin.com/jobs/');
  const [description, setDescription] = useState('');

  const load = async () => {
    try {
      const res = await apiRequest<{ jobs: typeof jobs }>('/admin/jobs');
      setJobs(res.jobs);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load job listings', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title,
          company,
          location,
          workMode,
          employmentType,
          experienceLevel: 'fresher',
          description,
          requiredSkills: skills.split(',').map((s) => s.trim()).filter(Boolean),
          applyUrl,
          isActive: true,
        }),
      });
      setTitle('');
      setCompany('');
      setDescription('');
      toast('Verified opportunity published', 'success');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to publish listing', 'error');
    }
  };

  const toggleActive = async (job: (typeof jobs)[number]) => {
    try {
      await apiRequest(`/admin/jobs/${job._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !job.isActive }),
      });
      toast(`Listing ${!job.isActive ? 'activated' : 'paused'}`, 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to update listing', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/admin/jobs/${id}`, { method: 'DELETE' });
      toast('Job listing removed', 'info');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to delete listing', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="indigo">Verified Opportunities</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Job Management</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-bold">Publish Verified Opportunity</h2>
          <form onSubmit={handlePublish} className="mt-4 space-y-3">
            <Input label="Job Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="Company" required value={company} onChange={(e) => setCompany(e.target.value)} />
            <Input label="Location" required value={location} onChange={(e) => setLocation(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Select label="Work Mode" value={workMode} onChange={(e) => setWorkMode(e.target.value as 'remote' | 'hybrid' | 'onsite')}>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
              </Select>
              <Select label="Type" value={employmentType} onChange={(e) => setEmploymentType(e.target.value as 'internship' | 'full_time')}>
                <option value="full_time">Full-time</option>
                <option value="internship">Internship</option>
              </Select>
            </div>
            <Input label="Required Skills (comma-separated)" value={skills} onChange={(e) => setSkills(e.target.value)} />
            <Input label="Application URL" type="url" required value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} />
            <Textarea label="Description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Publish Listing</Button>
          </form>
        </Card>

        <Card className="space-y-3 lg:col-span-7">
          <h2 className="font-display text-base font-bold">Job Listings ({jobs.length})</h2>
          {jobs.map((j) => (
            <div key={j._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900 dark:text-white">{j.title}</p>
                  <Badge variant={j.isActive ? 'success' : 'neutral'}>{j.isActive ? 'Active' : 'Paused'}</Badge>
                </div>
                <p className="text-slate-500">{j.company} · {j.location} · {j.applicantsCount} tracked</p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleActive(j)}>
                  {j.isActive ? 'Pause' : 'Activate'}
                </Button>
                <button type="button" onClick={() => handleDelete(j._id)} aria-label="Delete job" className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

export function AdminReportsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<Array<{ _id: string; actorRole: string; action: string; resourceType: string; createdAt: string }>>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    apiRequest<{ logs: typeof logs }>('/admin/audit-logs')
      .then((r) => setLogs(r.logs))
      .catch((err) => {
        toast(err instanceof ApiError ? err.message : 'Unable to load audit logs', 'error');
      });
  }, []);

  const exportQuery = (format: 'csv' | 'pdf') => {
    const qs = new URLSearchParams({ format });
    if (fromDate) qs.set('from', fromDate);
    if (toDate) qs.set('to', toDate);
    return `${API_BASE_URL}/admin/reports/export?${qs.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="violet">Exports & Compliance</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold">Institutional Reports & Audit Logs</h1>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="py-1.5 text-xs" />
          <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="py-1.5 text-xs" />
          <a href={exportQuery('csv')}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </a>
          <a href={exportQuery('pdf')}>
            <Button size="sm">
              <Download className="h-4 w-4" /> Export PDF
            </Button>
          </a>
        </div>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <ShieldAlert className="h-4 w-4 text-indigo-500" /> Recent Data Access & System Audit Logs
        </div>
        <div className="max-h-96 space-y-2 overflow-y-auto text-xs">
          {logs.map((log) => (
            <div key={log._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900">
              <div>
                <span className="font-mono font-semibold text-indigo-500">{log.action}</span>
                <span className="ml-2 text-slate-500">({log.actorRole} → {log.resourceType})</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
