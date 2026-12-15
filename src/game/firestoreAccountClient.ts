import {
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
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

interface DirectFirestoreAccountSession {
  uid: string;
  username: string;
  usernameLower: string;
  avatarId: string;
  profileKey: string;
  authProofId: string;
}

const HANDLE_PATTERN = /^[a-z0-9_.-]{3,20}$/;
const AVATAR_ID_PATTERN = /^[a-z0-9_-]{1,32}$/;
const UID_PATTERN = /^fs_[a-f0-9]{24}$/;
const HEX64_PATTERN = /^[a-f0-9]{64}$/;
const TOTAL_LEVELS = 30;
const MAX_STAT_VALUE = 1_000_000;
const PBKDF2_ITERATIONS = 210_000;

const LAST_HANDLE_STORAGE_KEY = 'gully1995_last_firestore_handle';

// Active session credentials stay strictly in JS memory (never localStorage or sessionStorage)
let inMemoryAccountToken: string | null = null;
let inMemoryDirectSession: DirectFirestoreAccountSession | null = null;

// Client-side rate-limit tracking for direct static-host fallback
const directLoginTimestamps: number[] = [];
const directResetTimestamps: number[] = [];

export function getFirestoreAccountToken(): string | null {
  return inMemoryAccountToken;
}

export function clearFirestoreAccountToken(): void {
  inMemoryAccountToken = null;
  inMemoryDirectSession = null;
}

export function getRememberedFirestoreHandle(): string {
  clearRememberedFirestoreHandle();
  return '';
}

function clearRememberedFirestoreHandle(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(LAST_HANDLE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

// Purge any legacy saved username on load so browser storage never retains credentials
clearRememberedFirestoreHandle();

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function randomHex(byteLength: number): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function deriveAuthProofIdWeb(
  usernameLower: string,
  password: string,
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Secure browser cryptography requires HTTPS. Open the game over HTTPS to create or sign in to an account.',
    );
  }
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(`gully1995:auth:v2:${usernameLower}`),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

async function deriveRecoveryProofIdWeb(
  usernameLower: string,
  normalizedRecoverySecret: string,
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Secure browser cryptography requires HTTPS. Open the game over HTTPS to create or recover an account.',
    );
  }
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalizedRecoverySecret),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(`gully1995:recovery:v1:${usernameLower}`),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

async function deriveEmailRecoveryProofIdWeb(
  usernameLower: string,
  normalizedEmail: string,
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Secure browser cryptography requires HTTPS. Open the game over HTTPS to create or recover an account.',
    );
  }
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalizedEmail),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(`gully1995:email-recovery:v1:${usernameLower}`),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

async function deriveLegacyScryptAuthProofIdWeb(
  usernameLower: string,
  password: string,
): Promise<string> {
  const mod = (await import('scrypt-js')) as {
    scrypt?: (
      password: Uint8Array,
      salt: Uint8Array,
      N: number,
      r: number,
      p: number,
      dkLen: number,
    ) => Promise<Uint8Array>;
    default?: {
      scrypt?: (
        password: Uint8Array,
        salt: Uint8Array,
        N: number,
        r: number,
        p: number,
        dkLen: number,
      ) => Promise<Uint8Array>;
    };
  };
  const scryptFn = mod.scrypt ?? mod.default?.scrypt;
  if (typeof scryptFn !== 'function') {
    throw new Error('Legacy scrypt verifier unavailable.');
  }
  const encoder = new TextEncoder();
  const derived = await scryptFn(
    encoder.encode(password),
    encoder.encode(`gully1995:auth:${usernameLower}`),
    16384,
    8,
    1,
    32,
  );
  return bytesToHex(derived);
}

function normalizeHandle(raw: string): {
  username: string;
  usernameLower: string;
} {
  const cleaned = raw.replace(/\s+/g, '').replace(/^@+/, '').trim().slice(0, 20);
  const lower = cleaned.toLowerCase();
  if (!HANDLE_PATTERN.test(lower)) {
    throw new Error(
      'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
    );
  }
  return { username: cleaned, usernameLower: lower };
}

function validatePassword(raw: string): string {
  if (typeof raw !== 'string' || raw.length < 6 || raw.length > 72) {
    throw new Error('Password must be between 6 and 72 characters.');
  }
  return raw;
}

function validateRecoverySecret(raw: string): string {
  if (typeof raw !== 'string') {
    throw new Error('Recovery word or PIN must be between 4 and 64 characters.');
  }
  const normalized = raw.trim().replace(/\s+/g, ' ').toLowerCase();
  if (normalized.length < 4 || normalized.length > 64) {
    throw new Error('Recovery word or PIN must be between 4 and 64 characters.');
  }
  return normalized;
}

const RECOVERY_EMAIL_PATTERN =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

function validateRecoveryEmail(raw: string): string {
  if (typeof raw !== 'string') {
    throw new Error('Please enter a valid recovery email address.');
  }
  const normalized = raw.trim().toLowerCase();
  if (
    normalized.length < 5 ||
    normalized.length > 254 ||
    /[\r\n\s]/.test(normalized) ||
    !RECOVERY_EMAIL_PATTERN.test(normalized)
  ) {
    throw new Error('Please enter a valid recovery email address.');
  }
  return normalized;
}

function validateOtpCode(raw: string): string {
  const cleaned = typeof raw === 'string' ? raw.trim() : '';
  if (!/^\d{6}$/.test(cleaned)) {
    throw new Error('Enter the 6-digit numeric OTP.');
  }
  return cleaned;
}

function clampInt(raw: unknown, min: number, max: number): number {
  const n = typeof raw === 'number' ? Math.floor(raw) : min;
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeAvatarId(raw: unknown): string {
  if (typeof raw === 'string' && AVATAR_ID_PATTERN.test(raw.trim())) {
    return raw.trim();
  }
  return 'raju';
}

function buildValidatedFirestoreProfilePayload(
  uid: string,
  usernameLower: string,
  profile: Partial<PlayerStatsProfile>,
  fallbackUsername: string,
) {
  const rawName =
    typeof profile.username === 'string'
      ? profile.username.replace(/\s+/g, ' ').trim().slice(0, 20)
      : '';
  const username = rawName.length >= 1 ? rawName : fallbackUsername;
  const avatarId = sanitizeAvatarId(profile.avatarId);

  const matchesPlayed = clampInt(profile.matchesPlayed, 0, MAX_STAT_VALUE);
  const matchesWon = clampInt(profile.matchesWon, 0, matchesPlayed);
  const matchesLost = clampInt(
    profile.matchesLost,
    0,
    Math.max(0, matchesPlayed - matchesWon),
  );
  const timesAsSeeker = clampInt(profile.timesAsSeeker, 0, matchesPlayed);
  const successfulHidingRounds = clampInt(
    profile.successfulHidingRounds,
    0,
    matchesPlayed,
  );
  const currentWinStreak = clampInt(profile.currentWinStreak, 0, matchesWon);
  const bestWinStreak = Math.max(
    currentWinStreak,
    clampInt(profile.bestWinStreak, 0, matchesWon),
  );

  const levelStars: Record<string, number> = {};
  if (profile.levelStars && typeof profile.levelStars === 'object') {
    for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
      const key = String(lvl);
      const val = profile.levelStars[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const clamped = Math.floor(val);
        if (clamped >= 1 && clamped <= 3) {
          levelStars[key] = clamped;
        }
      }
    }
  }

  const completedSet = new Set<number>();
  if (Array.isArray(profile.completedLevels)) {
    for (const item of profile.completedLevels) {
      const n = typeof item === 'number' ? Math.floor(item) : NaN;
      if (Number.isFinite(n) && n >= 1 && n <= TOTAL_LEVELS) {
        completedSet.add(n);
      }
    }
  }
  for (const key of Object.keys(levelStars)) {
    const lvl = Number.parseInt(key, 10);
    if (lvl >= 1 && lvl <= TOTAL_LEVELS) {
      completedSet.add(lvl);
    }
  }
  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);
  const highestCompleted =
    completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;
  const unlockedLevel = clampInt(
    Math.max(
      clampInt(profile.unlockedLevel, 1, TOTAL_LEVELS),
      highestCompleted > 0 ? Math.min(TOTAL_LEVELS, highestCompleted + 1) : 1,
    ),
    1,
    TOTAL_LEVELS,
  );

  return {
    uid,
    usernameLower,
    username,
    avatarId,
    matchesPlayed,
    matchesWon,
    matchesLost,
    timesAsSeeker,
    successfulHidingRounds,
    currentWinStreak,
    bestWinStreak,
    unlockedLevel,
    completedLevels,
    levelStars,
  };
}

function isStaticHostMissingApi(res: Response): boolean {
  if (res.status === 404 || res.status === 405 || res.status === 501) {
    return true;
  }
  const contentType = res.headers.get('content-type') || '';
  return !contentType.toLowerCase().includes('application/json');
}

function checkDirectLoginRateLimit(): void {
  const now = Date.now();
  while (directLoginTimestamps.length > 0 && now - directLoginTimestamps[0] > 60_000) {
    directLoginTimestamps.shift();
  }
  if (directLoginTimestamps.length >= 10) {
    throw new Error('Too many sign-in attempts. Please wait a minute and try again.');
  }
  directLoginTimestamps.push(now);
}

function checkDirectResetRateLimit(): void {
  const now = Date.now();
  while (directResetTimestamps.length > 0 && now - directResetTimestamps[0] > 5 * 60_000) {
    directResetTimestamps.shift();
  }
  if (directResetTimestamps.length >= 5) {
    throw new Error(
      'Too many password reset attempts. Please wait a few minutes and try again.',
    );
  }
  directResetTimestamps.push(now);
}

async function registerDirectFirestoreAccount(params: {
  username: string;
  password: string;
  recoveryEmail?: string;
  recoverySecret?: string;
  avatarId: string;
  initialProfile: PlayerStatsProfile;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  const { username, usernameLower } = normalizeHandle(params.username);
  const password = validatePassword(params.password);
  const normalizedEmail =
    params.recoveryEmail && params.recoveryEmail.trim().length > 0
      ? validateRecoveryEmail(params.recoveryEmail)
      : null;
  const normalizedRecovery =
    params.recoverySecret && params.recoverySecret.trim().length > 0
      ? validateRecoverySecret(params.recoverySecret)
      : null;
  const avatarId = sanitizeAvatarId(params.avatarId);

  const handleRef = doc(db, 'accountHandles', usernameLower);
  const existingHandle = await getDocFromServer(handleRef).catch(() =>
    getDoc(handleRef),
  );
  if (existingHandle.exists()) {
    throw new Error(
      `Username "@${usernameLower}" is already taken. Try another username or sign in.`,
    );
  }

  const uid = `fs_${randomHex(12)}`;
  const profileKey = randomHex(32);
  const authProofId = await deriveAuthProofIdWeb(usernameLower, password);
  const emailRecoveryProofId = normalizedEmail
    ? await deriveEmailRecoveryProofIdWeb(usernameLower, normalizedEmail)
    : null;
  const recoveryProofId = normalizedRecovery
    ? await deriveRecoveryProofIdWeb(usernameLower, normalizedRecovery)
    : null;

  const validatedProfile = buildValidatedFirestoreProfilePayload(
    uid,
    usernameLower,
    {
      username,
      avatarId,
      matchesPlayed: 0,
      matchesWon: 0,
      matchesLost: 0,
      timesAsSeeker: 0,
      successfulHidingRounds: 0,
      currentWinStreak: 0,
      bestWinStreak: 0,
      unlockedLevel: 1,
      completedLevels: [],
      levelStars: {},
    },
    username,
  );

  const profileRef = doc(db, 'accountProfiles', profileKey);
  const authRef = doc(db, 'accountAuth', authProofId);

  const batch = writeBatch(db);
  batch.set(handleRef, {
    usernameLower,
    username,
    uid,
    avatarId,
    createdAt: serverTimestamp(),
  });
  batch.set(profileRef, {
    ...validatedProfile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(authRef, {
    uid,
    usernameLower,
    profileKey,
    createdAt: serverTimestamp(),
  });
  const addedProofs = new Set<string>([authProofId]);
  if (emailRecoveryProofId && !addedProofs.has(emailRecoveryProofId)) {
    addedProofs.add(emailRecoveryProofId);
    batch.set(doc(db, 'accountAuth', emailRecoveryProofId), {
      uid,
      usernameLower,
      profileKey,
      createdAt: serverTimestamp(),
    });
  }
  if (recoveryProofId && !addedProofs.has(recoveryProofId)) {
    addedProofs.add(recoveryProofId);
    batch.set(doc(db, 'accountAuth', recoveryProofId), {
      uid,
      usernameLower,
      profileKey,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'already-exists' || code === 'permission-denied') {
      const recheck = await getDoc(handleRef).catch(() => null);
      if (recheck?.exists()) {
        throw new Error(
          `Username "@${usernameLower}" is already taken. Try another username or sign in.`,
        );
      }
    }
    throw new Error('Could not create your Firestore account right now. Please try again.');
  }

  inMemoryAccountToken = null;
  inMemoryDirectSession = {
    uid,
    username: validatedProfile.username,
    usernameLower,
    avatarId: validatedProfile.avatarId,
    profileKey,
    authProofId,
  };

  return {
    account: {
      uid,
      username: validatedProfile.username,
      usernameLower,
      avatarId: validatedProfile.avatarId,
    },
    profile: sanitizePlayerProfile({
      ...validatedProfile,
      identityCustomized: true,
    }),
  };
}

async function loginDirectFirestoreAccount(params: {
  username: string;
  password: string;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  checkDirectLoginRateLimit();
  const { usernameLower } = normalizeHandle(params.username);
  const password = validatePassword(params.password);
  let authProofId = await deriveAuthProofIdWeb(usernameLower, password);

  const fetchLive = async (collectionName: string, docId: string) => {
    const ref = doc(db, collectionName, docId);
    return getDocFromServer(ref).catch(() => getDoc(ref));
  };

  let [authSnap, handleSnap] = await Promise.all([
    fetchLive('accountAuth', authProofId),
    fetchLive('accountHandles', usernameLower),
  ]);

  // Seamless fallback for legacy scrypt accounts and accidental mobile-keyboard edge spaces
  if (!authSnap.exists() && handleSnap.exists()) {
    const candidateProofs: Array<() => Promise<string>> = [
      () => deriveLegacyScryptAuthProofIdWeb(usernameLower, password),
    ];
    const trimmedPass = password.trim();
    if (trimmedPass !== password && trimmedPass.length >= 6) {
      candidateProofs.push(
        () => deriveAuthProofIdWeb(usernameLower, trimmedPass),
        () => deriveLegacyScryptAuthProofIdWeb(usernameLower, trimmedPass),
      );
    }
    for (const deriveCandidate of candidateProofs) {
      try {
        const candidateId = await deriveCandidate();
        const candidateSnap = await fetchLive('accountAuth', candidateId);
        if (candidateSnap.exists()) {
          authProofId = candidateId;
          authSnap = candidateSnap;
          break;
        }
      } catch {
        // Continue to next candidate derivation
      }
    }
  }

  if (!authSnap.exists() || !handleSnap.exists()) {
    throw new Error('Invalid username or password.');
  }

  const authData = authSnap.data();
  const handleData = handleSnap.data();
  const authUid = typeof authData.uid === 'string' ? authData.uid : '';
  const authHandle =
    typeof authData.usernameLower === 'string' ? authData.usernameLower : '';
  const profileKey =
    typeof authData.profileKey === 'string' ? authData.profileKey : '';
  const handleUid = typeof handleData.uid === 'string' ? handleData.uid : '';

  if (
    !UID_PATTERN.test(authUid) ||
    !HEX64_PATTERN.test(profileKey) ||
    authHandle !== usernameLower ||
    authUid !== handleUid
  ) {
    throw new Error('Invalid username or password.');
  }

  const profileSnap = await fetchLive('accountProfiles', profileKey);
  if (!profileSnap.exists()) {
    throw new Error('Account profile could not be found.');
  }

  const rawProfile = profileSnap.data() as Partial<PlayerStatsProfile>;
  const resolved = buildValidatedFirestoreProfilePayload(
    authUid,
    usernameLower,
    rawProfile,
    usernameLower,
  );

  inMemoryAccountToken = null;
  inMemoryDirectSession = {
    uid: authUid,
    username: resolved.username,
    usernameLower,
    avatarId: resolved.avatarId,
    profileKey,
    authProofId,
  };

  return {
    account: {
      uid: authUid,
      username: resolved.username,
      usernameLower,
      avatarId: resolved.avatarId,
    },
    profile: sanitizePlayerProfile({
      ...resolved,
      identityCustomized: true,
    }),
  };
}

async function resetDirectFirestoreAccountPassword(params: {
  username: string;
  recoverySecret: string;
  newPassword: string;
}): Promise<void> {
  checkDirectResetRateLimit();
  const { usernameLower } = normalizeHandle(params.username);
  const normalizedRecovery = validateRecoverySecret(params.recoverySecret);
  const newPassword = validatePassword(params.newPassword);

  const genericMismatchError =
    'Invalid username or recovery word/PIN. Accounts created without a recovery word cannot be reset here.';

  const recoveryProofId = await deriveRecoveryProofIdWeb(
    usernameLower,
    normalizedRecovery,
  );
  const fetchLive = async (collectionName: string, docId: string) => {
    const ref = doc(db, collectionName, docId);
    return getDocFromServer(ref).catch(() => getDoc(ref));
  };

  const [recoverySnap, handleSnap] = await Promise.all([
    fetchLive('accountAuth', recoveryProofId),
    fetchLive('accountHandles', usernameLower),
  ]);

  if (!recoverySnap.exists() || !handleSnap.exists()) {
    throw new Error(genericMismatchError);
  }

  const recoveryData = recoverySnap.data();
  const handleData = handleSnap.data();
  const recoveryUid = typeof recoveryData.uid === 'string' ? recoveryData.uid : '';
  const recoveryHandle =
    typeof recoveryData.usernameLower === 'string' ? recoveryData.usernameLower : '';
  const profileKey =
    typeof recoveryData.profileKey === 'string' ? recoveryData.profileKey : '';
  const handleUid = typeof handleData.uid === 'string' ? handleData.uid : '';

  if (
    !UID_PATTERN.test(recoveryUid) ||
    !HEX64_PATTERN.test(profileKey) ||
    recoveryHandle !== usernameLower ||
    recoveryUid !== handleUid
  ) {
    throw new Error(genericMismatchError);
  }

  const profileSnap = await fetchLive('accountProfiles', profileKey);
  if (!profileSnap.exists()) {
    throw new Error(genericMismatchError);
  }

  const newAuthProofId = await deriveAuthProofIdWeb(usernameLower, newPassword);
  const existingNewAuthSnap = await fetchLive('accountAuth', newAuthProofId);
  if (existingNewAuthSnap.exists()) {
    const existingData = existingNewAuthSnap.data();
    if (
      existingData.uid === recoveryUid &&
      existingData.profileKey === profileKey
    ) {
      return;
    }
    throw new Error('Please choose a different new password and try again.');
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'accountAuth', newAuthProofId), {
    uid: recoveryUid,
    usernameLower,
    profileKey,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function registerWithFirestoreAccount(params: {
  username: string;
  password: string;
  recoveryEmail?: string;
  recoverySecret?: string;
  avatarId: string;
  initialProfile: PlayerStatsProfile;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  // Validate client-side first before any network call
  normalizeHandle(params.username);
  validatePassword(params.password);
  if (params.recoveryEmail && params.recoveryEmail.trim().length > 0) {
    validateRecoveryEmail(params.recoveryEmail);
  }
  if (params.recoverySecret && params.recoverySecret.trim().length > 0) {
    validateRecoverySecret(params.recoverySecret);
  }

  try {
    const res = await fetch('/api/accounts/register', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        username: params.username,
        password: params.password,
        recoveryEmail: params.recoveryEmail,
        recoverySecret: params.recoverySecret,
        avatarId: params.avatarId,
      }),
    });

    if (isStaticHostMissingApi(res)) {
      return registerDirectFirestoreAccount(params);
    }

    const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
    if (!res.ok || !data.account || !data.profile || !data.token) {
      throw new Error(data.error || 'Could not create your account right now.');
    }

    inMemoryDirectSession = null;
    inMemoryAccountToken = data.token;
    return {
      account: data.account,
      profile: sanitizePlayerProfile({
        ...data.profile,
        identityCustomized: true,
      }),
    };
  } catch (err) {
    if (err instanceof TypeError) {
      // Backend API unreachable (e.g. static hosting) — fall back directly to Firestore SDK
      return registerDirectFirestoreAccount(params);
    }
    throw err;
  }
}

export async function loginWithFirestoreAccount(params: {
  username: string;
  password: string;
}): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
}> {
  normalizeHandle(params.username);
  validatePassword(params.password);

  try {
    const res = await fetch('/api/accounts/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        username: params.username,
        password: params.password,
      }),
    });

    if (isStaticHostMissingApi(res)) {
      return loginDirectFirestoreAccount(params);
    }

    const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
    if (!res.ok || !data.account || !data.profile || !data.token) {
      throw new Error(data.error || 'Invalid username or password.');
    }

    inMemoryDirectSession = null;
    inMemoryAccountToken = data.token;
    return {
      account: data.account,
      profile: sanitizePlayerProfile({
        ...data.profile,
        identityCustomized: true,
      }),
    };
  } catch (err) {
    if (err instanceof TypeError) {
      return loginDirectFirestoreAccount(params);
    }
    throw err;
  }
}

export interface RequestPasswordResetOtpResult {
  delivery: 'email';
  expiresInSeconds: number;
  cooldownSeconds: number;
  message: string;
}

const STATIC_HOST_EMAIL_OTP_UNAVAILABLE_MESSAGE =
  'Email OTP can only be sent when connected to the live game server with email delivery configured (not from a static preview).';

export async function requestPasswordResetOtpClient(params: {
  username: string;
  recoveryEmail: string;
}): Promise<RequestPasswordResetOtpResult> {
  normalizeHandle(params.username);
  validateRecoveryEmail(params.recoveryEmail);

  let res: Response;
  try {
    res = await fetch('/api/accounts/forgot-password/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: params.username,
        recoveryEmail: params.recoveryEmail,
      }),
    });
  } catch {
    throw new Error(STATIC_HOST_EMAIL_OTP_UNAVAILABLE_MESSAGE);
  }

  if (isStaticHostMissingApi(res)) {
    throw new Error(STATIC_HOST_EMAIL_OTP_UNAVAILABLE_MESSAGE);
  }

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    expiresInSeconds?: number;
    cooldownSeconds?: number;
    message?: string;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(
      data.error || 'Could not send OTP email right now. Please try again.',
    );
  }

  return {
    delivery: 'email',
    expiresInSeconds: data.expiresInSeconds ?? 600,
    cooldownSeconds: data.cooldownSeconds ?? 60,
    message:
      data.message ||
      'If your username and recovery email match an account, a 6-digit OTP has been sent to your email inbox.',
  };
}

export async function verifyOtpAndResetPasswordClient(params: {
  username: string;
  recoveryEmail: string;
  otp: string;
  newPassword: string;
}): Promise<void> {
  normalizeHandle(params.username);
  validateRecoveryEmail(params.recoveryEmail);
  validateOtpCode(params.otp);
  validatePassword(params.newPassword);

  let res: Response;
  try {
    res = await fetch('/api/accounts/forgot-password/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: params.username,
        recoveryEmail: params.recoveryEmail,
        otp: params.otp,
        newPassword: params.newPassword,
      }),
    });
  } catch {
    throw new Error(STATIC_HOST_EMAIL_OTP_UNAVAILABLE_MESSAGE);
  }

  if (isStaticHostMissingApi(res)) {
    throw new Error(STATIC_HOST_EMAIL_OTP_UNAVAILABLE_MESSAGE);
  }

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(
      data.error || 'Invalid or expired OTP. Please check the code from your email and try again.',
    );
  }
}

export async function resetFirestoreAccountPasswordClient(params: {
  username: string;
  recoverySecret: string;
  newPassword: string;
}): Promise<void> {
  normalizeHandle(params.username);
  validateRecoverySecret(params.recoverySecret);
  validatePassword(params.newPassword);

  try {
    const res = await fetch('/api/accounts/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: params.username,
        recoverySecret: params.recoverySecret,
        newPassword: params.newPassword,
      }),
    });

    if (isStaticHostMissingApi(res)) {
      return resetDirectFirestoreAccountPassword(params);
    }

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(
        data.error || 'Could not reset your password right now. Please try again.',
      );
    }
  } catch (err) {
    if (err instanceof TypeError) {
      return resetDirectFirestoreAccountPassword(params);
    }
    throw err;
  }
}

/**
 * Restores an active Firestore account session on page load / browser reopen
 * using the server-issued persistent HttpOnly cookie (never localStorage tokens).
 */
export async function restoreFirestoreAccountSessionClient(): Promise<{
  account: FirestoreAccountSessionUser;
  profile: PlayerStatsProfile;
} | null> {
  try {
    const res = await fetch('/api/accounts/me', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (!res.ok || isStaticHostMissingApi(res)) {
      return null;
    }
    const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
    if (!data.account || !data.profile) {
      return null;
    }
    inMemoryDirectSession = null;
    if (typeof data.token === 'string' && data.token.length > 0) {
      inMemoryAccountToken = data.token;
    }
    return {
      account: data.account,
      profile: sanitizePlayerProfile({
        ...data.profile,
        identityCustomized: true,
      }),
    };
  } catch {
    return null;
  }
}

/**
 * Explicitly signs out the current Firestore account, clearing both in-memory
 * credentials and the persistent HttpOnly session cookie on the server.
 */
export async function logoutFirestoreAccountClient(): Promise<void> {
  clearFirestoreAccountToken();
  try {
    await fetch('/api/accounts/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
  } catch {
    // Offline or static host — in-memory credentials are already cleared
  }
}

export async function fetchFirestoreAccountProfileClient(): Promise<PlayerStatsProfile> {
  if (inMemoryDirectSession) {
    const session = inMemoryDirectSession;
    const snap = await getDoc(doc(db, 'accountProfiles', session.profileKey));
    if (!snap.exists()) {
      inMemoryDirectSession = null;
      throw new Error('Account profile not found.');
    }
    const resolved = buildValidatedFirestoreProfilePayload(
      session.uid,
      session.usernameLower,
      snap.data() as Partial<PlayerStatsProfile>,
      session.username,
    );
    return sanitizePlayerProfile({
      ...resolved,
      identityCustomized: true,
    });
  }

  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/me', {
    method: 'GET',
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${inMemoryAccountToken}`,
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
  const data = (await res.json().catch(() => ({}))) as AccountApiResponse;
  if (!res.ok || !data.profile) {
    if (res.status === 401) {
      inMemoryAccountToken = null;
    }
    throw new Error(data.error || 'Could not sync your Firestore account.');
  }
  if (typeof data.token === 'string' && data.token.length > 0) {
    inMemoryAccountToken = data.token;
  }
  return sanitizePlayerProfile({
    ...data.profile,
    identityCustomized: true,
  });
}

export async function syncFirestoreAccountProfileClient(
  profile: PlayerStatsProfile,
): Promise<PlayerStatsProfile> {
  if (inMemoryDirectSession) {
    const session = inMemoryDirectSession;
    const validated = buildValidatedFirestoreProfilePayload(
      session.uid,
      session.usernameLower,
      profile,
      session.username,
    );
    await updateDoc(doc(db, 'accountProfiles', session.profileKey), {
      username: validated.username,
      avatarId: validated.avatarId,
      updatedAt: serverTimestamp(),
    });
    session.username = validated.username;
    session.avatarId = validated.avatarId;
    return fetchFirestoreAccountProfileClient();
  }

  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/profile', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${inMemoryAccountToken}`,
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({
      username: profile.username,
      avatarId: profile.avatarId,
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
  if (inMemoryDirectSession) {
    const session = inMemoryDirectSession;
    const validPass = validatePassword(password);
    const candidateProofId = await deriveAuthProofIdWeb(
      session.usernameLower,
      validPass,
    );
    let matched = candidateProofId === session.authProofId;
    if (!matched) {
      const legacyProofId = await deriveLegacyScryptAuthProofIdWeb(
        session.usernameLower,
        validPass,
      ).catch(() => '');
      matched = legacyProofId === session.authProofId;
    }
    if (!matched) {
      throw new Error('Incorrect password. Account was not deleted.');
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, 'accountProfiles', session.profileKey));
    batch.delete(doc(db, 'accountAuth', session.authProofId));
    await batch.commit();
    inMemoryDirectSession = null;
    clearRememberedFirestoreHandle();
    return;
  }

  if (!inMemoryAccountToken) {
    throw new Error('Not signed in to a Firestore account.');
  }
  const res = await fetch('/api/accounts/me', {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${inMemoryAccountToken}`,
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not delete your account.');
  }
  inMemoryAccountToken = null;
  clearRememberedFirestoreHandle();
}
