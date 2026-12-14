import React, { useRef, useState } from 'react';
import {
  Check,
  EyeOff,
  Lock,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  SkipBack,
  SkipForward,
  Trash2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AmbientSoundType,
  DistractionApp,
  ExamType,
  FocusMode,
  FocusSession,
  StudyTask,
  TimerPresetId,
} from '../types';
import { getDaysUntilExam, getExamProfile } from '../data/examMotivation';

export interface LocalTrack {
  id: string;
  name: string;
  url: string;
}

interface FocusTimerViewProps {
  activeMode: FocusMode;
  onSelectMode: (mode: FocusMode) => void;
  tasks: StudyTask[];
  activeTaskId: string | null;
  apps: DistractionApp[];
  strictExamMode: boolean;
  tabSwitchAlerts: boolean;
  pauseOnTabSwitch: boolean;
  todayFocusMinutes: number;
  dailyGoalMinutes: number;
  steadyCoins: number;
  rewardClaimedToday: boolean;
  examType: ExamType;
  customExamName: string;
  examDate: string;
  onOpenRewards: () => void;
  todaySessions: FocusSession[];
  isRunning: boolean;
  phase: 'focus' | 'break';
  preset: TimerPresetId;
  customMinutes: number;
  secondsLeft: number;
  totalPhaseSeconds: number;
  tabSwitchesInSession: number;
  ambientType: AmbientSoundType;
  audioVolume: number;
  localTracks: LocalTrack[];
  activeLocalTrackIndex: number;
  isLocalPlaying: boolean;
  onSelectAmbient: (type: AmbientSoundType) => void;
  onChangeVolume: (vol: number) => void;
  onUploadLocalTracks: (files: FileList) => void;
  onToggleLocalPlay: () => void;
  onSelectLocalTrack: (index: number) => void;
  onSelectPreset: (preset: TimerPresetId, customMins?: number) => void;
  onToggleRunning: () => void;
  onResetTimer: () => void;
  onSkipPhase: () => void;
  onSetActiveTask: (id: string | null) => void;
  onAddTask: (title: string, subject: string, estimatedBlocks: number, mode: FocusMode) => void;
  onToggleTaskComplete: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateSettings: (patch: { strictExamMode?: boolean; tabSwitchAlerts?: boolean; pauseOnTabSwitch?: boolean }) => void;
  onOpenFrictionGate: (app: DistractionApp) => void;
}

const MODE_OPTIONS: { id: FocusMode; label: string; subtitle: string }[] = [
  { id: 'study', label: 'Study', subtitle: 'Exams, lectures & coursework' },
  { id: 'work', label: 'Work', subtitle: 'Projects, coding & career' },
  { id: 'unlisted', label: 'Unlisted', subtitle: 'Reading, personal & misc' },
];

const PRESETS: { id: TimerPresetId; label: string; focusMin: number; breakMin: number }[] = [
  { id: 'pomodoro', label: 'Pomodoro 25/5', focusMin: 25, breakMin: 5 },
  { id: 'deep', label: 'Deep Work 50/10', focusMin: 50, breakMin: 10 },
  { id: 'exam', label: 'Exam Block 90/20', focusMin: 90, breakMin: 20 },
  { id: 'custom', label: 'Custom', focusMin: 40, breakMin: 10 },
];

const MUSIC_OPTIONS: { id: AmbientSoundType; label: string }[] = [
  { id: 'lofi_chords', label: 'Lo-Fi Chords' },
  { id: 'ambient_piano', label: 'Felt Piano' },
  { id: 'synth_pad', label: 'Ambient Pad' },
];

const NOISE_OPTIONS: { id: AmbientSoundType; label: string }[] = [
  { id: 'none', label: 'Silent' },
  { id: 'brown', label: 'Brown Noise' },
  { id: 'pink', label: 'Pink Noise' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'binaural', label: '40Hz Focus' },
];

export const FocusTimerView: React.FC<FocusTimerViewProps> = ({
  activeMode,
  onSelectMode,
  tasks,
  activeTaskId,
  apps,
  strictExamMode,
  tabSwitchAlerts,
  pauseOnTabSwitch,
  todayFocusMinutes,
  dailyGoalMinutes,
  steadyCoins,
  rewardClaimedToday,
  examType,
  customExamName,
  examDate,
  onOpenRewards,
  todaySessions,
  isRunning,
  phase,
  preset,
  customMinutes,
  secondsLeft,
  totalPhaseSeconds,
  tabSwitchesInSession,
  ambientType,
  audioVolume,
  localTracks,
  activeLocalTrackIndex,
  isLocalPlaying,
  onSelectAmbient,
  onChangeVolume,
  onUploadLocalTracks,
  onToggleLocalPlay,
  onSelectLocalTrack,
  onSelectPreset,
  onToggleRunning,
  onResetTimer,
  onSkipPhase,
  onSetActiveTask,
  onAddTask,
  onToggleTaskComplete,
  onDeleteTask,
  onUpdateSettings,
  onOpenFrictionGate,
}) => {
  const [taskFilter, setTaskFilter] = useState<'all' | FocusMode>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskMode, setNewTaskMode] = useState<FocusMode>(activeMode);
  const [newTaskBlocks, setNewTaskBlocks] = useState(2);
  const [showAddTask, setShowAddTask] = useState(false);

  const [audioTab, setAudioTab] = useState<'music' | 'ambient'>('music');
  const musicInputRef = useRef<HTMLInputElement | null>(null);

  // Strict exit confirmation modal state
  const [showStrictExit, setShowStrictExit] = useState(false);
  const [exitPhrase, setExitPhrase] = useState('');

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress =
    totalPhaseSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalPhaseSeconds)) : 0;

  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  const handlePrimaryTimerClick = () => {
    if (isRunning && strictExamMode && phase === 'focus') {
      setExitPhrase('');
      setShowStrictExit(true);
      return;
    }
    onToggleRunning();
  };

  const handleConfirmStrictExit = (e: React.FormEvent) => {
    e.preventDefault();
    if (exitPhrase.trim().toLowerCase() === 'exit focus') {
      setShowStrictExit(false);
      setExitPhrase('');
      onToggleRunning();
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const fallbackLabel =
      newTaskMode === 'work' ? 'Work Project' : newTaskMode === 'unlisted' ? 'Personal' : 'General Study';
    onAddTask(newTaskTitle, newTaskSubject || fallbackLabel, newTaskBlocks, newTaskMode);
    setNewTaskTitle('');
    setNewTaskSubject('');
    setNewTaskBlocks(2);
    setShowAddTask(false);
  };

  const visibleTasks =
    taskFilter === 'all' ? tasks : tasks.filter((t) => (t.mode ?? 'study') === taskFilter);

  const goalPct = Math.min(100, Math.round((todayFocusMinutes / Math.max(1, dailyGoalMinutes)) * 100));
  const examProfile = getExamProfile(examType);
  const examLabel =
    examType === 'custom' && customExamName.trim() ? customExamName.trim() : examProfile.label;
  const daysLeft = getDaysUntilExam(examDate);
  const examQuote = rewardClaimedToday ? examProfile.completionMessage : examProfile.quotes[0];

  const activeModeLabel = MODE_OPTIONS.find((m) => m.id === activeMode)?.label ?? 'Study';
  const currentLocalTrack = localTracks[activeLocalTrackIndex] ?? null;

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 gap-4 border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4 sm:p-5 rounded-xl">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Focused today</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50">
            {todayFocusMinutes}m <span className="text-xs font-normal text-slate-500">/ {dailyGoalMinutes}m</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Daily reward (+100 coins)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50">
            {rewardClaimedToday ? 'Earned' : `${goalPct}%`}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Steady Coins</p>
          <button
            type="button"
            onClick={onOpenRewards}
            className="mt-1 font-mono text-xl font-semibold text-amber-600 hover:underline dark:text-amber-400"
          >
            {steadyCoins}
          </button>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Target exam</p>
          <button
            type="button"
            onClick={onOpenRewards}
            className="mt-1 text-left text-xl font-semibold text-slate-900 hover:underline dark:text-slate-50"
          >
            {examLabel}
            {daysLeft !== null && daysLeft >= 0 && (
              <span className="ml-1.5 font-mono text-xs font-normal text-slate-500">
                {daysLeft}d left
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Exam Motivation Strip */}
      <div className="flex flex-col gap-2 border border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between rounded-xl">
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <span className="font-semibold text-blue-700 dark:text-blue-400">{examLabel} Focus:</span>{' '}
          {examQuote}
        </p>
        <button
          type="button"
          onClick={onOpenRewards}
          className="text-xs font-semibold text-blue-700 underline-offset-4 hover:underline dark:text-blue-400 whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          Change Exam / Target
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 Columns: Mode Switch, Focus Timer & Music/Sound Player */}
        <section className="flex flex-col justify-between border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7 rounded-xl">
          {/* 3 Session Modes (Study / Work / Unlisted) + Preset Tabs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                role="group"
                aria-label="Focus mode"
              >
                {MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectMode(opt.id);
                      setNewTaskMode(opt.id);
                    }}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeMode === opt.id
                        ? 'bg-blue-700 text-white dark:bg-blue-600'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {MODE_OPTIONS.find((m) => m.id === activeMode)?.subtitle}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                role="tablist"
                aria-label="Timer preset"
              >
                {PRESETS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={preset === item.id}
                    disabled={isRunning}
                    onClick={() => onSelectPreset(item.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed ${
                      preset === item.id
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {preset === 'custom' && !isRunning && (
                <div className="flex items-center gap-2">
                  <label htmlFor="custom-mins" className="text-xs text-slate-500 dark:text-slate-400">
                    Minutes
                  </label>
                  <input
                    id="custom-mins"
                    type="number"
                    min={5}
                    max={180}
                    value={customMinutes}
                    onChange={(e) =>
                      onSelectPreset('custom', Math.max(5, Math.min(180, Number(e.target.value) || 25)))
                    }
                    className="h-8 w-16 rounded-md border border-slate-200 bg-white px-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Center Timer Dial */}
          <div className="my-7 flex flex-col items-center text-center">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {phase === 'focus' ? `${activeModeLabel} Focus Session` : 'Scheduled Recovery Break'}
              {activeTask ? ` · ${activeTask.subject}` : ''}
              {` · ${todaySessions.length} ${todaySessions.length === 1 ? 'block' : 'blocks'} today`}
            </p>

            <div className="relative mt-5 flex h-64 w-64 items-center justify-center">
              <svg className="h-64 w-64 -rotate-90" viewBox="0 0 256 256">
                <circle
                  cx="128"
                  cy="128"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="128"
                  cy="128"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className={`transition-all duration-500 ${
                    phase === 'focus'
                      ? 'text-blue-700 dark:text-blue-500'
                      : 'text-emerald-600 dark:text-emerald-500'
                  }`}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
                <span className="font-mono text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {formattedTime}
                </span>
                <span className="mt-2 max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400">
                  {activeTask ? activeTask.title : `Mode: ${activeModeLabel}`}
                </span>
              </div>
            </div>

            {/* Timer Action Controls */}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrimaryTimerClick}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isRunning
                  ? strictExamMode && phase === 'focus'
                    ? 'Pause (Locked)'
                    : 'Pause'
                  : `Start ${activeModeLabel}`}
              </button>

              <button
                type="button"
                onClick={onResetTimer}
                disabled={isRunning && strictExamMode && phase === 'focus'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Reset timer"
                title="Reset timer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onSkipPhase}
                disabled={isRunning && strictExamMode && phase === 'focus'}
                className="inline-flex h-11 items-center rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {phase === 'focus' ? 'Take Break' : 'Back to Focus'}
              </button>
            </div>

            {tabSwitchesInSession > 0 && (
              <p className="mt-4 text-xs text-amber-700 dark:text-amber-400">
                Tab-switch monitor: left tab{' '}
                <span className="font-mono font-medium">{tabSwitchesInSession}</span>{' '}
                {tabSwitchesInSession === 1 ? 'time' : 'times'} during this session
              </p>
            )}
          </div>

          {/* Bottom Controls: Strict Mode + Focus Music & Ambient Sound Player */}
          <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ strictExamMode: !strictExamMode })}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    strictExamMode
                      ? 'border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {strictExamMode ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  Strict Lock: {strictExamMode ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ pauseOnTabSwitch: !pauseOnTabSwitch })}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    pauseOnTabSwitch
                      ? 'border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-200'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Auto-Pause on Tab Leave: {pauseOnTabSwitch ? 'On' : 'Off'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSettings({ tabSwitchAlerts: !tabSwitchAlerts })}
                className="text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
              >
                Return nudge chime: {tabSwitchAlerts ? 'Enabled' : 'Muted'}
              </button>
            </div>

            {/* Focus Music & Ambient Audio Deck */}
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setAudioTab('music')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        audioTab === 'music'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Music className="h-3.5 w-3.5" />
                      Focus Music
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudioTab('ambient')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        audioTab === 'ambient'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Ambient Noise
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {ambientType === 'none' && !isLocalPlaying ? (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                  )}
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioVolume}
                    onChange={(e) => onChangeVolume(Number(e.target.value))}
                    aria-label="Music and sound volume"
                    className="h-1.5 w-24 cursor-pointer accent-blue-700 dark:accent-blue-500"
                  />
                </div>
              </div>

              {audioTab === 'music' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MUSIC_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onSelectAmbient(ambientType === opt.id ? 'none' : opt.id)
                        }
                        className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          ambientType === opt.id
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {ambientType === opt.id ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        {opt.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => musicInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Load Your Audio
                    </button>
                    <input
                      ref={musicInputRef}
                      type="file"
                      accept="audio/*"
                      multiple
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          onUploadLocalTracks(e.target.files);
                        }
                      }}
                      className="hidden"
                    />
                  </div>

                  {localTracks.length > 0 && currentLocalTrack && (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                          {currentLocalTrack.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Track <span className="font-mono">{activeLocalTrackIndex + 1}/{localTracks.length}</span> · Local audio
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectLocalTrack(
                              (activeLocalTrackIndex - 1 + localTracks.length) % localTracks.length
                            )
                          }
                          aria-label="Previous track"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                          <SkipBack className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={onToggleLocalPlay}
                          aria-label={isLocalPlaying ? 'Pause track' : 'Play track'}
                          className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600"
                        >
                          {isLocalPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSelectLocalTrack((activeLocalTrackIndex + 1) % localTracks.length)
                          }
                          aria-label="Next track"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                          <SkipForward className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {NOISE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectAmbient(opt.id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        ambientType === opt.id
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right 5 Columns: Study / Work / Unlisted Task Queue + Quick Distraction Check */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Task Queue */}
          <section className="flex-1 border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                  Focus Queue
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Organize tasks across Study, Work, and Unlisted
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewTaskMode(activeMode);
                  setShowAddTask((v) => !v);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            {/* Filter by All / Study / Work / Unlisted */}
            <div className="mt-3 inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['all', 'study', 'work', 'unlisted'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTaskFilter(tab)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    taskFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {showAddTask && (
              <form
                onSubmit={handleCreateTask}
                className="mt-4 space-y-3 border-y border-slate-200 py-4 dark:border-slate-800"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Task title..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newTaskMode}
                    onChange={(e) => setNewTaskMode(e.target.value as FocusMode)}
                    className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="study">Study</option>
                    <option value="work">Work</option>
                    <option value="unlisted">Unlisted</option>
                  </select>
                  <input
                    type="text"
                    value={newTaskSubject}
                    onChange={(e) => setNewTaskSubject(e.target.value)}
                    placeholder={
                      newTaskMode === 'work'
                        ? 'Project (e.g. Client App)'
                        : newTaskMode === 'unlisted'
                          ? 'Label (e.g. Personal)'
                          : 'Subject (e.g. Calculus)'
                    }
                    className="h-10 min-w-[120px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newTaskBlocks}
                    onChange={(e) => setNewTaskBlocks(Number(e.target.value) || 1)}
                    title="Estimated focus blocks"
                    className="h-10 w-14 rounded-lg border border-slate-200 bg-white px-2 text-center font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {visibleTasks.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No tasks in this view.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddTask(true)}
                    className="mt-2 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Add a task
                  </button>
                </div>
              ) : (
                visibleTasks.map((task) => {
                  const isActive = task.id === activeTaskId;
                  const modeLabel =
                    task.mode === 'work' ? 'Work' : task.mode === 'unlisted' ? 'Unlisted' : 'Study';
                  return (
                    <div
                      key={task.id}
                      className={`flex items-start justify-between gap-3 py-3 transition-colors ${
                        isActive ? 'bg-blue-50/50 -mx-2 px-2 rounded-lg dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTaskComplete(task.id)}
                          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            task.completed
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 hover:border-blue-700 dark:border-slate-600'
                          }`}
                        >
                          {task.completed && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSetActiveTask(isActive ? null : task.id);
                            if (!isActive && task.mode) {
                              onSelectMode(task.mode);
                            }
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`text-sm font-medium ${
                              task.completed
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {modeLabel} · {task.subject} ·{' '}
                            <span className="font-mono">
                              {task.completedBlocks}/{task.estimatedBlocks}
                            </span>{' '}
                            blocks{isActive ? ' · Selected' : ''}
                          </p>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Quick Mindful Shield Launcher */}
          <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Urge Intercept
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tempted to open a distracting app? Run a 15s mindful check-in first.
                </p>
              </div>
              <Shield className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {apps.slice(0, 4).map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onOpenFrictionGate(app)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {app.name}
                  <span className="font-mono text-slate-400">
                    {app.dailyLimitMinutes === 0
                      ? '0m'
                      : `${Math.max(0, app.dailyLimitMinutes - app.usedMinutesToday)}m`}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Strict Lock Exit Modal */}
      {showStrictExit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmStrictExit}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Strict Lock is active
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Type <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">exit focus</span> to pause this session early.
            </p>
            <input
              type="text"
              value={exitPhrase}
              onChange={(e) => setExitPhrase(e.target.value)}
              placeholder="exit focus"
              autoFocus
              className="mt-4 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStrictExit(false)}
                className="h-10 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
              >
                Keep Focusing
              </button>
              <button
                type="submit"
                disabled={exitPhrase.trim().toLowerCase() !== 'exit focus'}
                className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Unlock & Pause
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
