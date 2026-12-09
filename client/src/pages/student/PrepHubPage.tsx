import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Search, ChevronRight, Code, HelpCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Card, Badge, Button, ProgressBar, Skeleton, EmptyState } from '../../components/ui/Primitives';

interface LearningModuleItem {
  _id: string;
  slug: string;
  title: string;
  category: 'technical' | 'aptitude' | 'communication';
  subject: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  estimatedHours: number;
  lessonCount: number;
  completedCount: number;
}

interface LessonItem {
  _id: string;
  title: string;
  level: string;
  summary: string;
  contentMarkdown: string;
  estimatedMinutes: number;
  completed: boolean;
  codeExamples: Array<{ language: string; title: string; code: string; explanation: string }>;
  practiceQuestions: Array<{
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export function PrepHubPage() {
  const { toast } = useToast();
  const [modules, setModules] = useState<LearningModuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('all');
  const [level, setLevel] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [selectedModule, setSelectedModule] = useState<LearningModuleItem | null>(null);
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [activeLesson, setActiveLesson] = useState<LessonItem | null>(null);
  const [selectedPracticeAnswer, setSelectedPracticeAnswer] = useState<Record<number, number>>({});

  const fetchModules = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ category, level, search });
      const data = await apiRequest<{ modules: LearningModuleItem[] }>(`/prep/modules?${qs}`);
      setModules(data.modules);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load learning modules', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, [category, level]);

  const openModule = async (mod: LearningModuleItem) => {
    try {
      setSelectedModule(mod);
      const data = await apiRequest<{ lessons: LessonItem[] }>(`/prep/modules/${mod.slug}`);
      setLessons(data.lessons);
      setActiveLesson(data.lessons[0] || null);
      setSelectedPracticeAnswer({});
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to open module', 'error');
    }
  };

  const markComplete = async (lessonId: string) => {
    try {
      await apiRequest(`/prep/lessons/${lessonId}/complete`, { method: 'POST' });
      toast('Lesson marked completed! Streak updated.', 'success');
      setLessons((prev) => prev.map((l) => (l._id === lessonId ? { ...l, completed: true } : l)));
      if (activeLesson && activeLesson._id === lessonId) {
        setActiveLesson({ ...activeLesson, completed: true });
      }
      fetchModules();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to mark lesson complete', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="indigo">Structured Curriculum</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Job Preparation Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Technical core, quantitative & logical aptitude, and STAR communication tracks across beginner to advanced tiers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchModules()}
              placeholder="Search subject..."
              className="rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs dark:border-slate-700 dark:bg-[#0B1120]"
            />
          </div>
          <Button size="sm" variant="outline" onClick={fetchModules}>
            Filter
          </Button>
        </div>
      </div>

      {/* Category & Level Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Tracks' },
            { id: 'technical', label: 'Technical' },
            { id: 'aptitude', label: 'Aptitude' },
            { id: 'communication', label: 'Communication' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                setSelectedModule(null);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          {['all', 'beginner', 'intermediate', 'advanced'].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`rounded-lg px-2.5 py-1 text-xs capitalize transition ${
                level === lvl
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {selectedModule ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => setSelectedModule(null)}>
              &larr; Back to All Modules
            </Button>
            <Badge variant="violet" className="capitalize">{selectedModule.level}</Badge>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-2 lg:col-span-4">
              <h2 className="font-display text-base font-bold">{selectedModule.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{selectedModule.description}</p>
              <div className="space-y-2 pt-3">
                {lessons.map((lesson) => (
                  <button
                    key={lesson._id}
                    type="button"
                    onClick={() => {
                      setActiveLesson(lesson);
                      setSelectedPracticeAnswer({});
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                      activeLesson?._id === lesson._id
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{lesson.title}</p>
                      <p className="text-[11px] text-slate-500">{lesson.estimatedMinutes} min</p>
                    </div>
                    {lesson.completed && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                  </button>
                ))}
              </div>
            </Card>

            <Card className="space-y-5 lg:col-span-8">
              {activeLesson ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {activeLesson.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{activeLesson.summary}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={activeLesson.completed ? 'outline' : 'primary'}
                      onClick={() => markComplete(activeLesson._id)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {activeLesson.completed ? 'Completed' : 'Mark Complete'}
                    </Button>
                  </div>

                  <div className="prose prose-sm max-w-none whitespace-pre-line text-slate-700 dark:text-slate-300">
                    {activeLesson.contentMarkdown}
                  </div>

                  {activeLesson.codeExamples.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-500">
                        <Code className="h-4 w-4" /> Applied Example
                      </h3>
                      {activeLesson.codeExamples.map((ex, i) => (
                        <div key={i} className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-slate-100">
                          <p className="mb-2 text-xs font-semibold text-indigo-300">{ex.title}</p>
                          <pre className="overflow-x-auto font-mono text-xs leading-relaxed">{ex.code}</pre>
                          <p className="mt-2 text-xs text-slate-400">{ex.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeLesson.practiceQuestions.length > 0 && (
                    <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                      <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-500">
                        <HelpCircle className="h-4 w-4" /> Concept Check
                      </h3>
                      {activeLesson.practiceQuestions.map((pq, qIdx) => {
                        const picked = selectedPracticeAnswer[qIdx];
                        return (
                          <div key={qIdx} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/70">
                            <p className="text-sm font-semibold">{pq.prompt}</p>
                            <div className="mt-3 grid gap-2">
                              {pq.options.map((opt, optIdx) => {
                                const isPicked = picked === optIdx;
                                const isCorrect = optIdx === pq.correctIndex;
                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    onClick={() => setSelectedPracticeAnswer({ ...selectedPracticeAnswer, [qIdx]: optIdx })}
                                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                                      picked !== undefined
                                        ? isCorrect
                                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                          : isPicked
                                          ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                                          : 'border-slate-200 dark:border-slate-800'
                                        : 'border-slate-200 hover:border-indigo-500 dark:border-slate-800'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {picked !== undefined && (
                              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                                <strong>Explanation:</strong> {pq.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-500">Select a lesson on the left to begin.</p>
              )}
            </Card>
          </div>
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : modules.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No matching modules found"
          description="Try clearing your search or switching category/difficulty filters."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => {
            const pct = mod.lessonCount > 0 ? Math.round((mod.completedCount / mod.lessonCount) * 100) : 0;
            return (
              <Card
                key={mod._id}
                className="flex flex-col justify-between transition hover:border-indigo-500/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="indigo" className="capitalize">{mod.category}</Badge>
                    <Badge variant="neutral" className="capitalize">{mod.level}</Badge>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{mod.completedCount}/{mod.lessonCount} lessons</span>
                      <span>~{mod.estimatedHours}h</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                  <Button size="sm" variant="outline" className="w-full" onClick={() => openModule(mod)}>
                    Open Module <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
