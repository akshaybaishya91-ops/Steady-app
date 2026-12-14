import React, { useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { DayOfWeek, FocusSchedule } from '../types';
import { isScheduleActiveNow } from '../store/useSteadyStore';

interface SchedulesViewProps {
  schedules: FocusSchedule[];
  onAddSchedule: (sched: Omit<FocusSchedule, 'id'>) => void;
  onUpdateSchedule: (id: string, patch: Partial<FocusSchedule>) => void;
  onDeleteSchedule: (id: string) => void;
}

const ALL_DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SchedulesView: React.FC<SchedulesViewProps> = ({
  schedules,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [days, setDays] = useState<DayOfWeek[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [strictness, setStrictness] = useState<'mindful' | 'strict'>('strict');

  const toggleDay = (d: DayOfWeek) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || days.length === 0) return;
    onAddSchedule({
      name: name.trim(),
      startTime,
      endTime,
      days,
      strictness,
      enabled: true,
    });
    setName('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between rounded-xl">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Recurring Study Schedules
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Automatically enforce strict distraction locks during your daily class prep and deep work windows.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Schedule
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Schedule Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Library Afternoon Study"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`h-9 rounded-md px-3 text-xs font-medium transition-colors ${
                    days.includes(day)
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <select
                value={strictness}
                onChange={(e) => setStrictness(e.target.value as 'mindful' | 'strict')}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="strict">Strict Lock (No Passes)</option>
                <option value="mindful">Mindful Pause Only</option>
              </select>

              <button
                type="submit"
                className="h-9 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                Save Schedule
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Schedule List */}
      <div className="divide-y divide-slate-200 border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        {schedules.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarClock className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              No recurring schedules yet. Add a morning or evening study routine above.
            </p>
          </div>
        ) : (
          schedules.map((sched) => {
            const activeNow = isScheduleActiveNow(sched);
            return (
              <div
                key={sched.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {sched.startTime} – {sched.endTime}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{sched.strictness === 'strict' ? 'Strict lock' : 'Mindful pause'}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        activeNow
                          ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {activeNow ? 'Active now' : sched.enabled ? 'Scheduled' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {sched.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {sched.days.join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSchedule(sched.id, {
                        strictness: sched.strictness === 'strict' ? 'mindful' : 'strict',
                      })
                    }
                    className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Mode: {sched.strictness === 'strict' ? 'Strict' : 'Mindful'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSchedule(sched.id, { enabled: !sched.enabled })}
                    className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      sched.enabled
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {sched.enabled ? 'Enabled' : 'Disabled'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSchedule(sched.id)}
                    aria-label={`Delete ${sched.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
