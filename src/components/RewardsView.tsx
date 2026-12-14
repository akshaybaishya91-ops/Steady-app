import React, { useState } from 'react';
import { Award, Check, Coins, RefreshCw, Target } from 'lucide-react';
import {
  EXAM_PROFILES,
  REWARD_SHOP_ITEMS,
  getDaysUntilExam,
  getExamProfile,
} from '../data/examMotivation';
import { CoinTransaction, ExamType } from '../types';

interface RewardsViewProps {
  examType: ExamType;
  customExamName: string;
  examDate: string;
  dailyGoalMinutes: number;
  todayFocusMinutes: number;
  steadyCoins: number;
  rewardClaimedToday: boolean;
  unlockedRewards: string[];
  coinHistory: CoinTransaction[];
  onSetDailyGoal: (minutes: number) => void;
  onSetExamConfig: (patch: { examType?: ExamType; customExamName?: string; examDate?: string }) => void;
  onRedeemReward: (id: string, title: string, cost: number, repeatable: boolean) => boolean;
}

const GOAL_PRESETS = [60, 120, 180, 240, 300, 360, 480];

export const RewardsView: React.FC<RewardsViewProps> = ({
  examType,
  customExamName,
  examDate,
  dailyGoalMinutes,
  todayFocusMinutes,
  steadyCoins,
  rewardClaimedToday,
  unlockedRewards,
  coinHistory,
  onSetDailyGoal,
  onSetExamConfig,
  onRedeemReward,
}) => {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [customGoalInput, setCustomGoalInput] = useState<number>(dailyGoalMinutes);
  const [redeemFeedback, setRedeemFeedback] = useState<string>('');

  const profile = getExamProfile(examType);
  const examTitle =
    examType === 'custom' && customExamName.trim()
      ? customExamName.trim()
      : profile.fullName;
  const daysLeft = getDaysUntilExam(examDate);

  const pct = Math.min(100, Math.round((todayFocusMinutes / Math.max(1, dailyGoalMinutes)) * 100));
  const minsRemaining = Math.max(0, dailyGoalMinutes - todayFocusMinutes);

  const activeQuote = rewardClaimedToday
    ? profile.completionMessage
    : profile.quotes[quoteIdx % profile.quotes.length];

  const handleGoalChange = (mins: number) => {
    const clamped = Math.max(15, Math.min(720, mins));
    setCustomGoalInput(clamped);
    onSetDailyGoal(clamped);
  };

  const handleRedeem = (id: string, title: string, cost: number, isPerk: boolean) => {
    const ok = onRedeemReward(id, title, cost, isPerk);
    if (ok) {
      setRedeemFeedback(`Redeemed "${title}" for ${cost} Steady Coins.`);
      window.setTimeout(() => setRedeemFeedback(''), 3500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-4 border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3 rounded-xl">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Steady Coins Balance</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400">
            <Coins className="h-5 w-5" />
            {steadyCoins}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Daily Target Reward (+100 Coins)</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {todayFocusMinutes}m <span className="text-sm font-normal text-slate-500">/ {dailyGoalMinutes}m</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all ${
                rewardClaimedToday ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-blue-700 dark:bg-blue-500'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {rewardClaimedToday
              ? 'Target achieved · +100 Steady Coins awarded today'
              : `${minsRemaining}m remaining to earn +100 Steady Coins`}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Target Exam</p>
          <p className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-slate-50">
            {examTitle}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {daysLeft !== null
              ? daysLeft > 0
                ? `${daysLeft} days remaining`
                : daysLeft === 0
                  ? 'Exam day today'
                  : 'Exam date passed'
              : profile.focusPillars}
          </p>
        </div>
      </div>

      {/* Exam Motivation Banner */}
      <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {profile.label} Motivation · {profile.focusPillars}
            </p>
            <p className="mt-2 text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
              “{activeQuote}”
            </p>
          </div>
          {!rewardClaimedToday && (
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => i + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Next Prompt
            </button>
          )}
        </div>
      </section>

      {/* Exam & Daily Focus Target Configuration */}
      <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 rounded-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              1. Choose Your Target Exam
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Personalize your motivation and daily focus recommendations
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {EXAM_PROFILES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    onSetExamConfig({ examType: ex.id });
                    setQuoteIdx(0);
                  }}
                  className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    examType === ex.id
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              {examType === 'custom' && (
                <div className="min-w-[200px] flex-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Custom Exam Name
                  </label>
                  <input
                    type="text"
                    value={customExamName}
                    onChange={(e) => onSetExamConfig({ customExamName: e.target.value })}
                    placeholder="e.g. CFA Level 1, CLAT, NDA"
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="exam-date-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Target Exam Date (optional)
                </label>
                <input
                  id="exam-date-input"
                  type="date"
                  value={examDate}
                  onChange={(e) => onSetExamConfig({ examDate: e.target.value })}
                  className="mt-1 h-9 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-slate-800 lg:w-[440px] lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-base font-semibold text-slate-900 dark:text-slate-50">
                <Target className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                2. Daily Focus Target
              </h2>
              <button
                type="button"
                onClick={() => handleGoalChange(profile.recommendedDailyMins)}
                className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 whitespace-nowrap"
              >
                Use {profile.label} preset ({profile.recommendedDailyMins}m)
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Complete this many focus minutes in a day to earn +100 Steady Coins
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {GOAL_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleGoalChange(mins)}
                  className={`h-9 rounded-lg px-3 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    dailyGoalMinutes === mins
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {mins}m ({mins / 60}h)
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <label
                htmlFor="custom-daily-goal"
                className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap"
              >
                Custom target (min):
              </label>
              <input
                id="custom-daily-goal"
                type="number"
                min={15}
                max={720}
                value={customGoalInput}
                onChange={(e) => setCustomGoalInput(Number(e.target.value) || 60)}
                className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => handleGoalChange(customGoalInput)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Set Target
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Coin Shop & Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Redeem Rewards */}
        <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7 rounded-xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Steady Coin Rewards
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Redeem earned coins for milestone badges and guilt-free break perks
              </p>
            </div>
            <Award className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          </div>

          {redeemFeedback && (
            <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {redeemFeedback}
            </p>
          )}

          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {REWARD_SHOP_ITEMS.map((item) => {
              const isPerk = item.category === 'Study Perk';
              const isUnlocked = !isPerk && unlockedRewards.includes(item.id);
              const canAfford = steadyCoins >= item.cost;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.category} · <span className="font-mono">{item.cost} coins</span>
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>

                  {isUnlocked ? (
                    <span className="inline-flex h-9 items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      <Check className="h-4 w-4" />
                      Unlocked
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleRedeem(item.id, item.title, item.cost, isPerk)}
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      {canAfford ? `Redeem (${item.cost})` : `Need ${item.cost - steadyCoins} more`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Coin Ledger */}
        <section className="border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5 rounded-xl">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Coin History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Every +100 daily target reward and redemption
          </p>

          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {coinHistory.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                Complete your daily focus target to earn +100 Steady Coins.
              </p>
            ) : (
              coinHistory.slice(0, 12).map((tx) => (
                <div key={tx.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {tx.reason}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {tx.date}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold whitespace-nowrap shrink-0 ${
                      tx.amount >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
