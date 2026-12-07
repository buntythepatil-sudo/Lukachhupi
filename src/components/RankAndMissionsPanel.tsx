import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  Lock,
  Shield,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  computePubgRankInfo,
  computeRpLevelInfo,
  countClaimableRewards,
  getTimeUntilDailyResetLabel,
  MAX_RP_LEVEL,
  PUBG_TIERS,
  RankAndMissionsState,
  RP_MILESTONE_REWARDS,
} from '../game/rankAndMissions';
import { RankEmblem } from './RankEmblem';

export type RankPanelTab = 'missions' | 'rank' | 'rp';

interface RankAndMissionsPanelProps {
  state: RankAndMissionsState;
  initialTab?: RankPanelTab;
  matchesWon: number;
  matchesPlayed: number;
  totalStars: number;
  onClaimMission: (missionId: string) => void;
  onClaimRpReward: (rpLevel: number) => void;
  onEquipTitle: (title: string | null) => void;
}

export function RankAndMissionsPanel({
  state,
  initialTab = 'missions',
  matchesWon,
  matchesPlayed,
  totalStars,
  onClaimMission,
  onClaimRpReward,
  onEquipTitle,
}: RankAndMissionsPanelProps) {
  const [activeTab, setActiveTab] = useState<RankPanelTab>(initialTab);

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

  return (
    <div className="mt-2.5 space-y-3 pb-2 text-xs">
      {/* Compact Season Header Strip */}
      <div className="rounded-xl border border-amber-200/20 bg-[#150e0a]/92 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <RankEmblem
              tierId={rankInfo.tier.id}
              division={rankInfo.division}
              size="md"
            />
            <div className="min-w-0">
              <div className="text-[10.5px] font-semibold text-amber-200/75 truncate">
                Season {state.seasonNumber} · {state.seasonName}
              </div>
              <div className={`text-sm font-extrabold leading-tight truncate ${rankInfo.tier.textClass}`}>
                {rankInfo.label}
              </div>
              <div className="mt-0.5 text-[11px] text-amber-100/75 tabular-nums">
                {rankInfo.points} pts · RP {rpInfo.level}/{MAX_RP_LEVEL} · ★ {totalStars}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] font-semibold text-amber-200/70">
              Bonus Stars
            </div>
            <div className="inline-flex items-center justify-end gap-1 text-sm font-extrabold text-amber-300 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>+{state.bonusStars}</span>
            </div>
            {state.equippedTitle && (
              <div className="mt-0.5 text-[10px] font-semibold text-amber-100/80 truncate max-w-[104px]">
                {state.equippedTitle}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Segmented Tabs: Daily Missions / Rank Tier / RP Pass */}
      <div
        role="tablist"
        aria-label="Rank and daily missions sections"
        className="grid grid-cols-3 gap-1 rounded-xl border border-amber-200/20 bg-[#140d09]/90 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'missions'}
          onClick={() => setActiveTab('missions')}
          className={`min-h-[40px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'missions'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          Missions{claimable.missionsReady > 0 ? ` (${claimable.missionsReady})` : ''}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rank'}
          onClick={() => setActiveTab('rank')}
          className={`min-h-[40px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'rank'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          Rank Tier
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rp'}
          onClick={() => setActiveTab('rp')}
          className={`min-h-[40px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            activeTab === 'rp'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          RP Pass{claimable.rpReady > 0 ? ` (${claimable.rpReady})` : ''}
        </button>
      </div>

      {/* TAB 1: DAILY MISSIONS */}
      {activeTab === 'missions' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5 text-[11px] text-amber-100/75">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200/90">
              <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Today&apos;s Tasks · Earn Extra Stars &amp; RP</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-100/65 tabular-nums shrink-0">
              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Resets in {resetCountdown}</span>
            </span>
          </div>

          <div className="space-y-2">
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
                  className={`rounded-xl border p-3 transition-colors ${
                    isDone && !mission.claimed
                      ? 'border-amber-300/65 bg-amber-500/12'
                      : mission.claimed
                        ? 'border-emerald-400/25 bg-emerald-950/20'
                        : 'border-amber-100/15 bg-[#150e0a]/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-bold text-amber-50 truncate">
                          {mission.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-amber-100/70 leading-snug">
                        {mission.description}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[10.5px] text-amber-200/85 tabular-nums">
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
                        <span className="inline-flex items-center gap-1 min-h-[36px] px-2.5 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Claimed</span>
                        </span>
                      ) : isDone ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(mission.id)}
                          className="inline-flex items-center justify-center gap-1 min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-[#1c1108] shadow-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                        >
                          <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Claim +{mission.starReward} ★</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center justify-center min-h-[36px] px-2 text-xs font-extrabold text-amber-200 tabular-nums whitespace-nowrap">
                          {mission.progress}/{mission.target}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-amber-100/12">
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

          <div className="rounded-xl border border-amber-100/12 bg-[#140d09]/80 px-3 py-2 text-[11px] text-amber-100/65 flex items-center justify-between">
            <span>Total daily missions completed</span>
            <span className="font-bold text-amber-200 tabular-nums">
              {state.totalMissionsCompleted}
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: PUBG RANK TIER LADDER */}
      {activeTab === 'rank' && (
        <div className="space-y-3">
          {/* Current Tier Spotlight */}
          <div className={`rounded-xl border p-3.5 ${rankInfo.tier.borderClass} ${rankInfo.tier.bgClass}`}>
            <div className="flex items-center gap-3">
              <RankEmblem
                tierId={rankInfo.tier.id}
                division={rankInfo.division}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-semibold text-amber-100/75">
                  Current Competitive Rank
                </div>
                <div className={`text-lg font-extrabold leading-tight ${rankInfo.tier.textClass}`}>
                  {rankInfo.label}
                </div>
                <div className="mt-0.5 text-xs font-bold text-amber-50 tabular-nums">
                  {rankInfo.points} Rating Points
                </div>
                {rankInfo.nextStepPoints !== null && rankInfo.nextLabel ? (
                  <div className="mt-1 text-[11px] text-amber-100/75 tabular-nums">
                    {rankInfo.nextStepPoints - rankInfo.points} pts to {rankInfo.nextLabel}
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] font-semibold text-yellow-200">
                    Top Conqueror Tier Achieved
                  </div>
                )}
              </div>
            </div>

            {/* Division Progress Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10.5px] text-amber-100/75 tabular-nums mb-1">
                <span>{rankInfo.label}</span>
                <span>
                  {rankInfo.nextStepPoints !== null
                    ? `${rankInfo.points} / ${rankInfo.nextStepPoints} pts`
                    : `${rankInfo.points} pts`}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-300"
                  style={{ width: `${Math.round(rankInfo.progressRatio * 100)}%` }}
                />
              </div>
            </div>

            {/* Season Summary Row */}
            <div className="mt-3 pt-2.5 border-t border-white/10 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] text-amber-100/65">Season Peak</div>
                <div className={`text-xs font-bold truncate ${peakRank.tier.textClass}`}>
                  {peakRank.shortLabel}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-amber-100/65">Win Rate</div>
                <div className="text-xs font-bold text-amber-50 tabular-nums">
                  {winRate}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-amber-100/65">Matches</div>
                <div className="text-xs font-bold text-amber-50 tabular-nums">
                  {matchesWon}W / {matchesPlayed}P
                </div>
              </div>
            </div>
          </div>

          {/* How Rating Works */}
          <div className="rounded-xl border border-amber-100/12 bg-[#140d09]/85 px-3 py-2 text-[11px] text-amber-100/75 leading-relaxed">
            <span className="font-bold text-amber-200">How Rank Points work:</span>{' '}
            Win matches, tag hiders quickly, survive full rounds, and play online multiplayer to climb from Bronze V to Conqueror.
          </div>

          {/* All 8 PUBG Tiers Ladder */}
          <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-amber-100/10 text-[10.5px] font-bold text-amber-200/80">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                <span>8-Tier Ladder</span>
              </span>
              <span>Rating Range</span>
            </div>

            <div className="divide-y divide-amber-100/10">
              {[...PUBG_TIERS].reverse().map((tier) => {
                const isCurrentTier = tier.id === rankInfo.tier.id;
                const isUnlocked = state.peakRankPoints >= tier.minPoints;
                return (
                  <div
                    key={tier.id}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2 ${
                      isCurrentTier ? 'bg-amber-500/15' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankEmblem tierId={tier.id} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-bold ${tier.textClass}`}>
                            {tier.name}
                          </span>
                          {isCurrentTier && (
                            <span className="text-[10px] font-bold text-amber-200">
                              · Current
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-amber-100/60">
                          {tier.hasDivisions
                            ? 'Divisions V → I'
                            : tier.id === 'ace'
                              ? 'Ace · Master · Dominator'
                              : 'Elite Top Tier'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-bold text-amber-100/90 tabular-nums">
                        {tier.maxPoints !== null
                          ? `${tier.minPoints} – ${tier.maxPoints}`
                          : `${tier.minPoints}+`}
                      </div>
                      <div className="text-[10px] text-amber-100/55">
                        {isUnlocked ? 'Reached' : 'Locked'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RP (ROYALE PASS) TRACK */}
      {activeTab === 'rp' && (
        <div className="space-y-3">
          {/* RP Level Summary Card */}
          <div className="rounded-xl border border-amber-300/35 bg-gradient-to-br from-amber-500/16 via-[#24160e] to-[#150e0a] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center justify-center w-11 h-11 rounded-xl border border-amber-300/50 bg-[#140d09] font-mono text-base font-extrabold text-amber-300 tabular-nums shrink-0">
                  {rpInfo.level}
                </div>
                <div>
                  <div className="text-[10.5px] font-semibold text-amber-200/80">
                    Royale Pass · Season {state.seasonNumber}
                  </div>
                  <div className="text-base font-extrabold text-amber-50 tabular-nums">
                    RP Rank {rpInfo.level} / {MAX_RP_LEVEL}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[10px] text-amber-100/65">Total RP</div>
                <div className="text-sm font-extrabold text-sky-300 tabular-nums">
                  {state.rpTotal} RP
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[10.5px] text-amber-100/75 tabular-nums mb-1">
                <span>
                  {rpInfo.isMax ? 'Max RP Rank Reached' : `Progress to RP ${rpInfo.level + 1}`}
                </span>
                <span>
                  {rpInfo.currentLevelRp} / {rpInfo.neededForNext} RP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/45">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-300"
                  style={{ width: `${Math.round(rpInfo.progressRatio * 100)}%` }}
                />
              </div>
            </div>

            <div className="mt-2.5 text-[10.5px] text-amber-100/70">
              Complete Daily Missions and play matches to level up your RP Pass and claim bonus stars &amp; titles.
            </div>
          </div>

          {/* RP Milestone Rewards Track */}
          <div className="space-y-2">
            {RP_MILESTONE_REWARDS.map((reward) => {
              const unlocked = rpInfo.level >= reward.rpLevel;
              const claimed = state.claimedRpLevels.includes(reward.rpLevel);
              const isEquipped =
                Boolean(reward.titleReward) &&
                state.equippedTitle === reward.titleReward;

              return (
                <div
                  key={reward.rpLevel}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
                    unlocked && !claimed
                      ? 'border-amber-300/60 bg-amber-500/12'
                      : claimed
                        ? 'border-emerald-400/25 bg-[#140d09]/90'
                        : 'border-amber-100/12 bg-[#140d09]/70 opacity-85'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex items-center justify-center w-10 h-10 rounded-lg border font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                        unlocked
                          ? 'border-amber-300/45 bg-amber-500/15 text-amber-200'
                          : 'border-amber-100/15 bg-[#100a07] text-amber-100/45'
                      }`}
                    >
                      RP {reward.rpLevel}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-amber-50 truncate">
                        {reward.titleReward
                          ? `Title: ${reward.titleReward}`
                          : reward.label}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-amber-200/80 tabular-nums">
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
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-100/50 whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>RP {reward.rpLevel}</span>
                      </span>
                    ) : !claimed ? (
                      <button
                        type="button"
                        onClick={() => onClaimRpReward(reward.rpLevel)}
                        className="inline-flex items-center justify-center gap-1 min-h-[38px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-[#1c1108] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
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
                        className={`inline-flex items-center justify-center gap-1 min-h-[36px] rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          isEquipped
                            ? 'border-emerald-300/60 bg-emerald-950/60 text-emerald-200'
                            : 'border-amber-200/25 bg-[#231710] hover:bg-[#312016] text-amber-100'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Equipped</span>
                          </>
                        ) : (
                          <>
                            <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Equip</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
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
            <div className="flex items-center justify-between rounded-xl border border-amber-200/20 bg-[#150e0a]/85 px-3 py-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-amber-100/80">
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Active Title:</span>
                <strong className="text-amber-200">{state.equippedTitle}</strong>
              </span>
              <button
                type="button"
                onClick={() => onEquipTitle(null)}
                className="text-[10.5px] font-semibold text-amber-200/75 hover:text-amber-100 underline cursor-pointer"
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
