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

export interface BuildRoomInviteUrlOptions {
  /** When no roomCode is provided, append ?screen=online so invitees land directly in Multiplayer */
  openMultiplayerWhenNoRoom?: boolean;
}

export function buildRoomInviteUrl(
  roomCode?: string | null,
  customBaseUrl?: string,
  options?: BuildRoomInviteUrlOptions,
): string {
  const cleanCode = normalizeInviteRoomCode(roomCode);
  const baseUrl = getShareableAppBaseUrl(customBaseUrl);
  const openMultiplayer = Boolean(options?.openMultiplayerWhenNoRoom);

  if (!baseUrl) {
    if (cleanCode) return `?room=${cleanCode}`;
    return openMultiplayer ? '?screen=online' : '';
  }

  try {
    const parsed = new URL(baseUrl);
    if (cleanCode) {
      parsed.searchParams.set('room', cleanCode);
      parsed.searchParams.delete('screen');
    } else {
      parsed.searchParams.delete('room');
      if (openMultiplayer) {
        parsed.searchParams.set('screen', 'online');
      }
    }
    return parsed.toString();
  } catch {
    if (cleanCode) return `${baseUrl}?room=${cleanCode}`;
    return openMultiplayer ? `${baseUrl}?screen=online` : baseUrl;
  }
}

export interface ParsedInviteLinkTarget {
  openMultiplayer: boolean;
  roomCode: string | null;
}

/**
 * Parses room or multiplayer invite parameters from either the URL query string
 * (`?room=CODE`, `?join=CODE`, `?screen=online`, `?mode=online`, `?invite=1`)
 * or URL hash (`#room=CODE`, `#online`, `#multiplayer`).
 */
export function parseInviteLinkTarget(
  rawHref?: string,
): ParsedInviteLinkTarget {
  const href =
    rawHref ?? (typeof window !== 'undefined' ? window.location.href : '');
  if (!href) {
    return { openMultiplayer: false, roomCode: null };
  }

  try {
    const parsed = new URL(href, 'http://localhost');
    const searchParams = parsed.searchParams;
    const rawHash = parsed.hash.replace(/^#\/?/, '').replace(/^\?/, '');
    const hashParams = new URLSearchParams(rawHash);

    const rawRoom =
      searchParams.get('room') ??
      searchParams.get('join') ??
      searchParams.get('code') ??
      hashParams.get('room') ??
      hashParams.get('join') ??
      hashParams.get('code');

    const cleanedCode = normalizeInviteRoomCode(rawRoom);
    if (cleanedCode.length >= 4) {
      return { openMultiplayer: true, roomCode: cleanedCode };
    }

    const screenParam = (
      searchParams.get('screen') ??
      searchParams.get('mode') ??
      hashParams.get('screen') ??
      hashParams.get('mode') ??
      ''
    )
      .trim()
      .toLowerCase();
    const inviteParam = (
      searchParams.get('invite') ??
      hashParams.get('invite') ??
      ''
    )
      .trim()
      .toLowerCase();
    const hashLower = rawHash.trim().toLowerCase();

    if (
      screenParam === 'online' ||
      screenParam === 'multiplayer' ||
      inviteParam === '1' ||
      inviteParam === 'true' ||
      hashLower === 'online' ||
      hashLower === 'multiplayer'
    ) {
      return { openMultiplayer: true, roomCode: null };
    }
  } catch {
    // Ignore malformed URLs
  }

  return { openMultiplayer: false, roomCode: null };
}
