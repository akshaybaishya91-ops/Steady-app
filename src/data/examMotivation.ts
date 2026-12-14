import { ExamType } from '../types';

export interface ExamProfile {
  id: ExamType;
  label: string;
  fullName: string;
  recommendedDailyMins: number;
  focusPillars: string;
  quotes: string[];
  completionMessage: string;
}

export const EXAM_PROFILES: ExamProfile[] = [
  {
    id: 'jee',
    label: 'JEE',
    fullName: 'JEE Main & Advanced',
    recommendedDailyMins: 300,
    focusPillars: 'Physics, Chemistry & Mathematics',
    quotes: [
      'Top ranks in JEE are built on multi-concept problem stamina, not passive video watching. Finish one more PYQ set without touching Shorts.',
      'Every hour of uninterrupted derivations in Calculus, Mechanics, and Organic Chemistry widens your lead over lakhs of distracted applicants.',
      'Your dream IIT seat demands quiet consistency today. Protect your daily focus target and earn your 100 Steady Coins cleanly.',
    ],
    completionMessage:
      'Daily JEE target achieved. Your problem-solving stamina just compounded—100 Steady Coins added to your balance.',
  },
  {
    id: 'neet',
    label: 'NEET',
    fullName: 'NEET UG Medical',
    recommendedDailyMins: 300,
    focusPillars: 'Biology (NCERT), Chemistry & Physics',
    quotes: [
      'Every single line of NCERT Biology is a potential 4 marks. Stay off feeds and lock in accuracy through focused revision.',
      'Future doctors train their attention before they wear the white coat. Protect this study block like your patient relies on it.',
      'High NEET scores come from disciplined repetition and calm Physics practice. Keep your streak alive today.',
    ],
    completionMessage:
      'Daily NEET focus target completed. NCERT mastery and accuracy rewarded—100 Steady Coins earned.',
  },
  {
    id: 'upsc',
    label: 'UPSC',
    fullName: 'UPSC CSE (IAS / IPS / IFS)',
    recommendedDailyMins: 360,
    focusPillars: 'GS Papers, Optional, Current Affairs & Answer Writing',
    quotes: [
      'UPSC rewards quiet, unshakeable discipline over 365 days—never viral noise. Complete your GS reading and answer-writing block cleanly.',
      'Officers do not lose hours to infinite feeds. Guard your mental clarity for Mains depth and Prelims precision.',
      'One distraction-free block of newspaper synthesis and static revision today keeps you steady on the long road to selection.',
    ],
    completionMessage:
      'Daily UPSC focus target reached. Sustained civil-services discipline rewarded with 100 Steady Coins.',
  },
  {
    id: 'gate',
    label: 'GATE',
    fullName: 'GATE Engineering & PSU',
    recommendedDailyMins: 240,
    focusPillars: 'Core Subjects, Engineering Math & Test Series',
    quotes: [
      'GATE tests conceptual depth and numerical accuracy under pressure. Solve virtual-calculator problems with zero tab-switching.',
      'Strong fundamentals in your core engineering papers separate top-100 rankers from the average. Lock in one solid block right now.',
      'Analyzing your test-series mistakes calmly today will save crucial negative marks on exam morning.',
    ],
    completionMessage:
      'Daily GATE target achieved. Concept clarity and test discipline earned you 100 Steady Coins.',
  },
  {
    id: 'cat',
    label: 'CAT',
    fullName: 'CAT / MBA Entrance',
    recommendedDailyMins: 180,
    focusPillars: 'VARC, DILR Sets & Quantitative Aptitude',
    quotes: [
      'A tough DILR set only cracks when your working memory is completely free of social media clutter. Give it 45 uninterrupted minutes.',
      '99+ percentile reading comprehension requires deep focus—train your brain to read dense passages without checking notifications.',
      'Speed in Quant comes from calm pattern recognition. Protect your daily CAT practice target today.',
    ],
    completionMessage:
      'Daily CAT focus target complete. Sharp analytical focus rewarded with 100 Steady Coins.',
  },
  {
    id: 'boards',
    label: 'Boards',
    fullName: 'Class 10 / 12 Board Exams',
    recommendedDailyMins: 180,
    focusPillars: 'Core Subjects, Sample Papers & Presentation',
    quotes: [
      'Clean handwritten practice and past sample papers beat last-minute panic every single time. Finish today’s target early.',
      'Shutting down Instagram and Shorts during board prep gives you back hours every evening for sleep and confident revision.',
      'Steady daily blocks turn overwhelming syllabi into manageable chapters. You are building real momentum.',
    ],
    completionMessage:
      'Daily Board Exam target hit. Great consistency—100 Steady Coins added to your account.',
  },
  {
    id: 'sat_gre',
    label: 'SAT / GRE',
    fullName: 'SAT / GRE / GMAT',
    recommendedDailyMins: 150,
    focusPillars: 'Verbal Reasoning, Quant & Timed Sections',
    quotes: [
      'Timed verbal and quant sections punish wandering attention. Build stamina with distraction-free blocks right now.',
      'Every vocabulary drill and error-log review today pushes your percentile higher for your target university.',
      'Protect your study window from short-form feeds and watch your mock scores stabilize.',
    ],
    completionMessage:
      'Daily SAT/GRE target completed. 100 Steady Coins awarded for focused prep.',
  },
  {
    id: 'university',
    label: 'University',
    fullName: 'University Midterms & Finals',
    recommendedDailyMins: 180,
    focusPillars: 'Lectures, Problem Sets, Labs & Research',
    quotes: [
      'One focused two-hour sprint before dinner saves an entire anxious all-nighter later in the semester.',
      'Close the extra tabs, finish the assignment cleanly, and enjoy your free time without guilt.',
      'Steady semester habits compound into top GPA results without burnout.',
    ],
    completionMessage:
      'Daily University study goal complete. 100 Steady Coins earned.',
  },
  {
    id: 'custom',
    label: 'Custom Exam',
    fullName: 'Custom Competitive / Certification Exam',
    recommendedDailyMins: 180,
    focusPillars: 'Core Syllabus, Mock Practice & Revision',
    quotes: [
      'Your target exam rewards what you do in the quiet hours when nobody is watching. Stay locked in.',
      'Consistency beats intensity. Hit your daily focus minute target and let the results compound.',
      'Every blocked urge is reclaimed attention you can invest directly into your exam score.',
    ],
    completionMessage:
      'Daily focus target achieved. 100 Steady Coins awarded to your Steady balance.',
  },
];

export interface RewardShopItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  category: 'Milestone Badge' | 'Study Perk';
}

export const REWARD_SHOP_ITEMS: RewardShopItem[] = [
  {
    id: 'badge-aspirant',
    title: 'Steady Aspirant Seal',
    description: 'First milestone badge proving you hit a full daily focus target without excuses.',
    cost: 100,
    category: 'Milestone Badge',
  },
  {
    id: 'perk-break-15',
    title: 'Guilt-Free 15m Reward Break',
    description: 'Redeem coins for an earned 15-minute guilt-free rest after crushing your focus blocks.',
    cost: 150,
    category: 'Study Perk',
  },
  {
    id: 'badge-marathon',
    title: 'Mock Marathoner Badge',
    description: 'Unlocked after sustaining multi-day deep study consistency.',
    cost: 300,
    category: 'Milestone Badge',
  },
  {
    id: 'perk-streak-shield',
    title: 'Exam-Day Streak Shield',
    description: 'Reserve a ceremonial streak protection token for travel or test days.',
    cost: 400,
    category: 'Study Perk',
  },
  {
    id: 'badge-ranker',
    title: 'Top Percentile Scholar',
    description: 'High-discipline honor earned strictly through completed focus targets.',
    cost: 700,
    category: 'Milestone Badge',
  },
  {
    id: 'badge-monk',
    title: 'Zero-Distraction Monk',
    description: 'Mastery tier unlocked by aspirants who consistently outlast every distraction.',
    cost: 1000,
    category: 'Milestone Badge',
  },
];

export function getExamProfile(id: ExamType): ExamProfile {
  return EXAM_PROFILES.find((e) => e.id === id) ?? EXAM_PROFILES[0];
}

export function getDaysUntilExam(examDate: string): number | null {
  if (!examDate) return null;
  const target = new Date(`${examDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - todayMidnight.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}
