import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  Menu,
  Moon,
  Music,
  Pause,
  Shield,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { BlockerView } from './components/BlockerView';
import { FocusTimerView, LocalTrack } from './components/FocusTimerView';
import { FrictionGateModal } from './components/FrictionGateModal';
import { LecturesView } from './components/LecturesView';
import { RewardsView } from './components/RewardsView';
import { SchedulesView } from './components/SchedulesView';
import { getTodayDateStr, isScheduleActiveNow, useSteadyStore } from './store/useSteadyStore';
import { ActivePass, AmbientSoundType, DistractionApp, NavSection, TimerPresetId } from './types';
import { soundEngine } from './utils/soundEngine';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Timer }[] = [
  { id: 'focus', label: 'Focus Timer', icon: Timer },
  { id: 'rewards', label: 'Rewards & Exam', icon: Award },
  { id: 'blocker', label: 'App Budgets', icon: Shield },
  { id: 'lectures', label: 'Lecture Mode', icon: BookOpen },
  { id: 'schedules', label: 'Schedules', icon: CalendarClock },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const PRESET_DURATIONS: Record<TimerPresetId, { focus: number; break: number }> = {
  pomodoro: { focus: 25, break: 5 },
  deep: { focus: 50, break: 10 },
  exam: { focus: 90, break: 20 },
  custom: { focus: 40, break: 10 },
};

export default function App() {
  const {
    state,
    toggleTheme,
    setDailyGoalMinutes,
    setExamConfig,
    redeemReward,
    setActiveMode,
    updateSettings,
    updateShields,
    addApp,
    updateApp,
    deleteApp,
    recordUrgeResisted,
    recordPassUsed,
    addTask,
    toggleTaskComplete,
    deleteTask,
    setActiveTask,
    logFocusSession,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    addLecture,
    updateLectureNotes,
    deleteLecture,
    resetAllData,
    importData,
  } = useSteadyStore();

  const [nav, setNav] = useState<NavSection>('focus');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persistent timer state across views
  const [preset, setPreset] = useState<TimerPresetId>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState<number>(40);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [tabSwitchesInSession, setTabSwitchesInSession] = useState<number>(0);

  // Persistent Focus Music & Ambient Sound state
  const [ambientType, setAmbientType] = useState<AmbientSoundType>('none');
  const [audioVolume, setAudioVolume] = useState<number>(0.6);
  const [localTracks, setLocalTracks] = useState<LocalTrack[]>([]);
  const [activeLocalTrackIndex, setActiveLocalTrackIndex] = useState<number>(0);
  const [isLocalPlaying, setIsLocalPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Mindful Friction Gate & Timed Pass state
  const [gateApp, setGateApp] = useState<DistractionApp | null>(null);
  const [activePass, setActivePass] = useState<ActivePass | null>(null);
  const [passSecondsLeft, setPassSecondsLeft] = useState<number>(0);
  const [passExpiredBanner, setPassExpiredBanner] = useState<string | null>(null);
  const [coinRewardBanner, setCoinRewardBanner] = useState<boolean>(false);

  const totalPhaseSeconds = useMemo(() => {
    if (phase === 'break') {
      return PRESET_DURATIONS[preset].break * 60;
    }
    if (preset === 'custom') return customMinutes * 60;
    return PRESET_DURATIONS[preset].focus * 60;
  }, [phase, preset, customMinutes]);

  const activeTask = state.tasks.find((t) => t.id === state.activeTaskId) ?? null;

  const isStrictScheduleActive = useMemo(() => {
    return state.schedules.some((s) => s.strictness === 'strict' && isScheduleActiveNow(s));
  }, [state.schedules]);

  // Ref for latest completion callback without resetting interval
  const onCompleteRef = useRef<() => void>(() => {});
  onCompleteRef.current = () => {
    soundEngine.playChime('complete');
    if (phase === 'focus') {
      const completedMins = Math.round(totalPhaseSeconds / 60);
      const awarded = logFocusSession(
        {
          durationMinutes: completedMins,
          subject: activeTask?.subject ?? (state.activeMode === 'work' ? 'Work Project' : state.activeMode === 'unlisted' ? 'Personal' : 'General Study'),
          taskTitle: activeTask?.title ?? 'Unbound Focus Block',
          mode: activeTask?.mode ?? state.activeMode,
          preset,
          completedCleanly: tabSwitchesInSession === 0,
          tabSwitches: tabSwitchesInSession,
        },
        activeTask?.id
      );
      if (awarded) {
        setCoinRewardBanner(true);
      }
      setPhase('break');
      setSecondsLeft(PRESET_DURATIONS[preset].break * 60);
      setTabSwitchesInSession(0);
    } else {
      setPhase('focus');
      const nextMins = preset === 'custom' ? customMinutes : PRESET_DURATIONS[preset].focus;
      setSecondsLeft(nextMins * 60);
    }
    setIsRunning(false);
  };

  // Timer interval
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          onCompleteRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Live document title countdown
  useEffect(() => {
    if (!isRunning) {
      document.title = 'Steady — Free Student Focus & Anti-Distraction Workspace';
      return;
    }
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const label = phase === 'focus' ? activeTask?.subject || 'Focus' : 'Break';
    document.title = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · ${label} — Steady`;
  }, [isRunning, secondsLeft, phase, activeTask]);

  // Tab-switch distraction detector via Page Visibility API
  useEffect(() => {
    const handleVisibility = () => {
      if (!isRunning || phase !== 'focus') return;
      if (document.hidden) {
        setTabSwitchesInSession((n) => n + 1);
        if (state.pauseOnTabSwitch) {
          setIsRunning(false);
        }
      } else if (state.tabSwitchAlerts) {
        soundEngine.playChime('nudge');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isRunning, phase, state.pauseOnTabSwitch, state.tabSwitchAlerts]);

  // Timed pass countdown
  useEffect(() => {
    if (!activePass) {
      setPassSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.ceil((activePass.expiresAt - Date.now()) / 1000));
      setPassSecondsLeft(diff);
      if (diff <= 0) {
        soundEngine.playChime('nudge');
        setPassExpiredBanner(`Your ${activePass.durationMinutes}m pass for ${activePass.appName} has ended.`);
        setActivePass(null);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activePass]);

  const handleSelectPreset = (nextPreset: TimerPresetId, nextCustom?: number) => {
    if (isRunning) return;
    setPreset(nextPreset);
    const customVal = nextCustom ?? customMinutes;
    if (nextCustom !== undefined) {
      setCustomMinutes(customVal);
    }
    setPhase('focus');
    setTabSwitchesInSession(0);
    setSecondsLeft(
      (nextPreset === 'custom' ? customVal : PRESET_DURATIONS[nextPreset].focus) * 60
    );
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setTabSwitchesInSession(0);
    setSecondsLeft(totalPhaseSeconds);
  };

  const handleSkipPhase = () => {
    setIsRunning(false);
    setTabSwitchesInSession(0);
    if (phase === 'focus') {
      setPhase('break');
      setSecondsLeft(PRESET_DURATIONS[preset].break * 60);
    } else {
      setPhase('focus');
      setSecondsLeft(
        (preset === 'custom' ? customMinutes : PRESET_DURATIONS[preset].focus) * 60
      );
    }
  };

  const handleGrantPass = (appId: string, minutes: number) => {
    const app = state.apps.find((a) => a.id === appId);
    if (!app) return;
    recordPassUsed(appId, minutes);
    setPassExpiredBanner(null);
    setActivePass({
      appId,
      appName: app.name,
      durationMinutes: minutes,
      expiresAt: Date.now() + minutes * 60 * 1000,
    });
  };

  // Music & Ambient Sound Sync
  useEffect(() => {
    if (ambientType === 'none') {
      soundEngine.stopAmbient();
    } else {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsLocalPlaying(false);
      }
      soundEngine.startAmbient(ambientType, audioVolume);
    }
  }, [ambientType]);

  useEffect(() => {
    soundEngine.setVolume(audioVolume);
    if (audioRef.current) {
      audioRef.current.volume = audioVolume;
    }
  }, [audioVolume]);

  const handleSelectAmbient = (type: AmbientSoundType) => {
    setAmbientType(type);
  };

  const handleUploadLocalTracks = (files: FileList) => {
    const added: LocalTrack[] = Array.from(files).map((file, idx) => ({
      id: `track-${Date.now()}-${idx}`,
      name: file.name.replace(/\.[^/.]+$/, ''),
      url: URL.createObjectURL(file),
    }));
    setLocalTracks((prev) => [...prev, ...added]);
    const nextIdx = localTracks.length;
    setActiveLocalTrackIndex(nextIdx);
    setAmbientType('none');
    soundEngine.stopAmbient();
    window.setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.src = added[0].url;
        audioRef.current.volume = audioVolume;
        void audioRef.current.play();
        setIsLocalPlaying(true);
      }
    }, 20);
  };

  const handleSelectLocalTrack = (index: number) => {
    const track = localTracks[index];
    if (!track) return;
    setActiveLocalTrackIndex(index);
    setAmbientType('none');
    soundEngine.stopAmbient();
    if (audioRef.current) {
      audioRef.current.src = track.url;
      audioRef.current.volume = audioVolume;
      void audioRef.current.play();
      setIsLocalPlaying(true);
    }
  };

  const handleToggleLocalPlay = () => {
    const el = audioRef.current;
    const track = localTracks[activeLocalTrackIndex];
    if (!el || !track) return;
    if (isLocalPlaying) {
      el.pause();
      setIsLocalPlaying(false);
    } else {
      setAmbientType('none');
      soundEngine.stopAmbient();
      if (!el.src) {
        el.src = track.url;
      }
      el.volume = audioVolume;
      void el.play();
      setIsLocalPlaying(true);
    }
  };

  const stopAllAudio = () => {
    setAmbientType('none');
    soundEngine.stopAmbient();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsLocalPlaying(false);
  };

  const today = getTodayDateStr();
  const todaySessions = state.sessions.filter((s) => s.date === today);
  const todayFocusMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const currentNavLabel = NAV_ITEMS.find((item) => item.id === nav)?.label ?? 'Focus Timer';

  const timerDisplayMini = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar (240px) */}
        <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
          <div>
            <div className="px-2 py-1">
              <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Steady
              </span>
            </div>

            <nav className="mt-8 space-y-1" aria-label="Workspace sections">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = nav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNav(item.id)}
                    className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            {(ambientType !== 'none' || isLocalPlaying) && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex min-w-0 items-center gap-2">
                  <Music className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                  <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                    {isLocalPlaying
                      ? localTracks[activeLocalTrackIndex]?.name ?? 'Playing audio'
                      : ambientType === 'lofi_chords'
                        ? 'Lo-Fi Chords'
                        : ambientType === 'ambient_piano'
                          ? 'Felt Piano'
                          : ambientType === 'synth_pad'
                            ? 'Ambient Pad'
                            : ambientType}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={stopAllAudio}
                  aria-label="Stop playing audio"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span>{state.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
              {state.theme === 'dark' ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
            </button>

            <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
              100% Free · Local Privacy
            </p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-50 flex w-64 flex-col justify-between bg-white p-5 dark:bg-slate-900">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    Steady
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Close navigation menu"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="mt-6 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = nav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNav(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-50'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                <span>{state.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
                {state.theme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </button>
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-400 dark:text-slate-500">Steady</span>
                <span className="text-slate-300 dark:text-slate-700">/</span>
                <h1 className="font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                  {currentNavLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {activePass && (
                <div className="hidden items-center gap-2 text-xs text-amber-700 dark:text-amber-400 sm:flex">
                  <span>{activePass.appName} pass:</span>
                  <span className="font-mono font-semibold">
                    {Math.floor(passSecondsLeft / 60)}:{String(passSecondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
              )}

              {nav !== 'focus' && (
                <button
                  type="button"
                  onClick={() => setNav('focus')}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 font-mono text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {isRunning ? `Focusing · ${timerDisplayMini}` : `Timer · ${timerDisplayMini}`}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const firstApp = state.apps[0];
                  if (firstApp) setGateApp(firstApp);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                <Shield className="h-3.5 w-3.5" />
                Pause Urge
              </button>
            </div>
          </header>

          {/* Daily Target Achieved +100 Steady Coins Banner */}
          {coinRewardBanner && (
            <div className="flex items-center justify-between gap-4 border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200 sm:px-8">
              <span>
                Daily focus target achieved — <span className="font-mono font-semibold">+100 Steady Coins</span> added to your balance.
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCoinRewardBanner(false);
                    setNav('rewards');
                  }}
                  className="font-semibold underline-offset-4 hover:underline whitespace-nowrap"
                >
                  Open Rewards
                </button>
                <button
                  type="button"
                  onClick={() => setCoinRewardBanner(false)}
                  className="font-medium underline-offset-4 hover:underline whitespace-nowrap"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Optional Pass Expired Notification */}
          {passExpiredBanner && (
            <div className="flex items-center justify-between gap-4 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 sm:px-8">
              <span>{passExpiredBanner} Ready to get back to your study task?</span>
              <button
                type="button"
                onClick={() => setPassExpiredBanner(null)}
                className="font-semibold underline-offset-4 hover:underline whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Active Workspace Content */}
          <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-8">
            {nav === 'focus' && (
              <FocusTimerView
                activeMode={state.activeMode}
                onSelectMode={setActiveMode}
                tasks={state.tasks}
                activeTaskId={state.activeTaskId}
                apps={state.apps}
                strictExamMode={state.strictExamMode}
                tabSwitchAlerts={state.tabSwitchAlerts}
                pauseOnTabSwitch={state.pauseOnTabSwitch}
                todayFocusMinutes={todayFocusMinutes}
                dailyGoalMinutes={state.dailyGoalMinutes}
                steadyCoins={state.steadyCoins}
                rewardClaimedToday={state.lastDailyRewardDate === today}
                examType={state.examType}
                customExamName={state.customExamName}
                examDate={state.examDate}
                onOpenRewards={() => setNav('rewards')}
                todaySessions={todaySessions}
                isRunning={isRunning}
                phase={phase}
                preset={preset}
                customMinutes={customMinutes}
                secondsLeft={secondsLeft}
                totalPhaseSeconds={totalPhaseSeconds}
                tabSwitchesInSession={tabSwitchesInSession}
                ambientType={ambientType}
                audioVolume={audioVolume}
                localTracks={localTracks}
                activeLocalTrackIndex={activeLocalTrackIndex}
                isLocalPlaying={isLocalPlaying}
                onSelectAmbient={handleSelectAmbient}
                onChangeVolume={setAudioVolume}
                onUploadLocalTracks={handleUploadLocalTracks}
                onToggleLocalPlay={handleToggleLocalPlay}
                onSelectLocalTrack={handleSelectLocalTrack}
                onSelectPreset={handleSelectPreset}
                onToggleRunning={() => setIsRunning((r) => !r)}
                onResetTimer={handleResetTimer}
                onSkipPhase={handleSkipPhase}
                onSetActiveTask={setActiveTask}
                onAddTask={addTask}
                onToggleTaskComplete={toggleTaskComplete}
                onDeleteTask={deleteTask}
                onUpdateSettings={updateSettings}
                onOpenFrictionGate={(app) => setGateApp(app)}
              />
            )}

            {nav === 'rewards' && (
              <RewardsView
                examType={state.examType}
                customExamName={state.customExamName}
                examDate={state.examDate}
                dailyGoalMinutes={state.dailyGoalMinutes}
                todayFocusMinutes={todayFocusMinutes}
                steadyCoins={state.steadyCoins}
                rewardClaimedToday={state.lastDailyRewardDate === today}
                unlockedRewards={state.unlockedRewards}
                coinHistory={state.coinHistory}
                onSetDailyGoal={setDailyGoalMinutes}
                onSetExamConfig={setExamConfig}
                onRedeemReward={redeemReward}
              />
            )}

            {nav === 'blocker' && (
              <BlockerView
                apps={state.apps}
                shields={state.shields}
                isFocusRunning={isRunning && phase === 'focus'}
                onUpdateShields={updateShields}
                onAddApp={addApp}
                onUpdateApp={updateApp}
                onDeleteApp={deleteApp}
                onOpenFrictionGate={(app) => setGateApp(app)}
              />
            )}

            {nav === 'lectures' && (
              <LecturesView
                lectures={state.lectures}
                blockYouTubeShorts={state.shields.blockYouTubeShorts}
                onAddLecture={addLecture}
                onUpdateNotes={updateLectureNotes}
                onDeleteLecture={deleteLecture}
              />
            )}

            {nav === 'schedules' && (
              <SchedulesView
                schedules={state.schedules}
                onAddSchedule={addSchedule}
                onUpdateSchedule={updateSchedule}
                onDeleteSchedule={deleteSchedule}
              />
            )}

            {nav === 'analytics' && (
              <AnalyticsView
                state={state}
                sessions={state.sessions}
                apps={state.apps}
                dailyGoalMinutes={state.dailyGoalMinutes}
                onSetDailyGoal={setDailyGoalMinutes}
                onResetAll={resetAllData}
                onImportState={importData}
              />
            )}
          </main>
        </div>
      </div>

      {/* Hidden Local Audio Element */}
      <audio
        ref={audioRef}
        onEnded={() => {
          if (localTracks.length > 0) {
            handleSelectLocalTrack((activeLocalTrackIndex + 1) % localTracks.length);
          }
        }}
      />

      {/* Mindful Friction Gate Modal */}
      <FrictionGateModal
        app={gateApp}
        isFocusRunning={isRunning && phase === 'focus'}
        isStrictScheduleActive={isStrictScheduleActive}
        onClose={() => setGateApp(null)}
        onResist={(appId) => recordUrgeResisted(appId)}
        onGrantPass={handleGrantPass}
      />
    </div>
  );
}
