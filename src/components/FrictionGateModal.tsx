import React, { useEffect, useState } from 'react';
import { Lock, ShieldAlert, Timer, X } from 'lucide-react';
import { DistractionApp } from '../types';

interface FrictionGateModalProps {
  app: DistractionApp | null;
  isFocusRunning: boolean;
  isStrictScheduleActive: boolean;
  onClose: () => void;
  onResist: (appId: string) => void;
  onGrantPass: (appId: string, minutes: number) => void;
}

const REASONS = [
  'Habitual reflex / muscle memory',
  'Feeling stuck on current study task',
  'Taking a deliberate short break',
  'Looking up a specific lecture or resource',
];

export const FrictionGateModal: React.FC<FrictionGateModalProps> = ({
  app,
  isFocusRunning,
  isStrictScheduleActive,
  onClose,
  onResist,
  onGrantPass,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(10);
  const [selectedReason, setSelectedReason] = useState<string>(REASONS[0]);

  useEffect(() => {
    if (!app) return;
    setSecondsLeft(app.frictionSeconds || 10);
    setSelectedReason(REASONS[0]);
  }, [app]);

  useEffect(() => {
    if (!app || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [app, secondsLeft]);

  if (!app) return null;

  const remainingBudget = Math.max(0, app.dailyLimitMinutes - app.usedMinutesToday);
  const isHardBlocked =
    Boolean(app.permanentBlock) ||
    app.category === 'Adult' ||
    app.dailyLimitMinutes === 0 ||
    remainingBudget <= 0 ||
    (isFocusRunning && app.strictDuringFocus) ||
    isStrictScheduleActive;

  const passMinutes = Math.min(5, remainingBudget);
  const breathPhase = secondsLeft % 4 === 0 || secondsLeft % 4 === 3 ? 'Inhale slowly' : 'Exhale steadily';

  const handleResist = () => {
    onResist(app.id);
    onClose();
  };

  const handleProceed = () => {
    if (isHardBlocked || secondsLeft > 0 || passMinutes <= 0) return;
    onGrantPass(app.id, passMinutes);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="friction-gate-title"
    >
      <div className="w-full max-w-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8 rounded-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Mindful pause · {app.domain} · {app.category}
            </p>
            <h2
              id="friction-gate-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Pause before opening {app.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResist}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label="Close and return to study"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Breathing Counter */}
        <div className="mt-6 flex items-center gap-5 border-y border-slate-200 py-5 dark:border-slate-800">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-slate-200 dark:text-slate-800"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 34}
                strokeDashoffset={
                  2 * Math.PI * 34 * (1 - secondsLeft / Math.max(1, app.frictionSeconds || 10))
                }
                className="text-blue-700 transition-all duration-700 dark:text-blue-400"
              />
            </svg>
            <span className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-50">
              {secondsLeft}s
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {secondsLeft > 0 ? breathPhase : 'Pause complete — choose deliberately'}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {app.dailyLimitMinutes === 0
                ? `${app.name} is set to strict all-day block.`
                : `${remainingBudget}m remaining of your ${app.dailyLimitMinutes}m daily budget today.`}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Urges resisted today: <span className="font-mono">{app.urgesResistedToday}</span>
            </p>
          </div>
        </div>

        {/* Hard block explanation or reason prompt */}
        {isHardBlocked ? (
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 p-4 dark:border-red-900/50 dark:bg-red-950/30">
            {isFocusRunning || isStrictScheduleActive ? (
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
            )}
            <div className="text-sm text-red-900 dark:text-red-200">
              <p className="font-medium">
                {app.permanentBlock || app.category === 'Adult'
                  ? `${app.name} is permanently blocked`
                  : isFocusRunning && app.strictDuringFocus
                    ? 'Locked during your active focus block'
                    : isStrictScheduleActive
                      ? 'Locked by an active study schedule'
                      : app.dailyLimitMinutes === 0
                        ? `${app.name} is strictly blocked today`
                        : `Daily ${app.dailyLimitMinutes}m budget exhausted`}
              </p>
              <p className="mt-1 text-xs text-red-800/90 dark:text-red-300/90">
                {app.name.includes('YouTube')
                  ? 'Shorts & feeds stay blocked. Need a class video? Open the Distraction-Free Lecture Player instead.'
                  : 'Close the urge and return to your current study task.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Check in with your intention
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    selectedReason === reason
                      ? 'border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!isHardBlocked ? (
            <button
              type="button"
              disabled={secondsLeft > 0}
              onClick={handleProceed}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Timer className="h-4 w-4" />
              {secondsLeft > 0
                ? `Wait ${secondsLeft}s for ${passMinutes}m pass`
                : `Allow ${passMinutes}m Timed Pass`}
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Timed passes unavailable while locked
            </span>
          )}

          <button
            type="button"
            onClick={handleResist}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            Return to Study
          </button>
        </div>
      </div>
    </div>
  );
};
