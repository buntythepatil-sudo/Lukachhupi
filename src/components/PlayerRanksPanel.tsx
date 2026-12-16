import { User as FirebaseUser } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Crown,
  Loader2,
  LogIn,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { FirestoreAccountSessionUser } from '../game/firestoreAccountClient';
import {
  fetchGlobalLeaderboard,
  LeaderboardPeriod,
  LeaderboardSnapshot,
} from '../game/leaderboardService';
import { TOTAL_LEVELS } from '../game/levels';
import {
  computePubgRankInfo,
  estimateRankFromWins,
  PUBG_TIERS,
  RankAndMissionsState,
} from '../game/rankAndMissions';
import { AccountAuthForm } from './AccountAuthForm';
import { ProfileAvatar } from './ProfileAvatar';
import { RankEmblem } from './RankEmblem';

export type PlayerRanksViewTab = 'players' | 'tiers';

interface PlayerRanksPanelProps {
  firebaseUser: FirebaseUser | null;
  firestoreAccount: FirestoreAccountSessionUser | null;
  authBusy: boolean;
  syncError?: string | null;
  playerUsername: string;
  playerAvatarId: string;
  playerPhotoUrl?: string | null;
  matchesWon: number;
  matchesPlayed: number;
  rankAndMissions: RankAndMissionsState;
  refreshToken: number;
  onCreateFirestoreAccount: (
    username: string,
    password: string,
    recoverySecret?: string,
  ) => Promise<void>;
  onSignInFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInGoogle: () => void;
  onSignInGoogleRedirect?: () => void;
}

const PERIOD_OPTIONS: Array<{ id: LeaderboardPeriod; label: string }> = [
  { id: 'all_time', label: 'All-Time' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'daily', label: 'Daily' },
];

export function PlayerRanksPanel({
  firebaseUser,
  firestoreAccount,
  authBusy,
  syncError,
  playerUsername,
  playerAvatarId,
  playerPhotoUrl,
  matchesWon,
  matchesPlayed,
  rankAndMissions,
  refreshToken,
  onCreateFirestoreAccount,
  onSignInFirestoreAccount,
  onSignInGoogle,
  onSignInGoogleRedirect,
}: PlayerRanksPanelProps) {
  const [viewTab, setViewTab] = useState<PlayerRanksViewTab>('players');
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const [snapshot, setSnapshot] = useState<LeaderboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAuthForm, setShowAuthForm] = useState(false);

  const currentUid = firebaseUser?.uid ?? firestoreAccount?.uid ?? null;
  const localRankInfo = computePubgRankInfo(rankAndMissions.rankPoints);
  const peakRankInfo = computePubgRankInfo(rankAndMissions.peakRankPoints);
  const winRate =
    matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0;
  const progressPercent = Math.round(localRankInfo.progressRatio * 100);

  const loadRankList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGlobalLeaderboard(period);
      setSnapshot(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load player rankings right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void loadRankList();
  }, [loadRankList, currentUid, refreshToken]);

  const entries = snapshot?.entries ?? [];
  const currentUserGlobal = snapshot?.currentUser ?? null;
  const displayUsername = currentUserGlobal?.username || playerUsername;

  return (
    <div className="mt-3 space-y-3.5 pb-4 text-xs">
      {/* HERO STANDING CARD: Clean two-tier esports card with zero text collision */}
      <section
        aria-label="Your current competitive rank"
        className={`relative overflow-hidden rounded-2xl border p-4 shadow-xl bg-gradient-to-br from-[#2b170e] via-[#1c100a] to-[#130a06] ${localRankInfo.tier.borderClass}`}
      >
        {/* Subtle ambient crest glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-amber-400/12 blur-2xl"
        />

        {/* Row 1: Player Avatar + Full Name & Tier Title + Prominent Crest */}
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <ProfileAvatar
              avatarId={currentUserGlobal?.avatarId || playerAvatarId}
              photoUrl={playerPhotoUrl}
              alt={displayUsername}
              sizeClass="w-13 h-13 sm:w-14 sm:h-14"
              className="ring-2 ring-amber-300/55 shadow-md shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] text-amber-100/75">
                <span className="font-bold text-amber-50 truncate">
                  {displayUsername}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 text-amber-300/90 font-semibold">
                  You
                </span>
              </div>
              <div
                className={`mt-0.5 font-display text-lg sm:text-xl font-black tracking-tight leading-tight truncate ${localRankInfo.tier.textClass}`}
              >
                {localRankInfo.label}
              </div>
              <div className="mt-0.5 text-[11px] text-amber-100/65 truncate tabular-nums">
                Peak {peakRankInfo.label}
              </div>
            </div>
          </div>

          <div className="shrink-0 pl-1">
            <RankEmblem
              tierId={localRankInfo.tier.id}
              division={localRankInfo.division}
              size="lg"
            />
          </div>
        </div>

        {/* Row 2: Rating Points Progress Bar */}
        <div className="relative mt-3.5">
          <div className="flex items-baseline justify-between gap-2 text-[11px] tabular-nums mb-1.5">
            <span className="font-mono text-sm font-extrabold text-amber-50">
              {localRankInfo.points.toLocaleString()}{' '}
              <span className="text-[10.5px] font-bold text-amber-300/90">
                pts
              </span>
            </span>
            <span className="text-amber-100/70 truncate">
              {localRankInfo.nextStepPoints !== null && localRankInfo.nextLabel
                ? `${(localRankInfo.nextStepPoints - localRankInfo.points).toLocaleString()} pts to ${localRankInfo.nextLabel}`
                : 'Highest Tier Reached'}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/50 ring-1 ring-amber-200/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d96b27] via-amber-400 to-amber-200 transition-all duration-300"
              style={{ width: `${Math.max(4, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Row 3: Balanced 3-Column Metrics Strip */}
        <div className="relative mt-3.5 pt-3 border-t border-amber-100/12 grid grid-cols-3 divide-x divide-amber-100/12 text-center">
          <div className="px-1.5">
            <div className="font-mono text-sm sm:text-base font-extrabold text-amber-300 leading-tight tabular-nums truncate">
              {currentUserGlobal?.rank ? `#${currentUserGlobal.rank}` : 'Unranked'}
            </div>
            <div className="mt-0.5 text-[10.5px] font-medium text-amber-100/60">
              Global Rank
            </div>
          </div>

          <div className="px-1.5">
            <div className="font-mono text-sm sm:text-base font-extrabold text-amber-50 leading-tight tabular-nums">
              {matchesWon}
              <span className="text-amber-100/45 font-semibold">
                /{matchesPlayed}
              </span>
            </div>
            <div className="mt-0.5 text-[10.5px] font-medium text-amber-100/60">
              Wins / Matches
            </div>
          </div>

          <div className="px-1.5">
            <div
              className={`font-mono text-sm sm:text-base font-extrabold leading-tight tabular-nums ${
                winRate >= 50 ? 'text-emerald-300' : 'text-amber-100'
              }`}
            >
              {winRate}%
            </div>
            <div className="mt-0.5 text-[10.5px] font-medium text-amber-100/60">
              Win Rate
            </div>
          </div>
        </div>
      </section>

      {/* Primary View Switch: Players List vs All 8 Rank Tiers */}
      <div
        role="tablist"
        aria-label="Player rank views"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-amber-200/18 bg-[#120b07]/95 p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewTab === 'players'}
          onClick={() => setViewTab('players')}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            viewTab === 'players'
              ? 'bg-[#d96b27] text-white shadow-md'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#23160f]'
          }`}
        >
          <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Players List</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewTab === 'tiers'}
          onClick={() => setViewTab('tiers')}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            viewTab === 'tiers'
              ? 'bg-[#d96b27] text-white shadow-md'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#23160f]'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Rank Tiers ({PUBG_TIERS.length})</span>
        </button>
      </div>

      {/* TAB 1: FULL NUMBERED LIST OF RANKED PLAYERS (#1 to #100) */}
      {viewTab === 'players' && (
        <div className="space-y-3">
          {/* Period Filter & Refresh Controls */}
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Ranking time period"
              className="grid grid-cols-3 gap-1 rounded-xl border border-amber-200/15 bg-[#120b07]/90 p-1 flex-1"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPeriod(opt.id)}
                    className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      active
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-300/45 shadow-sm'
                        : 'text-amber-100/65 hover:text-amber-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void loadRankList()}
              disabled={loading}
              aria-label="Refresh player ranks"
              className="inline-flex items-center justify-center w-[46px] h-[46px] rounded-xl border border-amber-100/18 bg-[#160e0a] hover:bg-[#2a1c13] text-amber-200 transition-colors cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Sign-In Prompt for Guest Players */}
          {!currentUid && (
            <div className="rounded-2xl border border-amber-200/18 bg-[#160e0a]/92 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-amber-50 leading-snug">
                    Join the global rankings
                  </div>
                  <p className="mt-0.5 text-[11px] text-amber-100/65 leading-relaxed">
                    Sign in to save your wins and climb the leaderboard across devices.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthForm((prev) => !prev)}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-[#d96b27] hover:bg-[#e87933] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{showAuthForm ? 'Hide' : 'Sign In'}</span>
                </button>
              </div>
              {(showAuthForm || syncError) && (
                <div className="mt-3 pt-3 border-t border-amber-100/10">
                  <AccountAuthForm
                    compact
                    authBusy={authBusy}
                    errorMessage={syncError}
                    defaultUsername={playerUsername}
                    onCreateFirestoreAccount={onCreateFirestoreAccount}
                    onSignInFirestoreAccount={onSignInFirestoreAccount}
                    onSignInGoogle={onSignInGoogle}
                    onSignInGoogleRedirect={onSignInGoogleRedirect}
                  />
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {loading && !snapshot && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-100/12 bg-[#140c08]/85 py-12 text-amber-100/75">
              <Loader2
                className="w-6 h-6 animate-spin text-amber-300 mb-2.5"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold">
                Loading player ranks...
              </span>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="rounded-2xl border border-rose-400/30 bg-rose-950/35 px-4 py-5 text-center">
              <p className="text-xs font-semibold text-rose-200">{error}</p>
              <button
                type="button"
                onClick={() => void loadRankList()}
                className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl border border-amber-200/25 bg-[#2a1c13] hover:bg-[#382519] px-4 py-2 text-xs font-bold text-amber-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && entries.length === 0 && (
            <div className="rounded-2xl border border-amber-100/15 bg-gradient-to-b from-[#1a110c]/95 to-[#120b07]/95 px-5 py-8 text-center">
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-500/12 text-amber-300">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="text-sm font-extrabold text-amber-50">
                No ranked players yet
              </div>
              <p className="mt-1.5 mx-auto max-w-[260px] text-xs text-amber-100/65 leading-relaxed">
                Win a solo or multiplayer match while signed in to claim the #1 rank on the board.
              </p>
            </div>
          )}

          {/* Complete Ranked Player List (#1 through #100) */}
          {!error && entries.length > 0 && (
            <div className="rounded-2xl border border-amber-100/15 bg-[#150e0a]/92 overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-amber-100/10 text-[11px] font-semibold text-amber-200/80">
                <span>
                  Ranked Players · {snapshot?.totalPlayers ?? entries.length} total
                </span>
                <span>Wins</span>
              </div>

              <ol className="divide-y divide-amber-100/10">
                {entries.map((entry) => {
                  const isCurrent = Boolean(
                    currentUid && entry.uid === currentUid,
                  );
                  const tierInfo = estimateRankFromWins(entry.wins);
                  const rankNumClass =
                    entry.rank === 1
                      ? 'text-amber-300'
                      : entry.rank === 2
                        ? 'text-slate-200'
                        : entry.rank === 3
                          ? 'text-orange-300'
                          : isCurrent
                            ? 'text-amber-300'
                            : 'text-amber-100/60';

                  return (
                    <li
                      key={entry.uid}
                      className={`flex items-center justify-between gap-2.5 px-3.5 py-3 ${
                        isCurrent ? 'bg-amber-500/14' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-7 text-center font-mono text-xs font-extrabold tabular-nums shrink-0 ${rankNumClass}`}
                        >
                          #{entry.rank}
                        </span>

                        <ProfileAvatar
                          avatarId={entry.avatarId}
                          photoUrl={isCurrent ? playerPhotoUrl : null}
                          alt={entry.username}
                          sizeClass="w-9 h-9"
                          className="shrink-0 ring-1 ring-amber-200/20"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[13px] font-bold text-amber-50 truncate">
                              {entry.username}
                            </span>
                            {isCurrent && (
                              <span className="text-[10.5px] font-bold text-amber-300 shrink-0">
                                · You
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-100/65 tabular-nums min-w-0">
                            <span className="inline-flex items-center gap-1 truncate">
                              <RankEmblem tierId={tierInfo.tier.id} size="xs" />
                              <span
                                className={`font-semibold truncate ${tierInfo.tier.textClass}`}
                              >
                                {tierInfo.label}
                              </span>
                            </span>
                            <span aria-hidden="true" className="shrink-0">
                              ·
                            </span>
                            <span className="shrink-0">
                              {entry.completedLevelsCount}/{TOTAL_LEVELS} maps
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums pl-2">
                        <div className="font-mono text-sm font-extrabold text-amber-200 leading-tight">
                          {entry.wins}
                        </div>
                        <div className="text-[10px] text-amber-100/55">
                          {entry.wins === 1 ? 'win' : 'wins'}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPLETE 8-TIER COMPETITIVE RANK LADDER */}
      {viewTab === 'tiers' && (
        <div className="rounded-2xl border border-amber-100/15 bg-[#150e0a]/92 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-100/10 text-[11px] font-semibold text-amber-200/80">
            <span>Competitive Tier</span>
            <span>Points Required</span>
          </div>

          <ol className="divide-y divide-amber-100/10">
            {[...PUBG_TIERS].reverse().map((tier) => {
              const isCurrentTier = tier.id === localRankInfo.tier.id;
              const isReached = rankAndMissions.peakRankPoints >= tier.minPoints;
              return (
                <li
                  key={tier.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                    isCurrentTier ? 'bg-amber-500/15' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <RankEmblem tierId={tier.id} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[13px] font-extrabold ${tier.textClass}`}
                        >
                          {tier.name}
                        </span>
                        {isCurrentTier && (
                          <span className="text-[10.5px] font-bold text-amber-200 shrink-0">
                            · Current
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-amber-100/60 truncate">
                        {tier.hasDivisions
                          ? 'Divisions V to I'
                          : tier.id === 'ace'
                            ? 'Ace · Master · Dominator'
                            : 'Top Elite Rank'}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-mono text-xs font-bold text-amber-50">
                      {tier.maxPoints !== null
                        ? `${tier.minPoints.toLocaleString()} – ${tier.maxPoints.toLocaleString()}`
                        : `${tier.minPoints.toLocaleString()}+`}
                    </div>
                    <div
                      className={`mt-0.5 inline-flex items-center justify-end gap-1 text-[10.5px] font-semibold ${
                        isReached ? 'text-emerald-300' : 'text-amber-100/45'
                      }`}
                    >
                      {isReached && (
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{isReached ? 'Reached' : 'Locked'}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
