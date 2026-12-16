import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  Share2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendRecord } from '../game/friendsService';
import {
  buildRoomInviteUrl,
  getShareableAppBaseUrl,
  isAiStudioSharedPreviewHost,
  isPrivateAiStudioDevHost,
} from '../game/inviteUrl';
import {
  buildWhatsAppInviteMessage,
  WhatsAppRoomInvitePanel,
} from './WhatsAppInviteButton';

export interface RoomInviteCodePanelProps {
  /** Active multiplayer room code, or null when currently in a solo match */
  roomCode: string | null;
  roomPhase?: 'lobby' | 'playing' | 'ended';
  levelId: number;
  mapName: string;
  playerCount?: number;
  maxPlayers?: number;
  hostName: string;
  isHost?: boolean;
  isLocked?: boolean;
  hasPasscode?: boolean;
  roomPin?: string;
  countdownSeconds?: number;
  roomError?: string | null;
  busyAction?: 'create' | 'join' | null;
  /** Optional Firestore friends for 1-tap direct invites */
  friends?: FriendRecord[];
  invitedFriendMap?: Record<string, boolean>;
  onInviteFriend?: (friend: FriendRecord) => void;
  onToggleLock?: () => void;
  /** Solo-mode actions: generate a live room code on the current map, or join a friend's code */
  onCreateRoomForCurrentMap?: (pin?: string) => void;
  onJoinRoomByCode?: (code: string, pin?: string) => void;
  onClose: () => void;
}

async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for restricted iframe environments
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const RoomInviteCodeModal: React.FC<RoomInviteCodePanelProps> = ({
  roomCode,
  roomPhase = 'lobby',
  levelId,
  mapName,
  playerCount = 1,
  maxPlayers = 10,
  hostName,
  isHost = false,
  isLocked = false,
  hasPasscode = false,
  roomPin,
  countdownSeconds = 0,
  roomError,
  busyAction = null,
  friends = [],
  invitedFriendMap = {},
  onInviteFriend,
  onToggleLock,
  onCreateRoomForCurrentMap,
  onJoinRoomByCode,
  onClose,
}) => {
  const [copiedState, setCopiedState] = useState<'code' | 'link' | 'share' | null>(null);
  const [soloCreatePin, setSoloCreatePin] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinPin, setJoinPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const flashCopied = (kind: 'code' | 'link' | 'share') => {
    setCopiedState(kind);
    window.setTimeout(() => {
      setCopiedState((prev) => (prev === kind ? null : prev));
    }, 1800);
  };

  const onPrivateDevHost = isPrivateAiStudioDevHost();
  const onSharedPreviewHost = isAiStudioSharedPreviewHost();
  const sharedAppUrl = getShareableAppBaseUrl();

  const buildJoinLink = (code: string): string => buildRoomInviteUrl(code);

  const handleCopyCode = () => {
    if (!roomCode) return;
    void copyTextSafe(roomCode).then((ok) => {
      if (ok) flashCopied('code');
    });
  };

  const handleCopyLink = () => {
    if (!roomCode) return;
    void copyTextSafe(buildJoinLink(roomCode)).then((ok) => {
      if (ok) flashCopied('link');
    });
  };

  const handleNativeOrCopyShare = () => {
    if (!roomCode) return;
    const message = buildWhatsAppInviteMessage({
      roomCode,
      hostName,
      mapName,
      hasPasscode,
      playerCount,
      maxPlayers,
    });
    const url = buildJoinLink(roomCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      void navigator
        .share({
          title: `Join Room ${roomCode} — Gully Chhupan Chhupai 1995`,
          text: message,
          url,
        })
        .catch(() => {
          void copyTextSafe(message).then((ok) => {
            if (ok) flashCopied('share');
          });
        });
      return;
    }
    void copyTextSafe(message).then((ok) => {
      if (ok) flashCopied('share');
    });
  };

  const handleCreateSoloCode = () => {
    setLocalError(null);
    const cleanedPin = soloCreatePin.trim();
    if (cleanedPin.length > 0 && cleanedPin.length < 4) {
      setLocalError('Optional PIN must be 4 to 12 characters.');
      return;
    }
    onCreateRoomForCurrentMap?.(cleanedPin || undefined);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 4) {
      setLocalError('Enter a valid 6-character room code.');
      return;
    }
    onJoinRoomByCode?.(cleaned, joinPin.trim() || undefined);
  };

  const activeError = localError || roomError;
  const phaseLabel =
    roomPhase === 'playing'
      ? countdownSeconds > 0
        ? 'Live Game (Hiding)'
        : 'Live Game'
      : roomPhase === 'ended'
        ? 'Between Rounds'
        : 'Waiting Room';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Invite friend via code"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#1e140e]/96 p-4 sm:p-5 text-left shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-amber-100/12 pb-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-amber-50 leading-tight">
              Invite Friend via Code
            </h2>
            <p className="mt-0.5 text-xs text-amber-100/70">
              <span>Level {levelId}</span>
              <span aria-hidden="true"> · </span>
              <span>{mapName}</span>
              {roomCode && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">
                    {playerCount}/{maxPlayers} Players
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite dialog"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-amber-100/15 bg-[#140d09] text-amber-100/80 hover:bg-[#2a1c14] hover:text-amber-50 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {activeError && (
          <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-950/75 px-3 py-2 text-xs font-medium text-rose-100">
            {activeError}
          </div>
        )}

        {onPrivateDevHost && sharedAppUrl && (
          <div className="mt-3 rounded-xl border border-amber-300/35 bg-amber-950/45 p-3 space-y-2">
            <p className="text-xs font-semibold text-amber-100 leading-snug">
              Private preview link detected
            </p>
            <p className="text-xs text-amber-100/75 leading-relaxed">
              Friends get a Google 403 error on this developer preview, and rooms hosted here are separate from the Shared App. Open the Shared App to host so friends can join your code.
            </p>
            <a
              href={sharedAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-4 py-2 text-xs font-bold text-[#1d140e] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-200"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Open Shared App</span>
            </a>
          </div>
        )}

        {roomCode ? (
          <div className="mt-4 space-y-4">
            {/* Code Display */}
            <div className="rounded-xl border border-amber-300/30 bg-[#130c08] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs text-amber-200/80">
                <span>
                  {phaseLabel}
                  {hasPasscode ? ' · PIN Protected' : ''}
                  {isLocked ? ' · Locked' : ''}
                </span>
                {isHost && onToggleLock && (
                  <button
                    type="button"
                    onClick={onToggleLock}
                    className={`inline-flex items-center gap-1 min-h-[30px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      isLocked
                        ? 'border-rose-400/45 bg-rose-950/60 text-rose-100 hover:bg-rose-900/60'
                        : 'border-amber-100/15 bg-[#231811] text-amber-100 hover:bg-[#312118]'
                    }`}
                  >
                    {isLocked ? (
                      <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{isLocked ? 'Unlock' : 'Lock'}</span>
                  </button>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-3">
                <div className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.22em] text-amber-300 tabular-nums select-all">
                  {roomCode}
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-4 py-2 text-xs font-bold text-[#1d140e] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  {copiedState === 'code' ? (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{copiedState === 'code' ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>

              {isLocked && (
                <p className="mt-2 text-xs text-rose-200/90">
                  Room is locked — unlock it above so your friend can join with this code.
                </p>
              )}

              <p className="mt-2 text-xs text-amber-100/70 leading-relaxed">
                {roomPhase === 'playing'
                  ? countdownSeconds > 0
                    ? 'Share this code now — friends who enter it during countdown spawn straight into the match as Hiders.'
                    : 'Share this code now — friends who enter it join this live game right away as Spectators and play next round.'
                  : 'Friends can enter this 6-character code in Online Mode → Join Room, or tap your invite link.'}
              </p>
            </div>

            {/* Secondary Share Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-amber-100/20 bg-[#271b13] hover:bg-[#342419] px-3 py-2 text-xs font-semibold text-amber-50 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {copiedState === 'link' ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedState === 'link' ? 'Link Copied' : 'Copy Invite Link'}</span>
              </button>

              <button
                type="button"
                onClick={handleNativeOrCopyShare}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-amber-100/20 bg-[#271b13] hover:bg-[#342419] px-3 py-2 text-xs font-semibold text-amber-50 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {copiedState === 'share' ? (
                  <Check className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedState === 'share' ? 'Invite Copied' : 'Share Invite'}</span>
              </button>
            </div>

            {/* WhatsApp Direct Share */}
            <WhatsAppRoomInvitePanel
              roomCode={roomCode}
              hostName={hostName}
              mapName={mapName}
              hasPasscode={hasPasscode}
              roomPin={isHost ? roomPin : undefined}
              playerCount={playerCount}
              maxPlayers={maxPlayers}
            />

            {onSharedPreviewHost && (
              <p className="text-[11px] text-amber-100/65 leading-relaxed">
                If your friend sees a Google 403 page, enable link access via AI Studio&apos;s Share button (or deploy publicly) so their account can open the link.
              </p>
            )}

            {/* Direct In-App Friend List Invites */}
            {friends.length > 0 && onInviteFriend && (
              <div className="border-t border-amber-100/12 pt-3">
                <div className="text-xs font-semibold text-amber-200 mb-2">
                  Send Code to Friends
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-[112px] overflow-y-auto">
                  {friends.map((friend) => {
                    const sent = Boolean(invitedFriendMap[friend.uid]);
                    return (
                      <button
                        key={friend.uid}
                        type="button"
                        onClick={() => onInviteFriend(friend)}
                        className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          sent
                            ? 'border-emerald-400/45 bg-emerald-950/60 text-emerald-200'
                            : 'border-amber-100/20 bg-[#241810] hover:bg-[#322217] text-amber-50'
                        }`}
                      >
                        {sent ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        )}
                        <span className="max-w-[120px] truncate">{friend.username}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Solo game mode: let player instantly create a room code on this map OR join a friend's code */
          <div className="mt-4 space-y-4">
            <div className="space-y-2.5">
              <div>
                <h3 className="text-sm font-bold text-amber-50">
                  Create Room Code for This Map
                </h3>
                <p className="mt-0.5 text-xs text-amber-100/70 leading-relaxed">
                  You&apos;re in Solo mode. Generate a 6-character code on Level {levelId} ({mapName}) so friends can join your room.
                </p>
              </div>

              <input
                type="password"
                inputMode="text"
                value={soloCreatePin}
                onChange={(e) =>
                  setSoloCreatePin(
                    e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12),
                  )
                }
                placeholder="Optional Room PIN (4–12 chars)"
                maxLength={12}
                autoComplete="off"
                aria-label="Optional private room PIN"
                className="w-full min-h-[40px] rounded-xl border border-amber-100/18 bg-[#120b08] px-3 py-2 text-xs text-amber-50 placeholder:text-amber-100/40 focus:border-amber-300 focus:outline-none select-text"
              />

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleCreateSoloCode}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] disabled:opacity-70 active:scale-[0.98] px-4 py-2 text-sm font-bold text-white transition-colors whitespace-nowrap cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {busyAction === 'create' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{busyAction === 'create' ? 'Creating Room...' : 'Generate Room Code'}</span>
              </button>
            </div>

            {onJoinRoomByCode && (
              <form
                onSubmit={handleJoinSubmit}
                className="border-t border-amber-100/12 pt-4 space-y-2.5"
              >
                <div>
                  <label
                    htmlFor="ingame-join-code-input"
                    className="block text-sm font-bold text-amber-50"
                  >
                    Or Join a Friend&apos;s Room Code
                  </label>
                  <p className="mt-0.5 text-xs text-amber-100/70">
                    Enter your friend&apos;s 6-character code to jump into their room or live game.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="ingame-join-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, '')
                          .slice(0, 6),
                      );
                      if (localError) setLocalError(null);
                    }}
                    placeholder="e.g. K7M9P2"
                    maxLength={6}
                    autoComplete="off"
                    className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-amber-100/20 bg-[#120b08] px-3 py-2 font-mono text-sm font-bold tracking-[0.2em] uppercase text-amber-50 placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                  />
                  <button
                    type="submit"
                    disabled={busyAction !== null}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-70 active:scale-[0.98] px-4 py-2 text-xs font-bold text-[#1d140e] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-amber-200"
                  >
                    {busyAction === 'join' && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                    )}
                    <span>{busyAction === 'join' ? 'Joining...' : 'Join Game'}</span>
                  </button>
                </div>

                <input
                  type="password"
                  inputMode="text"
                  value={joinPin}
                  onChange={(e) =>
                    setJoinPin(
                      e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12),
                    )
                  }
                  placeholder="Room PIN (if required)"
                  maxLength={12}
                  autoComplete="off"
                  aria-label="Room PIN if required"
                  className="w-full min-h-[36px] rounded-xl border border-amber-100/15 bg-[#120b08] px-3 py-1.5 text-xs text-amber-50 placeholder:text-amber-100/40 focus:border-amber-300 focus:outline-none select-text"
                />
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
