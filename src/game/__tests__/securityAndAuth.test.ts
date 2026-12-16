import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ACCOUNT_SESSION_COOKIE_NAME,
  buildAccountSessionCookieHeader,
  buildClearAccountSessionCookieHeader,
  buildClearPersistentSessionIdCookieHeader,
  buildPersistentSessionIdCookieHeader,
  checkAuthRateLimit,
  clearPasswordResetOtpsForTests,
  deriveAuthProofId,
  deriveEmailRecoveryProofId,
  deriveRecoveryProofId,
  extractSessionIdFromToken,
  hashPasswordResetOtp,
  isOtpEmailDeliveryConfigured,
  isTrustedCookieMutationRequest,
  mintFirestoreSessionToken,
  normalizeAccountUsername,
  parseCookieHeaderValue,
  PERSISTENT_SESSION_COOKIE_NAME,
  requestPasswordResetOtp,
  resetCachedSessionKeyForTests,
  resetFirestoreAccountPassword,
  resolveSessionEncryptionKey,
  sanitizeAccountProfileFields,
  SESSION_ID_TOKEN_PREFIX,
  SESSION_TTL_SECONDS,
  validateAccountPassword,
  validateAccountRecoveryEmail,
  validateAccountRecoverySecret,
  validateOtpCode,
  validateSessionKeyConfiguration,
  verifyFirestoreSessionToken,
  verifyOtpAndResetFirestorePassword,
} from '../../server/firestoreAccountService';
import { verifiedLeaderboardStore } from '../../server/leaderboardStore';
import {
  isPlayerCurrentlyOnline,
  normalizeRoomCode,
  ONLINE_HEARTBEAT_TTL_MS,
} from '../friendsService';
import {
  createDefaultPrivacySettings,
  sanitizePrivacySettings,
} from '../privacyService';
import {
  buildRoomInviteUrl,
  isAiStudioSharedPreviewHost,
  isPrivateAiStudioDevHost,
  parseInviteLinkTarget,
  toShareableAppUrl,
} from '../inviteUrl';
import {
  isSafeProfilePhotoSrc,
  validateProfilePhotoFile,
} from '../profilePhotoService';
import { buildWhatsAppInviteMessage } from '../../components/WhatsAppInviteButton';

describe('Session Key Management & Auth Token Security', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    resetCachedSessionKeyForTests();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetCachedSessionKeyForTests();
  });

  it('uses ACCOUNT_SESSION_SECRET when strong and falls back to a random 32-byte in-memory key when missing, short, or placeholder', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ACCOUNT_SESSION_SECRET;
    expect(() => validateSessionKeyConfiguration()).not.toThrow();
    const fallbackA = resolveSessionEncryptionKey();
    expect(fallbackA.length).toBe(32);

    // Resetting cache generates a fresh random in-memory key (never hardcoded or written to disk)
    resetCachedSessionKeyForTests();
    const fallbackB = resolveSessionEncryptionKey();
    expect(fallbackB.length).toBe(32);
    expect(fallbackB.equals(fallbackA)).toBe(false);

    // Short or placeholder secrets are ignored in favor of a fresh random 32-byte key
    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET = 'too-short-secret';
    const shortFallback = resolveSessionEncryptionKey();
    expect(shortFallback.length).toBe(32);
    const shortHash = crypto.createHash('sha256').update('too-short-secret', 'utf8').digest();
    expect(shortFallback.equals(shortHash)).toBe(false);

    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET =
      'REPLACE_WITH_64_HEX_CHAR_RANDOM_SECRET';
    const placeholderFallback = resolveSessionEncryptionKey();
    expect(placeholderFallback.length).toBe(32);
    const placeholderHash = crypto
      .createHash('sha256')
      .update('REPLACE_WITH_64_HEX_CHAR_RANDOM_SECRET', 'utf8')
      .digest();
    expect(placeholderFallback.equals(placeholderHash)).toBe(false);

    // Valid strong secret (>= 32 chars, non-placeholder) is derived deterministically
    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET =
      'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
    expect(() => validateSessionKeyConfiguration()).not.toThrow();
    const key1 = resolveSessionEncryptionKey();
    resetCachedSessionKeyForTests();
    const key2 = resolveSessionEncryptionKey();
    expect(key1.length).toBe(32);
    expect(key1.equals(key2)).toBe(true);
  });

  it('starts cleanly in production mode even when ACCOUNT_SESSION_SECRET is unset', () => {
    const serverPath = path.resolve(process.cwd(), 'server.ts');
    const cleanEnv: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '3987',
    };
    delete cleanEnv.ACCOUNT_SESSION_SECRET;

    const result = spawnSync(
      process.execPath,
      [serverPath],
      {
        env: cleanEnv,
        encoding: 'utf8',
        timeout: 2_500,
      },
    );

    const combinedOutput = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    expect(combinedOutput).toMatch(/server listening on/i);
    expect(combinedOutput).not.toMatch(/Failed to start server/i);
  });

  it('mints and verifies AES-256-GCM session tokens, stays compatible with existing fsa1 tokens, and rejects tampered tokens', () => {
    const sharedSecret =
      'e9f4a21c7b8d3056a1c2e3f405162738495a6b7c8d9e0f1a2b3c4d5e6f708192';
    process.env.NODE_ENV = 'production';
    process.env.ACCOUNT_SESSION_SECRET = sharedSecret;
    resetCachedSessionKeyForTests();

    const validUid = 'fs_0123456789abcdef01234567';
    const validHex64 = 'a'.repeat(64);
    const validProof64 = 'b'.repeat(64);

    // Verify wire-format compatibility with previously issued fsa1.<base64url(iv|tag|ciphertext)> tokens
    const legacyKey = crypto.createHash('sha256').update(sharedSecret, 'utf8').digest();
    const legacyIv = crypto.randomBytes(12);
    const legacyCipher = crypto.createCipheriv('aes-256-gcm', legacyKey, legacyIv);
    const legacyPayload = JSON.stringify({
      uid: validUid,
      username: 'Raju1995',
      usernameLower: 'raju1995',
      profileKey: validHex64,
      authProofId: validProof64,
      exp: Date.now() + 60_000,
    });
    const legacyEncrypted = Buffer.concat([
      legacyCipher.update(Buffer.from(legacyPayload, 'utf8')),
      legacyCipher.final(),
    ]);
    const legacyTag = legacyCipher.getAuthTag();
    const legacyToken = `fsa1.${Buffer.concat([legacyIv, legacyTag, legacyEncrypted]).toString('base64url')}`;

    const verifiedLegacy = verifyFirestoreSessionToken(legacyToken);
    expect(verifiedLegacy).not.toBeNull();
    expect(verifiedLegacy?.uid).toBe(validUid);
    expect(verifiedLegacy?.profileKey).toBe(validHex64);

    // Verify newly minted tokens round-trip cleanly
    const token = mintFirestoreSessionToken({
      uid: validUid,
      username: 'Raju1995',
      usernameLower: 'raju1995',
      profileKey: validHex64,
      authProofId: validProof64,
    });

    const verified = verifyFirestoreSessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.uid).toBe(validUid);
    expect(verified?.usernameLower).toBe('raju1995');

    // Flip a character in the ciphertext/tag — AES-GCM auth tag must reject it
    const tampered = `${token.slice(0, -2)}${token.endsWith('AA') ? 'BB' : 'AA'}`;
    expect(verifyFirestoreSessionToken(tampered)).toBeNull();
    expect(verifyFirestoreSessionToken('invalid-prefix-token')).toBeNull();
    expect(verifyFirestoreSessionToken(null)).toBeNull();

    // Persistent HttpOnly cookie headers & CSRF validation for cross-restart login
    expect(SESSION_TTL_SECONDS).toBe(365 * 24 * 60 * 60);
    expect(verified!.exp - Date.now()).toBeGreaterThan(360 * 24 * 60 * 60 * 1000);

    const secureCookie = buildAccountSessionCookieHeader(token, true);
    expect(secureCookie).toContain(`${ACCOUNT_SESSION_COOKIE_NAME}=`);
    expect(secureCookie).toContain(`Max-Age=${SESSION_TTL_SECONDS}`);
    expect(secureCookie).toContain('HttpOnly');
    expect(secureCookie).toContain('Secure');
    expect(secureCookie).toContain('SameSite=None');
    expect(secureCookie).toContain('Partitioned');

    const localHttpCookie = buildAccountSessionCookieHeader(token, false);
    expect(localHttpCookie).toContain('HttpOnly');
    expect(localHttpCookie).toContain('SameSite=Lax');
    expect(localHttpCookie).not.toContain('Secure');

    const clearedCookie = buildClearAccountSessionCookieHeader(true);
    expect(clearedCookie).toContain('Max-Age=0');
    expect(clearedCookie).toContain('HttpOnly');

    const extracted = parseCookieHeaderValue(
      `theme=dark; ${ACCOUNT_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; other=1`,
      ACCOUNT_SESSION_COOKIE_NAME,
    );
    expect(extracted).toBe(token);
    expect(parseCookieHeaderValue('theme=dark', ACCOUNT_SESSION_COOKIE_NAME)).toBeNull();

    expect(
      isTrustedCookieMutationRequest({
        origin: 'https://gully.example.com',
        host: 'gully.example.com',
      }),
    ).toBe(true);
    expect(
      isTrustedCookieMutationRequest({
        origin: 'https://gully.example.com',
        forwardedHost: 'gully.example.com, proxy.internal',
        host: '127.0.0.1:3000',
      }),
    ).toBe(true);
    expect(
      isTrustedCookieMutationRequest({
        requestedWith: 'XMLHttpRequest',
      }),
    ).toBe(true);
    expect(
      isTrustedCookieMutationRequest({
        origin: 'https://evil.example.net',
        host: 'gully.example.com',
      }),
    ).toBe(false);
    expect(isTrustedCookieMutationRequest({})).toBe(false);
  });

  it('validates usernames, passwords, profile clamping across 30 levels, and auth rate limits', () => {
    expect(normalizeAccountUsername('  Raju_95  ')).toEqual({
      username: 'Raju_95',
      usernameLower: 'raju_95',
    });
    expect(normalizeAccountUsername('ab')).toBeNull();
    expect(normalizeAccountUsername('bad<script>')).toBeNull();

    expect(validateAccountPassword('12345')).toBeNull();
    expect(validateAccountPassword('village1995')).toBe('village1995');

    const sanitized = sanitizeAccountProfileFields(
      'fs_0123456789abcdef01234567',
      'raju_95',
      {
        matchesPlayed: 10,
        matchesWon: 99, // Must be clamped to matchesPlayed
        unlockedLevel: 999, // Must be clamped to 30
        completedLevels: [1, 2, 30, 31, -1],
        levelStars: { '1': 3, '2': 5, '30': 2, '99': 3 },
      },
      'Raju_95',
    );
    expect(sanitized.matchesWon).toBe(10);
    expect(sanitized.unlockedLevel).toBe(30);
    expect(sanitized.completedLevels).toEqual([1, 2, 30]);
    expect(sanitized.levelStars['1']).toBe(3);
    expect(sanitized.levelStars['2']).toBeUndefined();
    expect(sanitized.levelStars['30']).toBe(2);
    expect(sanitized.levelStars['99']).toBeUndefined();

    // Auth rate limiter allows normal bursts and blocks abusive floods
    const ip = `test-ip-${Date.now()}`;
    let allowedCount = 0;
    let blocked = false;
    for (let i = 0; i < 10; i++) {
      if (checkAuthRateLimit(ip, 5, 60_000)) {
        allowedCount += 1;
      } else {
        blocked = true;
        break;
      }
    }
    expect(allowedCount).toBe(5);
    expect(blocked).toBe(true);
  });

  it('validates recovery secrets, enforces PBKDF2 domain separation between password and recovery proofs, and rejects invalid reset payloads cleanly', async () => {
    expect(validateAccountRecoverySecret('abc')).toBeNull();
    expect(validateAccountRecoverySecret('   ')).toBeNull();
    expect(validateAccountRecoverySecret('  Mango   1995  ')).toBe('mango 1995');

    const authProof = deriveAuthProofId('raju_95', 'mango1995');
    const recoveryProof = deriveRecoveryProofId('raju_95', 'mango1995');
    expect(authProof).toMatch(/^[a-f0-9]{64}$/);
    expect(recoveryProof).toMatch(/^[a-f0-9]{64}$/);
    // Recovery secret proof must never collide with login password proof
    expect(recoveryProof).not.toBe(authProof);

    // Different users with same recovery secret must also produce distinct proofs
    const otherUserRecoveryProof = deriveRecoveryProofId('meena_95', 'mango1995');
    expect(otherUserRecoveryProof).not.toBe(recoveryProof);

    const shortPassRes = await resetFirestoreAccountPassword({
      username: 'raju_95',
      recoverySecret: 'mango1995',
      newPassword: '123',
    });
    expect(shortPassRes.ok).toBe(false);
    if (!shortPassRes.ok) {
      expect(shortPassRes.status).toBe(400);
    }

    // Invalid username or too-short recovery secret returns generic non-enumerating 401
    const badRecoveryRes = await resetFirestoreAccountPassword({
      username: 'raju_95',
      recoverySecret: 'no',
      newPassword: 'newpassword123',
    });
    expect(badRecoveryRes.ok).toBe(false);
    if (!badRecoveryRes.ok) {
      expect(badRecoveryRes.status).toBe(401);
      expect(badRecoveryRes.error).toMatch(/Invalid username or recovery/i);
    }
  });

  it('validates recovery emails and 6-digit OTPs, domain-separates email recovery proofs, and hashes OTPs with keyed HMAC', async () => {
    clearPasswordResetOtpsForTests();
    expect(validateAccountRecoveryEmail('  Player.One@Example.COM  ')).toBe(
      'player.one@example.com',
    );
    expect(validateAccountRecoveryEmail('not-an-email')).toBeNull();
    expect(validateAccountRecoveryEmail('bad@example.com\r\nBcc:evil@x.com')).toBeNull();

    expect(validateOtpCode(' 123456 ')).toBe('123456');
    expect(validateOtpCode('12345')).toBeNull();
    expect(validateOtpCode('12345a')).toBeNull();

    const emailProof = deriveEmailRecoveryProofId('raju_95', 'player@example.com');
    const authProof = deriveAuthProofId('raju_95', 'player@example.com');
    const otherUserEmailProof = deriveEmailRecoveryProofId(
      'meena_95',
      'player@example.com',
    );
    expect(emailProof).toMatch(/^[a-f0-9]{64}$/);
    expect(emailProof).not.toBe(authProof);
    expect(emailProof).not.toBe(otherUserEmailProof);

    const otpHmacA = hashPasswordResetOtp('raju_95', 'player@example.com', '482910');
    const otpHmacB = hashPasswordResetOtp('raju_95', 'player@example.com', '482911');
    const otpHmacOther = hashPasswordResetOtp('meena_95', 'player@example.com', '482910');
    expect(otpHmacA).toMatch(/^[a-f0-9]{64}$/);
    expect(otpHmacA).not.toBe(otpHmacB);
    expect(otpHmacA).not.toBe(otpHmacOther);

    const shortPassRes = await verifyOtpAndResetFirestorePassword({
      username: 'raju_95',
      recoveryEmail: 'player@example.com',
      otp: '482910',
      newPassword: '123',
    });
    expect(shortPassRes.ok).toBe(false);
    if (!shortPassRes.ok) {
      expect(shortPassRes.status).toBe(400);
    }

    const noChallengeRes = await verifyOtpAndResetFirestorePassword({
      username: 'raju_95',
      recoveryEmail: 'player@example.com',
      otp: '482910',
      newPassword: 'newpassword123',
    });
    expect(noChallengeRes.ok).toBe(false);
    if (!noChallengeRes.ok) {
      expect(noChallengeRes.status).toBe(401);
      expect(noChallengeRes.error).toMatch(/Invalid or expired OTP/i);
    }
  });

  it('fails closed with 503 and never exposes OTPs when no email provider is configured, and rejects loopback SMTP hosts', async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    process.env.NODE_ENV = 'development';

    expect(isOtpEmailDeliveryConfigured()).toBe(false);

    const res = await requestPasswordResetOtp({
      username: 'raju_95',
      recoveryEmail: 'player@example.com',
    });
    expect(res.ok).toBe(false);
    expect('devPreviewOtp' in res).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(503);
      expect(res.error).toMatch(/Email OTP delivery is not configured/i);
    }

    // Loopback/metadata SMTP hosts must be rejected
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_USER = 'sender@example.com';
    process.env.SMTP_PASS = 'app-password-value';
    expect(isOtpEmailDeliveryConfigured()).toBe(false);

    process.env.SMTP_HOST = '169.254.169.254';
    expect(isOtpEmailDeliveryConfigured()).toBe(false);

    // Valid SMTP host is accepted
    process.env.SMTP_HOST = 'smtp.gmail.com';
    expect(isOtpEmailDeliveryConfigured()).toBe(true);

    // Accidental surrounding quotes and spaces in Gmail App Password are normalized cleanly
    process.env.SMTP_HOST = '"smtp.gmail.com"';
    process.env.SMTP_USER = '"my_player@gmail.com"';
    process.env.SMTP_PASS = '"abcd efgh ijkl mnop"';
    expect(isOtpEmailDeliveryConfigured()).toBe(true);

    // Gmail addresses automatically default SMTP_HOST to smtp.gmail.com when omitted
    delete process.env.SMTP_HOST;
    expect(isOtpEmailDeliveryConfigured()).toBe(true);
  });
});

describe('Verified Solo Match Anti-Cheat & Deduplication', () => {
  const uid = `anticheat_uid_${Date.now()}`;

  afterEach(() => {
    verifiedLeaderboardStore.removePlayer(uid);
  });

  it('rejects impossible instant wins, invalid outcomes, and replayed session IDs', () => {
    const started = verifiedLeaderboardStore.startSoloMatchSession({
      uid,
      username: 'Tester',
      avatarId: 'raju',
      levelId: 25,
      playerRole: 'seeker',
    });
    expect('sessionId' in started).toBe(true);
    if (!('sessionId' in started)) return;

    // Submitting a win immediately (0ms elapsed) must be rejected as impossibly fast
    const instantWin = verifiedLeaderboardStore.completeSoloMatchSession({
      sessionId: started.sessionId,
      uid,
      outcome: 'win',
      remainingHiders: 0,
      caughtCount: 3,
      username: 'Tester',
      avatarId: 'raju',
    });
    expect(instantWin.verified).toBe(false);
    expect(instantWin.credited).toBe(false);

    // Replaying the exact same sessionId must be rejected as already submitted
    const replay = verifiedLeaderboardStore.completeSoloMatchSession({
      sessionId: started.sessionId,
      uid,
      outcome: 'loss',
      remainingHiders: 2,
      caughtCount: 0,
      username: 'Tester',
      avatarId: 'raju',
    });
    expect(replay.verified).toBe(false);
    expect(replay.reason).toMatch(/already been submitted/i);
  });

  it('accepts legitimate loss completions and prevents replay of consumed loss sessions', () => {
    const started = verifiedLeaderboardStore.startSoloMatchSession({
      uid,
      username: 'Tester',
      avatarId: 'raju',
      levelId: 12,
      playerRole: 'hider',
    });
    expect('sessionId' in started).toBe(true);
    if (!('sessionId' in started)) return;

    const lossResult = verifiedLeaderboardStore.completeSoloMatchSession({
      sessionId: started.sessionId,
      uid,
      outcome: 'loss',
      remainingHiders: 0,
      caughtCount: 4,
    });
    expect(lossResult.verified).toBe(true);
    expect(lossResult.credited).toBe(false);
    expect(lossResult.levelId).toBe(12);
    expect(lossResult.playerRole).toBe('hider');

    // Second submission of the same session must fail
    const duplicate = verifiedLeaderboardStore.completeSoloMatchSession({
      sessionId: started.sessionId,
      uid,
      outcome: 'loss',
      remainingHiders: 0,
      caughtCount: 4,
    });
    expect(duplicate.verified).toBe(false);
  });

  it('registers signed players and ranks them strictly by competitive rank points', () => {
    const uidA = `points_a_${Date.now()}`;
    const uidB = `points_b_${Date.now()}`;
    const uidC = `points_c_${Date.now()}`;

    try {
      const regA = verifiedLeaderboardStore.ensureSignedPlayer({
        uid: uidA,
        username: 'PlayerAlpha',
        avatarId: 'raju',
      });
      expect(regA.rankPoints).toBe(1200);
      expect(regA.allTimeWins).toBe(0);

      verifiedLeaderboardStore.ensureSignedPlayer({
        uid: uidB,
        username: 'PlayerBravo',
        avatarId: 'meena',
        seededWins: 4,
        seededPlayed: 5,
        seededCompletedLevels: [1, 2],
      });

      verifiedLeaderboardStore.ensureSignedPlayer({
        uid: uidC,
        username: 'PlayerCharlie',
        avatarId: 'bunty',
      });

      // Verified online match outcome awards points to winners and deducts points from losers
      const recorded = verifiedLeaderboardStore.recordVerifiedOnlineMatchOutcome({
        matchId: `online_pts_${Date.now()}`,
        levelId: 3,
        timeRemaining: 75,
        totalHiders: 2,
        remainingHiders: 0,
        participants: [
          {
            uid: uidC,
            username: 'PlayerCharlie',
            avatarId: 'bunty',
            playerRole: 'seeker',
            playerWon: true,
            playerCaught: false,
            caughtCount: 2,
          },
          {
            uid: uidA,
            username: 'PlayerAlpha',
            avatarId: 'raju',
            playerRole: 'hider',
            playerWon: false,
            playerCaught: true,
            caughtCount: 0,
          },
        ],
      });
      expect(recorded).toBe(true);

      // Replaying the exact same online matchId is ignored
      const replayOnline = verifiedLeaderboardStore.recordVerifiedOnlineMatchOutcome({
        matchId: `online_pts_replay_${Date.now()}`,
        levelId: 3,
        timeRemaining: 75,
        totalHiders: 1,
        remainingHiders: 0,
        participants: [],
      });
      expect(replayOnline).toBe(false);

      const snapshot = verifiedLeaderboardStore.getPointsLeaderboardSnapshot(uidC);
      const relevant = snapshot.entries.filter(
        (e) => e.uid === uidA || e.uid === uidB || e.uid === uidC,
      );
      expect(relevant.length).toBe(3);

      // Bravo (seeded 4 wins = 1331 pts) > Charlie (1200 + seeker online win = 1248 pts) > Alpha (1200 - hider loss < 1200)
      expect(relevant[0].uid).toBe(uidB);
      expect(relevant[1].uid).toBe(uidC);
      expect(relevant[2].uid).toBe(uidA);
      expect(relevant[0].rankPoints).toBeGreaterThan(relevant[1].rankPoints);
      expect(relevant[1].rankPoints).toBeGreaterThan(relevant[2].rankPoints);
      expect(relevant[2].rankPoints).toBeLessThan(1200);
      expect(snapshot.currentUser?.uid).toBe(uidC);
      expect(snapshot.currentUser?.rankPoints).toBe(relevant[1].rankPoints);
    } finally {
      verifiedLeaderboardStore.removePlayer(uidA);
      verifiedLeaderboardStore.removePlayer(uidB);
      verifiedLeaderboardStore.removePlayer(uidC);
    }
  });
});

describe('Friends, Room Invites & Privacy Helpers', () => {
  it('normalizes room codes and checks online heartbeat TTL accurately', () => {
    expect(normalizeRoomCode(' ab-12 3c ')).toBe('AB123C');
    expect(normalizeRoomCode('!@#$')).toBe('');

    const now = Date.now();
    expect(isPlayerCurrentlyOnline(true, now - 10_000, now)).toBe(true);
    expect(
      isPlayerCurrentlyOnline(true, now - ONLINE_HEARTBEAT_TTL_MS - 5000, now),
    ).toBe(false);
    expect(isPlayerCurrentlyOnline(false, now - 1000, now)).toBe(false);
  });

  it('sanitizes privacy settings with safe defaults', () => {
    const defaults = createDefaultPrivacySettings();
    expect(defaults.friendRequestPolicy).toBe('everyone');
    expect(defaults.roomInvitePolicy).toBe('friends');
    expect(defaults.appearOffline).toBe(false);
    expect(defaults.hideProfileFromStrangers).toBe(false);

    const sanitized = sanitizePrivacySettings({
      friendRequestPolicy: 'nobody',
      roomInvitePolicy: 'invalid_value' as unknown as 'friends',
      appearOffline: true,
      hideProfileFromStrangers: true,
    });
    expect(sanitized.friendRequestPolicy).toBe('nobody');
    expect(sanitized.roomInvitePolicy).toBe('friends');
    expect(sanitized.appearOffline).toBe(true);
    expect(sanitized.hideProfileFromStrangers).toBe(true);
  });

  it('rewrites private ais-dev preview URLs to shareable ais-pre URLs and preserves custom domains', () => {
    expect(
      isPrivateAiStudioDevHost('ais-dev-abc123-635366119837.asia-southeast1.run.app'),
    ).toBe(true);
    expect(
      isPrivateAiStudioDevHost('ais-pre-abc123-635366119837.asia-southeast1.run.app'),
    ).toBe(false);
    expect(
      isAiStudioSharedPreviewHost('ais-pre-abc123-635366119837.asia-southeast1.run.app'),
    ).toBe(true);

    expect(
      toShareableAppUrl(
        'https://ais-dev-abc123-635366119837.asia-southeast1.run.app/',
      ),
    ).toBe('https://ais-pre-abc123-635366119837.asia-southeast1.run.app/');

    expect(
      buildRoomInviteUrl(
        'k7m-9p2',
        'https://ais-dev-abc123-635366119837.asia-southeast1.run.app/?old=1',
      ),
    ).toBe('https://ais-pre-abc123-635366119837.asia-southeast1.run.app/?room=K7M9P2');

    // Custom deployed domains and localhost remain unchanged
    expect(buildRoomInviteUrl('AB12CD', 'https://gullygame.example.com/')).toBe(
      'https://gullygame.example.com/?room=AB12CD',
    );
    expect(buildRoomInviteUrl('AB12CD', 'http://localhost:3000/')).toBe(
      'http://localhost:3000/?room=AB12CD',
    );

    const waMessage = buildWhatsAppInviteMessage({
      roomCode: 'k7m9p2',
      hostName: 'Raju',
      mapName: 'Banyan Courtyard',
      baseUrl: 'https://ais-dev-abc123-635366119837.asia-southeast1.run.app/',
    });
    expect(waMessage).toContain('Room Code: K7M9P2');
    expect(waMessage).toContain(
      'https://ais-pre-abc123-635366119837.asia-southeast1.run.app/?room=K7M9P2',
    );
    expect(waMessage).not.toContain('ais-dev-');

    // General invite links (without a room code yet) still direct invitees straight to Multiplayer
    const generalWaMessage = buildWhatsAppInviteMessage({
      baseUrl: 'https://gullygame.example.com/',
    });
    expect(generalWaMessage).toContain(
      'https://gullygame.example.com/?screen=online',
    );
  });

  it('parses room and multiplayer invite targets from both query strings and hashes', () => {
    expect(
      parseInviteLinkTarget('https://gullygame.example.com/?room=k7m-9p2'),
    ).toEqual({ openMultiplayer: true, roomCode: 'K7M9P2' });

    expect(
      parseInviteLinkTarget('https://gullygame.example.com/?join=ab12cd'),
    ).toEqual({ openMultiplayer: true, roomCode: 'AB12CD' });

    expect(
      parseInviteLinkTarget('https://gullygame.example.com/#room=xy98zt'),
    ).toEqual({ openMultiplayer: true, roomCode: 'XY98ZT' });

    expect(
      parseInviteLinkTarget('https://gullygame.example.com/?screen=online'),
    ).toEqual({ openMultiplayer: true, roomCode: null });

    expect(
      parseInviteLinkTarget('https://gullygame.example.com/#multiplayer'),
    ).toEqual({ openMultiplayer: true, roomCode: null });

    expect(
      parseInviteLinkTarget('https://gullygame.example.com/'),
    ).toEqual({ openMultiplayer: false, roomCode: null });
  });

  it('validates custom profile picture sources and rejects SVG, HTML, javascript, http, and oversized files', () => {
    expect(
      isSafeProfilePhotoSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    ).toBe(true);
    expect(
      isSafeProfilePhotoSrc('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='),
    ).toBe(true);
    expect(
      isSafeProfilePhotoSrc('data:image/webp;base64,UklGRh4AAABXRUJQ'),
    ).toBe(true);
    expect(
      isSafeProfilePhotoSrc('https://lh3.googleusercontent.com/a/avatar123'),
    ).toBe(true);

    // Block dangerous or disallowed schemes & MIME types
    expect(
      isSafeProfilePhotoSrc('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
    ).toBe(false);
    expect(
      isSafeProfilePhotoSrc('data:text/html;base64,PHNjcmlwdD4='),
    ).toBe(false);
    expect(isSafeProfilePhotoSrc('javascript:alert(1)')).toBe(false);
    expect(isSafeProfilePhotoSrc('http://example.com/avatar.jpg')).toBe(false);
    expect(
      isSafeProfilePhotoSrc(`data:image/jpeg;base64,${'A'.repeat(120_000)}`),
    ).toBe(false);

    // File validation (must be strictly less than 2 MB)
    expect(
      validateProfilePhotoFile({
        type: 'image/jpeg',
        size: 1.5 * 1024 * 1024,
      } as File),
    ).toBeNull();
    expect(
      validateProfilePhotoFile({
        type: 'image/svg+xml',
        size: 1024,
      } as File),
    ).toMatch(/JPG, PNG, or WebP/i);
    expect(
      validateProfilePhotoFile({
        type: 'image/png',
        size: 0,
      } as File),
    ).toMatch(/empty/i);
    expect(
      validateProfilePhotoFile({
        type: 'image/png',
        size: 2 * 1024 * 1024,
      } as File),
    ).toMatch(/less than 2 MB/i);
    expect(
      validateProfilePhotoFile({
        type: 'image/png',
        size: 3 * 1024 * 1024,
      } as File),
    ).toMatch(/less than 2 MB/i);
  });
});

describe('Persistent Capability Sessions & Full Registered Player Ranks', () => {
  it('supports long-lived persistent capability session IDs, tokens, and cookies across restarts', () => {
    expect(SESSION_TTL_SECONDS).toBe(365 * 24 * 60 * 60);
    expect(PERSISTENT_SESSION_COOKIE_NAME).toBe('gully_fsa_sid');

    const sid = 'a1'.repeat(32);
    expect(extractSessionIdFromToken(sid)).toBe(sid);
    expect(extractSessionIdFromToken(`${SESSION_ID_TOKEN_PREFIX}${sid}`)).toBe(sid);
    expect(extractSessionIdFromToken('not-a-valid-session')).toBeNull();
    expect(extractSessionIdFromToken(`${SESSION_ID_TOKEN_PREFIX}short`)).toBeNull();

    const setCookie = buildPersistentSessionIdCookieHeader(sid, true);
    expect(setCookie).toContain(`${PERSISTENT_SESSION_COOKIE_NAME}=${sid}`);
    expect(setCookie).toContain(`Max-Age=${SESSION_TTL_SECONDS}`);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Secure');

    const clearCookie = buildClearPersistentSessionIdCookieHeader(false);
    expect(clearCookie).toContain(`${PERSISTENT_SESSION_COOKIE_NAME}=;`);
    expect(clearCookie).toContain('Max-Age=0');

    const encrypted = mintFirestoreSessionToken({
      uid: 'fs_1234567890abcdef12345678',
      username: 'PersistentKid',
      usernameLower: 'persistentkid',
      profileKey: 'b2'.repeat(32),
      authProofId: 'c3'.repeat(32),
      sessionId: sid,
    });
    const verified = verifyFirestoreSessionToken(encrypted);
    expect(verified?.sessionId).toBe(sid);
  });

  it('upgrades handle-seeded records cleanly when authoritative Firestore stats arrive and returns all >100 registered players', () => {
    const uidPrefix = `test_full_ranks_${Date.now()}_`;
    const createdUids: string[] = [];

    try {
      // Seed 105 registered players (mix of accountHandles and Google registeredRanks)
      const handles: Array<{
        uid: string;
        username: string;
        avatarId: string;
        createdAtMs: number;
      }> = [];
      const registeredRanks: Array<{
        uid: string;
        username: string;
        avatarId: string;
        rankPoints: number;
        peakRankPoints: number;
        wins: number;
        matchesPlayed: number;
        completedLevelsCount: number;
        updatedAtMs: number;
      }> = [];

      const shortSeed = Date.now().toString(36);
      for (let i = 0; i < 60; i++) {
        const uid = `fs_tr_${shortSeed}_${i}`;
        createdUids.push(uid);
        handles.push({
          uid,
          username: `HandlePlayer_${i}`,
          avatarId: 'raju',
          createdAtMs: Date.now() - i * 1000,
        });
      }

      for (let j = 0; j < 45; j++) {
        const uid = `google_${uidPrefix}${j}`;
        createdUids.push(uid);
        registeredRanks.push({
          uid,
          username: `GooglePro_${j}`,
          avatarId: 'priya',
          rankPoints: 1300 + j * 15,
          peakRankPoints: 1350 + j * 15,
          wins: 5 + j,
          matchesPlayed: 8 + j,
          completedLevelsCount: (j % 12) + 1,
          updatedAtMs: Date.now() - j * 500,
        });
      }

      verifiedLeaderboardStore.hydrateFromFirestoreSnapshot({
        handles,
        registeredRanks,
      });

      // Now upgrade the first handle-seeded player with authoritative stats (verifying placeholder doesn't stay stuck at 0)
      const upgradedUid = createdUids[0];
      const upgraded = verifiedLeaderboardStore.ensureSignedPlayer({
        uid: upgradedUid,
        username: 'HandlePlayer_0',
        avatarId: 'golu',
        seededWins: 9,
        seededPlayed: 12,
        seededCompletedLevelsCount: 6,
        seededRankPoints: 1620,
        seededPeakRankPoints: 1680,
      });
      expect(upgraded.rankPoints).toBe(1620);
      expect(upgraded.peakRankPoints).toBe(1680);
      expect(upgraded.allTimeWins).toBe(9);
      expect(upgraded.matchesPlayed).toBe(12);
      expect(upgraded.completedLevelsCountHint).toBe(6);

      const snapshot = verifiedLeaderboardStore.getPointsLeaderboardSnapshot(upgradedUid);
      const matchingTestEntries = snapshot.entries.filter((e) =>
        createdUids.includes(e.uid),
      );
      expect(matchingTestEntries.length).toBe(105);
      expect(snapshot.totalPlayers).toBeGreaterThanOrEqual(105);
      expect(snapshot.entries.length).toBe(snapshot.totalPlayers);
      expect(snapshot.currentUser?.uid).toBe(upgradedUid);
      expect(snapshot.currentUser?.rank).toBeGreaterThanOrEqual(1);
    } finally {
      for (const uid of createdUids) {
        verifiedLeaderboardStore.removePlayer(uid);
      }
    }
  });
});
