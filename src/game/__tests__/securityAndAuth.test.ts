import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  checkAuthRateLimit,
  clearPasswordResetOtpsForTests,
  deriveAuthProofId,
  deriveEmailRecoveryProofId,
  deriveRecoveryProofId,
  hashPasswordResetOtp,
  isOtpEmailDeliveryConfigured,
  mintFirestoreSessionToken,
  normalizeAccountUsername,
  requestPasswordResetOtp,
  resetCachedSessionKeyForTests,
  resetFirestoreAccountPassword,
  resolveSessionEncryptionKey,
  sanitizeAccountProfileFields,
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

  it('requires ACCOUNT_SESSION_SECRET (>= 32 chars, non-placeholder) in production and fails fast when missing, short, or placeholder', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ACCOUNT_SESSION_SECRET;
    expect(() => validateSessionKeyConfiguration()).toThrow(
      /ACCOUNT_SESSION_SECRET/i,
    );

    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET = 'too-short-secret';
    expect(() => validateSessionKeyConfiguration()).toThrow(
      /ACCOUNT_SESSION_SECRET/i,
    );

    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET =
      'REPLACE_WITH_64_HEX_CHAR_RANDOM_SECRET';
    expect(() => validateSessionKeyConfiguration()).toThrow(
      /ACCOUNT_SESSION_SECRET/i,
    );

    resetCachedSessionKeyForTests();
    process.env.ACCOUNT_SESSION_SECRET =
      'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
    expect(() => validateSessionKeyConfiguration()).not.toThrow();
    const key = resolveSessionEncryptionKey();
    expect(key.length).toBe(32);
  });

  it('aborts production server startup cleanly with a clear error when ACCOUNT_SESSION_SECRET is missing', () => {
    const serverPath = path.resolve(process.cwd(), 'server.ts');
    const cleanEnv: NodeJS.ProcessEnv = {
      ...process.env,
      NODE_ENV: 'production',
    };
    delete cleanEnv.ACCOUNT_SESSION_SECRET;

    const result = spawnSync(
      process.execPath,
      ['--import', 'tsx', serverPath],
      {
        env: cleanEnv,
        encoding: 'utf8',
        timeout: 15_000,
      },
    );

    expect(result.status).not.toBe(0);
    const combinedOutput = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
    expect(combinedOutput).toMatch(/ACCOUNT_SESSION_SECRET/i);
    expect(combinedOutput).toMatch(/Refusing to start/i);
  });

  it('persists a stable dev session key across simulated restarts when ACCOUNT_SESSION_SECRET is unset', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.ACCOUNT_SESSION_SECRET;

    const firstKey = resolveSessionEncryptionKey();
    expect(firstKey.length).toBe(32);

    // Simulate server restart by clearing the in-memory cache
    resetCachedSessionKeyForTests();
    const secondKey = resolveSessionEncryptionKey();
    expect(secondKey.equals(firstKey)).toBe(true);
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
});
