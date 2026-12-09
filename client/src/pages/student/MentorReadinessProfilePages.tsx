import React, { useEffect, useState } from 'react';
import { Sparkles, Send, Award, RefreshCw, Shield, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Input, Select, ProgressBar } from '../../components/ui/Primitives';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  mode?: string;
}

export function MentorPage() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I am your IncuX AI Career Mentor. Ask me about DSA study priorities, mock interview framing, resume improvements, or placement strategies tailored to your current readiness profile.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input.trim();
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setSending(true);
    try {
      const res = await apiRequest<{ reply: string; mode: string }>('/mentor/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, mode: res.mode }]);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to reach Career Mentor right now', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Badge variant="violet">
          <Sparkles className="h-3 w-3" /> Personalized Progress Context
        </Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">AI Career Mentor</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Context-aware career guidance strictly scoped to your own readiness metrics and goals.
        </p>
      </div>

      <Card className="flex h-[65vh] flex-col justify-between p-0 overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {m.text}
                {m.mode && (
                  <div className="mt-1.5 text-[10px] opacity-60">
                    Mode: {m.mode === 'gemini' ? 'Gemini AI' : 'Local Mentor Mode'}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSend}
          className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-800"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about DSA prep, STAR answers, resume gaps, or interview focus..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-[#0F172A]"
          />
          <Button type="submit" loading={sending}>
            <Send className="h-4 w-4" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
}

interface ReadinessResponse {
  latest: {
    overallScore: number | null;
    evaluatedWeightPercent: number;
    components: Record<
      string,
      { score: number | null; weight: number; status: 'available' | 'not_assessed'; evidenceCount: number }
    >;
    recommendations: string[];
    calculatedAt: string;
  };
  history: Array<{ overallScore: number | null; calculatedAt: string }>;
}

export function ReadinessPage() {
  const { toast } = useToast();
  const [data, setData] = useState<ReadinessResponse | null>(null);
  const [recalc, setRecalc] = useState(false);

  useEffect(() => {
    apiRequest<ReadinessResponse>('/student/readiness')
      .then(setData)
      .catch((err) => {
        toast(err instanceof ApiError ? err.message : 'Unable to load readiness score', 'error');
      });
  }, []);

  const handleRecalc = async () => {
    setRecalc(true);
    try {
      const res = await apiRequest<{ latest: ReadinessResponse['latest'] }>(
        '/student/readiness/recalculate',
        { method: 'POST' }
      );
      setData((prev) => (prev ? { ...prev, latest: res.latest } : prev));
      toast('Readiness score recalculated from latest evidence', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to recalculate readiness', 'error');
    } finally {
      setRecalc(false);
    }
  };

  if (!data) return null;

  const compEntries = [
    { name: 'Technical (25%)', ...data.latest.components.technical },
    { name: 'Coding (20%)', ...data.latest.components.coding },
    { name: 'Mock Interview (20%)', ...data.latest.components.mockInterview },
    { name: 'Aptitude (15%)', ...data.latest.components.aptitude },
    { name: 'Communication (10%)', ...data.latest.components.communication },
    { name: 'Resume (10%)', ...data.latest.components.resume },
  ];

  const chartData = compEntries.map((c) => ({
    name: c.name.split(' ')[0],
    score: c.score ?? 0,
    assessed: c.status === 'available',
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="indigo">Deterministic Readiness Engine</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold">Job Readiness Score Breakdown</h1>
        </div>
        <Button onClick={handleRecalc} loading={recalc}>
          <RefreshCw className="h-4 w-4" /> Recalculate Score
        </Button>
      </div>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Overall Preparation Indicator</p>
            <p className="mt-1 font-display text-4xl font-extrabold text-indigo-500">
              {data.latest.overallScore !== null ? `${data.latest.overallScore}%` : 'Not Yet Assessed'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Evaluated across {data.latest.evaluatedWeightPercent}% of weighted signals
            </p>
          </div>
          <Award className="h-12 w-12 text-indigo-500/40" />
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <span>
            This score is a deterministic learning and preparation indicator—not a validated hiring prediction or automated candidate filter. Components without completed activities remain "Not assessed" rather than 0%.
          </span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-base font-bold">Component Breakdown</h2>
          {compEntries.map((c) => (
            <div key={c.name} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold">{c.name}</span>
                <span className="font-mono text-slate-500">
                  {c.status === 'available' ? `${c.score}% (${c.evidenceCount} records)` : 'Not assessed'}
                </span>
              </div>
              <ProgressBar value={c.score ?? 0} />
            </div>
          ))}
        </Card>

        <Card className="lg:col-span-6">
          <h2 className="mb-4 font-display text-base font-bold">Pillar Comparison</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    borderColor: '#1E293B',
                    borderRadius: '12px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill="#6366F1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-base font-bold">Recommended Next Steps</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
          {data.latest.recommendations.map((rec, i) => (
            <li key={i}>• {rec}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

const LANGUAGE_OPTIONS = ['Python', 'Java', 'C++', 'C', 'JavaScript'];

export function ProfilePage() {
  const { user, profile, refreshAuth } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [degree, setDegree] = useState(profile?.degree || 'B.Tech');
  const [specialization, setSpecialization] = useState(profile?.specialization || 'Computer Science');
  const [graduationYear, setGraduationYear] = useState(String(profile?.graduationYear || 2027));
  const [targetRole, setTargetRole] = useState(profile?.targetRole || '');
  const [preparationLevel, setPreparationLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    profile?.preparationLevel || 'beginner'
  );
  const [technicalSkills, setTechnicalSkills] = useState((profile?.technicalSkills || []).join(', '));
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(
    profile?.preferredLanguages || ['Python']
  );
  const [targetCompanies, setTargetCompanies] = useState((profile?.targetCompanies || []).join(', '));
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(String(profile?.dailyGoalMinutes || 45));
  const [weeklyHoursAvailable, setWeeklyHoursAvailable] = useState(String(profile?.weeklyHoursAvailable || 12));
  const [aiConsent, setAiConsent] = useState(Boolean(user?.aiConsentGranted));
  const [saving, setSaving] = useState(false);

  const toggleLanguage = (lang: string) => {
    setPreferredLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (preferredLanguages.length === 0) {
      toast('Select at least one preferred programming language.', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          college,
          degree,
          specialization,
          graduationYear: Number(graduationYear),
          targetRole,
          preparationLevel,
          technicalSkills: technicalSkills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 40),
          preferredLanguages,
          targetCompanies: targetCompanies
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 20),
          dailyGoalMinutes: Number(dailyGoalMinutes),
          weeklyHoursAvailable: Number(weeklyHoursAvailable),
        }),
      });
      await apiRequest('/auth/consent', {
        method: 'POST',
        body: JSON.stringify({ granted: aiConsent }),
      });
      await refreshAuth();
      toast('Profile & privacy preferences saved', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Badge variant="indigo">Account & Privacy</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Student Profile & AI Consent</h1>
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email" disabled value={user?.email || ''} />
            <Input label="College / University" value={college} onChange={(e) => setCollege(e.target.value)} />
            <Input label="Degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
            <Input
              label="Specialization / Department"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
            <Input
              label="Graduation Year"
              type="number"
              min={2020}
              max={2035}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
            />
            <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
            <Select
              label="Preparation Level"
              value={preparationLevel}
              onChange={(e) => setPreparationLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
            <Input
              label="Daily Study Goal (Minutes)"
              type="number"
              min={15}
              max={360}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(e.target.value)}
            />
            <Input
              label="Weekly Hours Available"
              type="number"
              min={1}
              max={70}
              value={weeklyHoursAvailable}
              onChange={(e) => setWeeklyHoursAvailable(e.target.value)}
            />
          </div>

          <Input
            label="Technical Skills (comma-separated)"
            value={technicalSkills}
            onChange={(e) => setTechnicalSkills(e.target.value)}
            placeholder="Java, Python, React, SQL, DSA"
          />

          <Input
            label="Target Companies (comma-separated)"
            value={targetCompanies}
            onChange={(e) => setTargetCompanies(e.target.value)}
            placeholder="TCS, Infosys, Deloitte, Accenture"
          />

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Preferred Programming Languages
            </p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = preferredLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
            <div className="flex items-center gap-2 font-semibold text-indigo-500">
              <Shield className="h-4 w-4" /> AI Processing Consent
            </div>
            <label className="mt-2 flex items-center gap-2">
              <input
                type="checkbox"
                checked={aiConsent}
                onChange={(e) => setAiConsent(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Allow external Gemini AI processing for assessments, mock interviews, resume feedback, and career mentoring (when configured).
            </label>
          </div>

          <Button type="submit" loading={saving}>Save Changes</Button>
        </form>
      </Card>
    </div>
  );
}
