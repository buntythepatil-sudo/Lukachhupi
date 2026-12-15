import { describe, expect, it } from 'vitest';
import { MatchResultSummary } from '../playerProfile';
import {
  applyMatchToRankAndMissions,
  claimDailyMissionReward,
  claimRpMilestoneReward,
  computePubgRankInfo,
  computeRpLevelInfo,
  countClaimableRewards,
  createInitialRankAndMissionsState,
  ensureDailyMissionsFresh,
  equipUnlockedRpTitle,
  generateDailyMissionsForDate,
  getFeaturedDailyMission,
  MAX_RP_LEVEL,
  MIN_RANK_POINTS,
  RankAndMissionsState,
  RP_MILESTONE_REWARDS,
  sanitizeRankAndMissionsState,
  STARTING_RANK_POINTS,
} from '../rankAndMissions';

function makeMatchResult(
  overrides: Partial<MatchResultSummary> = {},
): MatchResultSummary {
  return {
    matchId: 1,
    levelId: 1,
    playerRole: 'seeker',
    playerWon: true,
    playerCaught: false,
    timeRemaining: 75,
    remainingHiders: 0,
    totalHiders: 4,
    caughtCount: 4,
    isOnline: false,
    ...overrides,
  };
}

describe('PUBG-Style Ranking System, RP Pass & Daily Missions', () => {
  it('maps PUBG rank points accurately across all 8 tiers from Bronze V to Conqueror', () => {
    expect(computePubgRankInfo(900).label).toBe('Bronze V');
    expect(computePubgRankInfo(1000).label).toBe('Bronze V');
    expect(computePubgRankInfo(1200).label).toBe('Bronze III');
    expect(computePubgRankInfo(1499).label).toBe('Bronze I');
    expect(computePubgRankInfo(1500).label).toBe('Silver V');
    expect(computePubgRankInfo(2000).label).toBe('Gold V');
    expect(computePubgRankInfo(2550).label).toBe('Platinum V');
    expect(computePubgRankInfo(3450).label).toBe('Diamond I');
    expect(computePubgRankInfo(3750).label).toBe('Crown III');
    expect(computePubgRankInfo(4000).label).toBe('Ace');
    expect(computePubgRankInfo(4250).label).toBe('Ace Master ★1');
    expect(computePubgRankInfo(4650).label).toBe('Ace Dominator ★3');

    const conqueror = computePubgRankInfo(4850);
    expect(conqueror.tier.id).toBe('conqueror');
    expect(conqueror.label).toBe('Conqueror');
    expect(conqueror.nextStepPoints).toBeNull();
  });

  it('awards PUBG rank points & RP on wins, detects promotions, and enforces Bronze V rating floor on losses', () => {
    let state = createInitialRankAndMissionsState(null, '2026-12-06');
    expect(state.rankPoints).toBe(STARTING_RANK_POINTS); // Bronze III

    // Win matches as Seeker until Bronze II promotion occurs
    let sawPromotion = false;
    for (let i = 0; i < 4; i++) {
      const update = applyMatchToRankAndMissions(
        state,
        makeMatchResult({
          matchId: i + 1,
          playerRole: 'seeker',
          playerWon: true,
          caughtCount: 4,
          timeRemaining: 80,
        }),
        i + 1,
        '2026-12-06',
      );
      expect(update.rankDelta).toBeGreaterThan(20);
      expect(update.rpGained).toBeGreaterThanOrEqual(50);
      if (update.promoted) sawPromotion = true;
      state = update.nextState;
    }
    expect(sawPromotion).toBe(true);
    expect(state.peakRankPoints).toBe(state.rankPoints);
    expect(computeRpLevelInfo(state.rpTotal).level).toBeGreaterThanOrEqual(3);

    // Repeated losses never drop rating below Bronze V floor (1000)
    let lowState = { ...createInitialRankAndMissionsState(null, '2026-12-06'), rankPoints: 1005 };
    for (let i = 0; i < 5; i++) {
      const loss = applyMatchToRankAndMissions(
        lowState,
        makeMatchResult({
          playerRole: 'hider',
          playerWon: false,
          playerCaught: true,
          timeRemaining: 165,
          caughtCount: 0,
        }),
        0,
        '2026-12-06',
      );
      lowState = loss.nextState;
    }
    expect(lowState.rankPoints).toBe(MIN_RANK_POINTS);
  });

  it('tracks Daily Missions (including Find 2 Hiders), awards extra bonus stars & RP, and prevents double claiming', () => {
    const base = createInitialRankAndMissionsState(null, '2026-12-06');
    // Force slot 0 to be the iconic "Find 2 Hiders" mission to test deterministic progression
    const findTwo = {
      id: '2026-12-06_find_2_hiders',
      kind: 'find_hiders' as const,
      title: 'Find 2 Hiders',
      description: 'Tag 2 hiding players while playing as Seeker.',
      target: 2,
      progress: 0,
      starReward: 2,
      rpReward: 45,
      claimed: false,
      roleHint: 'seeker' as const,
    };
    const surviveOne = {
      id: '2026-12-06_survive_1_hider',
      kind: 'survive_hider' as const,
      title: 'Stay Hidden & Win',
      description: 'Survive a full round uncaught as a Hider.',
      target: 1,
      progress: 0,
      starReward: 2,
      rpReward: 50,
      claimed: false,
      roleHint: 'hider' as const,
    };
    let state: RankAndMissionsState = { ...base, dailyMissions: [findTwo, surviveOne] };

    // Catch 1 hider in a seeker match -> partial progress (1/2)
    const step1 = applyMatchToRankAndMissions(
      state,
      makeMatchResult({ playerRole: 'seeker', playerWon: false, caughtCount: 1 }),
      0,
      '2026-12-06',
    );
    expect(step1.nextState.dailyMissions[0].progress).toBe(1);
    expect(step1.newlyCompletedMissions).toHaveLength(0);
    state = step1.nextState;

    // Catch 2 more hiders -> completes Find 2 Hiders (clamped at 2/2)
    const step2 = applyMatchToRankAndMissions(
      state,
      makeMatchResult({ playerRole: 'seeker', playerWon: true, caughtCount: 2 }),
      1,
      '2026-12-06',
    );
    expect(step2.nextState.dailyMissions[0].progress).toBe(2);
    expect(step2.newlyCompletedMissions.map((m) => m.title)).toContain('Find 2 Hiders');
    expect(getFeaturedDailyMission(step2.nextState)?.id).toBe(findTwo.id);
    state = step2.nextState;

    // Claiming grants +2 bonus stars & +45 RP
    const rpBeforeClaim = state.rpTotal;
    const claim1 = claimDailyMissionReward(state, findTwo.id);
    expect(claim1.claimedMission?.claimed).toBe(true);
    expect(claim1.starsAwarded).toBe(2);
    expect(claim1.rpAwarded).toBe(45);
    expect(claim1.nextState.bonusStars).toBe(2);
    expect(claim1.nextState.rpTotal).toBe(rpBeforeClaim + 45);
    expect(claim1.nextState.totalMissionsCompleted).toBe(1);

    // Second claim attempt on same mission is rejected
    const claimAgain = claimDailyMissionReward(claim1.nextState, findTwo.id);
    expect(claimAgain.claimedMission).toBeNull();
    expect(claimAgain.starsAwarded).toBe(0);
    expect(claimAgain.nextState.bonusStars).toBe(2);

    // Featured mission automatically advances to next unclaimed mission
    expect(getFeaturedDailyMission(claim1.nextState)?.id).toBe(surviveOne.id);
  });

  it('unlocks RP Pass milestones, awards extra stars & titles, and caps RP at level 50', () => {
    let state = createInitialRankAndMissionsState(null, '2026-12-06');
    // RP 1 milestone is immediately claimable for starter pack
    expect(countClaimableRewards(state).rpReady).toBe(1);
    const rp1 = claimRpMilestoneReward(state, 1);
    expect(rp1.claimedReward?.titleReward).toBe('Gully Rookie');
    expect(rp1.starsAwarded).toBe(1);
    expect(rp1.nextState.bonusStars).toBe(1);
    expect(rp1.nextState.equippedTitle).toBe('Gully Rookie');
    state = rp1.nextState;

    // Locked RP 5 milestone cannot be claimed yet
    const lockedAttempt = claimRpMilestoneReward(state, 5);
    expect(lockedAttempt.claimedReward).toBeNull();

    // Grant enough RP to reach RP 50 max cap
    const maxState = { ...state, rpTotal: 99_999 };
    const maxRpInfo = computeRpLevelInfo(maxState.rpTotal);
    expect(maxRpInfo.level).toBe(MAX_RP_LEVEL);
    expect(maxRpInfo.isMax).toBe(true);

    const rp50 = claimRpMilestoneReward(maxState, 50);
    expect(rp50.claimedReward?.titleReward).toBe('1995 Conqueror');
    expect(rp50.starsAwarded).toBe(
      RP_MILESTONE_REWARDS.find((r) => r.rpLevel === 50)?.starReward,
    );

    // Equip & clear title safely
    const equipped = equipUnlockedRpTitle(rp50.nextState, 'Gully Rookie');
    expect(equipped.equippedTitle).toBe('Gully Rookie');
    const cleared = equipUnlockedRpTitle(equipped, null);
    expect(cleared.equippedTitle).toBeNull();
  });

  it('refreshes Daily Missions cleanly when the calendar date rolls over', () => {
    const day1Missions = generateDailyMissionsForDate('2026-12-06');
    expect(day1Missions).toHaveLength(3);

    let state = createInitialRankAndMissionsState(null, '2026-12-06');
    state = {
      ...state,
      bonusStars: 4,
      dailyMissions: state.dailyMissions.map((m) => ({
        ...m,
        progress: m.target,
        claimed: true,
      })),
      playedLevelIdsToday: [1, 2],
    };

    const nextDay = ensureDailyMissionsFresh(state, '2026-12-07');
    expect(nextDay.dailyDateKey).toBe('2026-12-07');
    expect(nextDay.bonusStars).toBe(4); // Keeps earned bonus stars!
    expect(nextDay.playedLevelIdsToday).toEqual([]);
    expect(nextDay.dailyMissions.every((m) => m.progress === 0 && !m.claimed)).toBe(true);
  });

  it('records recent match points activity (capped at 12 entries) and sanitizes persisted history safely', () => {
    let state = createInitialRankAndMissionsState(null, '2026-12-06');
    expect(state.recentPointsHistory).toEqual([]);

    for (let i = 1; i <= 14; i++) {
      const update = applyMatchToRankAndMissions(
        state,
        makeMatchResult({
          matchId: i,
          levelId: (i % 5) + 1,
          playerRole: i % 2 === 0 ? 'hider' : 'seeker',
          playerWon: i % 3 !== 0,
          caughtCount: i % 2 === 0 ? 0 : 3,
          isOnline: i % 4 === 0,
        }),
        i % 3 !== 0 ? 2 : 0,
        '2026-12-06',
      );
      state = update.nextState;
    }

    // Keeps only the 12 most recent entries, newest first
    expect(state.recentPointsHistory).toHaveLength(12);
    expect(state.recentPointsHistory[0].levelId).toBe((14 % 5) + 1);
    expect(state.recentPointsHistory[0].role).toBe('hider');
    expect(state.recentPointsHistory[0].won).toBe(true);
    expect(state.recentPointsHistory[0].pointsAfter).toBe(state.rankPoints);
    expect(state.recentPointsHistory[11].levelId).toBe((3 % 5) + 1);
    expect(state.recentPointsHistory[11].won).toBe(false);

    // Sanitizer preserves valid history entries and strips malformed ones
    const newestId = state.recentPointsHistory[0].id;
    const sanitized = sanitizeRankAndMissionsState(
      {
        ...state,
        recentPointsHistory: [
          ...state.recentPointsHistory.slice(0, 2),
          { bad: true } as unknown as (typeof state.recentPointsHistory)[number],
        ],
      },
      null,
      '2026-12-06',
    );
    expect(sanitized.recentPointsHistory).toHaveLength(2);
    expect(sanitized.recentPointsHistory[0].id).toBe(newestId);
  });
});
