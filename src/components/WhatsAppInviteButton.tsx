import React, { useState } from 'react';
import { Check, Copy, Phone, X } from 'lucide-react';

export interface WhatsAppInviteOptions {
  roomCode?: string | null;
  hostName?: string | null;
  mapName?: string | null;
  hasPasscode?: boolean;
  roomPin?: string | null;
  playerCount?: number;
  maxPlayers?: number;
  phoneNumber?: string | null;
  baseUrl?: string;
}

/**
 * Strips non-digit characters for WhatsApp's `wa.me/<digits>` direct-chat format.
 */
export function sanitizeWhatsAppPhone(raw?: string | null): string {
  if (!raw) return '';
  return raw.replace(/\D/g, '').slice(0, 15);
}

/**
 * Formats the plain-text WhatsApp invite message including room code, host name,
 * map name, optional PIN guidance, and direct `?room=CODE` join link.
 */
export function buildWhatsAppInviteMessage(options: WhatsAppInviteOptions): string {
  const originAndPath =
    options.baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '');

  const cleanCode = options.roomCode
    ? options.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
    : '';

  const inviteLink = cleanCode
    ? `${originAndPath}?room=${cleanCode}`
    : originAndPath;

  const cleanHost = options.hostName?.trim();
  const cleanPin = options.roomPin?.trim();
  const lines: string[] = [];

  if (cleanCode) {
    lines.push(
      cleanHost
        ? `${cleanHost} invited you to play Gully Chhupan Chhupai 1995!`
        : 'Come play Gully Chhupan Chhupai 1995 with me!',
    );
    lines.push(`Room Code: ${cleanCode}`);
    if (options.mapName) {
      lines.push(`Village Map: ${options.mapName}`);
    }
    if (
      typeof options.playerCount === 'number' &&
      typeof options.maxPlayers === 'number'
    ) {
      lines.push(`Players in Room: ${options.playerCount}/${options.maxPlayers}`);
    }
    if (cleanPin) {
      lines.push(`Room PIN: ${cleanPin}`);
    } else if (options.hasPasscode) {
      lines.push('(Ask me for the Room PIN)');
    }
    if (inviteLink) {
      lines.push(`Tap to join room: ${inviteLink}`);
    }
  } else {
    lines.push('Come play Gully Chhupan Chhupai 1995 with me!');
    if (inviteLink) {
      lines.push(`Play here: ${inviteLink}`);
    }
  }

  return lines.join('\n');
}

/**
 * Builds an encoded WhatsApp share link (`https://wa.me/?text=...` or
 * `https://wa.me/<digits>?text=...` when a phone number is supplied).
 */
export function buildWhatsAppInviteUrl(options: WhatsAppInviteOptions): string {
  const message = buildWhatsAppInviteMessage(options);
  const digits = sanitizeWhatsAppPhone(options.phoneNumber);
  const targetPath = digits.length >= 7 ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${targetPath}?text=${encodeURIComponent(message)}`;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea selection copy for restricted iframes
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

export function WhatsAppLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.3-1.65a11.9 11.9 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.17-3.46-8.42ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.85 9.85 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.91-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.87-9.9 9.87Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

interface WhatsAppInviteButtonProps {
  roomCode?: string | null;
  hostName?: string | null;
  mapName?: string | null;
  hasPasscode?: boolean;
  playerCount?: number;
  maxPlayers?: number;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const WhatsAppInviteButton: React.FC<WhatsAppInviteButtonProps> = ({
  roomCode,
  hostName,
  mapName,
  hasPasscode = false,
  playerCount,
  maxPlayers,
  label,
  compact = false,
  className = '',
}) => {
  const href = buildWhatsAppInviteUrl({
    roomCode,
    hostName,
    mapName,
    hasPasscode,
    playerCount,
    maxPlayers,
  });
  const displayLabel =
    label ?? (roomCode ? 'Invite via WhatsApp' : 'Share Game on WhatsApp');

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={displayLabel}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/35 bg-[#1b9c4b] hover:bg-[#22b358] active:scale-[0.98] font-bold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300 ${
        compact
          ? 'min-h-[34px] sm:min-h-[38px] px-2.5 py-1 text-[11px]'
          : 'w-full min-h-[38px] sm:min-h-[42px] px-3 py-1.5 text-xs sm:text-[13px]'
      } ${className}`}
    >
      <WhatsAppLogoIcon className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
      <span className="truncate">{displayLabel}</span>
    </a>
  );
};

interface WhatsAppRoomInvitePanelProps {
  roomCode: string;
  hostName?: string | null;
  mapName?: string | null;
  hasPasscode?: boolean;
  roomPin?: string | null;
  playerCount?: number;
  maxPlayers?: number;
}

/**
 * Full WhatsApp room-sharing strip shown in the created room lobby:
 * - 1-tap WhatsApp launch (`wa.me`) with pre-filled room details & direct join link
 * - 1-tap Copy Invite Message fallback for WhatsApp groups / desktop users
 * - Optional direct WhatsApp phone number target (`wa.me/<digits>`)
 * - Optional "Include PIN" toggle when the host set a private room PIN
 */
export const WhatsAppRoomInvitePanel: React.FC<WhatsAppRoomInvitePanelProps> = ({
  roomCode,
  hostName,
  mapName,
  hasPasscode = false,
  roomPin,
  playerCount,
  maxPlayers,
}) => {
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [includePin, setIncludePin] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const digits = sanitizeWhatsAppPhone(phoneInput);
  const hasValidDirectPhone = digits.length >= 7;

  const inviteOptions: WhatsAppInviteOptions = {
    roomCode,
    hostName,
    mapName,
    hasPasscode,
    roomPin: includePin && roomPin ? roomPin : undefined,
    playerCount,
    maxPlayers,
    phoneNumber: hasValidDirectPhone ? digits : undefined,
  };

  const waHref = buildWhatsAppInviteUrl(inviteOptions);
  const inviteMessage = buildWhatsAppInviteMessage(inviteOptions);

  const handleCopyInviteMessage = () => {
    void copyTextWithFallback(inviteMessage).then((ok) => {
      if (!ok) return;
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 1800);
    });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Invite friends to Room ${roomCode} on WhatsApp`}
          className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] rounded-xl border border-emerald-300/40 bg-[#1b9c4b] hover:bg-[#22b358] active:scale-[0.98] px-3 py-1.5 text-xs sm:text-[13px] font-bold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300"
        >
          <WhatsAppLogoIcon className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {hasValidDirectPhone
              ? `Send to +${digits}`
              : `Invite on WhatsApp (${roomCode})`}
          </span>
        </a>

        <button
          type="button"
          onClick={handleCopyInviteMessage}
          title="Copy formatted WhatsApp invite message"
          aria-label="Copy WhatsApp invite message"
          className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[42px] rounded-xl border border-emerald-300/25 bg-emerald-950/60 hover:bg-emerald-900/60 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300"
        >
          {copiedMsg ? (
            <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-emerald-200 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{copiedMsg ? 'Copied' : 'Message'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowPhoneInput((v) => !v)}
          aria-pressed={showPhoneInput}
          title="Send directly to a friend's WhatsApp number"
          aria-label="Send directly to a WhatsApp phone number"
          className={`inline-flex items-center justify-center min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] rounded-xl border px-2 py-1.5 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300 ${
            showPhoneInput || hasValidDirectPhone
              ? 'border-emerald-300/55 bg-emerald-600/30 text-emerald-100'
              : 'border-amber-100/20 bg-[#231811] hover:bg-[#312118] text-amber-100/85'
          }`}
        >
          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {showPhoneInput && (
        <div className="rounded-lg border border-emerald-400/25 bg-emerald-950/35 p-2 space-y-1">
          <div className="flex items-center gap-1.5">
            <input
              type="tel"
              inputMode="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value.slice(0, 20))}
              placeholder="WhatsApp # with country code (e.g. 919876543210)"
              aria-label="Friend WhatsApp number with country code"
              className="flex-1 min-w-0 min-h-[32px] rounded-lg border border-emerald-300/25 bg-[#100b08] px-2.5 py-1 text-[11px] text-amber-50 placeholder:text-amber-100/40 focus:border-emerald-300 focus:outline-none select-text"
            />
            {phoneInput && (
              <button
                type="button"
                onClick={() => setPhoneInput('')}
                aria-label="Clear WhatsApp number"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-100/70 hover:bg-[#261a12] hover:text-amber-50 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="text-[10px] text-emerald-200/75 leading-snug">
            {hasValidDirectPhone
              ? `Tap "Send to +${digits}" above to open a direct WhatsApp chat with the room link.`
              : 'Optional: enter country code + number to message one friend directly, or leave blank to pick any WhatsApp group.'}
          </p>
        </div>
      )}

      {roomPin && roomPin.trim().length > 0 && (
        <label className="inline-flex items-center gap-1.5 text-[10.5px] text-amber-100/80 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePin}
            onChange={(e) => setIncludePin(e.target.checked)}
            className="w-3.5 h-3.5 rounded accent-emerald-500 cursor-pointer"
          />
          <span>Include Room PIN ({roomPin}) in WhatsApp invite</span>
        </label>
      )}
    </div>
  );
};
