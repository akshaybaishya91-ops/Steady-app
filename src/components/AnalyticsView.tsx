import React, { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { DistractionApp, FocusSession, SteadyState } from '../types';
import { getPastDateStr, getTodayDateStr } from '../store/useSteadyStore';

interface AnalyticsViewProps {
  state: SteadyState;
  sessions: FocusSession[];
  apps: DistractionApp[];
  dailyGoalMinutes: number;
  onSetDailyGoal: (minutes: number) => void;
  onResetAll: () => void;
  onImportState: (data: SteadyState) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  state,
  sessions,
  apps,
  dailyGoalMinutes,
  onSetDailyGoal,
  onResetAll,
  onImportState,
}) => {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const last7Days = useMemo(() => {
    const days: { date: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = getPastDateStr(i);
      const d = new Date(`${dateStr}T12:00:00`);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const minutes = sessions
        .filter((s) => s.date === dateStr)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      days.push({ date: dateStr, label, minutes });
    }
    return days;
  }, [sessions]);

  const totalWeekMinutes = last7Days.reduce((sum, d) => sum + d.minutes, 0);
  const urgesResistedToday = apps.reduce((sum, a) => sum + a.urgesResistedToday, 0);
  const estMinutesSavedToday = urgesResistedToday * 15;

  // Compute real consecutive study streak ending today or yesterday
  const studyStreakDays = useMemo(() => {
    const datesWithFocus = new Set(sessions.map((s) => s.date));
    let streak = 0;
    const today = getTodayDateStr();
    const startOffset = datesWithFocus.has(today) ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      if (datesWithFocus.has(getPastDateStr(i))) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, [sessions]);

  const subjectTotals = useMemo(() => {
    const map = new Map<string, number>();
    sessions.forEach((s) => {
      map.set(s.subject, (map.get(s.subject) ?? 0) + s.durationMinutes);
    });
    const list = Array.from(map.entries())
      .map(([subject, minutes]) => ({ subject, minutes }))
      .sort((a, b) => b.minutes - a.minutes);
    const maxMins = Math.max(1, list[0]?.minutes ?? 1);
    return { list, maxMins };
  }, [sessions]);

  const modeTotals = useMemo(() => {
    const counts = { study: 0, work: 0, unlisted: 0 };
    sessions.forEach((s) => {
      const m = s.mode ?? 'study';
      counts[m] += s.durationMinutes;
    });
    const total = Math.max(1, counts.study + counts.work + counts.unlisted);
    return { counts, total };
  }, [sessions]);

  const maxChartMins = Math.max(
    dailyGoalMinutes,
    ...last7Days.map((d) => d.minutes),
    60
  );

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steady-backup-${getTodayDateStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as SteadyState;
        if (parsed && Array.isArray(parsed.apps) && Array.isArray(parsed.sessions)) {
          onImportState(parsed);
          setImportStatus('Backup restored.');
        } else {
          setImportStatus('Invalid backup file.');
        }
      } catch {
        setImportStatus('Could not parse JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4 rounded-xl">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">7-Day Study Total</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {(totalWeekMinutes / 60).toFixed(1)}h
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Study Streak</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {studyStreakDays} {studyStreakDays === 1 ? 'day' : 'days'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Urges Resisted Today</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
            {urgesResistedToday}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Est. Scroll Avoided</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
            ~{estMinutesSavedToday}m
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Focus Bar Chart */}
        <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7 rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                7-Day Focus Minutes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily goal target: <span className="font-mono">{dailyGoalMinutes}m</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="goal-mins" className="text-xs text-slate-500 dark:text-slate-400">
                Daily Goal
              </label>
              <select
                id="goal-mins"
                value={dailyGoalMinutes}
                onChange={(e) => onSetDailyGoal(Number(e.target.value))}
                className="h-8 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={60}>60m</option>
                <option value={120}>120m</option>
                <option value={180}>180m</option>
                <option value={240}>240m</option>
                <option value={300}>300m</option>
              </select>
            </div>
          </div>

          <div className="relative mt-6 h-56 pt-6">
            {/* Goal reference line */}
            <div
              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-slate-300 dark:border-slate-700"
              style={{
                bottom: `${Math.min(100, (dailyGoalMinutes / maxChartMins) * 100) * 0.78 + 20}%`,
              }}
            >
              <span className="bg-white pr-2 font-mono text-[10px] text-slate-400 dark:bg-slate-900">
                Goal {dailyGoalMinutes}m
              </span>
            </div>

            <div className="grid h-full grid-cols-7 items-end gap-3">
              {last7Days.map((day) => {
                const heightPct = Math.max(4, Math.round((day.minutes / maxChartMins) * 100));
                const metGoal = day.minutes >= dailyGoalMinutes;
                const isHovered = hoveredDay === day.date;
                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(day.date)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex h-full flex-col items-center justify-end"
                  >
                    <span className="mb-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {day.minutes > 0 ? `${day.minutes}m` : '0m'}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className={`w-full max-w-[40px] rounded-t-md transition-colors ${
                          metGoal
                            ? 'bg-blue-700 dark:bg-blue-500'
                            : isHovered
                              ? 'bg-slate-400 dark:bg-slate-500'
                              : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mode & Subject Breakdown */}
        <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5 rounded-xl">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Time by Mode & Subject
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Study ({modeTotals.counts.study}m) · Work ({modeTotals.counts.work}m) · Unlisted ({modeTotals.counts.unlisted}m)
          </p>

          <div className="mt-5 space-y-4">
            {subjectTotals.list.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                Complete a focus block to see subject totals.
              </p>
            ) : (
              subjectTotals.list.map((item) => (
                <div key={item.subject}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.subject}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {item.minutes}m
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full bg-blue-700 dark:bg-blue-500"
                      style={{ width: `${Math.round((item.minutes / subjectTotals.maxMins) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Session Log Table */}
      <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Completed Focus Log
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All sessions are stored locally in your browser with zero tracking
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Data
            </button>
          </div>
        </div>

        {importStatus && (
          <p className="mt-2 text-xs text-blue-700 dark:text-blue-400">{importStatus}</p>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Subject</th>
                <th className="py-2.5 px-3">Task</th>
                <th className="py-2.5 px-3 text-right">Duration</th>
                <th className="py-2.5 pl-3 text-right">Tab Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {sessions.slice(0, 15).map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {s.date}
                  </td>
                  <td className="py-3 px-3 text-xs capitalize text-slate-600 dark:text-slate-300">
                    {s.mode ?? 'study'}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-slate-900 dark:text-slate-100">
                    {s.subject}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                    {s.taskTitle}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                    {s.durationMinutes}m
                  </td>
                  <td className="py-3 pl-3 text-right text-xs">
                    <span
                      className={
                        s.tabSwitches === 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {s.tabSwitches === 0 ? 'Unbroken' : `${s.tabSwitches} tab leaves`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
