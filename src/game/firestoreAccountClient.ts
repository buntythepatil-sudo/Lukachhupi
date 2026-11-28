import {
  PlayerStatsProfile,
  sanitizePlayerProfile,
} from './playerProfile';

export interface FirestoreAccountSessionUser {
  uid: string;
  username: string;
  usernameLower: string;
  avatarId: string;
}

interface AccountApiResponse {
  account?: FirestoreAccountSessionUser;
  profile?: Partial<PlayerStatsProfile>;
  token?: string;
  error?: string;
}

// Session Bearer token stays strictly in JS memory (never localStorage or sessionStorage)
let inMemoryAccountToken: string | null = null;

export function getFirestoreAccountToken(): string | null {
  return inMemoryAccountToken;
}

export function clearFirestoreAccountToken(): void {
  inMemoryAccountToken = null;
}

export async function registerWithFirestoreAccount(params: {
  username: string;
  password: string;
  avatarId: string;
  initialProfile: PlayerStatsProfile;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  const res = await fetch('/api/accounts/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: params.username,
      password: params.password,
      avatarId: params.avatarId,
      initialProfile: {
        matchesPlayed: params.initialProfile.matchesPlayed,
        matchesWon: params.initialProfile.matchesWon,
        matchesLost: params.initialProfile.matchesLost,
        timesAsSeeker: params.initialProfile.timesAsSeeker,
        successfulHidingRounds: params.initialProfile.successfulHidingRounds,
        currentWinStreak: params.initialProfile.currentWinStreak,
        bestWinStreak: params.initialProfile.bestWinStreak,
        unlockedLevel: params.initialProfile.unlockedLevel,
        completedLevels: params.initialProfile.completedLevels,
        levelStars: params.initialProfile.levelStars,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
  if (!res.ok || !data.account || !data.profile || !data.token) {
    throw new Error(data.error || 'Could not create your account right now.');
  }

  inMemoryAccountToken = data.token;
  return {
    account: data.account,
    profile: sanitizePlayerProfile({
      ...data.profile,
      identityCustomized: true,
    }),
  };
}

export async function loginWithFirestoreAccount(params: {
  username: string;
  password: string;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  const res = await fetch('/api/accounts/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: params.username,
      password: params.password,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
  if (!res.ok || !data.account || !data.profile || !data.token) {
    throw new Error(data.error || 'Invalid username or password.');
  }

  inMemoryAccountToken = data.token;
  return {
    account: data.account,
    profile: sanitizePlayerProfile({
      ...data.profile,
      identityCustomized: true,
    }),
  };
}

export async function fetchFirestoreAccountProfileClient(): Promise<PlayerStatsProfile> {
  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${inMemoryAccountToken}`,
      Accept: 'application/json',
    },
  });
  const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
  if (!res.ok || !data.profile) {
    if (res.status === 401) {
      inMemoryAccountToken = null;
    }
    throw new Error(data.error || 'Could not sync your Firestore account.');
  }
  return sanitizePlayerProfile({
    ...data.profile,
    identityCustomized: true,
  });
}

export async function syncFirestoreAccountProfileClient(
  profile: PlayerStatsProfile,
): Promise<PlayerStatsProfile> {
  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${inMemoryAccountToken}`,
    },
    body: JSON.stringify({
      username: profile.username,
      avatarId: profile.avatarId,
      matchesPlayed: profile.matchesPlayed,
      matchesWon: profile.matchesWon,
      matchesLost: profile.matchesLost,
      timesAsSeeker: profile.timesAsSeeker,
      successfulHidingRounds: profile.successfulHidingRounds,
      currentWinStreak: profile.currentWinStreak,
      bestWinStreak: profile.bestWinStreak,
      unlockedLevel: profile.unlockedLevel,
      completedLevels: profile.completedLevels,
      levelStars: profile.levelStars,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
  if (!res.ok || !data.profile) {
    if (res.status === 401) {
      inMemoryAccountToken = null;
    }
    throw new Error(data.error || 'Could not save your profile to Firestore.');
  }
  return sanitizePlayerProfile({
    ...data.profile,
    identityCustomized: true,
  });
}

export async function deleteFirestoreAccountClient(
  password: string,
): Promise<void> {
  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/me', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${inMemoryAccountToken}`,
    },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not delete your account.');
  }
  inMemoryAccountToken = null;
}
