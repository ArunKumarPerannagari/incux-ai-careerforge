import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError } from '../../lib/api';
import { Button, Card, Input, Select, Badge } from '../../components/ui/Primitives';
import { IncuXLogo } from '../../components/brand/IncuXLogo';

const SKILL_SUGGESTIONS = ['Java', 'Python', 'C++', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'DSA', 'OOP'];
const LANG_SUGGESTIONS = ['Python', 'Java', 'C++', 'C', 'JavaScript'];
const COMPANY_SUGGESTIONS = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Capgemini', 'Deloitte'];

export function OnboardingPage() {
  const { user, profile, refreshAuth } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [degree, setDegree] = useState(profile?.degree || 'B.Tech');
  const [specialization, setSpecialization] = useState(profile?.specialization || 'Computer Science');
  const [graduationYear, setGraduationYear] = useState(String(profile?.graduationYear || 2027));
  const [technicalSkills, setTechnicalSkills] = useState<string[]>(profile?.technicalSkills || ['Python', 'SQL']);
  const [customSkill, setCustomSkill] = useState('');
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(
    profile?.preferredLanguages || ['Python']
  );
  const [targetRole, setTargetRole] = useState(profile?.targetRole || 'Software Engineer');
  const [targetCompanies, setTargetCompanies] = useState<string[]>(
    profile?.targetCompanies || ['TCS', 'Infosys']
  );
  const [preparationLevel, setPreparationLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    profile?.preparationLevel || 'beginner'
  );
  const [loading, setLoading] = useState(false);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !technicalSkills.includes(trimmed)) {
      setTechnicalSkills([...technicalSkills, trimmed]);
      setCustomSkill('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (preferredLanguages.length === 0) {
      toast('Select at least one preferred programming language.', 'error');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/student/onboarding', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          college,
          degree,
          specialization,
          graduationYear: Number(graduationYear),
          technicalSkills,
          preferredLanguages,
          targetRole,
          targetCompanies,
          preparationLevel,
        }),
      });
      await refreshAuth();
      toast('Profile personalized! Welcome to your dashboard.', 'success');
      navigate('/dashboard');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to save onboarding', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 bg-grid-pattern dark:bg-[#050814]">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <IncuXLogo size={34} />
          <Badge variant="indigo">
            <Sparkles className="h-3.5 w-3.5" /> Student Personalization
          </Badge>
        </div>

        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Tailor IncuX AI CareerForge to Your Goals
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            This information personalizes your prep modules, AI assessments, roadmaps, and job matches.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Email Address" disabled value={user?.email || ''} />
              <Input
                label="College / University"
                required
                placeholder="e.g. National Institute of Technology"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              />
              <Input
                label="Degree"
                required
                placeholder="B.Tech / B.E. / MCA"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
              />
              <Input
                label="Specialization / Department"
                required
                placeholder="Computer Science & Engineering"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
              />
              <Input
                label="Graduation Year"
                type="number"
                min={2022}
                max={2032}
                required
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
              />
              <Input
                label="Target Career Role"
                required
                placeholder="Full-Stack Software Engineer"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              />
              <Select
                label="Current Preparation Level"
                value={preparationLevel}
                onChange={(e) => setPreparationLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
              >
                <option value="beginner">Beginner — Building fundamentals</option>
                <option value="intermediate">Intermediate — Ready for drills & mocks</option>
                <option value="advanced">Advanced — Final placement sprint</option>
              </Select>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Existing Technical Skills
              </p>
              <div className="flex flex-wrap gap-2">
                {SKILL_SUGGESTIONS.map((skill) => {
                  const active = technicalSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(technicalSkills, setTechnicalSkills, skill)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  placeholder="Add custom skill (e.g. Docker)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0F172A]"
                />
                <Button type="button" variant="outline" size="sm" onClick={addCustomSkill}>
                  Add Skill
                </Button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Preferred Programming Languages
              </p>
              <div className="flex flex-wrap gap-2">
                {LANG_SUGGESTIONS.map((lang) => {
                  const active = preferredLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleItem(preferredLanguages, setPreferredLanguages, lang)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-violet-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Target Companies
              </p>
              <div className="flex flex-wrap gap-2">
                {COMPANY_SUGGESTIONS.map((comp) => {
                  const active = targetCompanies.includes(comp);
                  return (
                    <button
                      key={comp}
                      type="button"
                      onClick={() => toggleItem(targetCompanies, setTargetCompanies, comp)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {comp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" size="lg" loading={loading}>
                <CheckCircle2 className="h-4 w-4" /> Complete Setup & Open Dashboard
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
