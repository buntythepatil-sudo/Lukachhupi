import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { getFirestoreAccountToken } from './firestoreAccountClient';
import { TOTAL_LEVELS } from './levels';
import { PlayerStatsProfile } from './playerProfile';
import { TeamRole } from './types';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';

export interface LeaderboardEntry {
  rank: number;
  uid: string;
  username: string;
  avatarId: string;
  wins: number;
  rankPoints?: number;
  peakRankPoints?: number;
  matchesPlayed?: number;
  completedLevelsCount: number;
  completedLevels: number[];
  updatedAt: number;
}

export interface CurrentUserRankSummary {
  uid: string;
  username: string;
  avatarId: string;
  rank: number | null;
  wins: number;
  rankPoints?: number;
  peakRankPoints?: number;
  matchesPlayed?: number;
  completedLevelsCount: number;
  completedLevels: number[];
}

export interface LeaderboardSnapshot {
  period: LeaderboardPeriod;
  periodKey: string;
  resetLabel: string;
  totalPlayers: number;
  entries: LeaderboardEntry[];
  currentUser: CurrentUserRankSummary | null;
  serverTime: number;
}

export interface PointsRankEntry {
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

export interface CurrentUserPointsSummary {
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
}

export interface PlayerRanksSnapshot {
  totalPlayers: number;
  entries: PointsRankEntry[];
  currentUser: CurrentUserPointsSummary | null;
  serverTime: number;
}

export interface SignedPlayerRankSyncResult {
  ok: boolean;
  uid: string;
  rankPoints: number;
  peakRankPoints: number;
  wins: number;
  matchesPlayed: number;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  const token = await getVerifiedAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function getVerifiedAuthToken(): Promise<string | undefined> {
  const user = auth.currentUser;
  if (user) {
    try {
      return await user.getIdToken();
    } catch {
      // Fall through to Firestore account session token if available
    }
  }
  const fsToken = getFirestoreAccountToken();
  return fsToken ?? undefined;
}

async function fetchFirestoreLeaderboardEntries(
  periodKey: string,
): Promise<Array<Omit<LeaderboardEntry, 'rank'>>> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];

  try {
    const ref = collection(db, 'leaderboards', periodKey, 'entries');
    const q = query(ref, orderBy('wins', 'desc'), limit(100));
    const snap = await getDocs(q);
    const results: Array<Omit<LeaderboardEntry, 'rank'>> = [];

    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (typeof d.uid !== 'string' || typeof d.wins !== 'number' || d.wins <= 0) {
        return;
      }
      const levels = Array.isArray(d.completedLevels)
        ? d.completedLevels.filter(
            (n: unknown): n is number =>
              typeof n === 'number' &&
              Number.isInteger(n) &&
              n >= 1 &&
              n <= TOTAL_LEVELS,
          )
        : [];
      const updatedMs =
        d.updatedAt instanceof Timestamp
          ? d.updatedAt.toMillis()
          : typeof d.updatedAt === 'number'
            ? d.updatedAt
            : Date.now();
      results.push({
        uid: d.uid,
        username:
          typeof d.username === 'string' && d.username.trim()
            ? d.username.trim().slice(0, 20)
            : 'Village Kid',
        avatarId:
          typeof d.avatarId === 'string' && d.avatarId.trim()
            ? d.avatarId.trim()
            : 'raju',
        wins: Math.floor(d.wins),
        completedLevelsCount: levels.length,
        completedLevels: levels,
        updatedAt: updatedMs,
      });
    });

    return results;
  } catch {
    // Firestore leaderboard collection may be empty or rules-gated for unverified sessions
    return [];
  }
}

async function fetchRegisteredRanksViaFirestoreFallback(): Promise<PlayerRanksSnapshot | null> {
  try {
    const [handlesSnap, ranksSnap] = await Promise.all([
      getDocs(query(collection(db, 'accountHandles'), limit(100))),
      getDocs(query(collection(db, 'registeredRanks'), limit(100))),
    ]);
    const byUid = new Map<string, Omit<PointsRankEntry, 'rank'>>();

    handlesSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (typeof d.uid !== 'string' || !d.uid) return;
      const updatedMs =
        d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
      byUid.set(d.uid, {
        uid: d.uid,
        username:
          typeof d.username === 'string' && d.username.trim()
            ? d.username.trim().slice(0, 20)
            : 'Village Kid',
        avatarId:
          typeof d.avatarId === 'string' && d.avatarId.trim()
            ? d.avatarId.trim()
            : 'raju',
        rankPoints: 1200,
        peakRankPoints: 1200,
        wins: 0,
        matchesPlayed: 0,
        completedLevelsCount: 0,
        completedLevels: [],
        updatedAt: updatedMs,
      });
    });

    ranksSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (typeof d.uid !== 'string' || !d.uid) return;
      const updatedMs =
        d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : Date.now();
      const rp =
        typeof d.rankPoints === 'number' && Number.isFinite(d.rankPoints)
          ? Math.max(1000, Math.floor(d.rankPoints))
          : 1200;
      const peak =
        typeof d.peakRankPoints === 'number' && Number.isFinite(d.peakRankPoints)
          ? Math.max(rp, Math.floor(d.peakRankPoints))
          : rp;
      byUid.set(d.uid, {
        uid: d.uid,
        username:
          typeof d.username === 'string' && d.username.trim()
            ? d.username.trim().slice(0, 20)
            : 'Village Kid',
        avatarId:
          typeof d.avatarId === 'string' && d.avatarId.trim()
            ? d.avatarId.trim()
            : 'raju',
        rankPoints: rp,
        peakRankPoints: peak,
        wins: typeof d.wins === 'number' ? Math.max(0, Math.floor(d.wins)) : 0,
        matchesPlayed:
          typeof d.matchesPlayed === 'number'
            ? Math.max(0, Math.floor(d.matchesPlayed))
            : 0,
        completedLevelsCount:
          typeof d.completedLevelsCount === 'number'
            ? Math.max(0, Math.floor(d.completedLevelsCount))
            : 0,
        completedLevels: [],
        updatedAt: updatedMs,
      });
    });

    const sorted = Array.from(byUid.values()).sort((a, b) => {
      if (b.rankPoints !== a.rankPoints) return b.rankPoints - a.rankPoints;
      if (b.peakRankPoints !== a.peakRankPoints) return b.peakRankPoints - a.peakRankPoints;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.completedLevelsCount !== a.completedLevelsCount) {
        return b.completedLevelsCount - a.completedLevelsCount;
      }
      if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
      return a.uid.localeCompare(b.uid);
    });

    const entries: PointsRankEntry[] = sorted.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));

    const viewerUid = auth.currentUser?.uid ?? null;
    const matched = viewerUid ? entries.find((e) => e.uid === viewerUid) ?? null : null;

    return {
      totalPlayers: entries.length,
      entries,
      currentUser: matched
        ? {
            uid: matched.uid,
            username: matched.username,
            avatarId: matched.avatarId,
            rank: matched.rank,
            rankPoints: matched.rankPoints,
            peakRankPoints: matched.peakRankPoints,
            wins: matched.wins,
            matchesPlayed: matched.matchesPlayed,
            completedLevelsCount: matched.completedLevelsCount,
            completedLevels: matched.completedLevels,
          }
        : null,
      serverTime: Date.now(),
    };
  } catch {
    return null;
  }
}

export async function fetchSignedPlayerRanks(): Promise<PlayerRanksSnapshot> {
  const headers = await getBearerHeaders();
  try {
    const response = await fetch('/api/ranks', {
      method: 'GET',
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.toLowerCase().includes('application/json')) {
      return (await response.json()) as PlayerRanksSnapshot;
    }
  } catch {
    // Fall through to Firestore query fallback
  }
  const fallback = await fetchRegisteredRanksViaFirestoreFallback();
  if (fallback) {
    return fallback;
  }
  throw new Error('Could not load registered player rankings right now.');
}

export async function syncSignedPlayerRankProfile(params: {
  username: string;
  avatarId: string;
}): Promise<SignedPlayerRankSyncResult | null> {
  try {
    const headers = await getBearerHeaders();
    if (!headers.Authorization && !auth.currentUser && !getFirestoreAccountToken()) {
      return null;
    }
    const response = await fetch('/api/ranks/sync', {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify(params),
    });
    if (!response.ok) return null;
    return (await response.json()) as SignedPlayerRankSyncResult;
  } catch {
    return null;
  }
}

export async function fetchGlobalLeaderboard(
  period: LeaderboardPeriod,
): Promise<LeaderboardSnapshot> {
  const headers = await getBearerHeaders();
  const response = await fetch(
    `/api/leaderboard?period=${encodeURIComponent(period)}`,
    {
      method: 'GET',
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    },
  );
  if (!response.ok) {
    throw new Error('Could not load the global leaderboard right now.');
  }

  const serverData = (await response.json()) as LeaderboardSnapshot;

  // Merge any verified Firestore leaderboard entries if present without allowing duplicates
  const firestoreEntries = await fetchFirestoreLeaderboardEntries(
    serverData.periodKey,
  );
  if (firestoreEntries.length === 0) {
    return serverData;
  }

  const byUid = new Map<string, Omit<LeaderboardEntry, 'rank'>>();
  for (const entry of serverData.entries) {
    byUid.set(entry.uid, entry);
  }
  for (const fsEntry of firestoreEntries) {
    const existing = byUid.get(fsEntry.uid);
    if (!existing || fsEntry.wins > existing.wins) {
      byUid.set(fsEntry.uid, fsEntry);
    }
  }

  const merged = Array.from(byUid.values()).sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.completedLevelsCount !== a.completedLevelsCount) {
      return b.completedLevelsCount - a.completedLevelsCount;
    }
    if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
    return a.uid.localeCompare(b.uid);
  });

  const top100: LeaderboardEntry[] = merged.slice(0, 100).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  let currentUser = serverData.currentUser;
  const viewerUid = auth.currentUser?.uid;
  if (viewerUid) {
    const idx = merged.findIndex((item) => item.uid === viewerUid);
    if (idx >= 0) {
      const found = merged[idx];
      currentUser = {
        uid: found.uid,
        username: found.username,
        avatarId: found.avatarId,
        rank: idx + 1,
        wins: found.wins,
        rankPoints: found.rankPoints,
        peakRankPoints: found.peakRankPoints,
        matchesPlayed: found.matchesPlayed,
        completedLevelsCount: found.completedLevelsCount,
        completedLevels: found.completedLevels,
      };
    }
  }

  return {
    ...serverData,
    totalPlayers: Math.max(serverData.totalPlayers, merged.length),
    entries: top100,
    currentUser,
  };
}

export async function startVerifiedSoloMatch(params: {
  username: string;
  avatarId: string;
  levelId: number;
  playerRole: TeamRole;
}): Promise<string | null> {
  if (!auth.currentUser && !getFirestoreAccountToken()) return null;
  try {
    const headers = await getBearerHeaders();
    if (!headers.Authorization) return null;
    const response = await fetch('/api/matches/start', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { sessionId?: unknown };
    return typeof data.sessionId === 'string' ? data.sessionId : null;
  } catch {
    return null;
  }
}

export async function completeVerifiedSoloMatch(params: {
  sessionId: string;
  outcome: 'win' | 'loss';
  remainingHiders: number;
  caughtCount: number;
  timeRemaining?: number;
  totalHiders?: number;
  playerCaught?: boolean;
  username: string;
  avatarId: string;
}): Promise<{
  verified: boolean;
  credited: boolean;
  rankPoints?: number;
  peakRankPoints?: number;
  rankDelta?: number;
  profile?: Partial<PlayerStatsProfile>;
}> {
  if ((!auth.currentUser && !getFirestoreAccountToken()) || !params.sessionId) {
    return { verified: false, credited: false };
  }
  try {
    const headers = await getBearerHeaders();
    if (!headers.Authorization) return { verified: false, credited: false };
    const response = await fetch('/api/matches/complete', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    const data = (await response.json()) as {
      verified?: unknown;
      credited?: unknown;
      rankPoints?: unknown;
      peakRankPoints?: unknown;
      rankDelta?: unknown;
      profile?: Partial<PlayerStatsProfile>;
    };
    return {
      verified: Boolean(data.verified),
      credited: Boolean(data.credited),
      rankPoints:
        typeof data.rankPoints === 'number' && Number.isFinite(data.rankPoints)
          ? Math.floor(data.rankPoints)
          : undefined,
      peakRankPoints:
        typeof data.peakRankPoints === 'number' && Number.isFinite(data.peakRankPoints)
          ? Math.floor(data.peakRankPoints)
          : undefined,
      rankDelta:
        typeof data.rankDelta === 'number' && Number.isFinite(data.rankDelta)
          ? Math.round(data.rankDelta)
          : undefined,
      profile: data.profile,
    };
  } catch {
    return { verified: false, credited: false };
  }
}

export async function syncLeaderboardIdentity(
  username: string,
  avatarId: string,
): Promise<void> {
  if (!auth.currentUser && !getFirestoreAccountToken()) return;
  try {
    const headers = await getBearerHeaders();
    if (!headers.Authorization) return;
    await fetch('/api/leaderboard/identity', {
      method: 'POST',
      headers,
      body: JSON.stringify({ username, avatarId }),
    });
  } catch {
    // Non-blocking identity sync
  }
}

export async function removeLeaderboardAccountData(): Promise<void> {
  if (!auth.currentUser && !getFirestoreAccountToken()) return;
  try {
    const headers = await getBearerHeaders();
    if (!headers.Authorization) return;
    await fetch('/api/leaderboard/me', {
      method: 'DELETE',
      headers,
    });
  } catch {
    // Non-blocking cleanup
  }
}
