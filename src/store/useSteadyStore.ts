import { useEffect, useState } from 'react';
import {
  ContentShields,
  DistractionApp,
  ExamType,
  FocusMode,
  FocusSchedule,
  FocusSession,
  SteadyState,
  StudyLecture,
  StudyTask,
} from '../types';

const STORAGE_KEY = 'steady_student_workspace_v1';

export function getTodayDateStr(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPastDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createInitialState(): SteadyState {
  const today = getTodayDateStr();
  const yesterday = getPastDateStr(1);
  const twoDaysAgo = getPastDateStr(2);
  const threeDaysAgo = getPastDateStr(3);
  const fourDaysAgo = getPastDateStr(4);

  const defaultApps: DistractionApp[] = [
    {
      id: 'app-yt-shorts',
      name: 'YouTube Shorts',
      domain: 'youtube.com/shorts',
      category: 'Video',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 5,
      strictDuringFocus: true,
      frictionSeconds: 15,
      permanentBlock: true,
    },
    {
      id: 'app-instagram',
      name: 'Instagram',
      domain: 'instagram.com',
      category: 'Social',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 3,
      strictDuringFocus: true,
      frictionSeconds: 15,
      permanentBlock: true,
    },
    {
      id: 'app-facebook',
      name: 'Facebook',
      domain: 'facebook.com',
      category: 'Social',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 2,
      strictDuringFocus: true,
      frictionSeconds: 15,
      permanentBlock: true,
    },
    {
      id: 'app-tiktok',
      name: 'TikTok',
      domain: 'tiktok.com',
      category: 'Social',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 4,
      strictDuringFocus: true,
      frictionSeconds: 15,
      permanentBlock: true,
    },
    {
      id: 'app-adult',
      name: 'Adult & NSFW Content',
      domain: 'adult-content-shield',
      category: 'Adult',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 0,
      strictDuringFocus: true,
      frictionSeconds: 20,
      permanentBlock: true,
    },
    {
      id: 'app-x',
      name: 'X (Twitter)',
      domain: 'x.com',
      category: 'Social',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 1,
      strictDuringFocus: true,
      frictionSeconds: 15,
      permanentBlock: true,
    },
    {
      id: 'app-reddit',
      name: 'Reddit',
      domain: 'reddit.com',
      category: 'News',
      dailyLimitMinutes: 15,
      usedMinutesToday: 0,
      urgesResistedToday: 1,
      strictDuringFocus: true,
      frictionSeconds: 10,
    },
    {
      id: 'app-youtube',
      name: 'YouTube (Full Site)',
      domain: 'youtube.com',
      category: 'Video',
      dailyLimitMinutes: 30,
      usedMinutesToday: 10,
      urgesResistedToday: 2,
      strictDuringFocus: true,
      frictionSeconds: 10,
    },
    {
      id: 'app-netflix',
      name: 'Netflix',
      domain: 'netflix.com',
      category: 'Video',
      dailyLimitMinutes: 0,
      usedMinutesToday: 0,
      urgesResistedToday: 0,
      strictDuringFocus: true,
      frictionSeconds: 15,
    },
  ];

  const defaultTasks: StudyTask[] = [
    {
      id: 'task-1',
      title: 'Problem Set 4: Eigenvalues & Diagonalization',
      subject: 'Linear Algebra',
      mode: 'study',
      estimatedBlocks: 3,
      completedBlocks: 1,
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-2',
      title: 'Read Chapter 7 & Annotate Reaction Mechanisms',
      subject: 'Organic Chemistry',
      mode: 'study',
      estimatedBlocks: 2,
      completedBlocks: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-3',
      title: 'Update Internship Portfolio & Resume Draft',
      subject: 'Career Prep',
      mode: 'work',
      estimatedBlocks: 2,
      completedBlocks: 1,
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task-4',
      title: 'Organize Semester Notes & Desk Cleanup',
      subject: 'Personal',
      mode: 'unlisted',
      estimatedBlocks: 1,
      completedBlocks: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultSessions: FocusSession[] = [
    {
      id: 'sess-1',
      date: fourDaysAgo,
      startedAt: `${fourDaysAgo}T09:00:00`,
      durationMinutes: 50,
      subject: 'Linear Algebra',
      taskTitle: 'Matrix Transformations Review',
      mode: 'study',
      preset: 'deep',
      completedCleanly: true,
      tabSwitches: 0,
    },
    {
      id: 'sess-2',
      date: threeDaysAgo,
      startedAt: `${threeDaysAgo}T14:00:00`,
      durationMinutes: 75,
      subject: 'Organic Chemistry',
      taskTitle: 'Stereochemistry Flashcards',
      mode: 'study',
      preset: 'pomodoro',
      completedCleanly: true,
      tabSwitches: 1,
    },
    {
      id: 'sess-3',
      date: twoDaysAgo,
      startedAt: `${twoDaysAgo}T10:30:00`,
      durationMinutes: 90,
      subject: 'Computer Science',
      taskTitle: 'Graph Traversal Lab',
      mode: 'study',
      preset: 'exam',
      completedCleanly: true,
      tabSwitches: 0,
    },
    {
      id: 'sess-4',
      date: yesterday,
      startedAt: `${yesterday}T19:00:00`,
      durationMinutes: 60,
      subject: 'Career Prep',
      taskTitle: 'Portfolio Case Study',
      mode: 'work',
      preset: 'deep',
      completedCleanly: true,
      tabSwitches: 0,
    },
    {
      id: 'sess-5',
      date: today,
      startedAt: `${today}T08:30:00`,
      durationMinutes: 50,
      subject: 'Linear Algebra',
      taskTitle: 'Problem Set 4: Eigenvalues & Diagonalization',
      mode: 'study',
      preset: 'deep',
      completedCleanly: true,
      tabSwitches: 0,
    },
  ];

  const defaultSchedules: FocusSchedule[] = [
    {
      id: 'sched-1',
      name: 'Morning Deep Lecture Prep',
      startTime: '08:00',
      endTime: '11:30',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      strictness: 'strict',
      enabled: true,
    },
    {
      id: 'sched-2',
      name: 'Evening Problem Sets',
      startTime: '19:00',
      endTime: '21:30',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Sun'],
      strictness: 'mindful',
      enabled: true,
    },
    {
      id: 'sched-3',
      name: 'Sleep Wind-Down Shield',
      startTime: '23:00',
      endTime: '07:00',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      strictness: 'strict',
      enabled: false,
    },
  ];

  const defaultLectures: StudyLecture[] = [
    {
      id: 'lec-1',
      title: 'Essence of Linear Algebra: Eigenvectors & Eigenvalues',
      subject: 'Linear Algebra',
      youtubeUrl: 'https://www.youtube.com/watch?v=PFDu9oVAE-g',
      videoId: 'PFDu9oVAE-g',
      notes: 'Key insight: Eigenvectors stay on their own span during a linear transformation; eigenvalues are the scaling factors.',
      addedAt: today,
    },
    {
      id: 'lec-2',
      title: 'MIT 6.006: Breadth-First Search & Graph Shortest Paths',
      subject: 'Computer Science',
      youtubeUrl: 'https://www.youtube.com/watch?v=s-CYnVz-uh4',
      videoId: 's-CYnVz-uh4',
      notes: 'Review level-by-level frontier expansion and O(V + E) adjacency list complexity.',
      addedAt: today,
    },
  ];

  return {
    lastActiveDate: today,
    dailyGoalMinutes: 180,
    theme: 'light',
    activeMode: 'study',
    examType: 'jee',
    customExamName: '',
    examDate: '',
    steadyCoins: 100,
    lastDailyRewardDate: null,
    unlockedRewards: [],
    coinHistory: [
      {
        id: 'coin-welcome',
        date: today,
        amount: 100,
        reason: 'Starter bonus — hit your daily focus target for +100 Steady Coins',
      },
    ],
    strictExamMode: false,
    tabSwitchAlerts: true,
    pauseOnTabSwitch: false,
    shields: {
      blockYouTubeShorts: true,
      blockSocialMedia: true,
      blockAdultContent: true,
      blockDistractingSites: true,
    },
    apps: defaultApps,
    tasks: defaultTasks,
    activeTaskId: 'task-1',
    sessions: defaultSessions,
    schedules: defaultSchedules,
    lectures: defaultLectures,
  };
}

function loadState(): SteadyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as SteadyState;
    const today = getTodayDateStr();

    let migratedApps = parsed.apps ?? [];
    if (!parsed.shields) {
      const defaults = createInitialState().apps;
      const existingDomains = new Set(migratedApps.map((a) => a.domain));
      const additions = defaults.filter((d) => !existingDomains.has(d.domain));
      migratedApps = [
        ...additions,
        ...migratedApps.map((a) =>
          a.domain === 'instagram.com' || a.domain === 'facebook.com' || a.domain === 'tiktok.com'
            ? { ...a, dailyLimitMinutes: 0, permanentBlock: true, strictDuringFocus: true }
            : a
        ),
      ];
    }

    const base: SteadyState = {
      ...parsed,
      activeMode: parsed.activeMode ?? 'study',
      examType: parsed.examType ?? 'jee',
      customExamName: parsed.customExamName ?? '',
      examDate: parsed.examDate ?? '',
      steadyCoins: typeof parsed.steadyCoins === 'number' ? parsed.steadyCoins : 100,
      lastDailyRewardDate: parsed.lastDailyRewardDate ?? null,
      unlockedRewards: Array.isArray(parsed.unlockedRewards) ? parsed.unlockedRewards : [],
      coinHistory: Array.isArray(parsed.coinHistory) ? parsed.coinHistory : [],
      shields: parsed.shields ?? {
        blockYouTubeShorts: true,
        blockSocialMedia: true,
        blockAdultContent: true,
        blockDistractingSites: true,
      },
      apps: migratedApps,
      tasks: (parsed.tasks ?? []).map((t) => ({ ...t, mode: t.mode ?? 'study' })),
      sessions: (parsed.sessions ?? []).map((s) => ({ ...s, mode: s.mode ?? 'study' })),
    };

    if (base.lastActiveDate !== today) {
      return {
        ...base,
        lastActiveDate: today,
        apps: base.apps.map((app) => ({
          ...app,
          usedMinutesToday: 0,
          urgesResistedToday: 0,
        })),
      };
    }
    return base;
  } catch {
    return createInitialState();
  }
}

export function isYouTubeShortsUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return trimmed.includes('youtube.com/shorts') || trimmed.includes('youtu.be/shorts');
}

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (parsed.searchParams.has('v')) {
      const id = parsed.searchParams.get('v')?.slice(0, 11) ?? '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const embedMatch = parsed.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    const shortsMatch = parsed.pathname.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shortsMatch) return shortsMatch[1];
  } catch {
    return null;
  }
  return null;
}

export function isScheduleActiveNow(schedule: FocusSchedule, now: Date = new Date()): boolean {
  if (!schedule.enabled) return false;
  const dayNames: Record<number, FocusSchedule['days'][number]> = {
    0: 'Sun',
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  const currentDay = dayNames[now.getDay()];
  if (!schedule.days.includes(currentDay)) return false;

  const [sh, sm] = schedule.startTime.split(':').map(Number);
  const [eh, em] = schedule.endTime.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (endMins >= startMins) {
    return nowMins >= startMins && nowMins < endMins;
  }
  // Overnight window (e.g., 23:00 to 07:00)
  return nowMins >= startMins || nowMins < endMins;
}

export function useSteadyStore() {
  const [state, setState] = useState<SteadyState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const setDailyGoalMinutes = (minutes: number) => {
    setState((prev) => {
      const nextGoal = Math.max(15, Math.min(720, minutes));
      const today = getTodayDateStr();
      const todayMinutes = prev.sessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      const earnedNow = todayMinutes >= nextGoal && prev.lastDailyRewardDate !== today;

      return {
        ...prev,
        dailyGoalMinutes: nextGoal,
        steadyCoins: earnedNow ? prev.steadyCoins + 100 : prev.steadyCoins,
        lastDailyRewardDate: earnedNow ? today : prev.lastDailyRewardDate,
        coinHistory: earnedNow
          ? [
              {
                id: `coin-goal-${Date.now()}`,
                date: today,
                amount: 100,
                reason: `Completed daily ${nextGoal}m focus target`,
              },
              ...prev.coinHistory,
            ]
          : prev.coinHistory,
      };
    });
  };

  const setExamConfig = (patch: { examType?: ExamType; customExamName?: string; examDate?: string }) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const redeemReward = (rewardId: string, title: string, cost: number, repeatable = false): boolean => {
    let redeemed = false;
    setState((prev) => {
      if (prev.steadyCoins < cost) return prev;
      if (!repeatable && prev.unlockedRewards.includes(rewardId)) return prev;
      redeemed = true;
      return {
        ...prev,
        steadyCoins: prev.steadyCoins - cost,
        unlockedRewards: prev.unlockedRewards.includes(rewardId)
          ? prev.unlockedRewards
          : [...prev.unlockedRewards, rewardId],
        coinHistory: [
          {
            id: `coin-spend-${Date.now()}`,
            date: getTodayDateStr(),
            amount: -cost,
            reason: `Unlocked: ${title}`,
          },
          ...prev.coinHistory,
        ],
      };
    });
    return redeemed;
  };

  const setActiveMode = (mode: FocusMode) => {
    setState((prev) => ({ ...prev, activeMode: mode }));
  };

  const updateSettings = (patch: Partial<Pick<SteadyState, 'strictExamMode' | 'tabSwitchAlerts' | 'pauseOnTabSwitch'>>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const updateShields = (patch: Partial<ContentShields>) => {
    setState((prev) => {
      const nextShields = { ...prev.shields, ...patch };
      const nextApps = prev.apps.map((app) => {
        if (patch.blockYouTubeShorts !== undefined && app.domain === 'youtube.com/shorts') {
          return {
            ...app,
            dailyLimitMinutes: patch.blockYouTubeShorts ? 0 : 15,
            permanentBlock: patch.blockYouTubeShorts,
          };
        }
        if (
          patch.blockSocialMedia !== undefined &&
          ['instagram.com', 'facebook.com', 'tiktok.com', 'x.com'].includes(app.domain)
        ) {
          return {
            ...app,
            dailyLimitMinutes: patch.blockSocialMedia ? 0 : 15,
            permanentBlock: patch.blockSocialMedia,
          };
        }
        if (patch.blockAdultContent !== undefined && app.category === 'Adult') {
          return {
            ...app,
            dailyLimitMinutes: patch.blockAdultContent ? 0 : 0,
            permanentBlock: patch.blockAdultContent,
          };
        }
        return app;
      });
      return {
        ...prev,
        shields: nextShields,
        apps: nextApps,
      };
    });
  };

  const addApp = (app: Omit<DistractionApp, 'id' | 'usedMinutesToday' | 'urgesResistedToday'>) => {
    const newApp: DistractionApp = {
      ...app,
      id: `app-${Date.now()}`,
      usedMinutesToday: 0,
      urgesResistedToday: 0,
    };
    setState((prev) => ({ ...prev, apps: [newApp, ...prev.apps] }));
  };

  const updateApp = (id: string, patch: Partial<DistractionApp>) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const deleteApp = (id: string) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.filter((a) => a.id !== id),
    }));
  };

  const recordUrgeResisted = (appId: string) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId ? { ...a, urgesResistedToday: a.urgesResistedToday + 1 } : a
      ),
    }));
  };

  const recordPassUsed = (appId: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId
          ? { ...a, usedMinutesToday: a.usedMinutesToday + minutes }
          : a
      ),
    }));
  };

  const addTask = (title: string, subject: string, estimatedBlocks: number, mode: FocusMode = 'study') => {
    const newTask: StudyTask = {
      id: `task-${Date.now()}`,
      title: title.trim(),
      subject: subject.trim() || (mode === 'work' ? 'Work Project' : mode === 'unlisted' ? 'Personal' : 'General Study'),
      mode,
      estimatedBlocks: Math.max(1, Math.min(12, estimatedBlocks)),
      completedBlocks: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      activeTaskId: prev.activeTaskId ?? newTask.id,
    }));
  };

  const toggleTaskComplete = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      activeTaskId: prev.activeTaskId === id ? null : prev.activeTaskId,
    }));
  };

  const setActiveTask = (id: string | null) => {
    setState((prev) => ({ ...prev, activeTaskId: id }));
  };

  const logFocusSession = (session: Omit<FocusSession, 'id' | 'date' | 'startedAt'>, taskId?: string | null): boolean => {
    const today = getTodayDateStr();
    const newSession: FocusSession = {
      ...session,
      id: `sess-${Date.now()}`,
      date: today,
      startedAt: new Date().toISOString(),
    };
    let awardedDailyCoins = false;
    setState((prev) => {
      const nextSessions = [newSession, ...prev.sessions];
      const todayTotal = nextSessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.durationMinutes, 0);

      const shouldAward =
        todayTotal >= prev.dailyGoalMinutes && prev.lastDailyRewardDate !== today;
      if (shouldAward) {
        awardedDailyCoins = true;
      }

      return {
        ...prev,
        sessions: nextSessions,
        steadyCoins: shouldAward ? prev.steadyCoins + 100 : prev.steadyCoins,
        lastDailyRewardDate: shouldAward ? today : prev.lastDailyRewardDate,
        coinHistory: shouldAward
          ? [
              {
                id: `coin-goal-${Date.now()}`,
                date: today,
                amount: 100,
                reason: `Completed daily ${prev.dailyGoalMinutes}m focus target`,
              },
              ...prev.coinHistory,
            ]
          : prev.coinHistory,
        tasks: taskId
          ? prev.tasks.map((t) =>
              t.id === taskId
                ? { ...t, completedBlocks: t.completedBlocks + 1 }
                : t
            )
          : prev.tasks,
      };
    });
    return awardedDailyCoins;
  };

  const addSchedule = (schedule: Omit<FocusSchedule, 'id'>) => {
    const newSched: FocusSchedule = {
      ...schedule,
      id: `sched-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, schedules: [...prev.schedules, newSched] }));
  };

  const updateSchedule = (id: string, patch: Partial<FocusSchedule>) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteSchedule = (id: string) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
  };

  const addLecture = (title: string, subject: string, youtubeUrl: string, videoId: string) => {
    const newLec: StudyLecture = {
      id: `lec-${Date.now()}`,
      title: title.trim() || 'Study Lecture',
      subject: subject.trim() || 'General',
      youtubeUrl,
      videoId,
      notes: '',
      addedAt: getTodayDateStr(),
    };
    setState((prev) => ({
      ...prev,
      lectures: [newLec, ...prev.lectures],
    }));
    return newLec.id;
  };

  const updateLectureNotes = (id: string, notes: string) => {
    setState((prev) => ({
      ...prev,
      lectures: prev.lectures.map((l) => (l.id === id ? { ...l, notes } : l)),
    }));
  };

  const deleteLecture = (id: string) => {
    setState((prev) => ({
      ...prev,
      lectures: prev.lectures.filter((l) => l.id !== id),
    }));
  };

  const resetAllData = () => {
    const fresh = createInitialState();
    setState(fresh);
  };

  const importData = (data: SteadyState) => {
    setState(data);
  };

  return {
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
  };
}
