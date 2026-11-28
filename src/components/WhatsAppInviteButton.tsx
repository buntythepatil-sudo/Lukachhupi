import React from 'react';

export interface WhatsAppInviteOptions {
  roomCode?: string | null;
  mapName?: string | null;
  hasPasscode?: boolean;
  baseUrl?: string;
}

/**
 * Builds an encoded WhatsApp share link (`https://wa.me/?text=...`) containing
 * the direct room join URL and room code (or general game link when not in a room).
 */
export function buildWhatsAppInviteUrl(options: WhatsAppInviteOptions): string {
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

  const lines: string[] = [];
  if (cleanCode) {
    lines.push('Come play Gully Chhupan Chhupai 1995 with me!');
    if (options.mapName) {
      lines.push(`Village Map: ${options.mapName}`);
    }
    lines.push(`Room Code: ${cleanCode}`);
    if (options.hasPasscode) {
      lines.push('(Ask me for the Room PIN)');
    }
    if (inviteLink) {
      lines.push(`Join directly: ${inviteLink}`);
    }
  } else {
    lines.push('Come play Gully Chhupan Chhupai 1995 with me!');
    if (inviteLink) {
      lines.push(`Play here: ${inviteLink}`);
    }
  }

  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

function WhatsAppLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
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
  mapName?: string | null;
  hasPasscode?: boolean;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const WhatsAppInviteButton: React.FC<WhatsAppInviteButtonProps> = ({
  roomCode,
  mapName,
  hasPasscode = false,
  label,
  compact = false,
  className = '',
}) => {
  const href = buildWhatsAppInviteUrl({ roomCode, mapName, hasPasscode });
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
