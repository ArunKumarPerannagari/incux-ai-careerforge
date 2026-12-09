import React, { useEffect, useState } from 'react';
import { Map, RefreshCw, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { apiRequest, ApiError } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button, Card, Badge, Input, ProgressBar, EmptyState } from '../../components/ui/Primitives';

interface RoadmapTask {
  id: string;
  title: string;
  type: string;
  estimatedMinutes: number;
  completed: boolean;
}

interface RoadmapMilestone {
  title: string;
  weekNumber: number;
  focusArea: string;
  status: 'pending' | 'in_progress' | 'completed';
  tasks: RoadmapTask[];
}

interface RoadmapData {
  _id: string;
  targetRole: string;
  weeklyHours: number;
  generationMode: string;
  summary: string;
  milestones: RoadmapMilestone[];
}

export function RoadmapPage() {
  const { toast } = useToast();
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [weeklyHours, setWeeklyHours] = useState('12');
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    try {
      const res = await apiRequest<{ roadmap: RoadmapData | null }>('/roadmap');
      setRoadmap(res.roadmap);
      if (res.roadmap) {
        setTargetRole(res.roadmap.targetRole);
        setWeeklyHours(String(res.roadmap.weeklyHours));
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to load career roadmap', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest<{ roadmap: RoadmapData }>('/roadmap/generate', {
        method: 'POST',
        body: JSON.stringify({ targetRole, weeklyHours: Number(weeklyHours) }),
      });
      setRoadmap(res.roadmap);
      toast('Personalized career roadmap updated!', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to generate roadmap', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleTask = async (taskId: string, completed: boolean) => {
    try {
      const res = await apiRequest<{ roadmap: RoadmapData }>(`/roadmap/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      });
      setRoadmap(res.roadmap);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to update task', 'error');
    }
  };

  const totalTasks = roadmap?.milestones.reduce((s, m) => s + m.tasks.length, 0) || 0;
  const doneTasks = roadmap?.milestones.reduce((s, m) => s + m.tasks.filter((t) => t.completed).length, 0) || 0;
  const overallPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="violet">
            <Sparkles className="h-3 w-3" /> Adaptive Study Plan
          </Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Personalized AI Career Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Weekly milestones calibrated to your skill gaps, readiness scores, and weekly hours.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-wrap items-end gap-2">
          <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
          <Input
            label="Hrs/Week"
            type="number"
            min={2}
            max={60}
            className="w-24"
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(e.target.value)}
          />
          <Button type="submit" loading={generating}>
            <RefreshCw className="h-4 w-4" /> {roadmap ? 'Regenerate' : 'Generate Roadmap'}
          </Button>
        </form>
      </div>

      {roadmap ? (
        <>
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold">
                  {roadmap.targetRole} · {roadmap.weeklyHours} hrs/week
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{roadmap.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={roadmap.generationMode === 'gemini' ? 'violet' : 'neutral'}>
                  {roadmap.generationMode === 'gemini' ? 'Gemini AI' : 'Local Practice Mode'}
                </Badge>
                <Badge variant="indigo">
                  {doneTasks}/{totalTasks} Tasks Completed ({overallPct}%)
                </Badge>
              </div>
            </div>
            <ProgressBar value={overallPct} />
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            {roadmap.milestones.map((ms) => (
              <Card key={ms.weekNumber} className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={ms.status === 'completed' ? 'success' : ms.status === 'in_progress' ? 'indigo' : 'neutral'}>
                    Week {ms.weekNumber} · {ms.status.replace('_', ' ')}
                  </Badge>
                  <span className="text-xs text-slate-500">{ms.focusArea}</span>
                </div>
                <h3 className="font-display text-base font-bold">{ms.title}</h3>
                <div className="space-y-2 pt-1">
                  {ms.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTask(task.id, !task.completed)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs transition hover:border-indigo-500/40 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2.5">
                        {task.completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className={task.completed ? 'line-through text-slate-400' : 'font-medium'}>
                          {task.title}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 text-[11px] text-slate-500">{task.estimatedMinutes}m</span>
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          icon={<Map className="h-6 w-6" />}
          title="No career roadmap generated yet"
          description="Set your target role and weekly study hours above to build your personalized 4-week plan."
          action={
            <Button onClick={() => handleGenerate()} loading={generating}>
              Generate My Roadmap
            </Button>
          }
        />
      )}
    </div>
  );
}
