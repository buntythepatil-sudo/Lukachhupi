import { User as FirebaseUser } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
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

  return (
    <div className="mt-2.5 space-y-3 pb-2 text-xs">
      {/* Your Current Rank Summary */}
      <div
        className={`rounded-xl border px-3 py-2.5 ${localRankInfo.tier.borderClass} ${localRankInfo.tier.bgClass}`}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <ProfileAvatar
              avatarId={currentUserGlobal?.avatarId || playerAvatarId}
              photoUrl={playerPhotoUrl}
              alt={currentUserGlobal?.username || playerUsername}
              sizeClass="w-10 h-10"
              className="ring-1 ring-amber-300/45 shrink-0"
            />
            <RankEmblem
              tierId={localRankInfo.tier.id}
              division={localRankInfo.division}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-amber-100/80">
                <span className="font-bold text-amber-50 truncate">
                  {currentUserGlobal?.username || playerUsername}
                </span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">You</span>
              </div>
              <div
                className={`text-sm font-extrabold leading-tight truncate ${localRankInfo.tier.textClass}`}
              >
                {localRankInfo.label}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-100/75 tabular-nums">
                <span>{localRankInfo.points} pts</span>
                <span aria-hidden="true">·</span>
                <span>{matchesWon}W / {matchesPlayed}P</span>
                <span aria-hidden="true">·</span>
                <span>{winRate}% win</span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10.5px] text-amber-200/75">Global Rank</div>
            <div className="text-base font-extrabold text-amber-300 leading-tight tabular-nums">
              {currentUserGlobal?.rank ? `#${currentUserGlobal.rank}` : 'Unranked'}
            </div>
            <div className="text-[10.5px] text-amber-100/65 tabular-nums">
              Peak {peakRankInfo.shortLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Primary View Switch: Player Rankings List vs All Rank Tiers */}
      <div
        role="tablist"
        aria-label="Player rank views"
        className="grid grid-cols-2 gap-1 rounded-xl border border-amber-200/20 bg-[#140d09]/90 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewTab === 'players'}
          onClick={() => setViewTab('players')}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            viewTab === 'players'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Players List</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewTab === 'tiers'}
          onClick={() => setViewTab('tiers')}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            viewTab === 'tiers'
              ? 'bg-[#d96b27] text-white shadow-sm'
              : 'text-amber-100/75 hover:text-amber-50 hover:bg-[#231710]'
          }`}
        >
          <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Rank Tiers ({PUBG_TIERS.length})</span>
        </button>
      </div>

      {/* TAB 1: FULL NUMBERED LIST OF RANKED PLAYERS (#1 to #100) */}
      {viewTab === 'players' && (
        <div className="space-y-2.5">
          {/* Period Filter & Refresh Controls */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Ranking time period"
              className="flex items-center gap-1 rounded-xl border border-amber-200/18 bg-[#140d09]/90 p-1 flex-1"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPeriod(opt.id)}
                    className={`flex-1 min-h-[36px] rounded-lg px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      active
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-300/40'
                        : 'text-amber-100/70 hover:text-amber-50'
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
              className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-xl border border-amber-100/20 bg-[#160e0a] hover:bg-[#2a1c13] text-amber-200 transition-colors cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Sign-In Prompt for Guest Players */}
          {!currentUid && (
            <div className="rounded-xl border border-amber-200/20 bg-[#150e0a]/90 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-100">
                    Sign in to appear on the player rank list
                  </div>
                  <div className="text-[11px] text-amber-100/65">
                    Save your wins and climb the global rankings across devices.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthForm((prev) => !prev)}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-[#d96b27] hover:bg-[#e87933] px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{showAuthForm ? 'Hide' : 'Sign In'}</span>
                </button>
              </div>
              {(showAuthForm || syncError) && (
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
              )}
            </div>
          )}

          {/* Loading State */}
          {loading && !snapshot && (
            <div className="flex flex-col items-center justify-center py-10 text-amber-100/75">
              <Loader2
                className="w-6 h-6 animate-spin text-amber-300 mb-2"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold">
                Loading player ranks...
              </span>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-4 text-center">
              <p className="text-xs font-semibold text-rose-200">{error}</p>
              <button
                type="button"
                onClick={() => void loadRankList()}
                className="mt-2.5 inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg border border-amber-200/25 bg-[#2a1c13] hover:bg-[#382519] px-3.5 py-1.5 text-xs font-bold text-amber-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && entries.length === 0 && (
            <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 px-4 py-7 text-center">
              <Trophy
                className="w-7 h-7 text-amber-300/70 mx-auto mb-2"
                aria-hidden="true"
              />
              <div className="text-sm font-bold text-amber-50">
                No ranked players yet
              </div>
              <p className="mt-1 text-xs text-amber-100/70">
                Win a solo or multiplayer match while signed in to claim the #1 rank.
              </p>
            </div>
          )}

          {/* Complete Ranked Player List (#1 through #100) */}
          {!error && entries.length > 0 && (
            <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-amber-100/10 text-[11px] font-semibold text-amber-200/80">
                <span>
                  Ranked Players · {snapshot?.totalPlayers ?? entries.length} total
                </span>
                <span>Tier · Wins</span>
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
                            : 'text-amber-100/65';

                  return (
                    <li
                      key={entry.uid}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 ${
                        isCurrent ? 'bg-amber-500/15' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 text-center font-mono text-xs font-extrabold tabular-nums shrink-0 ${rankNumClass}`}
                        >
                          #{entry.rank}
                        </span>

                        <ProfileAvatar
                          avatarId={entry.avatarId}
                          photoUrl={isCurrent ? playerPhotoUrl : null}
                          alt={entry.username}
                          sizeClass="w-8 h-8"
                          className="shrink-0"
                        />

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-amber-50 truncate">
                              {entry.username}
                            </span>
                            {isCurrent && (
                              <span className="text-[10.5px] font-bold text-amber-300 shrink-0">
                                · You
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-100/65 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <RankEmblem tierId={tierInfo.tier.id} size="xs" />
                              <span className={`font-semibold ${tierInfo.tier.textClass}`}>
                                {tierInfo.label}
                              </span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {entry.completedLevelsCount}/{TOTAL_LEVELS} maps
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <div className="text-sm font-extrabold text-amber-200 leading-tight">
                          {entry.wins}
                        </div>
                        <div className="text-[10px] text-amber-100/60">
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
        <div className="space-y-2.5">
          {/* Progress To Next Division */}
          <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-amber-100/80 tabular-nums mb-1.5">
              <span className="font-bold text-amber-50">{localRankInfo.label}</span>
              <span>
                {localRankInfo.nextStepPoints !== null && localRankInfo.nextLabel
                  ? `${localRankInfo.nextStepPoints - localRankInfo.points} pts to ${localRankInfo.nextLabel}`
                  : 'Highest Tier Reached'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/45">
              <div
                className="h-full rounded-full bg-amber-300 transition-all duration-300"
                style={{
                  width: `${Math.round(localRankInfo.progressRatio * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* All 8 Tiers List (Conqueror down to Bronze) */}
          <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-amber-100/10 text-[11px] font-semibold text-amber-200/80">
              <span>Rank Tier</span>
              <span>Points Required</span>
            </div>

            <ol className="divide-y divide-amber-100/10">
              {[...PUBG_TIERS].reverse().map((tier) => {
                const isCurrentTier = tier.id === localRankInfo.tier.id;
                const isReached = rankAndMissions.peakRankPoints >= tier.minPoints;
                return (
                  <li
                    key={tier.id}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2.5 ${
                      isCurrentTier ? 'bg-amber-500/15' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankEmblem tierId={tier.id} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-bold ${tier.textClass}`}>
                            {tier.name}
                          </span>
                          {isCurrentTier && (
                            <span className="text-[10.5px] font-bold text-amber-200">
                              · Current
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-amber-100/60">
                          {tier.hasDivisions
                            ? 'Divisions V to I'
                            : tier.id === 'ace'
                              ? 'Ace · Master · Dominator'
                              : 'Top Elite Rank'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-xs font-bold text-amber-100/90">
                        {tier.maxPoints !== null
                          ? `${tier.minPoints} – ${tier.maxPoints}`
                          : `${tier.minPoints}+`}
                      </div>
                      <div className="text-[10.5px] text-amber-100/55">
                        {isReached ? 'Reached' : 'Locked'}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
