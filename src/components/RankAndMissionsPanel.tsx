import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gift,
  Lock,
  Play,
  Shield,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getLevelConfig } from '../game/levels';
import {
  calculateMatchRankDelta,
  calculateMatchRpGain,
  computePubgRankInfo,
  computeRpLevelInfo,
  countClaimableRewards,
  getTimeUntilDailyResetLabel,
  MAX_RP_LEVEL,
  PUBG_TIERS,
  RankAndMissionsState,
  RP_MILESTONE_REWARDS,
} from '../game/rankAndMissions';
import { ProfileAvatar } from './ProfileAvatar';
import { RankEmblem } from './RankEmblem';

export type RankPanelTab = 'points' | 'rank' | 'missions' | 'rp';

interface RankAndMissionsPanelProps {
  state: RankAndMissionsState;
  initialTab?: RankPanelTab;
  playerUsername?: string;
  playerAvatarId?: string;
  playerPhotoUrl?: string | null;
  currentWinStreak?: number;
  matchesWon: number;
  matchesPlayed: number;
  totalStars: number;
  onClaimMission: (missionId: string) => void;
  onClaimRpReward: (rpLevel: number) => void;
  onEquipTitle: (title: string | null) => void;
  onPlayNow?: () => void;
}

type PointsScenarioId =
  | 'seeker_speed'
  | 'hider_ghost'
  | 'online_squad'
  | 'hot_streak';

interface PointsScenario {
  id: PointsScenarioId;
  label: string;
  summary: string;
  role: 'seeker' | 'hider';
  caughtCount: number;
  timeRemaining: number;
  isOnline: boolean;
  streak: number;
  breakdown: string[];
}

const POINTS_SCENARIOS: readonly PointsScenario[] = [
  {
    id: 'seeker_speed',
    label: 'Speed Seeker',
    summary: 'Catch 4 hiders fast with 60s+ left on the clock.',
    role: 'seeker',
    caughtCount: 4,
    timeRemaining: 75,
    isOnline: false,
    streak: 1,
    breakdown: ['Base Win', '+16 Tag Mastery (4 tags)', '+8 Speed Finish'],
  },
  {
    id: 'hider_ghost',
    label: 'Ghost Hider',
    summary: 'Stay completely hidden until time runs out.',
    role: 'hider',
    caughtCount: 0,
    timeRemaining: 0,
    isOnline: false,
    streak: 1,
    breakdown: ['Base Survival Win', '+8 Uncaught Bonus', 'Stealth Mastery'],
  },
  {
    id: 'online_squad',
    label: 'Online Win',
    summary: 'Win a live Multiplayer room match with friends.',
    role: 'seeker',
    caughtCount: 3,
    timeRemaining: 45,
    isOnline: true,
    streak: 2,
    breakdown: ['Base Win', '+12 Tag Bonus', '+6 Live Multiplayer Bonus'],
  },
  {
    id: 'hot_streak',
    label: '4-Win Streak',
    summary: 'Chain 4 consecutive wins online for max momentum.',
    role: 'hider',
    caughtCount: 0,
    timeRemaining: 0,
    isOnline: true,
    streak: 4,
    breakdown: ['Base Win', '+8 Uncaught', '+12 Max Streak', '+6 Online'],
  },
];

const ROMAN_DIVISIONS: readonly ('V' | 'IV' | 'III' | 'II' | 'I')[] = [
  'V',
  'IV',
  'III',
  'II',
  'I',
];

export function RankAndMissionsPanel({
  state,
  initialTab = 'points',
  playerUsername = 'Player',
  playerAvatarId = 'raju',
  playerPhotoUrl = null,
  currentWinStreak = 0,
  matchesWon,
  matchesPlayed,
  totalStars,
  onClaimMission,
  onClaimRpReward,
  onEquipTitle,
  onPlayNow,
}: RankAndMissionsPanelProps) {
  const [activeTab, setActiveTab] = useState<RankPanelTab>(initialTab);
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<PointsScenarioId>('seeker_speed');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const rankInfo = computePubgRankInfo(state.rankPoints);
  const peakRank = computePubgRankInfo(state.peakRankPoints);
  const rpInfo = computeRpLevelInfo(state.rpTotal);
  const claimable = countClaimableRewards(state);
  const resetCountdown = getTimeUntilDailyResetLabel();
  const winRate =
    matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0;

  const currentTierIdx = PUBG_TIERS.findIndex((t) => t.id === rankInfo.tier.id);
  const nextMajorTier =
    currentTierIdx >= 0 && currentTierIdx < PUBG_TIERS.length - 1
      ? PUBG_TIERS[currentTierIdx + 1]
      : null;

  const ptsToNextDivision =
    rankInfo.nextStepPoints !== null
      ? Math.max(0, rankInfo.nextStepPoints - rankInfo.points)
      : 0;
  const ptsToNextMajorTier = nextMajorTier
    ? Math.max(0, nextMajorTier.minPoints - rankInfo.points)
    : 0;

  const selectedScenario =
    POINTS_SCENARIOS.find((s) => s.id === selectedScenarioId) ??
    POINTS_SCENARIOS[0];

  const simulatedOutcome = useMemo(() => {
    const sampleResult = {
      matchId: 0,
      levelId: 1,
      playerRole: selectedScenario.role,
      playerWon: true,
      playerCaught: false,
      timeRemaining: selectedScenario.timeRemaining,
      remainingHiders: selectedScenario.role === 'hider' ? 2 : 0,
      totalHiders: 4,
      caughtCount: selectedScenario.caughtCount,
      isOnline: selectedScenario.isOnline,
    };
    const ptsGain = calculateMatchRankDelta(
      rankInfo.points,
      sampleResult,
      selectedScenario.streak,
    );
    const rpGain = calculateMatchRpGain(sampleResult);
    const projectedAfter = rankInfo.points + ptsGain;
    const projectedRank = computePubgRankInfo(projectedAfter);
    const wouldRankUp = projectedRank.label !== rankInfo.label;
    return {
      ptsGain,
      rpGain,
      projectedAfter,
      projectedRank,
      wouldRankUp,
    };
  }, [rankInfo.label, rankInfo.points, selectedScenario]);

  // SVG circular gauge geometry for the big Points Hero
  const gaugeRadius = 56;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeProgress = Math.max(0.06, Math.min(1, rankInfo.progressRatio));
  const gaugeDashOffset = gaugeCircumference * (1 - gaugeProgress);

  const upcomingTiers = PUBG_TIERS.slice(
    Math.max(0, currentTierIdx),
    Math.min(PUBG_TIERS.length, currentTierIdx + 4),
  );

  const activeStreakBonus = Math.min(12, Math.max(0, currentWinStreak) * 3);

  return (
    <div className="mt-3 space-y-4 pb-4 text-sm">
      {/* Primary Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Points, Rank, Missions and RP sections"
        className="grid grid-cols-4 gap-1.5 rounded-xl border border-amber-200/20 bg-[#140d09]/92 p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'points'}
          onClick={() => setActiveTab('points')}
          className={`min-h-[42px] rounded-lg px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'points'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/80 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          Points
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rank'}
          onClick={() => setActiveTab('rank')}
          className={`min-h-[42px] rounded-lg px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'rank'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/80 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          Ladder
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'missions'}
          onClick={() => setActiveTab('missions')}
          className={`min-h-[42px] rounded-lg px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'missions'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/80 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          Missions{claimable.missionsReady > 0 ? ` (${claimable.missionsReady})` : ''}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rp'}
          onClick={() => setActiveTab('rp')}
          className={`min-h-[42px] rounded-lg px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'rp'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/80 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          RP{claimable.rpReady > 0 ? ` (${claimable.rpReady})` : ''}
        </button>
      </div>

      {/* TAB 1: BIG, EXCITING POINTS HUB */}
      {activeTab === 'points' && (
        <div className="space-y-4">
          {/* HERO POINTS ARENA STAGE */}
          <section
            aria-label="Current Points Overview"
            className="relative overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#2c190d] via-[#1c110a] to-[#120b07] p-4 sm:p-6 shadow-xl"
          >
            {/* Player Identity & Season Header */}
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-amber-200/12">
              <div className="flex items-center gap-3 min-w-0">
                <ProfileAvatar
                  avatarId={playerAvatarId}
                  photoUrl={playerPhotoUrl}
                  alt={`${playerUsername} profile picture`}
                  sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                  className="ring-2 ring-amber-300/50"
                />
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-extrabold text-amber-50 truncate">
                    {playerUsername}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-amber-200/80">
                    <span>Season {state.seasonNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{state.seasonName}</span>
                    {state.equippedTitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-amber-300">
                          {state.equippedTitle}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[11px] font-semibold text-amber-200/70">
                  Win Streak
                </div>
                <div className="inline-flex items-center justify-end gap-1 font-mono text-lg sm:text-xl font-black text-amber-300 tabular-nums">
                  <Flame className="w-5 h-5 text-orange-400 shrink-0" aria-hidden="true" />
                  <span>{currentWinStreak}</span>
                </div>
              </div>
            </div>

            {/* Dominant Big Points Display + Animated Radial Crest Gauge */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-5">
              <div className="text-center sm:text-left">
                <div className="text-xs sm:text-sm font-semibold text-amber-200/85">
                  Total Season Rating Points
                </div>

                <div className="mt-1 flex items-baseline justify-center sm:justify-start gap-2.5">
                  <span className="font-mono text-5xl sm:text-6xl md:text-7xl font-black tracking-tight text-amber-50 tabular-nums leading-none drop-shadow-[0_4px_18px_rgba(251,191,36,0.28)]">
                    {rankInfo.points.toLocaleString()}
                  </span>
                  <span className="text-lg sm:text-2xl font-extrabold text-amber-300 tracking-wide">
                    PTS
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-sm sm:text-base">
                  <span className={`font-extrabold ${rankInfo.tier.textClass}`}>
                    {rankInfo.label}
                  </span>
                  <span className="text-amber-200/40" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-amber-100/85 tabular-nums">
                    {rankInfo.nextStepPoints !== null && rankInfo.nextLabel
                      ? `${ptsToNextDivision} pts to ${rankInfo.nextLabel}`
                      : 'Maximum Conqueror Tier Reached'}
                  </span>
                </div>

                {/* Big Tactile Progress Track to Next Division */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-100/80 tabular-nums mb-1.5">
                    <span>{rankInfo.label}</span>
                    <span>
                      {rankInfo.nextStepPoints !== null
                        ? `${rankInfo.points.toLocaleString()} / ${rankInfo.nextStepPoints.toLocaleString()} pts`
                        : `${rankInfo.points.toLocaleString()} pts`}
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-black/50 border border-amber-200/15">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, Math.round(rankInfo.progressRatio * 100))}%`,
                        background: `linear-gradient(90deg, ${rankInfo.tier.secondaryHex}, ${rankInfo.tier.accentHex})`,
                      }}
                    />
                  </div>

                  {nextMajorTier && (
                    <div className="mt-2 flex items-center justify-between text-xs text-amber-200/80 tabular-nums">
                      <span>
                        Next Major Tier:{' '}
                        <strong className={nextMajorTier.textClass}>
                          {nextMajorTier.name}
                        </strong>
                      </span>
                      <span className="font-bold text-amber-300">
                        {ptsToNextMajorTier.toLocaleString()} pts away
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Circular Progress Ring Framing XL Tier Crest */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <div className="relative inline-flex items-center justify-center w-36 h-36 sm:w-40 sm:h-40">
                  <svg
                    viewBox="0 0 132 132"
                    className="w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="66"
                      cy="66"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r={gaugeRadius}
                      fill="none"
                      stroke={rankInfo.tier.accentHex}
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <RankEmblem
                      tierId={rankInfo.tier.id}
                      division={rankInfo.division}
                      size="xl"
                    />
                  </div>
                </div>
                <div className="mt-1 text-xs font-bold text-amber-200 tabular-nums">
                  {Math.round(rankInfo.progressRatio * 100)}% of Division
                </div>
              </div>
            </div>
          </section>

          {/* BIG 3-CARD POINTS & REWARDS STRIP */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-xl border border-amber-200/18 bg-[#150e0a]/92 p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs font-semibold text-amber-200/75">
                Season Peak
              </div>
              <div className="mt-1 font-mono text-2xl sm:text-3xl font-black text-amber-100 tabular-nums leading-tight">
                {peakRank.points.toLocaleString()}
              </div>
              <div className={`mt-1 text-xs font-bold truncate ${peakRank.tier.textClass}`}>
                {peakRank.shortLabel}
              </div>
            </div>

            <div className="rounded-xl border border-sky-400/25 bg-[#111722]/90 p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs font-semibold text-sky-200/80">
                Royale Points
              </div>
              <div className="mt-1 font-mono text-2xl sm:text-3xl font-black text-sky-300 tabular-nums leading-tight">
                {state.rpTotal.toLocaleString()}
              </div>
              <div className="mt-1 text-xs font-bold text-sky-200/85 tabular-nums">
                RP Level {rpInfo.level}/{MAX_RP_LEVEL}
              </div>
            </div>

            <div className="rounded-xl border border-amber-300/25 bg-[#1e150b]/92 p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs font-semibold text-amber-200/80">
                Total Stars
              </div>
              <div className="mt-1 inline-flex items-center justify-center gap-1 font-mono text-2xl sm:text-3xl font-black text-amber-300 tabular-nums leading-tight">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
                <span>{totalStars}</span>
              </div>
              <div className="mt-1 text-xs font-bold text-amber-100/75 tabular-nums">
                {winRate}% Win Rate
              </div>
            </div>
          </div>

          {/* INTERACTIVE MATCH POINTS SIMULATOR & BOOSTS */}
          <section className="rounded-2xl border border-amber-200/20 bg-[#150e0a]/92 p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <h3 className="text-sm sm:text-base font-extrabold text-amber-50">
                  Interactive Points Calculator
                </h3>
              </div>
              <span className="text-xs font-semibold text-amber-200/80 tabular-nums">
                {activeStreakBonus > 0
                  ? `Active Streak Bonus: +${activeStreakBonus} pts`
                  : 'Win matches in a row for up to +12 bonus pts'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-amber-100/75 leading-relaxed">
              Tap a play style below to preview exactly how many points you can win in your next match at{' '}
              <strong className={rankInfo.tier.textClass}>{rankInfo.label}</strong>.
            </p>

            {/* Scenario Selector Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {POINTS_SCENARIOS.map((scenario) => {
                const active = scenario.id === selectedScenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedScenarioId(scenario.id)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      active
                        ? 'border-amber-300 bg-amber-500/22 text-amber-50 shadow-sm'
                        : 'border-amber-100/15 bg-[#100a07] text-amber-100/75 hover:border-amber-200/35 hover:text-amber-50'
                    }`}
                  >
                    {scenario.label}
                  </button>
                );
              })}
            </div>

            {/* Live Projected Gain Box */}
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/35 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="text-xs sm:text-sm font-bold text-emerald-100">
                  {selectedScenario.summary}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-200/85">
                  {selectedScenario.breakdown.map((item, idx) => (
                    <span key={item} className="inline-flex items-center gap-2">
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
                <div className="text-xs text-amber-100/80 tabular-nums">
                  New Total:{' '}
                  <strong className="text-amber-50">
                    {simulatedOutcome.projectedAfter.toLocaleString()} pts
                  </strong>{' '}
                  ({simulatedOutcome.projectedRank.label}
                  {simulatedOutcome.wouldRankUp ? ' — Rank Up!' : ''})
                </div>
              </div>

              <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-emerald-300/15">
                <div className="font-mono text-3xl sm:text-4xl font-black text-emerald-300 tabular-nums leading-none">
                  +{simulatedOutcome.ptsGain}
                  <span className="ml-1 text-sm font-bold text-emerald-200">
                    PTS
                  </span>
                </div>
                <div className="text-xs font-bold text-sky-300 tabular-nums">
                  +{simulatedOutcome.rpGain} RP earned
                </div>
              </div>
            </div>
          </section>

          {/* TIER MILESTONES ROADMAP */}
          <section className="rounded-2xl border border-amber-200/18 bg-[#150e0a]/92 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <h3 className="text-sm sm:text-base font-extrabold text-amber-50">
                  Upcoming Rank Milestones
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('rank')}
                className="text-xs font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer whitespace-nowrap"
              >
                See All 8 Tiers
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {upcomingTiers.map((tier) => {
                const isCurrent = tier.id === rankInfo.tier.id;
                const remaining = Math.max(0, tier.minPoints - rankInfo.points);
                return (
                  <div
                    key={tier.id}
                    className={`rounded-xl border p-3 flex flex-col items-center text-center ${
                      isCurrent
                        ? `${tier.borderClass} ${tier.bgClass}`
                        : 'border-amber-100/12 bg-[#100a07]/85'
                    }`}
                  >
                    <RankEmblem tierId={tier.id} size="md" />
                    <div className={`mt-2 text-sm font-extrabold ${tier.textClass}`}>
                      {tier.name}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-black text-amber-50 tabular-nums">
                      {tier.minPoints.toLocaleString()}
                      {tier.maxPoints === null ? '+' : ''}
                    </div>
                    <div className="mt-0.5 text-[11px] text-amber-100/70 tabular-nums">
                      {isCurrent
                        ? 'Your Tier'
                        : `+${remaining.toLocaleString()} pts`}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RECENT POINTS ACTIVITY FEED */}
          <section className="rounded-2xl border border-amber-200/18 bg-[#150e0a]/92 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <h3 className="text-sm sm:text-base font-extrabold text-amber-50">
                  Recent Points Activity
                </h3>
              </div>
              <span className="text-xs text-amber-100/65 tabular-nums">
                {matchesWon}W / {matchesPlayed} Played
              </span>
            </div>

            {state.recentPointsHistory && state.recentPointsHistory.length > 0 ? (
              <ol className="divide-y divide-amber-100/10">
                {state.recentPointsHistory.slice(0, 8).map((entry) => {
                  const isGain = entry.delta >= 0;
                  const mapName = getLevelConfig(entry.levelId).shortName;
                  return (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-amber-50 truncate">
                          {entry.won ? 'Victory' : 'Match Played'} as{' '}
                          {entry.role === 'seeker' ? 'Seeker' : 'Hider'} · {mapName}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-amber-100/70 tabular-nums">
                          <span>{entry.isOnline ? 'Online Match' : 'Solo Match'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 font-semibold">
                            +{entry.rpGained} RP
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Total {entry.pointsAfter.toLocaleString()} pts</span>
                        </div>
                      </div>

                      <div
                        className={`font-mono text-xl sm:text-2xl font-black tabular-nums shrink-0 ${
                          isGain ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {isGain ? `+${entry.delta}` : entry.delta}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="rounded-xl border border-amber-100/12 bg-[#100a07]/85 p-4 text-center space-y-2.5">
                <p className="text-sm font-bold text-amber-50">
                  You start with {rankInfo.points.toLocaleString()} Rating Points!
                </p>
                <p className="text-xs sm:text-sm text-amber-100/75 max-w-md mx-auto leading-relaxed">
                  Play a solo or multiplayer match to record your first live point gain—every win, tag, streak, and survival boosts your total.
                </p>
                {onPlayNow && (
                  <button
                    type="button"
                    onClick={onPlayNow}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] px-5 py-2 text-sm font-bold text-white shadow-md transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                    <span>Play Match &amp; Earn Points</span>
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: COMPLETE 8-TIER RANK LADDER */}
      {activeTab === 'rank' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 sm:p-5 ${rankInfo.tier.borderClass} ${rankInfo.tier.bgClass}`}>
            <div className="flex items-center gap-4">
              <RankEmblem
                tierId={rankInfo.tier.id}
                division={rankInfo.division}
                size="xl"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-amber-100/80">
                  Current Competitive Tier
                </div>
                <div className={`text-2xl sm:text-3xl font-black leading-tight ${rankInfo.tier.textClass}`}>
                  {rankInfo.label}
                </div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-black text-amber-50 tabular-nums">
                  {rankInfo.points.toLocaleString()} <span className="text-sm font-bold text-amber-300">PTS</span>
                </div>
                {rankInfo.nextStepPoints !== null && rankInfo.nextLabel ? (
                  <div className="mt-1 text-xs sm:text-sm text-amber-100/80 tabular-nums">
                    {ptsToNextDivision} pts needed for {rankInfo.nextLabel}
                  </div>
                ) : (
                  <div className="mt-1 text-xs sm:text-sm font-bold text-yellow-200">
                    Top Conqueror Tier Achieved
                  </div>
                )}
              </div>
            </div>

            {/* Division Pips for Divisional Tiers */}
            {rankInfo.tier.hasDivisions && (
              <div className="mt-4 pt-3 border-t border-white/10">
                <div className="grid grid-cols-5 gap-1.5">
                  {ROMAN_DIVISIONS.map((div, idx) => {
                    const divMin = rankInfo.tier.minPoints + idx * 100;
                    const reached = rankInfo.points >= divMin;
                    const isActive = rankInfo.division === div;
                    return (
                      <div
                        key={div}
                        className={`rounded-lg border py-1.5 text-center ${
                          isActive
                            ? 'border-amber-300 bg-amber-400/20 text-amber-50'
                            : reached
                              ? 'border-amber-200/25 bg-black/25 text-amber-200/90'
                              : 'border-white/10 bg-black/20 text-amber-100/45'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{div}</div>
                        <div className="font-mono text-[10px] tabular-nums">
                          {divMin}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-amber-100/15 bg-[#150e0a]/92 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-amber-100/10 text-xs font-bold text-amber-200/85">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-amber-300" aria-hidden="true" />
                <span>All 8 Competitive Tiers</span>
              </span>
              <span>Points Required</span>
            </div>

            <div className="divide-y divide-amber-100/10">
              {[...PUBG_TIERS].reverse().map((tier) => {
                const isCurrentTier = tier.id === rankInfo.tier.id;
                const isUnlocked = state.peakRankPoints >= tier.minPoints;
                return (
                  <div
                    key={tier.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      isCurrentTier ? 'bg-amber-500/15' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <RankEmblem tierId={tier.id} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm sm:text-base font-extrabold ${tier.textClass}`}>
                            {tier.name}
                          </span>
                          {isCurrentTier && (
                            <span className="text-xs font-bold text-amber-200">
                              · Current
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-amber-100/65">
                          {tier.hasDivisions
                            ? 'Divisions V to I (100 pts each)'
                            : tier.id === 'ace'
                              ? 'Ace · Ace Master · Ace Dominator'
                              : 'Elite Top Tier'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm sm:text-base font-extrabold text-amber-50 tabular-nums">
                        {tier.maxPoints !== null
                          ? `${tier.minPoints.toLocaleString()} – ${tier.maxPoints.toLocaleString()}`
                          : `${tier.minPoints.toLocaleString()}+`}
                      </div>
                      <div className="text-xs text-amber-100/60">
                        {isUnlocked ? 'Unlocked' : 'Locked'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DAILY MISSIONS */}
      {activeTab === 'missions' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-amber-100/80">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-200">
              <Target className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Today&apos;s Missions · Earn Bonus Stars &amp; RP</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-amber-100/70 tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Resets in {resetCountdown}</span>
            </span>
          </div>

          <div className="space-y-2.5">
            {state.dailyMissions.map((mission) => {
              const isDone = mission.progress >= mission.target;
              const pct = Math.round(
                (Math.min(mission.target, mission.progress) / mission.target) * 100,
              );
              const roleText =
                mission.roleHint === 'seeker'
                  ? 'Seeker task'
                  : mission.roleHint === 'hider'
                    ? 'Hider task'
                    : 'Any role';

              return (
                <div
                  key={mission.id}
                  className={`rounded-xl border p-3.5 sm:p-4 transition-colors ${
                    isDone && !mission.claimed
                      ? 'border-amber-300/65 bg-amber-500/12'
                      : mission.claimed
                        ? 'border-emerald-400/25 bg-emerald-950/20'
                        : 'border-amber-100/15 bg-[#150e0a]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm sm:text-base font-extrabold text-amber-50">
                        {mission.title}
                      </div>
                      <p className="mt-0.5 text-xs sm:text-sm text-amber-100/75 leading-snug">
                        {mission.description}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-amber-200/85 tabular-nums">
                        <span>{roleText}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-amber-300">
                          +{mission.starReward} ★
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-sky-300">
                          +{mission.rpReward} RP
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {mission.claimed ? (
                        <span className="inline-flex items-center gap-1 min-h-[40px] px-2.5 text-xs font-bold text-emerald-300 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Claimed</span>
                        </span>
                      ) : isDone ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(mission.id)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#1c1108] shadow-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                        >
                          <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Claim +{mission.starReward} ★</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center justify-center min-h-[40px] px-2 font-mono text-base font-black text-amber-200 tabular-nums whitespace-nowrap">
                          {mission.progress}/{mission.target}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-amber-100/12">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        mission.claimed
                          ? 'bg-emerald-400'
                          : isDone
                            ? 'bg-amber-300'
                            : 'bg-[#d96b27]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-amber-100/12 bg-[#140d09]/85 px-4 py-3 text-xs sm:text-sm text-amber-100/75 flex items-center justify-between">
            <span>Total daily missions completed</span>
            <span className="font-mono text-base font-extrabold text-amber-200 tabular-nums">
              {state.totalMissionsCompleted}
            </span>
          </div>
        </div>
      )}

      {/* TAB 4: RP (ROYALE PASS) TRACK */}
      {activeTab === 'rp' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-500/16 via-[#24160e] to-[#150e0a] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl border border-amber-300/50 bg-[#140d09] font-mono text-2xl font-black text-amber-300 tabular-nums shrink-0">
                  {rpInfo.level}
                </div>
                <div>
                  <div className="text-xs font-semibold text-amber-200/80">
                    Royale Pass · Season {state.seasonNumber}
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-amber-50 tabular-nums">
                    RP Level {rpInfo.level} / {MAX_RP_LEVEL}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs text-amber-100/65">Total RP</div>
                <div className="font-mono text-xl sm:text-2xl font-black text-sky-300 tabular-nums">
                  {state.rpTotal.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-amber-100/80 tabular-nums mb-1.5">
                <span>
                  {rpInfo.isMax
                    ? 'Max RP Level Reached'
                    : `Progress to RP ${rpInfo.level + 1}`}
                </span>
                <span className="font-bold">
                  {rpInfo.currentLevelRp} / {rpInfo.neededForNext} RP
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-black/45">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${Math.round(rpInfo.progressRatio * 100)}%` }}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs text-amber-100/75">
              <Users className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>
                Every solo match, multiplayer room win, and daily mission adds RP toward milestone rewards and profile titles.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {RP_MILESTONE_REWARDS.map((reward) => {
              const unlocked = rpInfo.level >= reward.rpLevel;
              const claimed = state.claimedRpLevels.includes(reward.rpLevel);
              const isEquipped =
                Boolean(reward.titleReward) &&
                state.equippedTitle === reward.titleReward;

              return (
                <div
                  key={reward.rpLevel}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 ${
                    unlocked && !claimed
                      ? 'border-amber-300/60 bg-amber-500/12'
                      : claimed
                        ? 'border-emerald-400/25 bg-[#140d09]/90'
                        : 'border-amber-100/12 bg-[#140d09]/75 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex items-center justify-center w-11 h-11 rounded-xl border font-mono text-xs font-black tabular-nums shrink-0 ${
                        unlocked
                          ? 'border-amber-300/45 bg-amber-500/15 text-amber-200'
                          : 'border-amber-100/15 bg-[#100a07] text-amber-100/45'
                      }`}
                    >
                      RP {reward.rpLevel}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-amber-50 truncate">
                        {reward.titleReward
                          ? `Title: ${reward.titleReward}`
                          : reward.label}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-amber-200/80 tabular-nums">
                        <span className="font-bold text-amber-300">
                          +{reward.starReward} ★
                        </span>
                        {reward.titleReward && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Profile Title</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {!unlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-100/50 whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>RP {reward.rpLevel}</span>
                      </span>
                    ) : !claimed ? (
                      <button
                        type="button"
                        onClick={() => onClaimRpReward(reward.rpLevel)}
                        className="inline-flex items-center justify-center gap-1 min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-[#1c1108] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                      >
                        <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Claim</span>
                      </button>
                    ) : reward.titleReward ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEquipTitle(isEquipped ? null : reward.titleReward)
                        }
                        className={`inline-flex items-center justify-center gap-1 min-h-[38px] rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          isEquipped
                            ? 'border-emerald-300/60 bg-emerald-950/60 text-emerald-200'
                            : 'border-amber-200/25 bg-[#231710] hover:bg-[#312016] text-amber-100'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <>
                            <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Equip</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 whitespace-nowrap">
                        <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Claimed</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {state.equippedTitle && (
            <div className="flex items-center justify-between rounded-xl border border-amber-200/20 bg-[#150e0a]/85 px-4 py-2.5 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 text-amber-100/80">
                <Crown className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Active Title:</span>
                <strong className="text-amber-200">{state.equippedTitle}</strong>
              </span>
              <button
                type="button"
                onClick={() => onEquipTitle(null)}
                className="text-xs font-semibold text-amber-200/80 hover:text-amber-100 underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
