import { PubgTierId, PUBG_TIERS } from '../game/rankAndMissions';

interface RankEmblemProps {
  tierId: PubgTierId;
  division?: 'V' | 'IV' | 'III' | 'II' | 'I' | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string> = {
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24 sm:w-28 sm:h-28',
};

export function RankEmblem({
  tierId,
  division,
  size = 'sm',
  className = '',
}: RankEmblemProps) {
  const def = PUBG_TIERS.find((t) => t.id === tierId) ?? PUBG_TIERS[0];
  const gradId = `crest_${tierId}_${size}`;
  const isElite = tierId === 'crown' || tierId === 'ace' || tierId === 'conqueror';

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={def.accentHex} />
            <stop offset="100%" stopColor={def.secondaryHex} />
          </linearGradient>
        </defs>

        {/* Wing accents for Platinum and above */}
        {(tierId === 'platinum' ||
          tierId === 'diamond' ||
          tierId === 'crown' ||
          tierId === 'ace' ||
          tierId === 'conqueror') && (
          <path
            d="M4 22 L15 16 L14 33 L6 28 Z M60 22 L49 16 L50 33 L58 28 Z"
            fill={def.accentHex}
            fillOpacity="0.82"
          />
        )}

        {/* Outer Crest Shield */}
        <path
          d="M32 5 L53 14 V33 C53 45.5 43.5 54.5 32 59 C20.5 54.5 11 45.5 11 33 V14 L32 5 Z"
          fill={`url(#${gradId})`}
          stroke="#fef3c7"
          strokeOpacity="0.55"
          strokeWidth="2"
        />

        {/* Inner Shield Inset */}
        <path
          d="M32 11 L47 17.5 V32.5 C47 41.8 40.2 48.5 32 52 C23.8 48.5 17 41.8 17 32.5 V17.5 L32 11 Z"
          fill="#150d09"
          fillOpacity="0.72"
          stroke={def.accentHex}
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />

        {/* Center Tier Symbol */}
        {tierId === 'conqueror' ? (
          <path
            d="M21 37 L24 22 L32 28 L40 22 L43 37 Z M22 40 H42 V43 H22 Z"
            fill={def.accentHex}
          />
        ) : tierId === 'ace' ? (
          <path
            d="M32 17 L36.2 26.8 L46.8 27.6 L38.6 34.4 L41.2 44.6 L32 39 L22.8 44.6 L25.4 34.4 L17.2 27.6 L27.8 26.8 Z"
            fill={def.accentHex}
          />
        ) : tierId === 'crown' ? (
          <path
            d="M21 38 L23 24 L29 30 L32 22 L35 30 L41 24 L43 38 Z"
            fill={def.accentHex}
          />
        ) : tierId === 'diamond' ? (
          <path
            d="M32 18 L43 31 L32 45 L21 31 Z"
            fill={def.accentHex}
          />
        ) : isElite ? null : (
          <path
            d="M32 20 L38 30 L32 42 L26 30 Z"
            fill={def.accentHex}
            fillOpacity="0.9"
          />
        )}

        {/* Division Roman numeral for larger emblems */}
        {division && (size === 'md' || size === 'lg' || size === 'xl') && (
          <text
            x="32"
            y="36"
            textAnchor="middle"
            fill="#fffbeb"
            fontSize="13"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            {division}
          </text>
        )}
      </svg>
    </span>
  );
}
