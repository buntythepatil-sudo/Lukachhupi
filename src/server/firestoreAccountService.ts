import crypto from 'crypto';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HANDLE_PATTERN = /^[a-z0-9_.-]{3,20}$/;
const AVATAR_ID_PATTERN = /^[a-z0-9_-]{1,32}$/;
const UID_PATTERN = /^fs_[a-f0-9]{24}$/;
const HEX64_PATTERN = /^[a-f0-9]{64}$/;
const TOTAL_LEVELS = 30;
const MAX_STAT_VALUE = 1_000_000;
export const SESSION_TTL_SECONDS = 365 * 24 * 60 * 60;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
export const ACCOUNT_SESSION_COOKIE_NAME = 'gully_fsa_session';
export const PERSISTENT_SESSION_COOKIE_NAME = 'gully_fsa_sid';
const TOKEN_PREFIX = 'fsa1.';
export const SESSION_ID_TOKEN_PREFIX = 'fss1.';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

export interface FirestoreAccountSummary {
  uid: string;
  username: string;
  usernameLower: string;
  avatarId: string;
}

export interface FirestoreAccountProfileData {
  uid: string;
  usernameLower: string;
  username: string;
  avatarId: string;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  timesAsSeeker: number;
  successfulHidingRounds: number;
  currentWinStreak: number;
  bestWinStreak: number;
  unlockedLevel: number;
  completedLevels: number[];
  levelStars: Record<string, number>;
  rankPoints?: number;
  peakRankPoints?: number;
}

export interface VerifiedFirestoreAccountSession {
  uid: string;
  username: string;
  usernameLower: string;
  profileKey: string;
  authProofId: string;
  sessionId?: string;
  exp: number;
}

let cachedConfig: FirebaseAppletConfig | null = null;

function getFirestoreConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;
  const configPath = path.resolve(
    __dirname,
    '..',
    '..',
    'firebase-applet-config.json',
  );
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as Partial<FirebaseAppletConfig>;
  if (
    typeof parsed.projectId !== 'string' ||
    typeof parsed.apiKey !== 'string' ||
    typeof parsed.firestoreDatabaseId !== 'string'
  ) {
    throw new Error('Firebase applet configuration is incomplete.');
  }
  cachedConfig = {
    projectId: parsed.projectId.trim(),
    apiKey: parsed.apiKey.trim(),
    firestoreDatabaseId: parsed.firestoreDatabaseId.trim(),
  };
  return cachedConfig;
}

const MIN_PRODUCTION_SECRET_LENGTH = 32;
const MIN_DEV_SECRET_LENGTH = 16;
const PLACEHOLDER_SECRET_PATTERN =
  /^(replace_with|change_me|your_|my_|example|placeholder|test_secret|dev_secret)/i;

let cachedSessionKey: Buffer | null = null;
let warnedAboutEphemeralSecret = false;

/**
 * Resolves the 256-bit AES-GCM session encryption key.
 * - Uses ACCOUNT_SESSION_SECRET from process.env when set to a strong, non-placeholder secret.
 * - Otherwise generates a cryptographically random 32-byte key strictly in memory
 *   (never hardcoded, never written to local files, and never crashes server boot).
 */
export function resolveSessionEncryptionKey(): Buffer {
  if (cachedSessionKey) return cachedSessionKey;

  const isProd = process.env.NODE_ENV === 'production';
  const minLength = isProd ? MIN_PRODUCTION_SECRET_LENGTH : MIN_DEV_SECRET_LENGTH;
  const envSecret =
    typeof process.env.ACCOUNT_SESSION_SECRET === 'string'
      ? process.env.ACCOUNT_SESSION_SECRET.trim()
      : '';

  if (
    envSecret.length >= minLength &&
    !PLACEHOLDER_SECRET_PATTERN.test(envSecret)
  ) {
    cachedSessionKey = crypto
      .createHash('sha256')
      .update(envSecret, 'utf8')
      .digest();
    return cachedSessionKey;
  }

  cachedSessionKey = crypto.randomBytes(32);

  if (!warnedAboutEphemeralSecret && process.env.NODE_ENV !== 'test') {
    warnedAboutEphemeralSecret = true;
    console.warn(
      '[Security] ACCOUNT_SESSION_SECRET is not set. Using an ephemeral in-memory 256-bit session key. Set ACCOUNT_SESSION_SECRET (32+ chars) in Secrets to keep sessions across restarts.',
    );
  }

  return cachedSessionKey;
}

/**
 * Initializes the session encryption key on server startup.
 */
export function validateSessionKeyConfiguration(): void {
  resolveSessionEncryptionKey();
}

/**
 * Test-only helper to reset the cached key when verifying NODE_ENV / env var handling.
 */
export function resetCachedSessionKeyForTests(): void {
  cachedSessionKey = null;
  warnedAboutEphemeralSecret = false;
}

function getSessionEncryptionKey(): Buffer {
  return resolveSessionEncryptionKey();
}

// Sliding-window rate limiting to prevent credential brute-forcing
const rateLimitBuckets = new Map<string, number[]>();

export function checkAuthRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const prev = rateLimitBuckets.get(bucketKey) ?? [];
  const recent = prev.filter((ts) => now - ts < windowMs);
  if (recent.length >= maxAttempts) {
    rateLimitBuckets.set(bucketKey, recent);
    return false;
  }
  recent.push(now);
  rateLimitBuckets.set(bucketKey, recent);
  if (rateLimitBuckets.size > 5000) {
    for (const [k, list] of rateLimitBuckets.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) {
        rateLimitBuckets.delete(k);
      }
    }
  }
  return true;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function normalizeAccountUsername(raw: unknown): {
  username: string;
  usernameLower: string;
} | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s+/g, '').replace(/^@+/, '').trim();
  const lower = cleaned.toLowerCase();
  if (!HANDLE_PATTERN.test(lower)) return null;
  return {
    username: cleaned.slice(0, 20),
    usernameLower: lower,
  };
}

export function validateAccountPassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 6 || raw.length > 72) return null;
  return raw;
}

export function validateAccountRecoverySecret(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().replace(/\s+/g, ' ').toLowerCase();
  if (normalized.length < 4 || normalized.length > 64) return null;
  return normalized;
}

const RECOVERY_EMAIL_PATTERN =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const OTP_CODE_PATTERN = /^\d{6}$/;

export function validateAccountRecoveryEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 254) return null;
  if (/[\r\n\s]/.test(normalized)) return null;
  if (!RECOVERY_EMAIL_PATTERN.test(normalized)) return null;
  return normalized;
}

export function validateOtpCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  return OTP_CODE_PATTERN.test(cleaned) ? cleaned : null;
}

export function sanitizeAccountAvatarId(raw: unknown): string {
  if (typeof raw === 'string' && AVATAR_ID_PATTERN.test(raw.trim())) {
    return raw.trim();
  }
  return 'raju';
}

const PBKDF2_ITERATIONS = 210_000;

export function deriveAuthProofId(usernameLower: string, password: string): string {
  return crypto
    .pbkdf2Sync(
      password,
      `gully1995:auth:v2:${usernameLower}`,
      PBKDF2_ITERATIONS,
      32,
      'sha256',
    )
    .toString('hex');
}

export function deriveRecoveryProofId(
  usernameLower: string,
  normalizedRecoverySecret: string,
): string {
  return crypto
    .pbkdf2Sync(
      normalizedRecoverySecret,
      `gully1995:recovery:v1:${usernameLower}`,
      PBKDF2_ITERATIONS,
      32,
      'sha256',
    )
    .toString('hex');
}

export function deriveEmailRecoveryProofId(
  usernameLower: string,
  normalizedEmail: string,
): string {
  return crypto
    .pbkdf2Sync(
      normalizedEmail,
      `gully1995:email-recovery:v1:${usernameLower}`,
      PBKDF2_ITERATIONS,
      32,
      'sha256',
    )
    .toString('hex');
}

function deriveLegacyScryptAuthProofId(
  usernameLower: string,
  password: string,
): string {
  return crypto
    .scryptSync(password, `gully1995:auth:${usernameLower}`, 32, {
      N: 16384,
      r: 8,
      p: 1,
    })
    .toString('hex');
}

export function mintFirestoreSessionToken(
  session: Omit<VerifiedFirestoreAccountSession, 'exp'>,
): string {
  const payload: VerifiedFirestoreAccountSession = {
    ...session,
    ...(session.sessionId && HEX64_PATTERN.test(session.sessionId)
      ? { sessionId: session.sessionId }
      : {}),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const key = getSessionEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, tag, encrypted]);
  return `${TOKEN_PREFIX}${combined.toString('base64url')}`;
}

export function verifyFirestoreSessionToken(
  rawToken: unknown,
): VerifiedFirestoreAccountSession | null {
  if (typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  if (!trimmed.startsWith(TOKEN_PREFIX) || trimmed.length > 2048) return null;

  try {
    const combined = Buffer.from(trimmed.slice(TOKEN_PREFIX.length), 'base64url');
    if (combined.length < 12 + 16 + 10) return null;
    const iv = combined.subarray(0, 12);
    const tag = combined.subarray(12, 28);
    const ciphertext = combined.subarray(28);
    const key = getSessionEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    const parsed = JSON.parse(
      decrypted.toString('utf8'),
    ) as Partial<VerifiedFirestoreAccountSession>;
    if (
      typeof parsed.uid !== 'string' ||
      !UID_PATTERN.test(parsed.uid) ||
      typeof parsed.username !== 'string' ||
      parsed.username.length < 1 ||
      parsed.username.length > 20 ||
      typeof parsed.usernameLower !== 'string' ||
      !HANDLE_PATTERN.test(parsed.usernameLower) ||
      typeof parsed.profileKey !== 'string' ||
      !HEX64_PATTERN.test(parsed.profileKey) ||
      typeof parsed.authProofId !== 'string' ||
      !HEX64_PATTERN.test(parsed.authProofId) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      username: parsed.username,
      usernameLower: parsed.usernameLower,
      profileKey: parsed.profileKey,
      authProofId: parsed.authProofId,
      ...(typeof parsed.sessionId === 'string' && HEX64_PATTERN.test(parsed.sessionId)
        ? { sessionId: parsed.sessionId }
        : {}),
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractSessionIdFromToken(rawToken: unknown): string | null {
  if (typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(SESSION_ID_TOKEN_PREFIX)) {
    const candidate = trimmed.slice(SESSION_ID_TOKEN_PREFIX.length).trim().toLowerCase();
    return HEX64_PATTERN.test(candidate) ? candidate : null;
  }
  const lower = trimmed.toLowerCase();
  return HEX64_PATTERN.test(lower) ? lower : null;
}

export function parseCookieHeaderValue(
  cookieHeader: string | undefined,
  cookieName: string,
): string | null {
  if (typeof cookieHeader !== 'string' || !cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const rawPair of pairs) {
    const eqIndex = rawPair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = rawPair.slice(0, eqIndex).trim();
    if (key !== cookieName) continue;
    const rawVal = rawPair.slice(eqIndex + 1).trim();
    if (!rawVal) return null;
    try {
      return decodeURIComponent(rawVal);
    } catch {
      return rawVal;
    }
  }
  return null;
}

export function buildAccountSessionCookieHeader(
  token: string,
  isSecure: boolean,
): string {
  const safeValue = encodeURIComponent(token);
  const base = `${ACCOUNT_SESSION_COOKIE_NAME}=${safeValue}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly`;
  return isSecure
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

export function buildClearAccountSessionCookieHeader(isSecure: boolean): string {
  const base = `${ACCOUNT_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly`;
  return isSecure
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

export function buildPersistentSessionIdCookieHeader(
  sessionId: string,
  isSecure: boolean,
): string {
  const safeValue = encodeURIComponent(sessionId);
  const base = `${PERSISTENT_SESSION_COOKIE_NAME}=${safeValue}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly`;
  return isSecure
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

export function buildClearPersistentSessionIdCookieHeader(isSecure: boolean): string {
  const base = `${PERSISTENT_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly`;
  return isSecure
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

export function isTrustedCookieMutationRequest(params: {
  origin?: string | undefined;
  host?: string | undefined;
  forwardedHost?: string | undefined;
  requestedWith?: string | undefined;
}): boolean {
  if (
    typeof params.requestedWith === 'string' &&
    params.requestedWith.trim().length > 0
  ) {
    return true;
  }
  if (typeof params.origin !== 'string' || !params.origin.trim()) {
    return false;
  }
  let originHost = '';
  try {
    originHost = new URL(params.origin).host.toLowerCase();
  } catch {
    return false;
  }
  if (!originHost) return false;
  const expectedHosts = new Set<string>();
  if (typeof params.forwardedHost === 'string' && params.forwardedHost.trim()) {
    const firstForwarded = params.forwardedHost.split(',')[0].trim().toLowerCase();
    if (firstForwarded) expectedHosts.add(firstForwarded);
  }
  if (typeof params.host === 'string' && params.host.trim()) {
    expectedHosts.add(params.host.trim().toLowerCase());
  }
  return expectedHosts.has(originHost);
}

function clampInt(raw: unknown, min: number, max: number): number {
  const n = typeof raw === 'number' ? Math.floor(raw) : min;
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeCompletedLevels(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<number>();
  for (const item of raw) {
    const n = typeof item === 'number' ? Math.floor(item) : NaN;
    if (Number.isFinite(n) && n >= 1 && n <= TOTAL_LEVELS) {
      unique.add(n);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function sanitizeLevelStars(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;
  for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
    const key = String(lvl);
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      const clamped = Math.floor(val);
      if (clamped >= 1 && clamped <= 3) {
        out[key] = clamped;
      }
    }
  }
  return out;
}

export function sanitizeAccountProfileFields(
  uid: string,
  usernameLower: string,
  raw: Record<string, unknown>,
  fallbackUsername: string,
): FirestoreAccountProfileData {
  const rawName =
    typeof raw.username === 'string'
      ? raw.username.replace(/\s+/g, ' ').trim().slice(0, 20)
      : '';
  const username = rawName.length >= 1 ? rawName : fallbackUsername;
  const avatarId = sanitizeAccountAvatarId(raw.avatarId);

  const matchesPlayed = clampInt(raw.matchesPlayed, 0, MAX_STAT_VALUE);
  const matchesWon = clampInt(raw.matchesWon, 0, matchesPlayed);
  const matchesLost = clampInt(
    raw.matchesLost,
    0,
    Math.max(0, matchesPlayed - matchesWon),
  );
  const timesAsSeeker = clampInt(raw.timesAsSeeker, 0, matchesPlayed);
  const successfulHidingRounds = clampInt(
    raw.successfulHidingRounds,
    0,
    matchesPlayed,
  );
  const currentWinStreak = clampInt(raw.currentWinStreak, 0, matchesWon);
  const bestWinStreak = Math.max(
    currentWinStreak,
    clampInt(raw.bestWinStreak, 0, matchesWon),
  );

  const levelStars = sanitizeLevelStars(raw.levelStars);
  const completedSet = new Set<number>(sanitizeCompletedLevels(raw.completedLevels));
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
      clampInt(raw.unlockedLevel, 1, TOTAL_LEVELS),
      highestCompleted > 0 ? Math.min(TOTAL_LEVELS, highestCompleted + 1) : 1,
    ),
    1,
    TOTAL_LEVELS,
  );

  const rawRankPoints =
    typeof raw.rankPoints === 'number' && Number.isFinite(raw.rankPoints)
      ? clampInt(raw.rankPoints, 1000, 20000)
      : undefined;
  const rawPeakRankPoints =
    typeof raw.peakRankPoints === 'number' && Number.isFinite(raw.peakRankPoints)
      ? Math.max(
          rawRankPoints ?? 1000,
          clampInt(raw.peakRankPoints, 1000, 20000),
        )
      : rawRankPoints;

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
    ...(rawRankPoints !== undefined ? { rankPoints: rawRankPoints } : {}),
    ...(rawPeakRankPoints !== undefined ? { peakRankPoints: rawPeakRankPoints } : {}),
  };
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreFieldValue[] };
  mapValue?: { fields?: Record<string, FirestoreFieldValue> };
}

interface FirestoreDocumentResponse {
  name?: string;
  fields?: Record<string, FirestoreFieldValue>;
}

interface FirestoreListResponse {
  documents?: FirestoreDocumentResponse[];
  nextPageToken?: string;
}

function getFirestoreBaseUrl(): {
  documentsRoot: string;
  docPathPrefix: string;
  apiKey: string;
} {
  const cfg = getFirestoreConfig();
  const docPathPrefix = `projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents`;
  const documentsRoot = `https://firestore.googleapis.com/v1/${docPathPrefix}`;
  return { documentsRoot, docPathPrefix, apiKey: cfg.apiKey };
}

function encodeProfileFields(
  p: FirestoreAccountProfileData,
): Record<string, FirestoreFieldValue> {
  const starFields: Record<string, FirestoreFieldValue> = {};
  for (const [k, v] of Object.entries(p.levelStars)) {
    starFields[k] = { integerValue: String(v) };
  }

  return {
    uid: { stringValue: p.uid },
    usernameLower: { stringValue: p.usernameLower },
    username: { stringValue: p.username },
    avatarId: { stringValue: p.avatarId },
    matchesPlayed: { integerValue: String(p.matchesPlayed) },
    matchesWon: { integerValue: String(p.matchesWon) },
    matchesLost: { integerValue: String(p.matchesLost) },
    timesAsSeeker: { integerValue: String(p.timesAsSeeker) },
    successfulHidingRounds: { integerValue: String(p.successfulHidingRounds) },
    currentWinStreak: { integerValue: String(p.currentWinStreak) },
    bestWinStreak: { integerValue: String(p.bestWinStreak) },
    unlockedLevel: { integerValue: String(p.unlockedLevel) },
    completedLevels: {
      arrayValue: {
        values: p.completedLevels.map((lvl) => ({
          integerValue: String(lvl),
        })),
      },
    },
    levelStars: {
      mapValue: {
        fields: starFields,
      },
    },
    ...(typeof p.rankPoints === 'number'
      ? { rankPoints: { integerValue: String(p.rankPoints) } }
      : {}),
    ...(typeof p.peakRankPoints === 'number'
      ? { peakRankPoints: { integerValue: String(p.peakRankPoints) } }
      : {}),
  };
}

function readStringField(
  fields: Record<string, FirestoreFieldValue> | undefined,
  key: string,
): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : '';
}

function readIntField(
  fields: Record<string, FirestoreFieldValue> | undefined,
  key: string,
  fallback = 0,
): number {
  const val = fields?.[key]?.integerValue;
  if (typeof val !== 'string') return fallback;
  const parsed = Number.parseInt(val, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readTimestampMsField(
  fields: Record<string, FirestoreFieldValue> | undefined,
  key: string,
  fallback = Date.now(),
): number {
  const val = fields?.[key]?.timestampValue;
  if (typeof val !== 'string') return fallback;
  const parsed = Date.parse(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function decodeProfileDoc(
  fields: Record<string, FirestoreFieldValue> | undefined,
  expectedUid: string,
  expectedHandle: string,
): FirestoreAccountProfileData {
  const completedValues = fields?.completedLevels?.arrayValue?.values ?? [];
  const completedLevels: number[] = [];
  for (const entry of completedValues) {
    if (typeof entry.integerValue === 'string') {
      const n = Number.parseInt(entry.integerValue, 10);
      if (Number.isFinite(n)) completedLevels.push(n);
    }
  }

  const starFields = fields?.levelStars?.mapValue?.fields ?? {};
  const levelStars: Record<string, number> = {};
  for (const [k, v] of Object.entries(starFields)) {
    if (typeof v.integerValue === 'string') {
      const n = Number.parseInt(v.integerValue, 10);
      if (Number.isFinite(n)) levelStars[k] = n;
    }
  }

  const hasRankPoints = typeof fields?.rankPoints?.integerValue === 'string';
  const hasPeakRankPoints = typeof fields?.peakRankPoints?.integerValue === 'string';

  return sanitizeAccountProfileFields(
    expectedUid,
    expectedHandle,
    {
      username: readStringField(fields, 'username') || expectedHandle,
      avatarId: readStringField(fields, 'avatarId') || 'raju',
      matchesPlayed: readIntField(fields, 'matchesPlayed', 0),
      matchesWon: readIntField(fields, 'matchesWon', 0),
      matchesLost: readIntField(fields, 'matchesLost', 0),
      timesAsSeeker: readIntField(fields, 'timesAsSeeker', 0),
      successfulHidingRounds: readIntField(fields, 'successfulHidingRounds', 0),
      currentWinStreak: readIntField(fields, 'currentWinStreak', 0),
      bestWinStreak: readIntField(fields, 'bestWinStreak', 0),
      unlockedLevel: readIntField(fields, 'unlockedLevel', 1),
      completedLevels,
      levelStars,
      ...(hasRankPoints ? { rankPoints: readIntField(fields, 'rankPoints', 1200) } : {}),
      ...(hasPeakRankPoints
        ? { peakRankPoints: readIntField(fields, 'peakRankPoints', 1200) }
        : {}),
    },
    expectedHandle,
  );
}

async function firestoreGetDoc(
  collection: string,
  docId: string,
  idToken?: string,
): Promise<{ exists: boolean; fields?: Record<string, FirestoreFieldValue> }> {
  const { documentsRoot, apiKey } = getFirestoreBaseUrl();
  const url = `${documentsRoot}/${encodeURIComponent(collection)}/${encodeURIComponent(docId)}?key=${encodeURIComponent(apiKey)}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  const res = await fetch(url, {
    method: 'GET',
    headers,
  });
  if (res.status === 404) {
    return { exists: false };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore read failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = (await res.json()) as FirestoreDocumentResponse;
  return { exists: true, fields: data.fields };
}

async function firestoreCommit(
  writes: unknown[],
  idToken?: string,
): Promise<Response> {
  const { documentsRoot, apiKey } = getFirestoreBaseUrl();
  const url = `${documentsRoot}:commit?key=${encodeURIComponent(apiKey)}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  return fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ writes }),
  });
}

export async function registerFirestoreAccount(params: {
  username: unknown;
  password: unknown;
  recoveryEmail?: unknown;
  recoverySecret?: unknown;
  avatarId?: unknown;
  initialProfile?: Record<string, unknown>;
}): Promise<
  | {
      ok: true;
      account: FirestoreAccountSummary;
      profile: FirestoreAccountProfileData;
      token: string;
      sessionId: string;
    }
  | { ok: false; status: number; error: string }
> {
  const normalized = normalizeAccountUsername(params.username);
  if (!normalized) {
    return {
      ok: false,
      status: 400,
      error:
        'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
    };
  }
  const password = validateAccountPassword(params.password);
  if (!password) {
    return {
      ok: false,
      status: 400,
      error: 'Password must be between 6 and 72 characters.',
    };
  }

  let recoveryEmail: string | null = null;
  if (
    params.recoveryEmail !== undefined &&
    params.recoveryEmail !== null &&
    params.recoveryEmail !== ''
  ) {
    recoveryEmail = validateAccountRecoveryEmail(params.recoveryEmail);
    if (!recoveryEmail) {
      return {
        ok: false,
        status: 400,
        error: 'Please enter a valid recovery email address for OTP password reset.',
      };
    }
  }

  let recoverySecret: string | null = null;
  if (
    params.recoverySecret !== undefined &&
    params.recoverySecret !== null &&
    params.recoverySecret !== ''
  ) {
    recoverySecret = validateAccountRecoverySecret(params.recoverySecret);
    if (!recoverySecret) {
      return {
        ok: false,
        status: 400,
        error: 'Recovery word or PIN must be between 4 and 64 characters.',
      };
    }
  }

  const avatarId = sanitizeAccountAvatarId(params.avatarId);

  // Fast pre-check so duplicate usernames return a friendly 409 immediately
  const existingHandle = await firestoreGetDoc(
    'accountHandles',
    normalized.usernameLower,
  );
  if (existingHandle.exists) {
    return {
      ok: false,
      status: 409,
      error: `Username "@${normalized.usernameLower}" is already taken. Try another username or sign in.`,
    };
  }

  const uid = `fs_${crypto.randomBytes(12).toString('hex')}`;
  const profileKey = crypto.randomBytes(32).toString('hex');
  const authProofId = deriveAuthProofId(normalized.usernameLower, password);
  const emailRecoveryProofId = recoveryEmail
    ? deriveEmailRecoveryProofId(normalized.usernameLower, recoveryEmail)
    : null;
  const recoveryProofId = recoverySecret
    ? deriveRecoveryProofId(normalized.usernameLower, recoverySecret)
    : null;

  const sessionId = crypto.randomBytes(32).toString('hex');
  const sessionExpiresAtMs = Date.now() + SESSION_TTL_MS;

  const initialProfile = sanitizeAccountProfileFields(
    uid,
    normalized.usernameLower,
    {
      username: normalized.username,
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
      rankPoints: 1200,
      peakRankPoints: 1200,
    },
    normalized.username,
  );

  const { docPathPrefix } = getFirestoreBaseUrl();

  const writes: unknown[] = [
    {
      update: {
        name: `${docPathPrefix}/accountHandles/${normalized.usernameLower}`,
        fields: {
          usernameLower: { stringValue: normalized.usernameLower },
          username: { stringValue: normalized.username },
          uid: { stringValue: uid },
          avatarId: { stringValue: avatarId },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
    {
      update: {
        name: `${docPathPrefix}/accountProfiles/${profileKey}`,
        fields: encodeProfileFields(initialProfile),
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
    {
      update: {
        name: `${docPathPrefix}/accountAuth/${authProofId}`,
        fields: {
          uid: { stringValue: uid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: profileKey },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
    {
      update: {
        name: `${docPathPrefix}/accountSessions/${sessionId}`,
        fields: {
          uid: { stringValue: uid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: profileKey },
          authProofId: { stringValue: authProofId },
          expiresAtMs: { integerValue: String(sessionExpiresAtMs) },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ];

  const addedProofIds = new Set<string>([authProofId]);
  if (emailRecoveryProofId && !addedProofIds.has(emailRecoveryProofId)) {
    addedProofIds.add(emailRecoveryProofId);
    writes.push({
      update: {
        name: `${docPathPrefix}/accountAuth/${emailRecoveryProofId}`,
        fields: {
          uid: { stringValue: uid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: profileKey },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    });
  }

  if (recoveryProofId && !addedProofIds.has(recoveryProofId)) {
    addedProofIds.add(recoveryProofId);
    writes.push({
      update: {
        name: `${docPathPrefix}/accountAuth/${recoveryProofId}`,
        fields: {
          uid: { stringValue: uid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: profileKey },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    });
  }

  const commitRes = await firestoreCommit(writes);
  if (!commitRes.ok) {
    const errBody = await commitRes.text().catch(() => '');
    if (commitRes.status === 409 || /ALREADY_EXISTS/i.test(errBody)) {
      return {
        ok: false,
        status: 409,
        error: `Username "@${normalized.usernameLower}" is already taken. Try another username or sign in.`,
      };
    }
    console.error('Firestore account registration commit failed:', commitRes.status, errBody);
    return {
      ok: false,
      status: 500,
      error: 'Could not create your Firestore account right now. Please try again.',
    };
  }

  const token = mintFirestoreSessionToken({
    uid,
    username: initialProfile.username,
    usernameLower: normalized.usernameLower,
    profileKey,
    authProofId,
    sessionId,
  });

  return {
    ok: true,
    account: {
      uid,
      username: initialProfile.username,
      usernameLower: normalized.usernameLower,
      avatarId: initialProfile.avatarId,
    },
    profile: initialProfile,
    token,
    sessionId,
  };
}

export async function loginFirestoreAccount(params: {
  username: unknown;
  password: unknown;
}): Promise<
  | {
      ok: true;
      account: FirestoreAccountSummary;
      profile: FirestoreAccountProfileData;
      token: string;
      sessionId: string;
    }
  | { ok: false; status: number; error: string }
> {
  const normalized = normalizeAccountUsername(params.username);
  const password = validateAccountPassword(params.password);
  if (!normalized || !password) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid username or password.',
    };
  }

  let authProofId = deriveAuthProofId(normalized.usernameLower, password);
  let [authDoc, handleDoc] = await Promise.all([
    firestoreGetDoc('accountAuth', authProofId),
    firestoreGetDoc('accountHandles', normalized.usernameLower),
  ]);

  // Seamless fallback for legacy scrypt accounts and accidental mobile-keyboard edge spaces
  if (!authDoc.exists && handleDoc.exists) {
    const candidateProofs: string[] = [
      deriveLegacyScryptAuthProofId(normalized.usernameLower, password),
    ];
    const trimmedPass = password.trim();
    if (trimmedPass !== password && trimmedPass.length >= 6) {
      candidateProofs.push(
        deriveAuthProofId(normalized.usernameLower, trimmedPass),
        deriveLegacyScryptAuthProofId(normalized.usernameLower, trimmedPass),
      );
    }
    for (const candidateId of candidateProofs) {
      const candidateDoc = await firestoreGetDoc('accountAuth', candidateId);
      if (candidateDoc.exists) {
        authProofId = candidateId;
        authDoc = candidateDoc;
        break;
      }
    }
  }

  if (!authDoc.exists || !handleDoc.exists) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid username or password.',
    };
  }

  const authUid = readStringField(authDoc.fields, 'uid');
  const authHandle = readStringField(authDoc.fields, 'usernameLower');
  const profileKey = readStringField(authDoc.fields, 'profileKey');
  const handleUid = readStringField(handleDoc.fields, 'uid');

  if (
    !UID_PATTERN.test(authUid) ||
    !HEX64_PATTERN.test(profileKey) ||
    authHandle !== normalized.usernameLower ||
    !timingSafeHexEqual(authUid, handleUid)
  ) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid username or password.',
    };
  }

  const profileDoc = await firestoreGetDoc('accountProfiles', profileKey);
  if (!profileDoc.exists) {
    return {
      ok: false,
      status: 401,
      error: 'Account record could not be found.',
    };
  }

  const profile = decodeProfileDoc(
    profileDoc.fields,
    authUid,
    normalized.usernameLower,
  );

  const sessionId = crypto.randomBytes(32).toString('hex');
  const sessionExpiresAtMs = Date.now() + SESSION_TTL_MS;
  try {
    const { docPathPrefix } = getFirestoreBaseUrl();
    const sessionCommit = await firestoreCommit([
      {
        update: {
          name: `${docPathPrefix}/accountSessions/${sessionId}`,
          fields: {
            uid: { stringValue: authUid },
            usernameLower: { stringValue: normalized.usernameLower },
            profileKey: { stringValue: profileKey },
            authProofId: { stringValue: authProofId },
            expiresAtMs: { integerValue: String(sessionExpiresAtMs) },
          },
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);
    if (!sessionCommit.ok) {
      const errBody = await sessionCommit.text().catch(() => '');
      console.warn('Persistent login session write failed:', sessionCommit.status, errBody.slice(0, 180));
    }
  } catch (err) {
    console.warn('Persistent login session error:', err);
  }

  const token = mintFirestoreSessionToken({
    uid: authUid,
    username: profile.username,
    usernameLower: normalized.usernameLower,
    profileKey,
    authProofId,
    sessionId,
  });

  return {
    ok: true,
    account: {
      uid: authUid,
      username: profile.username,
      usernameLower: normalized.usernameLower,
      avatarId: profile.avatarId,
    },
    profile,
    token,
    sessionId,
  };
}

export async function resetFirestoreAccountPassword(params: {
  username: unknown;
  recoverySecret: unknown;
  newPassword: unknown;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const normalized = normalizeAccountUsername(params.username);
  const recoverySecret = validateAccountRecoverySecret(params.recoverySecret);
  const newPassword = validateAccountPassword(params.newPassword);

  if (!newPassword) {
    return {
      ok: false,
      status: 400,
      error: 'New password must be between 6 and 72 characters.',
    };
  }

  const genericMismatchError =
    'Invalid username or recovery word/PIN. Accounts created without a recovery word cannot be reset here.';

  if (!normalized || !recoverySecret) {
    return {
      ok: false,
      status: 401,
      error: genericMismatchError,
    };
  }

  const recoveryProofId = deriveRecoveryProofId(
    normalized.usernameLower,
    recoverySecret,
  );
  const [recoveryDoc, handleDoc] = await Promise.all([
    firestoreGetDoc('accountAuth', recoveryProofId),
    firestoreGetDoc('accountHandles', normalized.usernameLower),
  ]);

  if (!recoveryDoc.exists || !handleDoc.exists) {
    return {
      ok: false,
      status: 401,
      error: genericMismatchError,
    };
  }

  const recoveryUid = readStringField(recoveryDoc.fields, 'uid');
  const recoveryHandle = readStringField(recoveryDoc.fields, 'usernameLower');
  const profileKey = readStringField(recoveryDoc.fields, 'profileKey');
  const handleUid = readStringField(handleDoc.fields, 'uid');

  if (
    !UID_PATTERN.test(recoveryUid) ||
    !HEX64_PATTERN.test(profileKey) ||
    recoveryHandle !== normalized.usernameLower ||
    !timingSafeHexEqual(recoveryUid, handleUid)
  ) {
    return {
      ok: false,
      status: 401,
      error: genericMismatchError,
    };
  }

  const profileDoc = await firestoreGetDoc('accountProfiles', profileKey);
  if (!profileDoc.exists) {
    return {
      ok: false,
      status: 401,
      error: genericMismatchError,
    };
  }

  const newAuthProofId = deriveAuthProofId(normalized.usernameLower, newPassword);
  const existingNewAuth = await firestoreGetDoc('accountAuth', newAuthProofId);
  if (existingNewAuth.exists) {
    const existingUid = readStringField(existingNewAuth.fields, 'uid');
    const existingKey = readStringField(existingNewAuth.fields, 'profileKey');
    if (
      timingSafeHexEqual(existingUid, recoveryUid) &&
      timingSafeHexEqual(existingKey, profileKey)
    ) {
      return { ok: true };
    }
    return {
      ok: false,
      status: 409,
      error: 'Please choose a different new password and try again.',
    };
  }

  const { docPathPrefix } = getFirestoreBaseUrl();
  const commitRes = await firestoreCommit([
    {
      update: {
        name: `${docPathPrefix}/accountAuth/${newAuthProofId}`,
        fields: {
          uid: { stringValue: recoveryUid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: profileKey },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ]);

  if (!commitRes.ok) {
    const errBody = await commitRes.text().catch(() => '');
    if (commitRes.status === 409 || /ALREADY_EXISTS/i.test(errBody)) {
      return { ok: true };
    }
    console.error(
      'Firestore account password reset commit failed:',
      commitRes.status,
      errBody,
    );
    return {
      ok: false,
      status: 500,
      error: 'Could not reset your password right now. Please try again.',
    };
  }

  return { ok: true };
}

// ============================================================================
// OTP Password Recovery (CSPRNG 6-digit OTP, HMAC-SHA256 hashed, 10m TTL,
// 60s resend cooldown, max 5 attempts, single-use, Resend email delivery)
// ============================================================================

const OTP_TTL_MS = 10 * 60_000;
const OTP_RESEND_COOLDOWN_MS = 60_000;
const OTP_MAX_VERIFY_ATTEMPTS = 5;
const OTP_MAX_ACTIVE_CHALLENGES = 5_000;

interface PendingPasswordResetOtp {
  uid: string;
  usernameLower: string;
  profileKey: string;
  emailNormalized: string;
  otpHmac: string;
  issuedAt: number;
  expiresAt: number;
  attempts: number;
}

const activePasswordResetOtps = new Map<string, PendingPasswordResetOtp>();

function pruneExpiredOtpChallenges(now = Date.now()): void {
  if (activePasswordResetOtps.size === 0) return;
  for (const [key, record] of activePasswordResetOtps.entries()) {
    if (record.expiresAt <= now) {
      activePasswordResetOtps.delete(key);
    }
  }
  while (activePasswordResetOtps.size > OTP_MAX_ACTIVE_CHALLENGES) {
    const oldestKey = activePasswordResetOtps.keys().next().value;
    if (!oldestKey) break;
    activePasswordResetOtps.delete(oldestKey);
  }
}

export function clearPasswordResetOtpsForTests(): void {
  activePasswordResetOtps.clear();
}

export function hashPasswordResetOtp(
  usernameLower: string,
  emailNormalized: string,
  otpCode: string,
): string {
  const key = getSessionEncryptionKey();
  return crypto
    .createHmac('sha256', key)
    .update(`gully1995:otp:v1:${usernameLower}:${emailNormalized}:${otpCode}`, 'utf8')
    .digest('hex');
}

function cleanEnvSecret(raw?: string): string {
  if (!raw) return '';
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function isPlaceholderSecretValue(value: string): boolean {
  return /^(REPLACE_WITH_|YOUR_.*_KEY$|YOUR_.*_PASSWORD$|MY_.*_KEY$|MY_.*_PASSWORD$|CHANGE_ME$)/i.test(
    value,
  );
}

function resolveConfiguredResendApiKey(): string | null {
  const raw = cleanEnvSecret(process.env.RESEND_API_KEY);
  if (!raw || raw.length < 10) return null;
  if (isPlaceholderSecretValue(raw)) return null;
  return raw;
}

interface ConfiguredSmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

function resolveConfiguredSmtpSettings(): ConfiguredSmtpSettings | null {
  const user = cleanEnvSecret(
    process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER,
  );
  const rawPass = cleanEnvSecret(
    process.env.SMTP_PASS ||
      process.env.SMTP_PASSWORD ||
      process.env.GMAIL_APP_PASSWORD ||
      process.env.EMAIL_PASS,
  );
  let host = cleanEnvSecret(process.env.SMTP_HOST)
    .replace(/^(?:smtps?|https?):\/\//i, '')
    .replace(/\/.*$/, '')
    .trim();

  if (!host && /@(?:gmail|googlemail)\.com$/i.test(user)) {
    host = 'smtp.gmail.com';
  }

  if (!host || !user || !rawPass) return null;
  if (
    isPlaceholderSecretValue(host) ||
    isPlaceholderSecretValue(user) ||
    isPlaceholderSecretValue(rawPass)
  ) {
    return null;
  }
  if (!/^[a-zA-Z0-9.-]{3,253}$/.test(host)) return null;
  const lowerHost = host.toLowerCase();
  if (
    lowerHost === 'localhost' ||
    lowerHost === '127.0.0.1' ||
    lowerHost === '::1' ||
    lowerHost === '169.254.169.254'
  ) {
    return null;
  }
  // Google displays 16-character Gmail App Passwords with spaces (e.g. "abcd efgh ijkl mnop")
  const pass =
    lowerHost === 'smtp.gmail.com' ? rawPass.replace(/\s+/g, '') : rawPass;
  if (!pass) return null;

  const rawPort = Number.parseInt(cleanEnvSecret(process.env.SMTP_PORT) || '465', 10);
  const port = Number.isFinite(rawPort) && rawPort >= 1 && rawPort <= 65535 ? rawPort : 465;
  const secureEnv = cleanEnvSecret(process.env.SMTP_SECURE).toLowerCase();
  const secure =
    secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465;
  return { host, port, secure, user, pass };
}

export function isOtpEmailDeliveryConfigured(): boolean {
  return Boolean(resolveConfiguredResendApiKey() || resolveConfiguredSmtpSettings());
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendPasswordResetOtpEmail(params: {
  toEmail: string;
  username: string;
  otp: string;
}): Promise<
  | { ok: true; channel: 'email' }
  | { ok: false; status: number; error: string }
> {
  const resendApiKey = resolveConfiguredResendApiKey();
  const smtp = resolveConfiguredSmtpSettings();

  if (!resendApiKey && !smtp) {
    return {
      ok: false,
      status: 503,
      error:
        'Email OTP delivery is not configured yet. Add RESEND_API_KEY (or SMTP_HOST, SMTP_USER, and SMTP_PASS) in Settings → Secrets to receive OTP emails in your inbox.',
    };
  }

  const safeUsername = escapeHtmlText(params.username);
  const safeOtp = escapeHtmlText(params.otp);
  const subject = 'Your Password Reset OTP — Gully Chhupan Chhupai 1995';
  const textBody = `Hi @${params.username},\n\nYour 6-digit password reset OTP is: ${params.otp}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can safely ignore this email.`;
  const htmlBody = `<div style="font-family:sans-serif;max-width:460px;margin:0 auto;padding:20px;background:#1a110b;color:#fef3c7;border-radius:12px;">
          <h2 style="margin:0 0 12px;color:#fbbf24;">Password Reset OTP</h2>
          <p style="margin:0 0 12px;font-size:14px;">Hi <strong>@${safeUsername}</strong>, use the one-time code below to reset your password:</p>
          <div style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:14px;background:#0f0906;border:1px solid #f59e0b;border-radius:8px;color:#fde68a;margin:16px 0;">${safeOtp}</div>
          <p style="margin:0;font-size:12px;color:#d6c7b2;">This code expires in 10 minutes and can only be used once. If you did not request this, you can safely ignore this email.</p>
        </div>`;

  if (resendApiKey) {
    const fromAddress =
      process.env.OTP_FROM_EMAIL?.trim() ||
      'Gully Chhupan Chhupai 1995 <onboarding@resend.dev>';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.toEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });

      if (!res.ok) {
        console.error('OTP email delivery (Resend) failed with status:', res.status);
        return {
          ok: false,
          status: 502,
          error: 'Could not send OTP email right now. Please try again in a moment.',
        };
      }
      return { ok: true, channel: 'email' };
    } catch (err) {
      console.error('OTP email delivery (Resend) network error:', err);
      return {
        ok: false,
        status: 502,
        error: 'Could not reach the email service right now. Please try again.',
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  // SMTP delivery (e.g. Gmail App Password, Outlook, Brevo, SendGrid SMTP)
  const smtpConfig = smtp!;
  const fromAddress =
    process.env.OTP_FROM_EMAIL?.trim() ||
    `Gully Chhupan Chhupai 1995 <${smtpConfig.user}>`;
  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 10_000,
  });

  try {
    await transporter.sendMail({
      from: fromAddress,
      to: params.toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return { ok: true, channel: 'email' };
  } catch (err) {
    const smtpErr = err as { code?: string; responseCode?: number } | null;
    console.error('OTP email delivery (SMTP) failed:', {
      code: smtpErr?.code,
      responseCode: smtpErr?.responseCode,
    });
    if (smtpErr?.code === 'EAUTH' || smtpErr?.responseCode === 535) {
      return {
        ok: false,
        status: 502,
        error:
          'SMTP login was rejected. Verify SMTP_USER is your full Gmail address and SMTP_PASS is your 16-character Google App Password.',
      };
    }
    return {
      ok: false,
      status: 502,
      error: 'Could not send OTP email right now. Check SMTP credentials and try again.',
    };
  } finally {
    transporter.close();
  }
}

export async function requestPasswordResetOtp(params: {
  username: unknown;
  recoveryEmail: unknown;
}): Promise<
  | {
      ok: true;
      delivery: 'email';
      expiresInSeconds: number;
      cooldownSeconds: number;
      message: string;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const normalized = normalizeAccountUsername(params.username);
  if (!normalized) {
    return {
      ok: false,
      status: 400,
      error:
        'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
    };
  }
  const normalizedEmail = validateAccountRecoveryEmail(params.recoveryEmail);
  if (!normalizedEmail) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a valid recovery email address.',
    };
  }

  // Fail closed before account lookup so missing email config never leaks account existence
  if (!isOtpEmailDeliveryConfigured()) {
    return {
      ok: false,
      status: 503,
      error:
        'Email OTP delivery is not configured yet. Add RESEND_API_KEY (or SMTP_HOST, SMTP_USER, and SMTP_PASS) in Settings → Secrets to receive OTP emails in your inbox.',
    };
  }

  const now = Date.now();
  pruneExpiredOtpChallenges(now);

  const existing = activePasswordResetOtps.get(normalized.usernameLower);
  if (existing && now - existing.issuedAt < OTP_RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS - (now - existing.issuedAt)) / 1000,
    );
    return {
      ok: false,
      status: 429,
      retryAfterSeconds,
      error: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
    };
  }

  const genericSentMessage =
    'If your username and recovery email match an account, a 6-digit OTP has been sent to your email inbox.';

  const emailRecoveryProofId = deriveEmailRecoveryProofId(
    normalized.usernameLower,
    normalizedEmail,
  );
  const [recoveryDoc, handleDoc] = await Promise.all([
    firestoreGetDoc('accountAuth', emailRecoveryProofId),
    firestoreGetDoc('accountHandles', normalized.usernameLower),
  ]);

  if (!recoveryDoc.exists || !handleDoc.exists) {
    return {
      ok: true,
      delivery: 'email',
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      message: genericSentMessage,
    };
  }

  const recoveryUid = readStringField(recoveryDoc.fields, 'uid');
  const recoveryHandle = readStringField(recoveryDoc.fields, 'usernameLower');
  const profileKey = readStringField(recoveryDoc.fields, 'profileKey');
  const handleUid = readStringField(handleDoc.fields, 'uid');

  if (
    !UID_PATTERN.test(recoveryUid) ||
    !HEX64_PATTERN.test(profileKey) ||
    recoveryHandle !== normalized.usernameLower ||
    !timingSafeHexEqual(recoveryUid, handleUid)
  ) {
    return {
      ok: true,
      delivery: 'email',
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      message: genericSentMessage,
    };
  }

  const profileDoc = await firestoreGetDoc('accountProfiles', profileKey);
  if (!profileDoc.exists) {
    return {
      ok: true,
      delivery: 'email',
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      message: genericSentMessage,
    };
  }

  const otp = crypto.randomInt(100_000, 1_000_000).toString();
  const deliveryResult = await sendPasswordResetOtpEmail({
    toEmail: normalizedEmail,
    username: normalized.username,
    otp,
  });

  if (!deliveryResult.ok) {
    return deliveryResult;
  }

  activePasswordResetOtps.set(normalized.usernameLower, {
    uid: recoveryUid,
    usernameLower: normalized.usernameLower,
    profileKey,
    emailNormalized: normalizedEmail,
    otpHmac: hashPasswordResetOtp(normalized.usernameLower, normalizedEmail, otp),
    issuedAt: now,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
  });

  return {
    ok: true,
    delivery: 'email',
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
    message: genericSentMessage,
  };
}

export async function verifyOtpAndResetFirestorePassword(params: {
  username: unknown;
  recoveryEmail: unknown;
  otp: unknown;
  newPassword: unknown;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const normalized = normalizeAccountUsername(params.username);
  const normalizedEmail = validateAccountRecoveryEmail(params.recoveryEmail);
  const otp = validateOtpCode(params.otp);
  const newPassword = validateAccountPassword(params.newPassword);

  if (!newPassword) {
    return {
      ok: false,
      status: 400,
      error: 'New password must be between 6 and 72 characters.',
    };
  }

  const invalidOtpError =
    'Invalid or expired OTP. Please check the 6-digit code or request a new OTP.';

  if (!normalized || !normalizedEmail || !otp) {
    return {
      ok: false,
      status: 401,
      error: invalidOtpError,
    };
  }

  const now = Date.now();
  pruneExpiredOtpChallenges(now);

  const challenge = activePasswordResetOtps.get(normalized.usernameLower);
  if (!challenge || challenge.expiresAt <= now) {
    activePasswordResetOtps.delete(normalized.usernameLower);
    return {
      ok: false,
      status: 401,
      error: invalidOtpError,
    };
  }

  if (challenge.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
    activePasswordResetOtps.delete(normalized.usernameLower);
    return {
      ok: false,
      status: 401,
      error: 'Too many invalid OTP attempts. Please request a new OTP.',
    };
  }

  const expectedHmac = hashPasswordResetOtp(
    normalized.usernameLower,
    normalizedEmail,
    otp,
  );
  const emailMatches = challenge.emailNormalized === normalizedEmail;
  const otpMatches = timingSafeHexEqual(expectedHmac, challenge.otpHmac);

  if (!emailMatches || !otpMatches) {
    challenge.attempts += 1;
    if (challenge.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
      activePasswordResetOtps.delete(normalized.usernameLower);
      return {
        ok: false,
        status: 401,
        error: 'Too many invalid OTP attempts. Please request a new OTP.',
      };
    }
    return {
      ok: false,
      status: 401,
      error: invalidOtpError,
    };
  }

  // Strictly single-use: consume OTP immediately before committing the new auth proof
  activePasswordResetOtps.delete(normalized.usernameLower);

  const newAuthProofId = deriveAuthProofId(normalized.usernameLower, newPassword);
  const existingNewAuth = await firestoreGetDoc('accountAuth', newAuthProofId);
  if (existingNewAuth.exists) {
    const existingUid = readStringField(existingNewAuth.fields, 'uid');
    const existingKey = readStringField(existingNewAuth.fields, 'profileKey');
    if (
      timingSafeHexEqual(existingUid, challenge.uid) &&
      timingSafeHexEqual(existingKey, challenge.profileKey)
    ) {
      return { ok: true };
    }
    return {
      ok: false,
      status: 409,
      error: 'Please choose a different new password and try again.',
    };
  }

  const { docPathPrefix } = getFirestoreBaseUrl();
  const commitRes = await firestoreCommit([
    {
      update: {
        name: `${docPathPrefix}/accountAuth/${newAuthProofId}`,
        fields: {
          uid: { stringValue: challenge.uid },
          usernameLower: { stringValue: normalized.usernameLower },
          profileKey: { stringValue: challenge.profileKey },
        },
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ]);

  if (!commitRes.ok) {
    const errBody = await commitRes.text().catch(() => '');
    if (commitRes.status === 409 || /ALREADY_EXISTS/i.test(errBody)) {
      return { ok: true };
    }
    console.error(
      'Firestore account OTP password reset commit failed:',
      commitRes.status,
      errBody,
    );
    return {
      ok: false,
      status: 500,
      error: 'Could not reset your password right now. Please try again.',
    };
  }

  return { ok: true };
}

export async function fetchFirestoreAccountProfile(
  session: VerifiedFirestoreAccountSession,
): Promise<FirestoreAccountProfileData | null> {
  const docSnap = await firestoreGetDoc('accountProfiles', session.profileKey);
  if (!docSnap.exists) return null;
  return decodeProfileDoc(docSnap.fields, session.uid, session.usernameLower);
}

/**
 * Updates ONLY client-editable cosmetic identity fields (`username`, `avatarId`).
 * Progression statistics (wins, losses, streaks, stars, unlocked levels) are NEVER
 * writable via client profile PATCH requests — they are only incremented through
 * server-verified match completions (`recordVerifiedMatchOutcomeToFirestoreAccount`).
 */
export async function saveFirestoreAccountProfile(
  session: VerifiedFirestoreAccountSession,
  rawUpdate: Record<string, unknown>,
): Promise<FirestoreAccountProfileData | null> {
  const existing = await fetchFirestoreAccountProfile(session);
  if (!existing) return null;

  const merged = sanitizeAccountProfileFields(
    session.uid,
    session.usernameLower,
    {
      ...existing,
      username:
        typeof rawUpdate.username === 'string'
          ? rawUpdate.username
          : existing.username,
      avatarId:
        typeof rawUpdate.avatarId === 'string'
          ? rawUpdate.avatarId
          : existing.avatarId,
    },
    existing.username,
  );

  const { docPathPrefix } = getFirestoreBaseUrl();
  const encoded = encodeProfileFields(merged);

  const commitRes = await firestoreCommit([
    {
      update: {
        name: `${docPathPrefix}/accountProfiles/${session.profileKey}`,
        fields: encoded,
      },
      updateMask: {
        fieldPaths: ['username', 'avatarId'],
      },
      currentDocument: { exists: true },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ]);

  if (!commitRes.ok) {
    const errText = await commitRes.text().catch(() => '');
    console.error('Firestore account profile update failed:', commitRes.status, errText);
    throw new Error('Could not save profile to Firestore.');
  }

  return merged;
}

export interface VerifiedMatchProgressionInput {
  levelId: number;
  playerRole: 'hider' | 'seeker';
  playerWon: boolean;
  playerCaught: boolean;
  timeRemaining: number;
  remainingHiders: number;
  totalHiders: number;
}

function computeServerEarnedStars(input: VerifiedMatchProgressionInput): number {
  if (!input.playerWon) return 0;
  if (input.playerRole === 'seeker') {
    const rem = Number.isFinite(input.timeRemaining) ? input.timeRemaining : 0;
    if (rem >= 75) return 3;
    if (rem >= 35) return 2;
    return 1;
  }
  if (!input.playerCaught) {
    const total = Math.max(1, Math.min(8, Math.floor(input.totalHiders || 1)));
    const highTeamThreshold = Math.max(2, total - 1);
    if (input.remainingHiders >= highTeamThreshold) return 3;
    return 2;
  }
  return 1;
}

/**
 * Authoritatively records a single server-verified match outcome onto a Firestore
 * account profile (incrementing stats by at most +1 per verified match and unlocking
 * the next sequential level when winning the player's current frontier level).
 */
export async function recordVerifiedMatchOutcomeToFirestoreAccount(
  session: VerifiedFirestoreAccountSession,
  input: VerifiedMatchProgressionInput,
  rankUpdate?: { rankPoints: number; peakRankPoints: number },
): Promise<FirestoreAccountProfileData | null> {
  const existing = await fetchFirestoreAccountProfile(session);
  if (!existing) return null;

  const levelId = clampInt(input.levelId, 1, TOTAL_LEVELS);
  const earnedStars = computeServerEarnedStars(input);
  const nextPlayed = clampInt(existing.matchesPlayed + 1, 0, MAX_STAT_VALUE);
  const nextWon = clampInt(
    existing.matchesWon + (input.playerWon ? 1 : 0),
    0,
    nextPlayed,
  );
  const nextLost = clampInt(
    existing.matchesLost + (input.playerWon ? 0 : 1),
    0,
    Math.max(0, nextPlayed - nextWon),
  );
  const nextAsSeeker = clampInt(
    existing.timesAsSeeker + (input.playerRole === 'seeker' ? 1 : 0),
    0,
    nextPlayed,
  );
  const hidSuccessfully =
    input.playerRole === 'hider' && input.playerWon && !input.playerCaught;
  const nextSuccessfulHide = clampInt(
    existing.successfulHidingRounds + (hidSuccessfully ? 1 : 0),
    0,
    nextPlayed,
  );
  const nextStreak = input.playerWon
    ? clampInt(existing.currentWinStreak + 1, 0, nextWon)
    : 0;
  const nextBestStreak = Math.max(existing.bestWinStreak, nextStreak);

  const nextCompleted = new Set<number>(existing.completedLevels);
  const nextStars: Record<string, number> = { ...existing.levelStars };
  let nextUnlocked = existing.unlockedLevel;

  if (input.playerWon) {
    nextCompleted.add(levelId);
    const key = String(levelId);
    const prevStars = nextStars[key] ?? 0;
    if (earnedStars > prevStars) {
      nextStars[key] = earnedStars;
    }
    if (levelId === existing.unlockedLevel && existing.unlockedLevel < TOTAL_LEVELS) {
      nextUnlocked = existing.unlockedLevel + 1;
    }
  }

  const nextRankPoints =
    typeof rankUpdate?.rankPoints === 'number'
      ? clampInt(rankUpdate.rankPoints, 1000, 20000)
      : existing.rankPoints;
  const nextPeakRankPoints =
    typeof rankUpdate?.peakRankPoints === 'number'
      ? Math.max(
          existing.peakRankPoints ?? 1200,
          nextRankPoints ?? 1200,
          clampInt(rankUpdate.peakRankPoints, 1000, 20000),
        )
      : existing.peakRankPoints;

  const updated = sanitizeAccountProfileFields(
    session.uid,
    session.usernameLower,
    {
      ...existing,
      matchesPlayed: nextPlayed,
      matchesWon: nextWon,
      matchesLost: nextLost,
      timesAsSeeker: nextAsSeeker,
      successfulHidingRounds: nextSuccessfulHide,
      currentWinStreak: nextStreak,
      bestWinStreak: nextBestStreak,
      unlockedLevel: nextUnlocked,
      completedLevels: Array.from(nextCompleted),
      levelStars: nextStars,
      ...(nextRankPoints !== undefined ? { rankPoints: nextRankPoints } : {}),
      ...(nextPeakRankPoints !== undefined ? { peakRankPoints: nextPeakRankPoints } : {}),
    },
    existing.username,
  );

  const { docPathPrefix } = getFirestoreBaseUrl();
  const encoded = encodeProfileFields(updated);
  const fieldPaths = [
    'matchesPlayed',
    'matchesWon',
    'matchesLost',
    'timesAsSeeker',
    'successfulHidingRounds',
    'currentWinStreak',
    'bestWinStreak',
    'unlockedLevel',
    'completedLevels',
    'levelStars',
  ];
  if (typeof updated.rankPoints === 'number') {
    fieldPaths.push('rankPoints');
  }
  if (typeof updated.peakRankPoints === 'number') {
    fieldPaths.push('peakRankPoints');
  }

  const commitRes = await firestoreCommit([
    {
      update: {
        name: `${docPathPrefix}/accountProfiles/${session.profileKey}`,
        fields: encoded,
      },
      updateMask: {
        fieldPaths,
      },
      currentDocument: { exists: true },
      updateTransforms: [
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
  ]);

  if (!commitRes.ok) {
    const errText = await commitRes.text().catch(() => '');
    console.error(
      'Firestore verified match progression update failed:',
      commitRes.status,
      errText,
    );
    return null;
  }

  return updated;
}

export async function deleteFirestoreAccount(
  session: VerifiedFirestoreAccountSession,
  passwordRaw: unknown,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const password = validateAccountPassword(passwordRaw);
  if (!password) {
    return {
      ok: false,
      status: 400,
      error: 'Enter your account password to confirm permanent deletion.',
    };
  }

  const candidateProofId = deriveAuthProofId(session.usernameLower, password);
  const candidateLegacyId = deriveLegacyScryptAuthProofId(
    session.usernameLower,
    password,
  );
  if (
    !timingSafeHexEqual(candidateProofId, session.authProofId) &&
    !timingSafeHexEqual(candidateLegacyId, session.authProofId)
  ) {
    return {
      ok: false,
      status: 401,
      error: 'Incorrect password. Account was not deleted.',
    };
  }

  const { docPathPrefix } = getFirestoreBaseUrl();
  const writes: unknown[] = [
    {
      delete: `${docPathPrefix}/accountProfiles/${session.profileKey}`,
    },
    {
      delete: `${docPathPrefix}/accountAuth/${session.authProofId}`,
    },
  ];
  if (session.sessionId && HEX64_PATTERN.test(session.sessionId)) {
    writes.push({
      delete: `${docPathPrefix}/accountSessions/${session.sessionId}`,
    });
  }

  const commitRes = await firestoreCommit(writes);

  if (!commitRes.ok) {
    const errText = await commitRes.text().catch(() => '');
    console.error('Firestore account deletion failed:', commitRes.status, errText);
    return {
      ok: false,
      status: 500,
      error: 'Could not delete your Firestore account right now. Please try again.',
    };
  }

  return { ok: true };
}

export async function resolveFirestoreSessionFromCredentials(params: {
  token?: string | null;
  sessionId?: string | null;
}): Promise<{
  session: VerifiedFirestoreAccountSession | null;
  profile?: FirestoreAccountProfileData | null;
  retryableError: boolean;
}> {
  const verifiedTokenSession = verifyFirestoreSessionToken(params.token);
  if (verifiedTokenSession) {
    return { session: verifiedTokenSession, retryableError: false };
  }

  const sid =
    extractSessionIdFromToken(params.sessionId) ??
    extractSessionIdFromToken(params.token);
  if (!sid) {
    return { session: null, retryableError: false };
  }

  try {
    const sessionDoc = await firestoreGetDoc('accountSessions', sid);
    if (!sessionDoc.exists) {
      return { session: null, retryableError: false };
    }

    const uid = readStringField(sessionDoc.fields, 'uid');
    const usernameLower = readStringField(sessionDoc.fields, 'usernameLower');
    const profileKey = readStringField(sessionDoc.fields, 'profileKey');
    const authProofId = readStringField(sessionDoc.fields, 'authProofId');
    const expiresAtMs = readIntField(sessionDoc.fields, 'expiresAtMs', 0);

    if (
      !UID_PATTERN.test(uid) ||
      !HANDLE_PATTERN.test(usernameLower) ||
      !HEX64_PATTERN.test(profileKey) ||
      !HEX64_PATTERN.test(authProofId) ||
      expiresAtMs <= Date.now()
    ) {
      return { session: null, retryableError: false };
    }

    const profileDoc = await firestoreGetDoc('accountProfiles', profileKey);
    if (!profileDoc.exists) {
      return { session: null, retryableError: false };
    }

    const profile = decodeProfileDoc(profileDoc.fields, uid, usernameLower);
    return {
      session: {
        uid,
        username: profile.username,
        usernameLower,
        profileKey,
        authProofId,
        sessionId: sid,
        exp: Date.now() + SESSION_TTL_MS,
      },
      profile,
      retryableError: false,
    };
  } catch (err) {
    console.warn('Firestore persistent session resolution failed transiently:', err);
    return { session: null, retryableError: true };
  }
}

export async function touchFirestorePersistentSession(sessionId: string): Promise<void> {
  if (!HEX64_PATTERN.test(sessionId)) return;
  try {
    const { docPathPrefix } = getFirestoreBaseUrl();
    const nextExp = Date.now() + SESSION_TTL_MS;
    await firestoreCommit([
      {
        update: {
          name: `${docPathPrefix}/accountSessions/${sessionId}`,
          fields: {
            expiresAtMs: { integerValue: String(nextExp) },
          },
        },
        updateMask: {
          fieldPaths: ['expiresAtMs'],
        },
        currentDocument: { exists: true },
        updateTransforms: [
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ]);
  } catch {
    // Non-blocking sliding refresh
  }
}

export async function revokeFirestorePersistentSession(sessionId: string): Promise<void> {
  if (!HEX64_PATTERN.test(sessionId)) return;
  try {
    const { docPathPrefix } = getFirestoreBaseUrl();
    await firestoreCommit([
      {
        delete: `${docPathPrefix}/accountSessions/${sessionId}`,
      },
    ]);
  } catch {
    // Best-effort revocation
  }
}

export interface DiscoveredAccountHandleRecord {
  uid: string;
  username: string;
  usernameLower: string;
  avatarId: string;
  createdAtMs: number;
}

export interface DiscoveredRegisteredRankRecord {
  uid: string;
  username: string;
  avatarId: string;
  rankPoints: number;
  peakRankPoints: number;
  wins: number;
  matchesPlayed: number;
  completedLevelsCount: number;
  updatedAtMs: number;
}

export async function listAllAccountHandlesFromFirestore(
  maxPages = 20,
): Promise<DiscoveredAccountHandleRecord[]> {
  const { documentsRoot, apiKey } = getFirestoreBaseUrl();
  const out: DiscoveredAccountHandleRecord[] = [];
  let pageToken = '';

  for (let page = 0; page < maxPages; page++) {
    const qs = new URLSearchParams({
      pageSize: '100',
      key: apiKey,
    });
    if (pageToken) {
      qs.set('pageToken', pageToken);
    }
    const res = await fetch(`${documentsRoot}/accountHandles?${qs.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`accountHandles list failed (${res.status}): ${errText.slice(0, 180)}`);
    }
    const data = (await res.json()) as FirestoreListResponse;
    for (const docItem of data.documents ?? []) {
      const fields = docItem.fields;
      const uid = readStringField(fields, 'uid');
      const usernameLower = readStringField(fields, 'usernameLower');
      const username = readStringField(fields, 'username') || usernameLower;
      const avatarId = sanitizeAccountAvatarId(readStringField(fields, 'avatarId'));
      if (!UID_PATTERN.test(uid) || !HANDLE_PATTERN.test(usernameLower)) {
        continue;
      }
      out.push({
        uid,
        username,
        usernameLower,
        avatarId,
        createdAtMs: readTimestampMsField(fields, 'createdAt', Date.now()),
      });
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return out;
}

export async function listAllRegisteredRanksFromFirestore(
  maxPages = 20,
): Promise<DiscoveredRegisteredRankRecord[]> {
  const { documentsRoot, apiKey } = getFirestoreBaseUrl();
  const out: DiscoveredRegisteredRankRecord[] = [];
  let pageToken = '';

  for (let page = 0; page < maxPages; page++) {
    const qs = new URLSearchParams({
      pageSize: '100',
      key: apiKey,
    });
    if (pageToken) {
      qs.set('pageToken', pageToken);
    }
    const res = await fetch(`${documentsRoot}/registeredRanks?${qs.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`registeredRanks list failed (${res.status}): ${errText.slice(0, 180)}`);
    }
    const data = (await res.json()) as FirestoreListResponse;
    for (const docItem of data.documents ?? []) {
      const fields = docItem.fields;
      const uid = readStringField(fields, 'uid');
      if (!uid || uid.length > 128) continue;
      const rankPoints = clampInt(readIntField(fields, 'rankPoints', 1200), 1000, 20000);
      const peakRankPoints = Math.max(
        rankPoints,
        clampInt(readIntField(fields, 'peakRankPoints', rankPoints), 1000, 20000),
      );
      const wins = clampInt(readIntField(fields, 'wins', 0), 0, MAX_STAT_VALUE);
      const matchesPlayed = Math.max(
        wins,
        clampInt(readIntField(fields, 'matchesPlayed', wins), 0, MAX_STAT_VALUE),
      );
      const completedLevelsCount = clampInt(
        readIntField(fields, 'completedLevelsCount', 0),
        0,
        TOTAL_LEVELS,
      );
      out.push({
        uid,
        username: readStringField(fields, 'username') || 'Village Kid',
        avatarId: sanitizeAccountAvatarId(readStringField(fields, 'avatarId')),
        rankPoints,
        peakRankPoints,
        wins,
        matchesPlayed,
        completedLevelsCount,
        updatedAtMs: readTimestampMsField(fields, 'updatedAt', Date.now()),
      });
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return out;
}

export async function fetchGoogleUserProfileWithToken(
  uid: string,
  idToken: string,
): Promise<{
  username: string;
  avatarId: string;
  wins: number;
  matchesPlayed: number;
  completedLevels: number[];
} | null> {
  try {
    const snap = await firestoreGetDoc('users', uid, idToken);
    if (!snap.exists || !snap.fields) return null;
    const completedValues = snap.fields.completedLevels?.arrayValue?.values ?? [];
    const completedLevels: number[] = [];
    for (const entry of completedValues) {
      if (typeof entry.integerValue === 'string') {
        const n = Number.parseInt(entry.integerValue, 10);
        if (Number.isFinite(n) && n >= 1 && n <= TOTAL_LEVELS) {
          completedLevels.push(n);
        }
      }
    }
    const wins = clampInt(readIntField(snap.fields, 'matchesWon', 0), 0, MAX_STAT_VALUE);
    const matchesPlayed = Math.max(
      wins,
      clampInt(readIntField(snap.fields, 'matchesPlayed', wins), 0, MAX_STAT_VALUE),
    );
    return {
      username: readStringField(snap.fields, 'username') || 'Village Kid',
      avatarId: sanitizeAccountAvatarId(readStringField(snap.fields, 'avatarId')),
      wins,
      matchesPlayed,
      completedLevels,
    };
  } catch {
    return null;
  }
}

export async function upsertGoogleRegisteredRankWithToken(
  params: {
    uid: string;
    username: string;
    avatarId: string;
    rankPoints: number;
    peakRankPoints: number;
    wins: number;
    matchesPlayed: number;
    completedLevelsCount: number;
    mode: 'sync' | 'match';
  },
  idToken: string,
): Promise<DiscoveredRegisteredRankRecord | null> {
  try {
    const { docPathPrefix } = getFirestoreBaseUrl();
    const docPath = `${docPathPrefix}/registeredRanks/${params.uid}`;
    const existingSnap = await firestoreGetDoc('registeredRanks', params.uid, idToken);
    const cleanName = params.username.replace(/\s+/g, ' ').trim().slice(0, 20) || 'Village Kid';
    const cleanAvatar = sanitizeAccountAvatarId(params.avatarId);

    if (!existingSnap.exists) {
      const rankPoints = clampInt(params.rankPoints, 1000, 20000);
      const peakRankPoints = Math.max(
        rankPoints,
        clampInt(params.peakRankPoints, 1000, 20000),
      );
      const wins = clampInt(params.wins, 0, MAX_STAT_VALUE);
      const matchesPlayed = Math.max(wins, clampInt(params.matchesPlayed, 0, MAX_STAT_VALUE));
      const completedLevelsCount = clampInt(params.completedLevelsCount, 0, TOTAL_LEVELS);
      const commitRes = await firestoreCommit(
        [
          {
            update: {
              name: docPath,
              fields: {
                uid: { stringValue: params.uid },
                username: { stringValue: cleanName },
                avatarId: { stringValue: cleanAvatar },
                rankPoints: { integerValue: String(rankPoints) },
                peakRankPoints: { integerValue: String(peakRankPoints) },
                wins: { integerValue: String(wins) },
                matchesPlayed: { integerValue: String(matchesPlayed) },
                completedLevelsCount: { integerValue: String(completedLevelsCount) },
              },
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ],
        idToken,
      );
      if (!commitRes.ok) {
        return null;
      }
      return {
        uid: params.uid,
        username: cleanName,
        avatarId: cleanAvatar,
        rankPoints,
        peakRankPoints,
        wins,
        matchesPlayed,
        completedLevelsCount,
        updatedAtMs: Date.now(),
      };
    }

    const prevPoints = clampInt(readIntField(existingSnap.fields, 'rankPoints', 1200), 1000, 20000);
    const prevPeak = Math.max(
      prevPoints,
      clampInt(readIntField(existingSnap.fields, 'peakRankPoints', prevPoints), 1000, 20000),
    );
    const prevWins = clampInt(readIntField(existingSnap.fields, 'wins', 0), 0, MAX_STAT_VALUE);
    const prevPlayed = Math.max(
      prevWins,
      clampInt(readIntField(existingSnap.fields, 'matchesPlayed', prevWins), 0, MAX_STAT_VALUE),
    );
    const prevLevels = clampInt(
      readIntField(existingSnap.fields, 'completedLevelsCount', 0),
      0,
      TOTAL_LEVELS,
    );

    const nextRankPoints =
      params.mode === 'match'
        ? clampInt(params.rankPoints, Math.max(1000, prevPoints - 100), Math.min(20000, prevPoints + 250))
        : prevPoints;
    const nextPeak = Math.max(prevPeak, nextRankPoints);
    const nextWins =
      params.mode === 'match'
        ? clampInt(Math.max(prevWins, params.wins), prevWins, prevWins + 1)
        : prevWins;
    const nextPlayed =
      params.mode === 'match'
        ? prevPlayed + 1
        : prevPlayed;
    const nextLevels =
      params.mode === 'match'
        ? clampInt(Math.max(prevLevels, params.completedLevelsCount), prevLevels, prevLevels + 1)
        : prevLevels;

    const commitRes = await firestoreCommit(
      [
        {
          update: {
            name: docPath,
            fields: {
              uid: { stringValue: params.uid },
              username: { stringValue: cleanName },
              avatarId: { stringValue: cleanAvatar },
              rankPoints: { integerValue: String(nextRankPoints) },
              peakRankPoints: { integerValue: String(nextPeak) },
              wins: { integerValue: String(nextWins) },
              matchesPlayed: { integerValue: String(nextPlayed) },
              completedLevelsCount: { integerValue: String(nextLevels) },
            },
          },
          updateMask: {
            fieldPaths: [
              'username',
              'avatarId',
              'rankPoints',
              'peakRankPoints',
              'wins',
              'matchesPlayed',
              'completedLevelsCount',
            ],
          },
          currentDocument: { exists: true },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
      idToken,
    );
    if (!commitRes.ok) {
      return null;
    }
    return {
      uid: params.uid,
      username: cleanName,
      avatarId: cleanAvatar,
      rankPoints: nextRankPoints,
      peakRankPoints: nextPeak,
      wins: nextWins,
      matchesPlayed: nextPlayed,
      completedLevelsCount: nextLevels,
      updatedAtMs: Date.now(),
    };
  } catch {
    return null;
  }
}

