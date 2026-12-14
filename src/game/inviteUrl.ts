/**
 * Utilities for generating shareable multiplayer invite URLs.
 *
 * AI Studio previews expose two distinct Run origins:
 * - `ais-dev-*.run.app` (owner-only developer preview — external users hit Google 403)
 * - `ais-pre-*.run.app` (shared preview URL — accessible to friends once shared)
 *
 * Converting `ais-dev-` -> `ais-pre-` prevents invite links from sending friends
 * to an owner-only URL, and lets the UI prompt the host to open the Shared App
 * so both host and invitee connect to the same multiplayer server instance.
 */

const AI_STUDIO_DEV_HOST_RE = /^ais-dev-([a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app)$/i;
const AI_STUDIO_SHARED_HOST_RE = /^ais-pre-([a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app)$/i;

export function isPrivateAiStudioDevHost(hostname?: string): boolean {
  const target =
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  return AI_STUDIO_DEV_HOST_RE.test(target.trim());
}

export function isAiStudioSharedPreviewHost(hostname?: string): boolean {
  const target =
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  return AI_STUDIO_SHARED_HOST_RE.test(target.trim());
}

export function normalizeInviteRoomCode(raw?: string | null): string {
  if (!raw) return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

/**
 * Rewrites private `ais-dev-*.run.app` URLs to their corresponding
 * `ais-pre-*.run.app` shared preview origin. Leaves all other domains untouched.
 */
export function toShareableAppUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const devMatch = parsed.hostname.match(AI_STUDIO_DEV_HOST_RE);
    if (devMatch) {
      parsed.hostname = `ais-pre-${devMatch[1]}`;
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

export function getShareableAppBaseUrl(customBaseUrl?: string): string {
  const rawBase =
    customBaseUrl !== undefined
      ? customBaseUrl
      : typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';

  if (!rawBase) return '';

  try {
    const parsed = new URL(toShareableAppUrl(rawBase));
    parsed.search = '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return rawBase;
  }
}

export function buildRoomInviteUrl(
  roomCode?: string | null,
  customBaseUrl?: string,
): string {
  const cleanCode = normalizeInviteRoomCode(roomCode);
  const baseUrl = getShareableAppBaseUrl(customBaseUrl);

  if (!baseUrl) {
    return cleanCode ? `?room=${cleanCode}` : '';
  }

  try {
    const parsed = new URL(baseUrl);
    if (cleanCode) {
      parsed.searchParams.set('room', cleanCode);
    } else {
      parsed.searchParams.delete('room');
    }
    return parsed.toString();
  } catch {
    return cleanCode ? `${baseUrl}?room=${cleanCode}` : baseUrl;
  }
}
