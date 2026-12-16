import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  calculateMatchRankDelta,
  MIN_RANK_POINTS,
  STARTING_RANK_POINTS,
} from '../game/rankAndMissions.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';

export interface LeaderboardEntryRecord {
  rank: number;
  uid: string;
  username: string;
  avatarId: string;
  wins: number;
  rankPoints: number;
  peakRankPoints: number;
  matchesPlayed: number;
  completedLevelsCount: number;
  completedLevels: number[];
  updatedAt: number;
}

export interface LeaderboardResponsePayload {
  period: LeaderboardPeriod;
  periodKey: string;
  resetLabel: string;
  totalPlayers: number;
  entries: LeaderboardEntryRecord[];
  currentUser: {
    uid: string;
    username: string;
    avatarId: string;
    rank: number | null;
    wins: number;
    rankPoints: number;
    peakRankPoints: number;
    matchesPlayed: number;
    completedLevelsCount: number;
    completedLevels: number[];
  } | null;
  serverTime: number;
}

export interface PointsRankEntryRecord {
  rank: number;
  uid: string;
  username: string;
  avatarId: string;
  rankPoints: number;
  peakRankPoints: number;
  wins: number;
  matchesPlayed: number;
  completedLevelsCount: number;
  completedLevels: number[];
  updatedAt: number;
}

export interface PointsRanksResponsePayload {
  totalPlayers: number;
  entries: PointsRankEntryRecord[];
  currentUser: {
    uid: string;
    username: string;
    avatarId: string;
    rank: number | null;
    rankPoints: number;
    peakRankPoints: number;
    wins: number;
    matchesPlayed: number;
    completedLevelsCount: number;
    completedLevels: number[];
  } | null;
  serverTime: number;
}

export interface StoredPlayerRecord {
  uid: string;
  username: string;
  avatarId: string;
  allTimeWins: number;
  matchesPlayed: number;
  currentWinStreak: number;
  rankPoints: number;
  peakRankPoints: number;
  completedLevels: number[];
  completedLevelsCountHint?: number;
  updatedAt: number;
}

interface StoredPeriodBucket {
  winsByUid: Record<string, { wins: number; updatedAt: number }>;
}

interface PersistedLeaderboardFile {
  version: 1;
  players: Record<string, StoredPlayerRecord>;
  dailyBuckets: Record<string, StoredPeriodBucket>;
  weeklyBuckets: Record<string, StoredPeriodBucket>;
}

interface ActiveSoloSession {
  sessionId: string;
  uid: string;
  username: string;
  avatarId: string;
  levelId: number;
  playerRole: 'hider' | 'seeker';
  startedAt: number;
  status: 'active' | 'completed';
}

const DATA_DIR = path.resolve(__dirname, '..', '..', '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'verified-leaderboard.json');

const TOTAL_LEVELS = 30;
const TOP_LIMIT = 100;
const MAX_RANK_POINTS = 20_000;
const MATCH_DURATION_SECONDS = 180;

// Realistic minimum server-elapsed durations matching engine.ts (12s headstart + 180s match timer)
const MIN_SOLO_SEEKER_WIN_SEC = 15; // 12s mandatory headstart + realistic tagging
const MIN_SOLO_HIDER_WIN_SEC = 172; // 180s match survival with minor clock tolerance
const MAX_SESSION_AGE_SEC = 600; // 10 minutes max session validity
const SOLO_WIN_COOLDOWN_MS = 15_000;

const ALLOWED_AVATAR_PATTERN = /^[a-z0-9_-]{1,32}$/;

function sanitizeUsername(raw: unknown, fallback = 'Village Kid'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 20);
  return cleaned || fallback;
}

function sanitizeAvatarId(raw: unknown, fallback = 'raju'): string {
  if (typeof raw === 'string' && ALLOWED_AVATAR_PATTERN.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

function sanitizeLevelId(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isInteger(raw)) return null;
  if (raw < 1 || raw > TOTAL_LEVELS) return null;
  return raw;
}

function sanitizeCompletedLevels(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<number>();
  for (const n of raw) {
    if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= TOTAL_LEVELS) {
      set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

function computeSeededRankPoints(wins: number, played: number): number {
  const safeWins = Math.max(0, Math.floor(Number.isFinite(wins) ? wins : 0));
  const safePlayed = Math.max(
    safeWins,
    Math.floor(Number.isFinite(played) ? played : safeWins),
  );
  return Math.max(
    MIN_RANK_POINTS,
    Math.min(
      MAX_RANK_POINTS,
      STARTING_RANK_POINTS + safeWins * 34 - Math.max(0, safePlayed - safeWins) * 5,
    ),
  );
}

function migratePlayerRecord(
  uid: string,
  raw: Partial<StoredPlayerRecord> | undefined,
): StoredPlayerRecord {
  const allTimeWins =
    typeof raw?.allTimeWins === 'number' && Number.isFinite(raw.allTimeWins)
      ? Math.max(0, Math.floor(raw.allTimeWins))
      : 0;
  const matchesPlayed =
    typeof raw?.matchesPlayed === 'number' && Number.isFinite(raw.matchesPlayed)
      ? Math.max(allTimeWins, Math.floor(raw.matchesPlayed))
      : allTimeWins;
  const currentWinStreak =
    typeof raw?.currentWinStreak === 'number' && Number.isFinite(raw.currentWinStreak)
      ? Math.max(0, Math.floor(raw.currentWinStreak))
      : 0;
  const rankPoints =
    typeof raw?.rankPoints === 'number' && Number.isFinite(raw.rankPoints)
      ? Math.max(MIN_RANK_POINTS, Math.min(MAX_RANK_POINTS, Math.floor(raw.rankPoints)))
      : computeSeededRankPoints(allTimeWins, matchesPlayed);
  const peakRankPoints =
    typeof raw?.peakRankPoints === 'number' && Number.isFinite(raw.peakRankPoints)
      ? Math.max(rankPoints, Math.min(MAX_RANK_POINTS, Math.floor(raw.peakRankPoints)))
      : rankPoints;

  const completedLevels = sanitizeCompletedLevels(raw?.completedLevels);
  const completedLevelsCountHint =
    typeof raw?.completedLevelsCountHint === 'number' &&
    Number.isFinite(raw.completedLevelsCountHint)
      ? Math.max(
          completedLevels.length,
          Math.min(TOTAL_LEVELS, Math.floor(raw.completedLevelsCountHint)),
        )
      : undefined;

  return {
    uid,
    username: sanitizeUsername(raw?.username),
    avatarId: sanitizeAvatarId(raw?.avatarId),
    allTimeWins,
    matchesPlayed,
    currentWinStreak,
    rankPoints,
    peakRankPoints,
    completedLevels,
    ...(completedLevelsCountHint !== undefined
      ? { completedLevelsCountHint }
      : {}),
    updatedAt:
      typeof raw?.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : Date.now(),
  };
}

export function getDailyPeriodKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `daily_${year}-${month}-${day}`;
}

export function getWeeklyPeriodKey(date = new Date()): string {
  // ISO-8601 week in UTC (Monday starts new week)
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `weekly_${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getPeriodMetadata(period: LeaderboardPeriod): {
  period: LeaderboardPeriod;
  periodKey: string;
  resetLabel: string;
} {
  if (period === 'daily') {
    return {
      period,
      periodKey: getDailyPeriodKey(),
      resetLabel: 'Daily wins · Resets 00:00 UTC',
    };
  }
  if (period === 'weekly') {
    return {
      period,
      periodKey: getWeeklyPeriodKey(),
      resetLabel: 'Weekly wins · Resets Mon 00:00 UTC',
    };
  }
  return {
    period: 'all_time',
    periodKey: 'all_time',
    resetLabel: 'All-time verified match wins',
  };
}

class VerifiedLeaderboardStore {
  private data: PersistedLeaderboardFile = {
    version: 1,
    players: {},
    dailyBuckets: {},
    weeklyBuckets: {},
  };

  private activeSoloSessions = new Map<string, ActiveSoloSession>();
  private latestSessionByUid = new Map<string, string>();
  private completedSoloSessionIds = new Set<string>();
  private lastSoloWinByUid = new Map<string, number>();
  private creditedOnlineMatchIds = new Set<string>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(STORE_PATH)) return;
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedLeaderboardFile>;
      if (parsed && parsed.version === 1) {
        const migratedPlayers: Record<string, StoredPlayerRecord> = {};
        if (parsed.players && typeof parsed.players === 'object') {
          for (const [uid, rec] of Object.entries(parsed.players)) {
            if (!uid) continue;
            migratedPlayers[uid] = migratePlayerRecord(uid, rec);
          }
        }
        this.data = {
          version: 1,
          players: migratedPlayers,
          dailyBuckets:
            parsed.dailyBuckets && typeof parsed.dailyBuckets === 'object'
              ? parsed.dailyBuckets
              : {},
          weeklyBuckets:
            parsed.weeklyBuckets && typeof parsed.weeklyBuckets === 'object'
              ? parsed.weeklyBuckets
              : {},
        };
      }
    } catch {
      // Keep clean in-memory state if file is missing or unreadable
    }
  }

  private persistToDisk(): void {
    try {
      this.pruneOldBuckets();
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpPath, STORE_PATH);
    } catch {
      // Avoid crashing gameplay if disk is temporarily read-only
    }
  }

  private pruneOldBuckets(): void {
    const dailyKeys = Object.keys(this.data.dailyBuckets).sort();
    while (dailyKeys.length > 14) {
      const oldest = dailyKeys.shift();
      if (oldest) delete this.data.dailyBuckets[oldest];
    }

    const weeklyKeys = Object.keys(this.data.weeklyBuckets).sort();
    while (weeklyKeys.length > 8) {
      const oldest = weeklyKeys.shift();
      if (oldest) delete this.data.weeklyBuckets[oldest];
    }
  }

  private ensureRecordInternal(params: {
    uid: string;
    username?: unknown;
    avatarId?: unknown;
    seededWins?: number;
    seededPlayed?: number;
    seededCompletedLevels?: number[];
    seededCompletedLevelsCount?: number;
    seededRankPoints?: number;
    seededPeakRankPoints?: number;
    seededUpdatedAt?: number;
    preserveExistingIdentityIfPresent?: boolean;
  }): { record: StoredPlayerRecord; changed: boolean } {
    const existing = this.data.players[params.uid];
    const hasSeededWins =
      typeof params.seededWins === 'number' && Number.isFinite(params.seededWins);
    const hasSeededPlayed =
      typeof params.seededPlayed === 'number' && Number.isFinite(params.seededPlayed);
    const seededWins = hasSeededWins ? Math.max(0, Math.floor(params.seededWins!)) : 0;
    const seededPlayed = hasSeededPlayed
      ? Math.max(seededWins, Math.floor(params.seededPlayed!))
      : seededWins;
    const hasSeededPoints =
      typeof params.seededRankPoints === 'number' && Number.isFinite(params.seededRankPoints);
    const clampedSeededPoints = hasSeededPoints
      ? Math.max(MIN_RANK_POINTS, Math.min(MAX_RANK_POINTS, Math.floor(params.seededRankPoints!)))
      : undefined;
    const clampedSeededPeak =
      typeof params.seededPeakRankPoints === 'number' &&
      Number.isFinite(params.seededPeakRankPoints)
        ? Math.max(
            clampedSeededPoints ?? MIN_RANK_POINTS,
            Math.min(MAX_RANK_POINTS, Math.floor(params.seededPeakRankPoints)),
          )
        : clampedSeededPoints;
    const incomingCompleted = sanitizeCompletedLevels(params.seededCompletedLevels);
    const incomingCountHint =
      typeof params.seededCompletedLevelsCount === 'number' &&
      Number.isFinite(params.seededCompletedLevelsCount)
        ? Math.max(0, Math.min(TOTAL_LEVELS, Math.floor(params.seededCompletedLevelsCount)))
        : undefined;

    if (existing) {
      let changed = false;
      if (!params.preserveExistingIdentityIfPresent) {
        const cleanName =
          params.username !== undefined
            ? sanitizeUsername(params.username, existing.username)
            : existing.username;
        const cleanAvatar =
          params.avatarId !== undefined
            ? sanitizeAvatarId(params.avatarId, existing.avatarId)
            : existing.avatarId;
        if (cleanName !== existing.username) {
          existing.username = cleanName;
          changed = true;
        }
        if (cleanAvatar !== existing.avatarId) {
          existing.avatarId = cleanAvatar;
          changed = true;
        }
      }

      const prevPlayed = existing.matchesPlayed;
      const prevWins = existing.allTimeWins;
      if (hasSeededWins && seededWins > existing.allTimeWins) {
        existing.allTimeWins = seededWins;
        changed = true;
      }
      if ((hasSeededPlayed || hasSeededWins) && seededPlayed > existing.matchesPlayed) {
        existing.matchesPlayed = Math.max(existing.allTimeWins, seededPlayed);
        changed = true;
      }
      if (incomingCompleted.length > 0) {
        const mergedSet = new Set<number>([...existing.completedLevels, ...incomingCompleted]);
        if (mergedSet.size > existing.completedLevels.length) {
          existing.completedLevels = Array.from(mergedSet).sort((a, b) => a - b);
          changed = true;
        }
      }
      if (
        incomingCountHint !== undefined &&
        incomingCountHint > (existing.completedLevelsCountHint ?? existing.completedLevels.length)
      ) {
        existing.completedLevelsCountHint = incomingCountHint;
        changed = true;
      }
      if (
        clampedSeededPoints !== undefined &&
        (prevPlayed === 0 ||
          seededPlayed > prevPlayed ||
          (existing.rankPoints === STARTING_RANK_POINTS && prevWins === 0))
      ) {
        if (clampedSeededPoints !== existing.rankPoints) {
          existing.rankPoints = clampedSeededPoints;
          changed = true;
        }
        const nextPeak = Math.max(
          existing.peakRankPoints,
          clampedSeededPoints,
          clampedSeededPeak ?? clampedSeededPoints,
        );
        if (nextPeak !== existing.peakRankPoints) {
          existing.peakRankPoints = nextPeak;
          changed = true;
        }
      } else if (
        (existing.allTimeWins > prevWins || existing.matchesPlayed > prevPlayed) &&
        existing.rankPoints === STARTING_RANK_POINTS &&
        prevWins === 0
      ) {
        const computed = computeSeededRankPoints(
          existing.allTimeWins,
          existing.matchesPlayed,
        );
        if (computed !== existing.rankPoints) {
          existing.rankPoints = computed;
          existing.peakRankPoints = Math.max(existing.peakRankPoints, computed);
          changed = true;
        }
      }

      return { record: existing, changed };
    }

    const initialPoints =
      clampedSeededPoints !== undefined
        ? clampedSeededPoints
        : computeSeededRankPoints(seededWins, seededPlayed);
    const initialPeak =
      clampedSeededPeak !== undefined
        ? Math.max(initialPoints, clampedSeededPeak)
        : initialPoints;
    const record: StoredPlayerRecord = {
      uid: params.uid,
      username: sanitizeUsername(params.username),
      avatarId: sanitizeAvatarId(params.avatarId),
      allTimeWins: seededWins,
      matchesPlayed: seededPlayed,
      currentWinStreak: 0,
      rankPoints: initialPoints,
      peakRankPoints: initialPeak,
      completedLevels: incomingCompleted,
      ...(incomingCountHint !== undefined && incomingCountHint > incomingCompleted.length
        ? { completedLevelsCountHint: incomingCountHint }
        : {}),
      updatedAt:
        typeof params.seededUpdatedAt === 'number' &&
        Number.isFinite(params.seededUpdatedAt)
          ? params.seededUpdatedAt
          : Date.now(),
    };
    this.data.players[params.uid] = record;
    return { record, changed: true };
  }

  /**
   * Ensures an authenticated (signed-in) player is registered in the global
   * rank list and returns their authoritative standing. Never trusts client points.
   */
  public ensureSignedPlayer(params: {
    uid: string;
    username?: unknown;
    avatarId?: unknown;
    seededWins?: number;
    seededPlayed?: number;
    seededCompletedLevels?: number[];
    seededCompletedLevelsCount?: number;
    seededRankPoints?: number;
    seededPeakRankPoints?: number;
    seededUpdatedAt?: number;
  }): StoredPlayerRecord {
    const { record, changed } = this.ensureRecordInternal(params);
    if (changed) {
      this.persistToDisk();
    }
    return { ...record, completedLevels: [...record.completedLevels] };
  }

  /**
   * Hydrates all registered accounts discovered from Firestore (both Username/Password
   * handles and Google registeredRanks) without overwriting newer in-memory match updates.
   */
  public hydrateFromFirestoreSnapshot(params: {
    handles?: Array<{
      uid: string;
      username: string;
      avatarId: string;
      createdAtMs?: number;
    }>;
    registeredRanks?: Array<{
      uid: string;
      username: string;
      avatarId: string;
      rankPoints: number;
      peakRankPoints: number;
      wins: number;
      matchesPlayed: number;
      completedLevelsCount: number;
      updatedAtMs?: number;
    }>;
  }): number {
    let anyChanged = false;

    for (const handle of params.handles ?? []) {
      if (!handle.uid) continue;
      const { changed } = this.ensureRecordInternal({
        uid: handle.uid,
        username: handle.username,
        avatarId: handle.avatarId,
        seededWins: 0,
        seededPlayed: 0,
        seededRankPoints: STARTING_RANK_POINTS,
        seededPeakRankPoints: STARTING_RANK_POINTS,
        seededUpdatedAt: handle.createdAtMs,
        preserveExistingIdentityIfPresent: true,
      });
      if (changed) anyChanged = true;
    }

    for (const rankDoc of params.registeredRanks ?? []) {
      if (!rankDoc.uid) continue;
      const existing = this.data.players[rankDoc.uid];
      const shouldUpdateIdentity =
        !existing || rankDoc.matchesPlayed >= existing.matchesPlayed;
      const { changed } = this.ensureRecordInternal({
        uid: rankDoc.uid,
        username: rankDoc.username,
        avatarId: rankDoc.avatarId,
        seededWins: rankDoc.wins,
        seededPlayed: rankDoc.matchesPlayed,
        seededCompletedLevelsCount: rankDoc.completedLevelsCount,
        seededRankPoints: rankDoc.rankPoints,
        seededPeakRankPoints: rankDoc.peakRankPoints,
        seededUpdatedAt: rankDoc.updatedAtMs,
        preserveExistingIdentityIfPresent: !shouldUpdateIdentity,
      });
      if (changed) anyChanged = true;
    }

    if (anyChanged) {
      this.persistToDisk();
    }
    return Object.keys(this.data.players).length;
  }

  private applyMatchPointsInternal(
    record: StoredPlayerRecord,
    params: {
      levelId: number;
      playerRole: 'seeker' | 'hider';
      playerWon: boolean;
      playerCaught: boolean;
      caughtCount: number;
      totalHiders: number;
      remainingHiders: number;
      timeRemaining: number;
      isOnline: boolean;
    },
  ): number {
    const delta = calculateMatchRankDelta(
      record.rankPoints,
      {
        matchId: 0,
        levelId: params.levelId,
        playerRole: params.playerRole,
        playerWon: params.playerWon,
        playerCaught: params.playerCaught,
        timeRemaining: Math.max(0, Math.min(MATCH_DURATION_SECONDS, params.timeRemaining)),
        remainingHiders: Math.max(0, Math.min(12, Math.floor(params.remainingHiders))),
        totalHiders: Math.max(1, Math.min(12, Math.floor(params.totalHiders))),
        caughtCount: Math.max(0, Math.min(12, Math.floor(params.caughtCount))),
        isOnline: params.isOnline,
      },
      record.currentWinStreak,
    );

    record.matchesPlayed += 1;
    record.currentWinStreak = params.playerWon ? record.currentWinStreak + 1 : 0;
    record.rankPoints = Math.max(
      MIN_RANK_POINTS,
      Math.min(MAX_RANK_POINTS, record.rankPoints + delta),
    );
    record.peakRankPoints = Math.max(record.peakRankPoints, record.rankPoints);
    record.updatedAt = Date.now();
    return delta;
  }

  private creditVerifiedWinInternal(params: {
    uid: string;
    username: string;
    avatarId: string;
    levelId: number;
  }): StoredPlayerRecord {
    const now = Date.now();
    const cleanName = sanitizeUsername(params.username);
    const cleanAvatar = sanitizeAvatarId(params.avatarId);
    const levelId = Math.max(1, Math.min(TOTAL_LEVELS, params.levelId));

    const { record: existing } = this.ensureRecordInternal({
      uid: params.uid,
      username: cleanName,
      avatarId: cleanAvatar,
    });
    const completedSet = new Set<number>(existing.completedLevels);
    completedSet.add(levelId);
    const completedLevels = Array.from(completedSet)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_LEVELS)
      .sort((a, b) => a - b);

    existing.username = cleanName;
    existing.avatarId = cleanAvatar;
    existing.allTimeWins += 1;
    existing.completedLevels = completedLevels;
    existing.updatedAt = now;
    this.data.players[params.uid] = existing;

    // Daily bucket
    const dailyKey = getDailyPeriodKey(new Date(now));
    if (!this.data.dailyBuckets[dailyKey]) {
      this.data.dailyBuckets[dailyKey] = { winsByUid: {} };
    }
    const prevDaily = this.data.dailyBuckets[dailyKey].winsByUid[params.uid];
    this.data.dailyBuckets[dailyKey].winsByUid[params.uid] = {
      wins: (prevDaily?.wins ?? 0) + 1,
      updatedAt: now,
    };

    // Weekly bucket
    const weeklyKey = getWeeklyPeriodKey(new Date(now));
    if (!this.data.weeklyBuckets[weeklyKey]) {
      this.data.weeklyBuckets[weeklyKey] = { winsByUid: {} };
    }
    const prevWeekly = this.data.weeklyBuckets[weeklyKey].winsByUid[params.uid];
    this.data.weeklyBuckets[weeklyKey].winsByUid[params.uid] = {
      wins: (prevWeekly?.wins ?? 0) + 1,
      updatedAt: now,
    };

    return existing;
  }

  /**
   * Starts a single-use server-tracked solo match session for an authenticated player.
   */
  public startSoloMatchSession(params: {
    uid: string;
    username: unknown;
    avatarId: unknown;
    levelId: unknown;
    playerRole: unknown;
  }): { sessionId: string; startedAt: number } | { error: string } {
    const levelId = sanitizeLevelId(params.levelId);
    if (!levelId) {
      return { error: 'Invalid map level.' };
    }
    if (params.playerRole !== 'hider' && params.playerRole !== 'seeker') {
      return { error: 'Invalid player role.' };
    }

    // Invalidate previous active session for this player
    const prevId = this.latestSessionByUid.get(params.uid);
    if (prevId) {
      this.activeSoloSessions.delete(prevId);
    }

    // Prune expired sessions opportunistically
    const now = Date.now();
    if (this.activeSoloSessions.size > 500) {
      for (const [id, sess] of this.activeSoloSessions.entries()) {
        if ((now - sess.startedAt) / 1000 > MAX_SESSION_AGE_SEC) {
          this.activeSoloSessions.delete(id);
        }
      }
    }

    const sessionId = crypto.randomBytes(20).toString('hex');
    const session: ActiveSoloSession = {
      sessionId,
      uid: params.uid,
      username: sanitizeUsername(params.username),
      avatarId: sanitizeAvatarId(params.avatarId),
      levelId,
      playerRole: params.playerRole,
      startedAt: now,
      status: 'active',
    };
    this.activeSoloSessions.set(sessionId, session);
    this.latestSessionByUid.set(params.uid, sessionId);

    return { sessionId, startedAt: now };
  }

  /**
   * Verifies and finalizes a single-use solo match session. Clients can NEVER
   * submit win counts, scores, or arbitrary level completions.
   */
  public completeSoloMatchSession(params: {
    sessionId: unknown;
    uid: string;
    outcome: unknown;
    remainingHiders: unknown;
    caughtCount: unknown;
    timeRemaining?: unknown;
    totalHiders?: unknown;
    playerCaught?: unknown;
    username?: unknown;
    avatarId?: unknown;
  }): {
    verified: boolean;
    credited: boolean;
    reason?: string;
    allTimeWins?: number;
    rankPoints?: number;
    peakRankPoints?: number;
    rankDelta?: number;
    levelId?: number;
    playerRole?: 'hider' | 'seeker';
  } {
    if (typeof params.sessionId !== 'string' || !params.sessionId) {
      return { verified: false, credited: false, reason: 'Missing match session.' };
    }
    if (this.completedSoloSessionIds.has(params.sessionId)) {
      return {
        verified: false,
        credited: false,
        reason: 'Match session has already been submitted.',
      };
    }
    const session = this.activeSoloSessions.get(params.sessionId);
    if (!session || session.uid !== params.uid || session.status !== 'active') {
      return {
        verified: false,
        credited: false,
        reason: 'Match session is invalid or already finalized.',
      };
    }

    // Consume session immediately to prevent replay and concurrent duplicate submissions
    session.status = 'completed';
    this.activeSoloSessions.delete(params.sessionId);
    this.completedSoloSessionIds.add(params.sessionId);
    if (this.completedSoloSessionIds.size > 4000) {
      const oldest = this.completedSoloSessionIds.values().next().value;
      if (oldest) this.completedSoloSessionIds.delete(oldest);
    }
    if (this.latestSessionByUid.get(params.uid) === params.sessionId) {
      this.latestSessionByUid.delete(params.uid);
    }

    if (params.outcome !== 'win' && params.outcome !== 'loss') {
      return { verified: false, credited: false, reason: 'Invalid match outcome.' };
    }

    const now = Date.now();
    const elapsedSec = (now - session.startedAt) / 1000;
    const safeRemaining =
      typeof params.remainingHiders === 'number' && Number.isFinite(params.remainingHiders)
        ? Math.max(0, Math.min(12, Math.floor(params.remainingHiders)))
        : 0;
    const safeTotalHiders =
      typeof params.totalHiders === 'number' && Number.isFinite(params.totalHiders)
        ? Math.max(1, Math.min(12, Math.floor(params.totalHiders)))
        : 5;
    const safeCaught =
      typeof params.caughtCount === 'number' && Number.isFinite(params.caughtCount)
        ? Math.max(0, Math.min(12, Math.floor(params.caughtCount)))
        : 0;
    const safeTimeRemaining =
      typeof params.timeRemaining === 'number' && Number.isFinite(params.timeRemaining)
        ? Math.max(0, Math.min(MATCH_DURATION_SECONDS, params.timeRemaining))
        : Math.max(0, MATCH_DURATION_SECONDS - Math.floor(elapsedSec));

    if (params.outcome === 'loss') {
      const { record } = this.ensureRecordInternal({
        uid: params.uid,
        username: sanitizeUsername(params.username, session.username),
        avatarId: sanitizeAvatarId(params.avatarId, session.avatarId),
      });
      const rankDelta = this.applyMatchPointsInternal(record, {
        levelId: session.levelId,
        playerRole: session.playerRole,
        playerWon: false,
        playerCaught:
          session.playerRole === 'hider'
            ? typeof params.playerCaught === 'boolean'
              ? params.playerCaught
              : true
            : false,
        caughtCount: safeCaught,
        totalHiders: safeTotalHiders,
        remainingHiders: safeRemaining,
        timeRemaining: safeTimeRemaining,
        isOnline: false,
      });
      this.persistToDisk();

      return {
        verified: true,
        credited: false,
        rankPoints: record.rankPoints,
        peakRankPoints: record.peakRankPoints,
        rankDelta,
        levelId: session.levelId,
        playerRole: session.playerRole,
      };
    }

    if (elapsedSec > MAX_SESSION_AGE_SEC) {
      return {
        verified: false,
        credited: false,
        reason: 'Match session expired.',
      };
    }

    const lastWinAt = this.lastSoloWinByUid.get(params.uid) ?? 0;
    if (now - lastWinAt < SOLO_WIN_COOLDOWN_MS) {
      return {
        verified: false,
        credited: false,
        reason: 'Match result rejected due to cooldown.',
      };
    }

    if (session.playerRole === 'seeker') {
      const remaining =
        typeof params.remainingHiders === 'number' && Number.isFinite(params.remainingHiders)
          ? Math.floor(params.remainingHiders)
          : -1;
      const caught =
        typeof params.caughtCount === 'number' && Number.isFinite(params.caughtCount)
          ? Math.floor(params.caughtCount)
          : 0;
      if (
        elapsedSec < MIN_SOLO_SEEKER_WIN_SEC ||
        remaining !== 0 ||
        caught < 1 ||
        caught > 12
      ) {
        return {
          verified: false,
          credited: false,
          reason: 'Match duration did not meet verification checks.',
        };
      }
    } else {
      const remaining =
        typeof params.remainingHiders === 'number' && Number.isFinite(params.remainingHiders)
          ? Math.floor(params.remainingHiders)
          : 0;
      if (elapsedSec < MIN_SOLO_HIDER_WIN_SEC || remaining < 1 || remaining > 12) {
        return {
          verified: false,
          credited: false,
          reason: 'Hider match survival duration did not meet verification checks.',
        };
      }
    }

    const updated = this.creditVerifiedWinInternal({
      uid: params.uid,
      username: sanitizeUsername(params.username, session.username),
      avatarId: sanitizeAvatarId(params.avatarId, session.avatarId),
      levelId: session.levelId,
    });
    const rankDelta = this.applyMatchPointsInternal(updated, {
      levelId: session.levelId,
      playerRole: session.playerRole,
      playerWon: true,
      playerCaught: Boolean(params.playerCaught),
      caughtCount: safeCaught,
      totalHiders: safeTotalHiders,
      remainingHiders: safeRemaining,
      timeRemaining: safeTimeRemaining,
      isOnline: false,
    });
    this.lastSoloWinByUid.set(params.uid, now);
    this.persistToDisk();

    return {
      verified: true,
      credited: true,
      allTimeWins: updated.allTimeWins,
      rankPoints: updated.rankPoints,
      peakRankPoints: updated.peakRankPoints,
      rankDelta,
      levelId: session.levelId,
      playerRole: session.playerRole,
    };
  }

  /**
   * Authoritatively credits verified wins and competitive rank points from a
   * completed server-managed online multiplayer match.
   */
  public recordVerifiedOnlineMatchOutcome(params: {
    matchId: string;
    levelId: number;
    timeRemaining: number;
    totalHiders: number;
    remainingHiders: number;
    participants: Array<{
      uid: string;
      username: string;
      avatarId: string;
      playerRole: 'seeker' | 'hider';
      playerWon: boolean;
      playerCaught: boolean;
      caughtCount: number;
    }>;
  }): boolean {
    if (!params.matchId || this.creditedOnlineMatchIds.has(params.matchId)) {
      return false;
    }
    if (params.participants.length === 0) return false;

    this.creditedOnlineMatchIds.add(params.matchId);
    if (this.creditedOnlineMatchIds.size > 2000) {
      const first = this.creditedOnlineMatchIds.values().next().value;
      if (first) this.creditedOnlineMatchIds.delete(first);
    }

    const seenUids = new Set<string>();
    for (const p of params.participants) {
      if (!p.uid || seenUids.has(p.uid)) continue;
      seenUids.add(p.uid);
      const record = p.playerWon
        ? this.creditVerifiedWinInternal({
            uid: p.uid,
            username: p.username,
            avatarId: p.avatarId,
            levelId: params.levelId,
          })
        : this.ensureRecordInternal({
            uid: p.uid,
            username: p.username,
            avatarId: p.avatarId,
          }).record;

      this.applyMatchPointsInternal(record, {
        levelId: params.levelId,
        playerRole: p.playerRole,
        playerWon: p.playerWon,
        playerCaught: p.playerCaught,
        caughtCount: p.caughtCount,
        totalHiders: params.totalHiders,
        remainingHiders: params.remainingHiders,
        timeRemaining: params.timeRemaining,
        isOnline: true,
      });
    }

    if (seenUids.size > 0) {
      this.persistToDisk();
      return true;
    }
    return false;
  }

  /**
   * Backwards-compatible wrapper for crediting online match winners.
   */
  public recordVerifiedOnlineMatchWin(params: {
    matchId: string;
    levelId: number;
    winners: Array<{ uid: string; username: string; avatarId: string }>;
  }): boolean {
    return this.recordVerifiedOnlineMatchOutcome({
      matchId: params.matchId,
      levelId: params.levelId,
      timeRemaining: 45,
      totalHiders: Math.max(1, params.winners.length),
      remainingHiders: params.winners.length,
      participants: params.winners.map((w) => ({
        uid: w.uid,
        username: w.username,
        avatarId: w.avatarId,
        playerRole: 'hider',
        playerWon: true,
        playerCaught: false,
        caughtCount: 0,
      })),
    });
  }

  /**
   * Updates only display username and village avatar for an existing player.
   * Never creates wins or modifies scores.
   */
  public updatePlayerIdentity(
    uid: string,
    username: unknown,
    avatarId: unknown,
  ): void {
    const existing = this.data.players[uid];
    if (!existing) return;
    existing.username = sanitizeUsername(username, existing.username);
    existing.avatarId = sanitizeAvatarId(avatarId, existing.avatarId);
    this.persistToDisk();
  }

  /**
   * Removes a player's leaderboard records upon verified account deletion.
   */
  public removePlayer(uid: string): void {
    let changed = false;
    if (this.data.players[uid]) {
      delete this.data.players[uid];
      changed = true;
    }
    for (const bucket of Object.values(this.data.dailyBuckets)) {
      if (bucket.winsByUid[uid]) {
        delete bucket.winsByUid[uid];
        changed = true;
      }
    }
    for (const bucket of Object.values(this.data.weeklyBuckets)) {
      if (bucket.winsByUid[uid]) {
        delete bucket.winsByUid[uid];
        changed = true;
      }
    }
    if (changed) {
      this.persistToDisk();
    }
  }

  /**
   * Returns all registered players ranked strictly by Season Rank Points
   * descending (tie-broken by wins, completed maps, earliest achievement, uid).
   */
  public getPointsLeaderboardSnapshot(
    viewerUid?: string | null,
  ): PointsRanksResponsePayload {
    const rankedList: Array<Omit<PointsRankEntryRecord, 'rank'>> = [];

    for (const player of Object.values(this.data.players)) {
      const completedCount = Math.max(
        player.completedLevels.length,
        player.completedLevelsCountHint ?? 0,
      );
      rankedList.push({
        uid: player.uid,
        username: player.username,
        avatarId: player.avatarId,
        rankPoints: player.rankPoints,
        peakRankPoints: player.peakRankPoints,
        wins: player.allTimeWins,
        matchesPlayed: player.matchesPlayed,
        completedLevelsCount: completedCount,
        completedLevels: player.completedLevels,
        updatedAt: player.updatedAt,
      });
    }

    rankedList.sort((a, b) => {
      if (b.rankPoints !== a.rankPoints) return b.rankPoints - a.rankPoints;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.completedLevelsCount !== a.completedLevelsCount) {
        return b.completedLevelsCount - a.completedLevelsCount;
      }
      if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
      return a.uid.localeCompare(b.uid);
    });

    const entries: PointsRankEntryRecord[] = rankedList.map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

    let currentUser: PointsRanksResponsePayload['currentUser'] = null;
    if (viewerUid) {
      const rankIdx = rankedList.findIndex((item) => item.uid === viewerUid);
      if (rankIdx >= 0) {
        const entry = rankedList[rankIdx];
        currentUser = {
          uid: entry.uid,
          username: entry.username,
          avatarId: entry.avatarId,
          rank: rankIdx + 1,
          rankPoints: entry.rankPoints,
          peakRankPoints: entry.peakRankPoints,
          wins: entry.wins,
          matchesPlayed: entry.matchesPlayed,
          completedLevelsCount: entry.completedLevelsCount,
          completedLevels: entry.completedLevels,
        };
      }
    }

    return {
      totalPlayers: rankedList.length,
      entries,
      currentUser,
      serverTime: Date.now(),
    };
  }

  public getLeaderboardSnapshot(
    rawPeriod: LeaderboardPeriod,
    viewerUid?: string | null,
  ): LeaderboardResponsePayload {
    const meta = getPeriodMetadata(rawPeriod);
    const rankedList: Array<Omit<LeaderboardEntryRecord, 'rank'>> = [];

    if (meta.period === 'all_time') {
      for (const player of Object.values(this.data.players)) {
        if (player.allTimeWins <= 0) continue;
        rankedList.push({
          uid: player.uid,
          username: player.username,
          avatarId: player.avatarId,
          wins: player.allTimeWins,
          rankPoints: player.rankPoints,
          peakRankPoints: player.peakRankPoints,
          matchesPlayed: player.matchesPlayed,
          completedLevelsCount: player.completedLevels.length,
          completedLevels: player.completedLevels,
          updatedAt: player.updatedAt,
        });
      }
    } else {
      const bucket =
        meta.period === 'daily'
          ? this.data.dailyBuckets[meta.periodKey]
          : this.data.weeklyBuckets[meta.periodKey];

      if (bucket) {
        for (const [uid, score] of Object.entries(bucket.winsByUid)) {
          if (score.wins <= 0) continue;
          const player = this.data.players[uid];
          if (!player) continue;
          rankedList.push({
            uid,
            username: player.username,
            avatarId: player.avatarId,
            wins: score.wins,
            rankPoints: player.rankPoints,
            peakRankPoints: player.peakRankPoints,
            matchesPlayed: player.matchesPlayed,
            completedLevelsCount: player.completedLevels.length,
            completedLevels: player.completedLevels,
            updatedAt: score.updatedAt,
          });
        }
      }
    }

    rankedList.sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.completedLevelsCount !== a.completedLevelsCount) {
        return b.completedLevelsCount - a.completedLevelsCount;
      }
      if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
      return a.uid.localeCompare(b.uid);
    });

    const entries: LeaderboardEntryRecord[] = rankedList
      .slice(0, TOP_LIMIT)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));

    let currentUser: LeaderboardResponsePayload['currentUser'] = null;
    if (viewerUid) {
      const rankIdx = rankedList.findIndex((item) => item.uid === viewerUid);
      if (rankIdx >= 0) {
        const entry = rankedList[rankIdx];
        currentUser = {
          uid: entry.uid,
          username: entry.username,
          avatarId: entry.avatarId,
          rank: rankIdx + 1,
          wins: entry.wins,
          rankPoints: entry.rankPoints,
          peakRankPoints: entry.peakRankPoints,
          matchesPlayed: entry.matchesPlayed,
          completedLevelsCount: entry.completedLevelsCount,
          completedLevels: entry.completedLevels,
        };
      } else {
        const player = this.data.players[viewerUid];
        currentUser = {
          uid: viewerUid,
          username: player?.username ?? '',
          avatarId: player?.avatarId ?? 'raju',
          rank: null,
          wins: 0,
          rankPoints: player?.rankPoints ?? STARTING_RANK_POINTS,
          peakRankPoints: player?.peakRankPoints ?? STARTING_RANK_POINTS,
          matchesPlayed: player?.matchesPlayed ?? 0,
          completedLevelsCount: player?.completedLevels.length ?? 0,
          completedLevels: player?.completedLevels ?? [],
        };
      }
    }

    return {
      period: meta.period,
      periodKey: meta.periodKey,
      resetLabel: meta.resetLabel,
      totalPlayers: rankedList.length,
      entries,
      currentUser,
      serverTime: Date.now(),
    };
  }
}

export const verifiedLeaderboardStore = new VerifiedLeaderboardStore();
