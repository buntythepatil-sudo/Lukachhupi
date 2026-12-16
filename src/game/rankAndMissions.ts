import type { MatchResultSummary, PlayerStatsProfile } from './playerProfile';

export type PubgTierId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'crown'
  | 'ace'
  | 'conqueror';

export interface PubgTierDefinition {
  id: PubgTierId;
  name: string;
  minPoints: number;
  maxPoints: number | null;
  hasDivisions: boolean;
  accentHex: string;
  secondaryHex: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

export interface ComputedRankInfo {
  tier: PubgTierDefinition;
  division: 'V' | 'IV' | 'III' | 'II' | 'I' | null;
  aceStars: number;
  label: string;
  shortLabel: string;
  points: number;
  currentStepMin: number;
  nextStepPoints: number | null;
  progressRatio: number;
  nextLabel: string | null;
}

export type DailyMissionKind =
  | 'find_hiders'
  | 'survive_hider'
  | 'win_seeker'
  | 'play_matches'
  | 'win_matches'
  | 'fast_seeker_win'
  | 'distinct_maps'
  | 'play_online';

export interface DailyMissionItem {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  starReward: number;
  rpReward: number;
  claimed: boolean;
  roleHint: 'seeker' | 'hider' | 'any';
}

export interface RpMilestoneReward {
  rpLevel: number;
  starReward: number;
  titleReward: string | null;
  label: string;
}

export interface PointsHistoryEntry {
  id: string;
  timestamp: number;
  delta: number;
  pointsAfter: number;
  rpGained: number;
  role: 'seeker' | 'hider';
  won: boolean;
  levelId: number;
  isOnline: boolean;
  caughtCount: number;
}

export interface RankAndMissionsState {
  version: 1;
  seasonNumber: number;
  seasonName: string;
  rankPoints: number;
  peakRankPoints: number;
  rpTotal: number;
  claimedRpLevels: number[];
  equippedTitle: string | null;
  bonusStars: number;
  dailyDateKey: string;
  dailyMissions: DailyMissionItem[];
  playedLevelIdsToday: number[];
  totalMissionsCompleted: number;
  recentPointsHistory: PointsHistoryEntry[];
  lastUpdatedAt: number;
}

export interface MatchProgressionUpdate {
  nextState: RankAndMissionsState;
  prevRank: ComputedRankInfo;
  nextRank: ComputedRankInfo;
  rankDelta: number;
  promoted: boolean;
  tierPromoted: boolean;
  rpGained: number;
  prevRpLevel: number;
  nextRpLevel: number;
  rpLeveledUp: boolean;
  newlyCompletedMissions: DailyMissionItem[];
  progressedMissions: DailyMissionItem[];
}

export const STARTING_RANK_POINTS = 1200; // Bronze III (authentic PUBG entry)
export const MIN_RANK_POINTS = 1000; // Bronze V floor
export const MAX_RP_LEVEL = 50;
export const RP_PER_LEVEL = 100;
export const CURRENT_SEASON_NUMBER = 1;
export const CURRENT_SEASON_NAME = 'Gully Royale 1995';

export const PUBG_TIERS: readonly PubgTierDefinition[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    minPoints: 1000,
    maxPoints: 1499,
    hasDivisions: true,
    accentHex: '#cd7f32',
    secondaryHex: '#8c4e18',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-400/45',
    bgClass: 'bg-orange-950/45',
  },
  {
    id: 'silver',
    name: 'Silver',
    minPoints: 1500,
    maxPoints: 1999,
    hasDivisions: true,
    accentHex: '#cbd5e1',
    secondaryHex: '#64748b',
    textClass: 'text-slate-200',
    borderClass: 'border-slate-300/45',
    bgClass: 'bg-slate-800/45',
  },
  {
    id: 'gold',
    name: 'Gold',
    minPoints: 2000,
    maxPoints: 2499,
    hasDivisions: true,
    accentHex: '#fbbf24',
    secondaryHex: '#b45309',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-300/55',
    bgClass: 'bg-amber-950/45',
  },
  {
    id: 'platinum',
    name: 'Platinum',
    minPoints: 2500,
    maxPoints: 2999,
    hasDivisions: true,
    accentHex: '#38bdf8',
    secondaryHex: '#0369a1',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-300/55',
    bgClass: 'bg-sky-950/45',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    minPoints: 3000,
    maxPoints: 3499,
    hasDivisions: true,
    accentHex: '#818cf8',
    secondaryHex: '#4338ca',
    textClass: 'text-indigo-300',
    borderClass: 'border-indigo-300/55',
    bgClass: 'bg-indigo-950/45',
  },
  {
    id: 'crown',
    name: 'Crown',
    minPoints: 3500,
    maxPoints: 3999,
    hasDivisions: true,
    accentHex: '#f472b6',
    secondaryHex: '#9d174d',
    textClass: 'text-pink-300',
    borderClass: 'border-pink-300/55',
    bgClass: 'bg-pink-950/45',
  },
  {
    id: 'ace',
    name: 'Ace',
    minPoints: 4000,
    maxPoints: 4799,
    hasDivisions: false,
    accentHex: '#f97316',
    secondaryHex: '#b91c1c',
    textClass: 'text-amber-200',
    borderClass: 'border-orange-300/65',
    bgClass: 'bg-red-950/50',
  },
  {
    id: 'conqueror',
    name: 'Conqueror',
    minPoints: 4800,
    maxPoints: null,
    hasDivisions: false,
    accentHex: '#fde047',
    secondaryHex: '#dc2626',
    textClass: 'text-yellow-200',
    borderClass: 'border-yellow-300/75',
    bgClass: 'bg-amber-900/55',
  },
];

export const RP_MILESTONE_REWARDS: readonly RpMilestoneReward[] = [
  { rpLevel: 1, starReward: 1, titleReward: 'Gully Rookie', label: 'Starter Pack' },
  { rpLevel: 3, starReward: 1, titleReward: null, label: 'Bonus Star' },
  { rpLevel: 5, starReward: 2, titleReward: 'Gully Scout', label: 'Scout Crest' },
  { rpLevel: 10, starReward: 2, titleReward: 'Shadow Seeker', label: 'Seeker Title' },
  { rpLevel: 15, starReward: 2, titleReward: null, label: 'Star Crate' },
  { rpLevel: 20, starReward: 3, titleReward: 'Chhupan Pro', label: 'Pro Title' },
  { rpLevel: 25, starReward: 3, titleReward: null, label: 'Halfway Chest' },
  { rpLevel: 30, starReward: 3, titleReward: 'Gully Ace', label: 'Ace Title' },
  { rpLevel: 40, starReward: 4, titleReward: 'Mohalla Legend', label: 'Legend Title' },
  { rpLevel: 50, starReward: 5, titleReward: '1995 Conqueror', label: 'Max RP Crown' },
];

const ROMAN_DIVISIONS: readonly ('V' | 'IV' | 'III' | 'II' | 'I')[] = [
  'V',
  'IV',
  'III',
  'II',
  'I',
];

interface MissionTemplate {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  starReward: number;
  rpReward: number;
  roleHint: 'seeker' | 'hider' | 'any';
}

const FEATURED_SEEKER_MISSIONS: readonly MissionTemplate[] = [
  {
    id: 'find_2_hiders',
    kind: 'find_hiders',
    title: 'Find 2 Hiders',
    description: 'Tag 2 hiding players while playing as Seeker.',
    target: 2,
    starReward: 2,
    rpReward: 45,
    roleHint: 'seeker',
  },
  {
    id: 'find_3_hiders',
    kind: 'find_hiders',
    title: 'Find 3 Hiders',
    description: 'Spot and tag 3 hiders across any maps today.',
    target: 3,
    starReward: 3,
    rpReward: 60,
    roleHint: 'seeker',
  },
  {
    id: 'win_1_seeker',
    kind: 'win_seeker',
    title: 'Win as Seeker',
    description: 'Catch every hider before time runs out once.',
    target: 1,
    starReward: 2,
    rpReward: 55,
    roleHint: 'seeker',
  },
  {
    id: 'fast_seeker_win',
    kind: 'fast_seeker_win',
    title: 'Speed Seeker',
    description: 'Win a Seeker round with at least 60s left on the clock.',
    target: 1,
    starReward: 3,
    rpReward: 70,
    roleHint: 'seeker',
  },
];

const HIDER_AND_GENERAL_MISSIONS: readonly MissionTemplate[] = [
  {
    id: 'survive_1_hider',
    kind: 'survive_hider',
    title: 'Stay Hidden & Win',
    description: 'Survive a full round uncaught as a Hider.',
    target: 1,
    starReward: 2,
    rpReward: 50,
    roleHint: 'hider',
  },
  {
    id: 'play_2_matches',
    kind: 'play_matches',
    title: 'Gully Warm-Up',
    description: 'Complete 2 matches in any role or map.',
    target: 2,
    starReward: 1,
    rpReward: 35,
    roleHint: 'any',
  },
  {
    id: 'explore_2_maps',
    kind: 'distinct_maps',
    title: 'Map Explorer',
    description: 'Finish matches on 2 different maps today.',
    target: 2,
    starReward: 2,
    rpReward: 45,
    roleHint: 'any',
  },
];

const BONUS_CHALLENGE_MISSIONS: readonly MissionTemplate[] = [
  {
    id: 'win_2_matches',
    kind: 'win_matches',
    title: 'Double Victory',
    description: 'Win 2 matches today in solo or multiplayer.',
    target: 2,
    starReward: 3,
    rpReward: 75,
    roleHint: 'any',
  },
  {
    id: 'play_1_online',
    kind: 'play_online',
    title: 'Squad Up Online',
    description: 'Complete 1 online multiplayer match with friends.',
    target: 1,
    starReward: 2,
    rpReward: 65,
    roleHint: 'any',
  },
  {
    id: 'survive_2_hider',
    kind: 'survive_hider',
    title: 'Master of Stealth',
    description: 'Survive 2 full rounds uncaught as a Hider.',
    target: 2,
    starReward: 3,
    rpReward: 80,
    roleHint: 'hider',
  },
];

const STORAGE_PREFIX = 'gully_1995_rank_missions_v1_';

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeUntilDailyResetLabel(now = new Date()): string {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function generateDailyMissionsForDate(dateKey: string): DailyMissionItem[] {
  const seed = hashDateKey(dateKey);
  // Always keep slot 0 as a crisp, approachable seeker/find-hiders task (featuring "Find 2 Hiders" regularly)
  const slot1Template =
    seed % 2 === 0
      ? FEATURED_SEEKER_MISSIONS[0]
      : FEATURED_SEEKER_MISSIONS[seed % FEATURED_SEEKER_MISSIONS.length];

  const slot2Template =
    HIDER_AND_GENERAL_MISSIONS[seed % HIDER_AND_GENERAL_MISSIONS.length];

  let slot3Template =
    BONUS_CHALLENGE_MISSIONS[Math.floor(seed / 7) % BONUS_CHALLENGE_MISSIONS.length];
  if (slot3Template.kind === slot2Template.kind) {
    slot3Template = BONUS_CHALLENGE_MISSIONS[0];
  }

  return [slot1Template, slot2Template, slot3Template].map((tpl) => ({
    id: `${dateKey}_${tpl.id}`,
    kind: tpl.kind,
    title: tpl.title,
    description: tpl.description,
    target: tpl.target,
    progress: 0,
    starReward: tpl.starReward,
    rpReward: tpl.rpReward,
    claimed: false,
    roleHint: tpl.roleHint,
  }));
}

export function computePubgRankInfo(rawPoints: number): ComputedRankInfo {
  const points = Math.max(MIN_RANK_POINTS, Math.floor(Number.isFinite(rawPoints) ? rawPoints : STARTING_RANK_POINTS));

  let tier = PUBG_TIERS[0];
  let tierIdx = 0;
  for (let i = 0; i < PUBG_TIERS.length; i++) {
    if (points >= PUBG_TIERS[i].minPoints) {
      tier = PUBG_TIERS[i];
      tierIdx = i;
    }
  }

  if (tier.hasDivisions) {
    const offset = Math.max(0, points - tier.minPoints);
    const divIdx = Math.min(4, Math.floor(offset / 100));
    const division = ROMAN_DIVISIONS[divIdx];
    const currentStepMin = tier.minPoints + divIdx * 100;
    const nextStepPoints = currentStepMin + 100;
    const progressRatio = Math.max(
      0,
      Math.min(1, (points - currentStepMin) / 100),
    );
    let nextLabel: string;
    if (divIdx < 4) {
      nextLabel = `${tier.name} ${ROMAN_DIVISIONS[divIdx + 1]}`;
    } else {
      const nextTier = PUBG_TIERS[tierIdx + 1];
      nextLabel = nextTier.hasDivisions ? `${nextTier.name} V` : nextTier.name;
    }

    return {
      tier,
      division,
      aceStars: 0,
      label: `${tier.name} ${division}`,
      shortLabel: `${tier.name} ${division}`,
      points,
      currentStepMin,
      nextStepPoints,
      progressRatio,
      nextLabel,
    };
  }

  if (tier.id === 'ace') {
    const offset = Math.max(0, points - tier.minPoints);
    const aceStars = Math.floor(offset / 200);
    const aceTitle =
      aceStars >= 3
        ? 'Ace Dominator'
        : aceStars >= 1
          ? 'Ace Master'
          : 'Ace';
    const currentStepMin = tier.minPoints + aceStars * 200;
    const nextStepPoints = Math.min(4800, currentStepMin + 200);
    const progressRatio = Math.max(
      0,
      Math.min(1, (points - currentStepMin) / Math.max(1, nextStepPoints - currentStepMin)),
    );
    const nextLabel =
      nextStepPoints >= 4800
        ? 'Conqueror'
        : aceStars + 1 >= 3
          ? 'Ace Dominator'
          : `Ace Master ★${aceStars + 1}`;
    return {
      tier,
      division: null,
      aceStars,
      label: aceStars > 0 ? `${aceTitle} ★${aceStars}` : aceTitle,
      shortLabel: aceStars > 0 ? `Ace ★${aceStars}` : 'Ace',
      points,
      currentStepMin,
      nextStepPoints,
      progressRatio,
      nextLabel,
    };
  }

  // Conqueror
  return {
    tier,
    division: null,
    aceStars: 0,
    label: 'Conqueror',
    shortLabel: 'Conqueror',
    points,
    currentStepMin: tier.minPoints,
    nextStepPoints: null,
    progressRatio: 1,
    nextLabel: null,
  };
}

export function computeRpLevelInfo(rpTotal: number): {
  level: number;
  currentLevelRp: number;
  neededForNext: number;
  progressRatio: number;
  isMax: boolean;
} {
  const safeRp = Math.max(0, Math.floor(Number.isFinite(rpTotal) ? rpTotal : 0));
  const level = Math.min(MAX_RP_LEVEL, 1 + Math.floor(safeRp / RP_PER_LEVEL));
  const isMax = level >= MAX_RP_LEVEL;
  const currentLevelRp = isMax ? RP_PER_LEVEL : safeRp % RP_PER_LEVEL;
  return {
    level,
    currentLevelRp,
    neededForNext: RP_PER_LEVEL,
    progressRatio: isMax ? 1 : currentLevelRp / RP_PER_LEVEL,
    isMax,
  };
}

export function estimateRankFromWins(wins: number): ComputedRankInfo {
  const safeWins = Math.max(0, Math.floor(Number.isFinite(wins) ? wins : 0));
  const estimatedPoints = STARTING_RANK_POINTS + safeWins * 42;
  return computePubgRankInfo(estimatedPoints);
}

export function createInitialRankAndMissionsState(
  profile?: PlayerStatsProfile | null,
  dateKey = getLocalDateKey(),
): RankAndMissionsState {
  // Bootstrap returning players gracefully based on existing matches
  const baseWins = profile ? Math.max(0, profile.matchesWon) : 0;
  const basePlayed = profile ? Math.max(0, profile.matchesPlayed) : 0;
  const seededPoints = Math.max(
    MIN_RANK_POINTS,
    STARTING_RANK_POINTS + baseWins * 34 - Math.max(0, basePlayed - baseWins) * 5,
  );
  const seededRp = basePlayed * 20 + baseWins * 15;

  return {
    version: 1,
    seasonNumber: CURRENT_SEASON_NUMBER,
    seasonName: CURRENT_SEASON_NAME,
    rankPoints: seededPoints,
    peakRankPoints: seededPoints,
    rpTotal: seededRp,
    claimedRpLevels: [],
    equippedTitle: null,
    bonusStars: 0,
    dailyDateKey: dateKey,
    dailyMissions: generateDailyMissionsForDate(dateKey),
    playedLevelIdsToday: [],
    totalMissionsCompleted: 0,
    recentPointsHistory: [],
    lastUpdatedAt: Date.now(),
  };
}

export function ensureDailyMissionsFresh(
  state: RankAndMissionsState,
  todayKey = getLocalDateKey(),
): RankAndMissionsState {
  if (state.dailyDateKey === todayKey && state.dailyMissions.length > 0) {
    return state;
  }
  return {
    ...state,
    dailyDateKey: todayKey,
    dailyMissions: generateDailyMissionsForDate(todayKey),
    playedLevelIdsToday: [],
    lastUpdatedAt: Date.now(),
  };
}

export function sanitizeRankAndMissionsState(
  raw: Partial<RankAndMissionsState> | null | undefined,
  profile?: PlayerStatsProfile | null,
  todayKey = getLocalDateKey(),
): RankAndMissionsState {
  if (!raw || typeof raw !== 'object') {
    return createInitialRankAndMissionsState(profile, todayKey);
  }

  const rankPoints = Math.max(
    MIN_RANK_POINTS,
    Math.min(
      20_000,
      typeof raw.rankPoints === 'number' && Number.isFinite(raw.rankPoints)
        ? Math.floor(raw.rankPoints)
        : STARTING_RANK_POINTS,
    ),
  );
  const peakRankPoints = Math.max(
    rankPoints,
    typeof raw.peakRankPoints === 'number' && Number.isFinite(raw.peakRankPoints)
      ? Math.floor(raw.peakRankPoints)
      : rankPoints,
  );
  const rpTotal = Math.max(
    0,
    Math.min(
      500_000,
      typeof raw.rpTotal === 'number' && Number.isFinite(raw.rpTotal)
        ? Math.floor(raw.rpTotal)
        : 0,
    ),
  );
  const claimedRpLevels = Array.isArray(raw.claimedRpLevels)
    ? Array.from(
        new Set(
          raw.claimedRpLevels.filter(
            (n): n is number =>
              typeof n === 'number' &&
              Number.isInteger(n) &&
              n >= 1 &&
              n <= MAX_RP_LEVEL,
          ),
        ),
      ).sort((a, b) => a - b)
    : [];
  const bonusStars = Math.max(
    0,
    Math.min(
      50_000,
      typeof raw.bonusStars === 'number' && Number.isFinite(raw.bonusStars)
        ? Math.floor(raw.bonusStars)
        : 0,
    ),
  );
  const totalMissionsCompleted = Math.max(
    0,
    Math.min(
      100_000,
      typeof raw.totalMissionsCompleted === 'number' &&
        Number.isFinite(raw.totalMissionsCompleted)
        ? Math.floor(raw.totalMissionsCompleted)
        : 0,
    ),
  );
  const equippedTitle =
    typeof raw.equippedTitle === 'string' && raw.equippedTitle.trim().length > 0
      ? raw.equippedTitle.trim().slice(0, 28)
      : null;

  const isSameDay = raw.dailyDateKey === todayKey;
  const dailyMissions =
    isSameDay && Array.isArray(raw.dailyMissions) && raw.dailyMissions.length > 0
      ? raw.dailyMissions
          .filter(
            (m): m is DailyMissionItem =>
              Boolean(m) &&
              typeof m.id === 'string' &&
              typeof m.title === 'string' &&
              typeof m.target === 'number' &&
              m.target >= 1,
          )
          .slice(0, 5)
          .map((m) => ({
            ...m,
            progress: Math.max(0, Math.min(m.target, Math.floor(m.progress || 0))),
            starReward: Math.max(1, Math.min(10, Math.floor(m.starReward || 1))),
            rpReward: Math.max(10, Math.min(500, Math.floor(m.rpReward || 30))),
            claimed: Boolean(m.claimed),
          }))
      : generateDailyMissionsForDate(todayKey);

  const playedLevelIdsToday =
    isSameDay && Array.isArray(raw.playedLevelIdsToday)
      ? Array.from(
          new Set(
            raw.playedLevelIdsToday.filter(
              (lvl): lvl is number =>
                typeof lvl === 'number' &&
                Number.isInteger(lvl) &&
                lvl >= 1 &&
                lvl <= 30,
            ),
          ),
        )
      : [];

  const recentPointsHistory: PointsHistoryEntry[] = Array.isArray(
    raw.recentPointsHistory,
  )
    ? raw.recentPointsHistory
        .filter(
          (entry): entry is PointsHistoryEntry =>
            Boolean(entry) &&
            typeof entry.id === 'string' &&
            typeof entry.delta === 'number' &&
            Number.isFinite(entry.delta) &&
            typeof entry.pointsAfter === 'number' &&
            Number.isFinite(entry.pointsAfter),
        )
        .slice(0, 12)
        .map((entry) => ({
          id: entry.id.slice(0, 48),
          timestamp:
            typeof entry.timestamp === 'number' && Number.isFinite(entry.timestamp)
              ? entry.timestamp
              : Date.now(),
          delta: Math.max(-100, Math.min(200, Math.round(entry.delta))),
          pointsAfter: Math.max(
            MIN_RANK_POINTS,
            Math.min(20_000, Math.floor(entry.pointsAfter)),
          ),
          rpGained: Math.max(
            0,
            Math.min(500, Math.floor(entry.rpGained || 0)),
          ),
          role: entry.role === 'seeker' ? 'seeker' : 'hider',
          won: Boolean(entry.won),
          levelId: Math.max(1, Math.min(30, Math.floor(entry.levelId || 1))),
          isOnline: Boolean(entry.isOnline),
          caughtCount: Math.max(0, Math.min(20, Math.floor(entry.caughtCount || 0))),
        }))
    : [];

  return {
    version: 1,
    seasonNumber: CURRENT_SEASON_NUMBER,
    seasonName: CURRENT_SEASON_NAME,
    rankPoints,
    peakRankPoints,
    rpTotal,
    claimedRpLevels,
    equippedTitle,
    bonusStars,
    dailyDateKey: todayKey,
    dailyMissions,
    playedLevelIdsToday,
    totalMissionsCompleted,
    recentPointsHistory,
    lastUpdatedAt:
      typeof raw.lastUpdatedAt === 'number' && Number.isFinite(raw.lastUpdatedAt)
        ? raw.lastUpdatedAt
        : Date.now(),
  };
}

export function loadRankAndMissionsState(
  scopeId = 'guest',
  profile?: PlayerStatsProfile | null,
  todayKey = getLocalDateKey(),
): RankAndMissionsState {
  const key = `${STORAGE_PREFIX}${scopeId || 'guest'}`;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialRankAndMissionsState(profile, todayKey);
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return createInitialRankAndMissionsState(profile, todayKey);
    }
    const parsed = JSON.parse(raw) as Partial<RankAndMissionsState>;
    return sanitizeRankAndMissionsState(parsed, profile, todayKey);
  } catch {
    return createInitialRankAndMissionsState(profile, todayKey);
  }
}

export function saveRankAndMissionsState(
  state: RankAndMissionsState,
  scopeId = 'guest',
): void {
  const key = `${STORAGE_PREFIX}${scopeId || 'guest'}`;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function calculateMatchRankDelta(
  currentPoints: number,
  result: MatchResultSummary,
  currentWinStreak: number,
): number {
  const tierIdx = PUBG_TIERS.findIndex(
    (t) => currentPoints >= t.minPoints && (t.maxPoints === null || currentPoints <= t.maxPoints),
  );
  const safeTierIdx = tierIdx >= 0 ? tierIdx : 0;
  // Higher tiers carry stiffer loss penalties and slightly tighter gains, just like PUBG
  const lossBasePenalty = 6 + safeTierIdx * 2; // Bronze: -6, Gold: -10, Crown: -16, Conqueror: -20
  const onlineBonus = result.isOnline ? 6 : 0;
  const streakBonus = result.playerWon
    ? Math.min(12, Math.max(0, currentWinStreak) * 3)
    : 0;

  if (result.playerRole === 'seeker') {
    const tagBonus = Math.min(24, Math.max(0, result.caughtCount) * 4);
    if (result.playerWon) {
      const speedBonus = result.timeRemaining >= 60 ? 8 : result.timeRemaining >= 30 ? 4 : 0;
      const tierTighten = Math.min(8, safeTierIdx);
      return Math.max(12, 26 + tagBonus + speedBonus + streakBonus + onlineBonus - tierTighten);
    }
    // Seeker loss: partial tag credit softens the rating loss
    const raw = Math.round(tagBonus * 0.5 - lossBasePenalty);
    return Math.max(-lossBasePenalty, Math.min(6, raw));
  }

  // Hider role
  if (result.playerWon) {
    const unscathedBonus = !result.playerCaught ? 8 : 0;
    const base = !result.playerCaught ? 28 : 14;
    const tierTighten = Math.min(8, safeTierIdx);
    return Math.max(10, base + unscathedBonus + streakBonus + onlineBonus - tierTighten);
  }

  // Hider loss (caught): surviving longer reduces penalty
  const survivedSeconds = Math.max(0, 180 - Math.max(0, result.timeRemaining));
  const survivalCredit = Math.min(8, Math.floor(survivedSeconds / 25));
  const raw = survivalCredit - lossBasePenalty;
  return Math.max(-lossBasePenalty, Math.min(-2, raw));
}

export function calculateMatchRpGain(result: MatchResultSummary): number {
  let rp = 15; // Match completion RP
  if (result.playerWon) rp += 15;
  if (result.isOnline) rp += 10;
  if (result.playerRole === 'seeker') {
    rp += Math.min(25, Math.max(0, result.caughtCount) * 5);
  } else if (result.playerWon && !result.playerCaught) {
    rp += 10;
  }
  return rp;
}

export function applyMatchToRankAndMissions(
  currentState: RankAndMissionsState,
  result: MatchResultSummary,
  currentWinStreak: number,
  todayKey = getLocalDateKey(),
): MatchProgressionUpdate {
  const fresh = ensureDailyMissionsFresh(currentState, todayKey);
  const prevRank = computePubgRankInfo(fresh.rankPoints);
  const prevRpLevel = computeRpLevelInfo(fresh.rpTotal).level;

  const rawDelta = calculateMatchRankDelta(fresh.rankPoints, result, currentWinStreak);
  const nextPoints = Math.max(MIN_RANK_POINTS, fresh.rankPoints + rawDelta);
  const effectiveDelta = nextPoints - fresh.rankPoints;
  const nextRank = computePubgRankInfo(nextPoints);

  const promoted =
    nextRank.tier.id !== prevRank.tier.id
      ? nextRank.tier.minPoints > prevRank.tier.minPoints
      : nextRank.division !== prevRank.division
        ? nextPoints > prevRank.points
        : nextRank.aceStars > prevRank.aceStars;
  const tierPromoted = nextRank.tier.minPoints > prevRank.tier.minPoints;

  const rpGained = calculateMatchRpGain(result);
  const nextRpTotal = fresh.rpTotal + rpGained;
  const nextRpLevel = computeRpLevelInfo(nextRpTotal).level;

  // Update distinct maps played today
  const nextPlayedLevels = new Set(fresh.playedLevelIdsToday);
  if (result.levelId >= 1 && result.levelId <= 30) {
    nextPlayedLevels.add(result.levelId);
  }
  const playedLevelsArr = Array.from(nextPlayedLevels).sort((a, b) => a - b);

  const newlyCompletedMissions: DailyMissionItem[] = [];
  const progressedMissions: DailyMissionItem[] = [];

  const updatedMissions = fresh.dailyMissions.map((mission) => {
    if (mission.claimed || mission.progress >= mission.target) {
      return mission;
    }

    let delta = 0;
    let absoluteValue: number | null = null;

    switch (mission.kind) {
      case 'find_hiders':
        if (result.playerRole === 'seeker') {
          delta = Math.max(0, result.caughtCount);
        }
        break;
      case 'survive_hider':
        if (result.playerRole === 'hider' && result.playerWon && !result.playerCaught) {
          delta = 1;
        }
        break;
      case 'win_seeker':
        if (result.playerRole === 'seeker' && result.playerWon) {
          delta = 1;
        }
        break;
      case 'fast_seeker_win':
        if (
          result.playerRole === 'seeker' &&
          result.playerWon &&
          result.timeRemaining >= 60
        ) {
          delta = 1;
        }
        break;
      case 'play_matches':
        delta = 1;
        break;
      case 'win_matches':
        if (result.playerWon) {
          delta = 1;
        }
        break;
      case 'play_online':
        if (result.isOnline) {
          delta = 1;
        }
        break;
      case 'distinct_maps':
        absoluteValue = playedLevelsArr.length;
        break;
    }

    const nextProgress =
      absoluteValue !== null
        ? Math.min(mission.target, Math.max(mission.progress, absoluteValue))
        : Math.min(mission.target, mission.progress + delta);

    if (nextProgress === mission.progress) {
      return mission;
    }

    const updated: DailyMissionItem = {
      ...mission,
      progress: nextProgress,
    };
    progressedMissions.push(updated);
    if (mission.progress < mission.target && nextProgress >= mission.target) {
      newlyCompletedMissions.push(updated);
    }
    return updated;
  });

  const historyEntry: PointsHistoryEntry = {
    id: `m_${result.matchId}_${Date.now()}`,
    timestamp: Date.now(),
    delta: effectiveDelta,
    pointsAfter: nextPoints,
    rpGained,
    role: result.playerRole,
    won: result.playerWon,
    levelId: Math.max(1, Math.min(30, Math.floor(result.levelId || 1))),
    isOnline: Boolean(result.isOnline),
    caughtCount: Math.max(0, Math.floor(result.caughtCount || 0)),
  };

  const nextState: RankAndMissionsState = {
    ...fresh,
    rankPoints: nextPoints,
    peakRankPoints: Math.max(fresh.peakRankPoints, nextPoints),
    rpTotal: nextRpTotal,
    dailyMissions: updatedMissions,
    playedLevelIdsToday: playedLevelsArr,
    recentPointsHistory: [historyEntry, ...(fresh.recentPointsHistory ?? [])].slice(
      0,
      12,
    ),
    lastUpdatedAt: Date.now(),
  };

  return {
    nextState,
    prevRank,
    nextRank,
    rankDelta: effectiveDelta,
    promoted,
    tierPromoted,
    rpGained,
    prevRpLevel,
    nextRpLevel,
    rpLeveledUp: nextRpLevel > prevRpLevel,
    newlyCompletedMissions,
    progressedMissions,
  };
}

export function claimDailyMissionReward(
  state: RankAndMissionsState,
  missionId: string,
): {
  nextState: RankAndMissionsState;
  claimedMission: DailyMissionItem | null;
  starsAwarded: number;
  rpAwarded: number;
} {
  const target = state.dailyMissions.find((m) => m.id === missionId);
  if (!target || target.claimed || target.progress < target.target) {
    return {
      nextState: state,
      claimedMission: null,
      starsAwarded: 0,
      rpAwarded: 0,
    };
  }

  const nextMissions = state.dailyMissions.map((m) =>
    m.id === missionId ? { ...m, claimed: true } : m,
  );
  const nextState: RankAndMissionsState = {
    ...state,
    bonusStars: state.bonusStars + target.starReward,
    rpTotal: state.rpTotal + target.rpReward,
    dailyMissions: nextMissions,
    totalMissionsCompleted: state.totalMissionsCompleted + 1,
    lastUpdatedAt: Date.now(),
  };

  return {
    nextState,
    claimedMission: { ...target, claimed: true },
    starsAwarded: target.starReward,
    rpAwarded: target.rpReward,
  };
}

export function claimRpMilestoneReward(
  state: RankAndMissionsState,
  rpLevel: number,
): {
  nextState: RankAndMissionsState;
  claimedReward: RpMilestoneReward | null;
  starsAwarded: number;
} {
  const reward = RP_MILESTONE_REWARDS.find((r) => r.rpLevel === rpLevel);
  const currentRpLevel = computeRpLevelInfo(state.rpTotal).level;
  if (
    !reward ||
    currentRpLevel < reward.rpLevel ||
    state.claimedRpLevels.includes(reward.rpLevel)
  ) {
    return {
      nextState: state,
      claimedReward: null,
      starsAwarded: 0,
    };
  }

  const nextClaimed = [...state.claimedRpLevels, reward.rpLevel].sort(
    (a, b) => a - b,
  );

  return {
    nextState: {
      ...state,
      claimedRpLevels: nextClaimed,
      bonusStars: state.bonusStars + reward.starReward,
      equippedTitle: reward.titleReward ?? state.equippedTitle,
      lastUpdatedAt: Date.now(),
    },
    claimedReward: reward,
    starsAwarded: reward.starReward,
  };
}

export function equipUnlockedRpTitle(
  state: RankAndMissionsState,
  title: string | null,
): RankAndMissionsState {
  if (title === null) {
    return { ...state, equippedTitle: null, lastUpdatedAt: Date.now() };
  }
  const valid = RP_MILESTONE_REWARDS.some(
    (r) => r.titleReward === title && state.claimedRpLevels.includes(r.rpLevel),
  );
  if (!valid) return state;
  return { ...state, equippedTitle: title, lastUpdatedAt: Date.now() };
}

export function getFeaturedDailyMission(
  state: RankAndMissionsState,
): DailyMissionItem | null {
  if (state.dailyMissions.length === 0) return null;
  // Priority 1: Ready to claim!
  const ready = state.dailyMissions.find(
    (m) => !m.claimed && m.progress >= m.target,
  );
  if (ready) return ready;
  // Priority 2: First in-progress unclaimed mission
  const active = state.dailyMissions.find((m) => !m.claimed);
  if (active) return active;
  // All claimed today
  return state.dailyMissions[0];
}

export function countClaimableRewards(state: RankAndMissionsState): {
  missionsReady: number;
  rpReady: number;
  total: number;
} {
  const missionsReady = state.dailyMissions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;
  const rpLevel = computeRpLevelInfo(state.rpTotal).level;
  const rpReady = RP_MILESTONE_REWARDS.filter(
    (r) => rpLevel >= r.rpLevel && !state.claimedRpLevels.includes(r.rpLevel),
  ).length;
  return {
    missionsReady,
    rpReady,
    total: missionsReady + rpReady,
  };
}
