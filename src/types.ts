export type NavSection =
  | 'focus'
  | 'rewards'
  | 'blocker'
  | 'lectures'
  | 'schedules'
  | 'analytics';

export type TimerPresetId = 'pomodoro' | 'deep' | 'exam' | 'custom';

export type FocusMode = 'study' | 'work' | 'unlisted';

export type ExamType =
  | 'jee'
  | 'neet'
  | 'upsc'
  | 'gate'
  | 'cat'
  | 'boards'
  | 'sat_gre'
  | 'university'
  | 'custom';

export interface CoinTransaction {
  id: string;
  date: string;
  amount: number; // positive = earned, negative = spent
  reason: string;
}

export type AmbientSoundType =
  | 'none'
  | 'brown'
  | 'pink'
  | 'rain'
  | 'binaural'
  | 'lofi_chords'
  | 'ambient_piano'
  | 'synth_pad';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface DistractionApp {
  id: string;
  name: string;
  domain: string;
  category: 'Social' | 'Video' | 'Gaming' | 'News' | 'Adult' | 'Other';
  dailyLimitMinutes: number; // 0 means strictly blocked all day
  usedMinutesToday: number;
  urgesResistedToday: number;
  strictDuringFocus: boolean;
  frictionSeconds: number; // 5 to 20 seconds pause before opening
  permanentBlock?: boolean; // Cannot be bypassed with timed passes
}

export interface ContentShields {
  blockYouTubeShorts: boolean;
  blockSocialMedia: boolean;
  blockAdultContent: boolean;
  blockDistractingSites: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  mode: FocusMode;
  estimatedBlocks: number;
  completedBlocks: number;
  completed: boolean;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO
  durationMinutes: number;
  subject: string;
  taskTitle: string;
  mode: FocusMode;
  preset: TimerPresetId;
  completedCleanly: boolean;
  tabSwitches: number;
}

export interface FocusSchedule {
  id: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  days: DayOfWeek[];
  strictness: 'mindful' | 'strict';
  enabled: boolean;
}

export interface StudyLecture {
  id: string;
  title: string;
  subject: string;
  youtubeUrl: string;
  videoId: string;
  notes: string;
  addedAt: string;
}

export interface ActivePass {
  appId: string;
  appName: string;
  expiresAt: number; // epoch ms
  durationMinutes: number;
}

export interface SteadyState {
  lastActiveDate: string; // YYYY-MM-DD
  dailyGoalMinutes: number;
  theme: 'light' | 'dark';
  activeMode: FocusMode;
  examType: ExamType;
  customExamName: string;
  examDate: string; // YYYY-MM-DD or ''
  steadyCoins: number;
  lastDailyRewardDate: string | null;
  unlockedRewards: string[];
  coinHistory: CoinTransaction[];
  strictExamMode: boolean;
  tabSwitchAlerts: boolean;
  pauseOnTabSwitch: boolean;
  shields: ContentShields;
  apps: DistractionApp[];
  tasks: StudyTask[];
  activeTaskId: string | null;
  sessions: FocusSession[];
  schedules: FocusSchedule[];
  lectures: StudyLecture[];
}
