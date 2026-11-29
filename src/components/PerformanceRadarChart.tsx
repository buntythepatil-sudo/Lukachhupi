import { Radar } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { TOTAL_LEVELS } from '../game/levels';
import {
  getTotalEarnedStars,
  PlayerStatsProfile,
} from '../game/playerProfile';

export interface RadarMetricItem {
  id: 'stealth' | 'speed' | 'agility' | 'tracking' | 'mastery' | 'consistency';
  label: string;
  score: number;
  summary: string;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computePlayerRadarMetrics(
  profile: PlayerStatsProfile,
): RadarMetricItem[] {
  const played = Math.max(0, profile.matchesPlayed);
  const won = Math.max(0, Math.min(played, profile.matchesWon));
  const lost = Math.max(0, Math.min(played - won, profile.matchesLost));
  const seekerRounds = Math.max(0, Math.min(played, profile.timesAsSeeker));
  const hiderRounds = Math.max(0, played - seekerRounds);
  const hidesWon = Math.max(0, Math.min(played, profile.successfulHidingRounds));
  const completedCount = profile.completedLevels.length;
  const totalStars = getTotalEarnedStars(profile);
  const maxStars = TOTAL_LEVELS * 3;
  const winRatio = played > 0 ? won / played : 0;
  const winRatePct = Math.round(winRatio * 100);

  let threeStarCount = 0;
  for (let lvl = 1; lvl <= TOTAL_LEVELS; lvl++) {
    if ((profile.levelStars[String(lvl)] ?? 0) >= 3) {
      threeStarCount += 1;
    }
  }

  // 1. Stealth — hiding round survival & evasion effectiveness
  const stealthScore =
    played === 0
      ? 0
      : hiderRounds > 0
        ? clampScore(
            (Math.min(hidesWon, hiderRounds) / hiderRounds) * 85 +
              Math.min(15, hidesWon * 3),
          )
        : clampScore(winRatio * 40);

  const stealthSummary =
    hiderRounds > 0
      ? `${hidesWon} of ${hiderRounds} hiding rounds won`
      : played > 0
        ? 'No hider rounds played yet'
        : 'Survive rounds as a Hider to build Stealth';

  // 2. Speed — fast catches & 3-star finish pace
  const starEfficiency =
    completedCount > 0 ? totalStars / (completedCount * 3) : 0;
  const threeStarRatio =
    completedCount > 0 ? threeStarCount / completedCount : 0;
  const avgStars =
    completedCount > 0 ? (totalStars / completedCount).toFixed(1) : '0.0';

  const speedScore =
    played === 0 && totalStars === 0
      ? 0
      : completedCount > 0
        ? clampScore(
            starEfficiency * 65 + winRatio * 25 + threeStarRatio * 10,
          )
        : clampScore(winRatio * 70 + Math.min(15, played * 3));

  const speedSummary =
    completedCount > 0
      ? `${totalStars} stars earned (${avgStars} avg per cleared map)`
      : played > 0
        ? `${winRatePct}% pace across ${played} matches`
        : 'Win rounds with time to spare for 3-star Speed';

  // 3. Agility — avoiding elimination & chaining win streaks
  const survivalRatio = played > 0 ? (played - lost) / played : 0;
  const survivalPct = Math.round(survivalRatio * 100);
  const streakFactor = Math.min(1, profile.bestWinStreak / 5);
  const activeStreakBonus = Math.min(10, profile.currentWinStreak * 3);

  const agilityScore =
    played === 0
      ? 0
      : clampScore(
          survivalRatio * 55 + streakFactor * 35 + activeStreakBonus,
        );

  const agilitySummary =
    played > 0
      ? `${survivalPct}% match survival · best streak ${profile.bestWinStreak}`
      : 'Chain wins and avoid capture to raise Agility';

  // 4. Tracking — Seeker rounds played & estimated catch success
  const estimatedSeekerWins = Math.max(0, won - hidesWon);
  const seekerRate =
    seekerRounds > 0
      ? Math.min(1, estimatedSeekerWins / seekerRounds)
      : 0;
  const seekerRatePct = Math.round(seekerRate * 100);

  const trackingScore =
    played === 0
      ? 0
      : seekerRounds > 0
        ? clampScore(seekerRate * 78 + Math.min(22, seekerRounds * 4.5))
        : clampScore(winRatio * 35);

  const trackingSummary =
    seekerRounds > 0
      ? `${seekerRounds} seeker rounds · ${seekerRatePct}% win pace`
      : played > 0
        ? 'No seeker rounds played yet'
        : 'Spot and tag hiders as Seeker to build Tracking';

  // 5. Mastery — village map unlocks, completions & star progress
  const masteryScore =
    played === 0 && completedCount === 0 && totalStars === 0
      ? 0
      : clampScore(
          (completedCount / TOTAL_LEVELS) * 55 +
            (totalStars / maxStars) * 35 +
            ((profile.unlockedLevel - 1) / Math.max(1, TOTAL_LEVELS - 1)) * 10,
        );

  const masterySummary = `${completedCount}/${TOTAL_LEVELS} maps cleared · ${totalStars}/${maxStars} stars`;

  // 6. Consistency — sustained win rate weighted by match sample size
  const experienceWeight = Math.min(1, played / 8);
  const consistencyScore =
    played === 0
      ? 0
      : clampScore(
          winRatio * (65 + 25 * experienceWeight) +
            Math.min(10, profile.currentWinStreak * 2.5),
        );

  const consistencySummary =
    played > 0
      ? `${won}W–${lost}L (${winRatePct}% win rate in ${played} matches)`
      : 'Complete matches to measure Consistency';

  return [
    {
      id: 'stealth',
      label: 'Stealth',
      score: stealthScore,
      summary: stealthSummary,
    },
    {
      id: 'speed',
      label: 'Speed',
      score: speedScore,
      summary: speedSummary,
    },
    {
      id: 'agility',
      label: 'Agility',
      score: agilityScore,
      summary: agilitySummary,
    },
    {
      id: 'tracking',
      label: 'Tracking',
      score: trackingScore,
      summary: trackingSummary,
    },
    {
      id: 'mastery',
      label: 'Mastery',
      score: masteryScore,
      summary: masterySummary,
    },
    {
      id: 'consistency',
      label: 'Consistency',
      score: consistencyScore,
      summary: consistencySummary,
    },
  ];
}

interface PerformanceRadarChartProps {
  profile: PlayerStatsProfile;
}

const VIEW_W = 340;
const VIEW_H = 276;
const CX = VIEW_W / 2;
const CY = 140;
const RADIUS = 82;
const RINGS = [25, 50, 75, 100];

function polarPoint(
  index: number,
  total: number,
  radius: number,
): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return {
    x: CX + Math.cos(angle) * radius,
    y: CY + Math.sin(angle) * radius,
  };
}

export function PerformanceRadarChart({
  profile,
}: PerformanceRadarChartProps) {
  const gradId = useId();
  const metrics = useMemo(
    () => computePlayerRadarMetrics(profile),
    [profile],
  );
  const [selectedId, setSelectedId] = useState<RadarMetricItem['id']>('stealth');

  const hasMatchData =
    profile.matchesPlayed > 0 ||
    profile.completedLevels.length > 0 ||
    getTotalEarnedStars(profile) > 0;

  const strongestMetric = useMemo(() => {
    if (!hasMatchData) return null;
    return metrics.reduce((best, item) =>
      item.score > best.score ? item : best,
    );
  }, [hasMatchData, metrics]);

  const activeMetric =
    metrics.find((m) => m.id === selectedId) ?? metrics[0];

  const dataPoints = useMemo(
    () =>
      metrics.map((metric, idx) => {
        // Keep a subtle 6% center footprint when 0 so the polygon stays cleanly anchored
        const ratio = hasMatchData ? Math.max(0.08, metric.score / 100) : 0.06;
        return polarPoint(idx, metrics.length, RADIUS * ratio);
      }),
    [hasMatchData, metrics],
  );

  const dataPolygonStr = dataPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <section
      aria-label="Performance radar chart"
      className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 p-2.5 sm:p-3"
    >
      {/* Header row with unboxed metadata */}
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Radar className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          <h3 className="text-[11px] font-bold text-amber-50 truncate">
            Performance Radar
          </h3>
        </div>
        <span className="text-[10px] font-mono tabular-nums text-amber-200/75 whitespace-nowrap shrink-0">
          {strongestMetric
            ? `Top: ${strongestMetric.label} ${strongestMetric.score}`
            : 'No matches yet'}
        </span>
      </div>

      {/* SVG Hexagonal Radar */}
      <div className="w-full flex justify-center">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={
            hasMatchData
              ? `Player performance radar across Stealth ${metrics[0].score}, Speed ${metrics[1].score}, Agility ${metrics[2].score}, Tracking ${metrics[3].score}, Mastery ${metrics[4].score}, and Consistency ${metrics[5].score}`
              : 'Empty performance radar awaiting first match'
          }
          className="w-full max-w-[310px] h-auto overflow-visible select-none"
        >
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#d96b27" stopOpacity="0.16" />
            </radialGradient>
          </defs>

          {/* Concentric hexagonal grid rings */}
          {RINGS.map((ring) => {
            const r = (RADIUS * ring) / 100;
            const pts = metrics
              .map((_, i) => {
                const p = polarPoint(i, metrics.length, r);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill={ring === 100 ? 'rgba(15, 9, 6, 0.55)' : 'none'}
                stroke={
                  ring === 100
                    ? 'rgba(254, 243, 199, 0.22)'
                    : 'rgba(254, 243, 199, 0.1)'
                }
                strokeWidth={ring === 100 ? 1.15 : 0.85}
              />
            );
          })}

          {/* Radial axis spokes */}
          {metrics.map((metric, idx) => {
            const outer = polarPoint(idx, metrics.length, RADIUS);
            const isActive = metric.id === activeMetric.id;
            return (
              <line
                key={metric.id}
                x1={CX}
                y1={CY}
                x2={outer.x}
                y2={outer.y}
                stroke={
                  isActive
                    ? 'rgba(251, 191, 36, 0.5)'
                    : 'rgba(254, 243, 199, 0.13)'
                }
                strokeWidth={isActive ? 1.25 : 0.85}
              />
            );
          })}

          {/* Subtle scale markers on the vertical axis */}
          {[50, 100].map((tick) => (
            <text
              key={tick}
              x={CX + 4}
              y={CY - (RADIUS * tick) / 100 + 3}
              fill="rgba(254, 243, 199, 0.35)"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {tick}
            </text>
          ))}

          {/* Player data polygon */}
          <polygon
            points={dataPolygonStr}
            fill={hasMatchData ? `url(#${gradId})` : 'rgba(254, 243, 199, 0.05)'}
            stroke={hasMatchData ? '#f59e0b' : 'rgba(254, 243, 199, 0.25)'}
            strokeWidth={hasMatchData ? 2 : 1.25}
            strokeLinejoin="round"
            className="transition-opacity duration-200 motion-reduce:transition-none"
          />

          {/* Interactive vertices & axis labels */}
          {metrics.map((metric, idx) => {
            const pt = dataPoints[idx];
            const isActive = metric.id === activeMetric.id;

            // Compute clean non-clipping label anchor per axis
            let labelX = CX;
            let labelY = CY;
            let anchor: 'start' | 'middle' | 'end' = 'middle';

            if (idx === 0) {
              // Top: Stealth
              labelX = CX;
              labelY = CY - RADIUS - 24;
              anchor = 'middle';
            } else if (idx === 3) {
              // Bottom: Tracking
              labelX = CX;
              labelY = CY + RADIUS + 20;
              anchor = 'middle';
            } else {
              const p = polarPoint(idx, metrics.length, RADIUS + 16);
              labelX = p.x;
              labelY = p.y - 2;
              anchor = p.x > CX ? 'start' : 'end';
            }

            return (
              <g
                key={metric.id}
                role="button"
                tabIndex={0}
                aria-label={`${metric.label}: ${metric.score} out of 100. ${metric.summary}`}
                aria-pressed={isActive}
                onClick={() => setSelectedId(metric.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(metric.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Generous invisible hit circle for easy mobile thumb tapping */}
                <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />

                {/* Active halo */}
                {isActive && hasMatchData && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={6.5}
                    fill="rgba(251, 191, 36, 0.24)"
                  />
                )}

                {/* Vertex dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 4 : 3}
                  fill={isActive ? '#fde68a' : '#f59e0b'}
                  stroke="#150e0a"
                  strokeWidth={1.5}
                />

                {/* Axis title + numeric score */}
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={anchor}
                  fill={isActive ? '#fde68a' : 'rgba(254, 243, 199, 0.85)'}
                  fontSize="10.5"
                  fontWeight={isActive ? 700 : 600}
                >
                  {metric.label}
                </text>
                <text
                  x={labelX}
                  y={labelY + 12.5}
                  textAnchor={anchor}
                  fill={isActive ? '#fbbf24' : 'rgba(254, 243, 199, 0.55)'}
                  fontSize="9.5"
                  fontWeight={700}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {metric.score}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected metric breakdown & quick-select strip */}
      <div className="mt-1 pt-2 border-t border-amber-100/10">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-bold text-amber-200">
            {activeMetric.label}
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums text-amber-300">
            {activeMetric.score}/100
          </span>
        </div>
        <p className="mt-0.5 text-[10px] text-amber-100/70 leading-snug">
          {activeMetric.summary}
        </p>

        {/* Compact accessible metric selector bar */}
        <div
          role="group"
          aria-label="Inspect performance metrics"
          className="mt-2 grid grid-cols-3 gap-1"
        >
          {metrics.map((metric) => {
            const isSelected = metric.id === activeMetric.id;
            return (
              <button
                key={metric.id}
                type="button"
                onClick={() => setSelectedId(metric.id)}
                aria-pressed={isSelected}
                className={`flex items-center justify-between gap-1 min-h-[40px] rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-100 border border-amber-300/45'
                    : 'bg-[#0f0906] text-amber-100/70 border border-amber-100/10 hover:border-amber-200/30 hover:text-amber-50'
                }`}
              >
                <span className="truncate">{metric.label}</span>
                <span className="font-mono tabular-nums font-bold text-amber-300 shrink-0">
                  {metric.score}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
