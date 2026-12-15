import { User as FirebaseUser } from 'firebase/auth';
import {
  Award,
  Camera,
  Check,
  Cloud,
  CloudOff,
  Flame,
  ImagePlus,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  Trophy,
  X,
  ZoomIn,
} from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { FirestoreAccountSessionUser } from '../game/firestoreAccountClient';
import { LEVEL_CONFIGS, TOTAL_LEVELS } from '../game/levels';
import {
  clampUsername,
  getTotalEarnedStars,
  PlayerStatsProfile,
  PROFILE_USERNAME_MAX_LENGTH,
} from '../game/playerProfile';
import {
  isSafeProfilePhotoSrc,
  prepareProfilePhotoPreview,
  renderCroppedProfilePhoto,
} from '../game/profilePhotoService';
import {
  computePubgRankInfo,
  computeRpLevelInfo,
  MAX_RP_LEVEL,
  RankAndMissionsState,
} from '../game/rankAndMissions';
import { AccountAuthForm } from './AccountAuthForm';
import { PerformanceRadarChart } from './PerformanceRadarChart';
import { PROFILE_AVATAR_OPTIONS, ProfileAvatar } from './ProfileAvatar';
import { RankEmblem } from './RankEmblem';

export type ProfileSyncState = 'offline' | 'syncing' | 'synced' | 'error';

interface PlayerProfilePanelProps {
  profile: PlayerStatsProfile;
  customPhotoUrl?: string | null;
  onUpdateProfilePhoto?: (photoUrl: string | null) => void;
  firebaseUser: FirebaseUser | null;
  firestoreAccount: FirestoreAccountSessionUser | null;
  syncState: ProfileSyncState;
  syncError: string | null;
  authBusy: boolean;
  onUpdateIdentity: (username: string, avatarId: string) => void;
  onCreateFirestoreAccount: (
    username: string,
    password: string,
    recoverySecret?: string,
  ) => Promise<void>;
  onSignInFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInGoogle: () => void;
  onSignInGoogleRedirect?: () => void;
  onSignOutGoogle: () => void;
  onManualSync: () => void;
  rankAndMissions?: RankAndMissionsState;
  onOpenRankAndMissions?: () => void;
}

export function PlayerProfilePanel({
  profile,
  customPhotoUrl = null,
  onUpdateProfilePhoto,
  firebaseUser,
  firestoreAccount,
  syncState,
  syncError,
  authBusy,
  onUpdateIdentity,
  onCreateFirestoreAccount,
  onSignInFirestoreAccount,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onSignOutGoogle,
  onManualSync,
  rankAndMissions,
  onOpenRankAndMissions,
}: PlayerProfilePanelProps) {
  const hasCloudAccount = Boolean(firebaseUser || firestoreAccount);
  const [draftName, setDraftName] = useState(profile.username);
  const [savedToast, setSavedToast] = useState(false);
  const [photoEditorSrc, setPhotoEditorSrc] = useState<string | null>(null);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSavedMsg, setPhotoSavedMsg] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftName(profile.username);
  }, [profile.username]);

  const googlePhotoUrl =
    firebaseUser?.photoURL && isSafeProfilePhotoSrc(firebaseUser.photoURL)
      ? firebaseUser.photoURL
      : null;

  const showPhotoSavedFeedback = (msg: string) => {
    setPhotoSavedMsg(msg);
    window.setTimeout(() => setPhotoSavedMsg(null), 2200);
  };

  const handleSelectPhotoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const preview = await prepareProfilePhotoPreview(file);
      setPhotoEditorSrc(preview);
      setPhotoZoom(1);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Could not open this photo. Try a JPG, PNG, or WebP image.',
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSaveCroppedPhoto = async () => {
    if (!photoEditorSrc || !onUpdateProfilePhoto) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const cropped = await renderCroppedProfilePhoto(photoEditorSrc, {
        zoom: photoZoom,
        outputSize: 256,
      });
      onUpdateProfilePhoto(cropped);
      setPhotoEditorSrc(null);
      setPhotoZoom(1);
      showPhotoSavedFeedback('Profile picture updated');
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Could not save profile picture right now.',
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleUseGooglePhoto = () => {
    if (!googlePhotoUrl || !onUpdateProfilePhoto) return;
    setPhotoError(null);
    setPhotoEditorSrc(null);
    onUpdateProfilePhoto(googlePhotoUrl);
    showPhotoSavedFeedback('Google photo applied');
  };

  const handleRemoveCustomPhoto = () => {
    if (!onUpdateProfilePhoto) return;
    setPhotoError(null);
    setPhotoEditorSrc(null);
    onUpdateProfilePhoto(null);
    showPhotoSavedFeedback('Switched back to village portrait');
  };

  const mapEarnedStars = getTotalEarnedStars(profile);
  const bonusStars = rankAndMissions?.bonusStars ?? 0;
  const totalEarnedStars = mapEarnedStars + bonusStars;
  const maxStars = TOTAL_LEVELS * 3;
  const completedCount = profile.completedLevels.length;
  const rankInfo = rankAndMissions
    ? computePubgRankInfo(rankAndMissions.rankPoints)
    : null;
  const rpInfo = rankAndMissions
    ? computeRpLevelInfo(rankAndMissions.rpTotal)
    : null;
  const winRate =
    profile.matchesPlayed > 0
      ? Math.round((profile.matchesWon / profile.matchesPlayed) * 100)
      : 0;

  const handleSaveUsername = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = clampUsername(draftName, profile.username);
    setDraftName(cleaned);
    onUpdateIdentity(cleaned, profile.avatarId);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1600);
  };

  const handlePickAvatar = (avatarId: string) => {
    const cleaned = clampUsername(draftName, profile.username);
    onUpdateIdentity(cleaned, avatarId);
    if (customPhotoUrl && onUpdateProfilePhoto) {
      onUpdateProfilePhoto(null);
    }
  };

  return (
    <div className="mt-2 sm:mt-3 space-y-2.5 text-xs">
      {/* Hidden file inputs for gallery upload & direct camera capture */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleSelectPhotoFile(e)}
        className="sr-only"
        aria-label="Upload profile picture from device"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        onChange={(e) => void handleSelectPhotoFile(e)}
        className="sr-only"
        aria-label="Take profile picture with camera"
      />

      {/* 1. Profile Identity Card: Picture, Upload, Username & Online Sync Status */}
      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 p-2.5 sm:p-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            aria-label="Change profile picture"
            title="Upload a profile picture"
            className="group relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
          >
            <ProfileAvatar
              avatarId={profile.avatarId}
              photoUrl={customPhotoUrl}
              alt={`${profile.username} profile picture`}
              sizeClass="w-16 h-16 sm:w-[72px] sm:h-[72px]"
              className="ring-2 ring-amber-300/45 group-hover:ring-amber-300 transition-all"
            />
            <span className="absolute -bottom-0.5 -right-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full border border-amber-200/70 bg-[#d96b27] text-white shadow-md group-hover:bg-[#e57731] transition-colors">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold text-amber-300/90">
                Player Profile
              </span>
              {hasCloudAccount ? (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                    syncState === 'syncing'
                      ? 'text-amber-300'
                      : syncState === 'error'
                        ? 'text-rose-300'
                        : 'text-emerald-300'
                  }`}
                >
                  <Cloud className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {syncState === 'syncing'
                    ? 'Syncing...'
                    : syncState === 'error'
                      ? 'Sync Issue'
                      : 'Firestore Synced'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-100/60">
                  <CloudOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Local Save
                </span>
              )}
            </div>

            <form
              onSubmit={handleSaveUsername}
              className="mt-1.5 flex items-center gap-1.5"
            >
              <input
                type="text"
                aria-label="Player username"
                value={draftName}
                onChange={(e) =>
                  setDraftName(e.target.value.slice(0, PROFILE_USERNAME_MAX_LENGTH))
                }
                maxLength={PROFILE_USERNAME_MAX_LENGTH}
                placeholder="Enter username"
                className="flex-1 min-w-0 min-h-[36px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-bold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 min-h-[36px] rounded-lg bg-[#d96b27] hover:bg-[#e57731] px-3 py-1 text-[11px] font-bold text-white transition-colors shrink-0 cursor-pointer"
              >
                {savedToast ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save</span>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Custom Profile Picture Upload & Camera Actions */}
        {onUpdateProfilePhoto && (
          <div className="mt-3 pt-2.5 border-t border-amber-100/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-amber-200/95">
                Your Profile Picture
              </span>
              <span className="text-[10px] text-amber-100/60">
                {customPhotoUrl
                  ? 'Custom photo active · Under 2 MB'
                  : 'JPG, PNG or WebP · Under 2 MB'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => galleryInputRef.current?.click()}
                className="flex-1 min-w-[125px] inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-300/45 px-3 py-1.5 text-[11px] font-bold text-amber-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{customPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </button>

              <button
                type="button"
                disabled={photoBusy}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-amber-100/20 bg-[#22160f] hover:bg-[#312016] px-3 py-1.5 text-[11px] font-bold text-amber-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Camera</span>
              </button>

              {googlePhotoUrl && customPhotoUrl !== googlePhotoUrl && (
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={handleUseGooglePhoto}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-emerald-400/35 bg-emerald-950/40 hover:bg-emerald-900/50 px-3 py-1.5 text-[11px] font-bold text-emerald-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <span>Use Google Photo</span>
                </button>
              )}

              {customPhotoUrl && (
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={handleRemoveCustomPhoto}
                  aria-label="Remove custom profile picture"
                  className="inline-flex items-center justify-center gap-1 min-h-[40px] rounded-xl border border-rose-400/30 bg-rose-950/35 hover:bg-rose-900/50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {photoError && (
              <div className="rounded-lg border border-rose-400/40 bg-rose-950/65 px-2.5 py-1.5 text-[11px] text-rose-100">
                {photoError}
              </div>
            )}

            {photoSavedMsg && (
              <div className="rounded-lg border border-emerald-400/35 bg-emerald-950/55 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200">
                {photoSavedMsg}
              </div>
            )}

            {/* Interactive Square Crop & Zoom Preview */}
            {photoEditorSrc && (
              <div className="rounded-xl border border-amber-300/45 bg-[#100a07] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-200">
                    Adjust Profile Picture
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoEditorSrc(null);
                      setPhotoZoom(1);
                    }}
                    aria-label="Cancel photo edit"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-200/75 hover:text-amber-50 hover:bg-amber-200/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-amber-300/70 bg-[#1c120b] shrink-0 shadow-lg">
                    <img
                      src={photoEditorSrc}
                      alt="Profile picture preview"
                      className="h-full w-full object-cover transition-transform duration-150"
                      style={{ transform: `scale(${photoZoom})` }}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-amber-100/80">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <ZoomIn className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                        <span>Zoom</span>
                      </span>
                      <span className="font-mono tabular-nums text-amber-200">
                        {photoZoom.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={2.4}
                      step={0.1}
                      value={photoZoom}
                      onChange={(e) => setPhotoZoom(parseFloat(e.target.value))}
                      aria-label="Profile picture zoom"
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => void handleSaveCroppedPhoto()}
                        className="flex-1 inline-flex items-center justify-center gap-1 min-h-[38px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{photoBusy ? 'Saving...' : 'Use Photo'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={photoBusy}
                        onClick={() => {
                          setPhotoEditorSrc(null);
                          setPhotoZoom(1);
                        }}
                        className="inline-flex items-center justify-center min-h-[38px] rounded-xl border border-amber-100/20 bg-[#1e140e] hover:bg-[#2a1c13] px-3 py-1.5 text-xs font-semibold text-amber-100 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Village Portrait Presets Selector */}
        <div className="mt-2.5 pt-2.5 border-t border-amber-100/10">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-semibold text-amber-200/90">
              Or Pick a Village Portrait
            </span>
            <span className="text-[10px] text-amber-100/55">
              12 Portraits
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {PROFILE_AVATAR_OPTIONS.map((av) => {
              const selected = !customPhotoUrl && profile.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handlePickAvatar(av.id)}
                  aria-label={`Choose ${av.label} avatar`}
                  aria-pressed={selected}
                  title={av.label}
                  className={`flex flex-col items-center justify-center rounded-lg border py-1 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    selected
                      ? 'bg-amber-500/25 border-amber-300 scale-[1.03]'
                      : 'bg-[#100a07]/85 border-amber-100/12 hover:border-amber-200/35'
                  }`}
                >
                  <ProfileAvatar avatarId={av.id} sizeClass="w-7 h-7" />
                  <span className="mt-0.5 text-[8.5px] font-semibold text-amber-100/85 truncate max-w-full px-0.5">
                    {av.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Online Cross-Device Cloud Sync (Firestore Account / Google) */}
      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck
              className="w-4 h-4 text-amber-300 shrink-0"
              aria-hidden="true"
            />
            <span className="text-[11px] font-bold text-amber-50 truncate">
              Firestore Account &amp; Cloud Sync
            </span>
          </div>
          {hasCloudAccount && (
            <span className="text-[10px] font-semibold text-emerald-300 shrink-0">
              Online Active
            </span>
          )}
        </div>

        {hasCloudAccount && syncError && (
          <div className="mt-1.5 rounded-lg border border-rose-400/40 bg-rose-950/75 px-2.5 py-1.5 text-[10.5px] text-rose-100">
            {syncError}
          </div>
        )}

        {hasCloudAccount ? (
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0f0906] border border-amber-100/10 px-2.5 py-1.5">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-amber-50 truncate">
                  {firebaseUser
                    ? firebaseUser.displayName || profile.username
                    : profile.username}
                </div>
                <div className="text-[10px] text-amber-100/60 truncate">
                  {firebaseUser
                    ? firebaseUser.email || 'Google Account Connected'
                    : `@${firestoreAccount?.usernameLower} · Firestore Account`}
                </div>
              </div>
              <button
                type="button"
                onClick={onManualSync}
                disabled={syncState === 'syncing'}
                aria-label="Sync statistics now"
                className="inline-flex items-center gap-1 min-h-[28px] rounded-lg border border-amber-200/25 bg-[#231710] hover:bg-[#2f1f16] px-2 py-1 text-[10.5px] font-semibold text-amber-200 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3 h-3 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Sync</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onSignOutGoogle}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-1.5 min-h-[34px] rounded-lg border border-amber-100/15 bg-[#1e140e] hover:bg-[#2d1812] px-3 py-1 text-[11px] font-semibold text-amber-100/85 transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="mt-1.5">
            <p className="text-[10.5px] text-amber-100/70 leading-snug">
              Create a free Firestore account with a username and password to save your profile, stats, unlocked maps, stars, and global leaderboard rank across devices.
            </p>
            <AccountAuthForm
              authBusy={authBusy}
              errorMessage={syncError}
              defaultUsername={profile.username}
              onCreateFirestoreAccount={onCreateFirestoreAccount}
              onSignInFirestoreAccount={onSignInFirestoreAccount}
              onSignInGoogle={onSignInGoogle}
              onSignInGoogleRedirect={onSignInGoogleRedirect}
            />
          </div>
        )}
      </div>

      {/* 2b. Competitive Points & Rank Summary */}
      {rankAndMissions && rankInfo && rpInfo && (
        <div className="rounded-xl border border-amber-300/35 bg-gradient-to-br from-amber-500/12 via-[#1c120b] to-[#150e0a] p-3 sm:p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <RankEmblem
                tierId={rankInfo.tier.id}
                division={rankInfo.division}
                size="lg"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-amber-200/80">
                  Season {rankAndMissions.seasonNumber} Points
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-amber-50 tabular-nums leading-none">
                    {rankInfo.points.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-amber-300">PTS</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-100/80 tabular-nums">
                  <span className={`font-bold ${rankInfo.tier.textClass}`}>
                    {rankInfo.label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>RP {rpInfo.level}/{MAX_RP_LEVEL}</span>
                </div>
                {rankAndMissions.equippedTitle && (
                  <div className="mt-0.5 text-[10.5px] font-semibold text-amber-300/90 truncate">
                    Title: {rankAndMissions.equippedTitle}
                  </div>
                )}
              </div>
            </div>

            {onOpenRankAndMissions && (
              <button
                type="button"
                onClick={onOpenRankAndMissions}
                className="inline-flex items-center justify-center min-h-[42px] rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-extrabold text-[#1c1108] shadow-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Open Points
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Player Statistics Summary */}
      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 p-2.5 sm:p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span className="text-[11px] font-bold text-amber-50">
              Match Statistics
            </span>
          </div>
          <span className="text-[10px] font-mono tabular-nums font-semibold text-amber-300">
            {winRate}% Win Rate
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <div className="rounded-lg border border-amber-100/10 bg-[#0f0906] px-2 py-1.5 text-center">
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-amber-50">
              {profile.matchesPlayed}
            </div>
            <div className="text-[9.5px] text-amber-100/65 leading-tight">
              Matches Played
            </div>
          </div>

          <div className="rounded-lg border border-emerald-400/20 bg-emerald-950/35 px-2 py-1.5 text-center">
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-emerald-300">
              {profile.matchesWon}
            </div>
            <div className="text-[9.5px] text-emerald-200/80 leading-tight">
              Total Wins
            </div>
          </div>

          <div className="rounded-lg border border-rose-400/20 bg-rose-950/30 px-2 py-1.5 text-center">
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-rose-300">
              {profile.matchesLost}
            </div>
            <div className="text-[9.5px] text-rose-200/75 leading-tight">
              Losses
            </div>
          </div>

          <div className="rounded-lg border border-amber-300/25 bg-amber-950/30 px-2 py-1.5 text-center">
            <div className="inline-flex items-center justify-center gap-1 font-mono text-sm sm:text-base font-bold tabular-nums text-amber-300">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{profile.currentWinStreak}</span>
            </div>
            <div className="text-[9.5px] text-amber-100/70 leading-tight">
              Win Streak
            </div>
            <div className="text-[8.5px] text-amber-200/55 tabular-nums">
              Best: {profile.bestWinStreak}
            </div>
          </div>

          <div className="rounded-lg border border-amber-100/10 bg-[#0f0906] px-2 py-1.5 text-center">
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-orange-300">
              {profile.timesAsSeeker}
            </div>
            <div className="text-[9.5px] text-amber-100/65 leading-tight">
              Times Seeker
            </div>
          </div>

          <div className="rounded-lg border border-amber-100/10 bg-[#0f0906] px-2 py-1.5 text-center">
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-sky-300">
              {profile.successfulHidingRounds}
            </div>
            <div className="text-[9.5px] text-amber-100/65 leading-tight">
              Hides Won
            </div>
          </div>
        </div>
      </div>

      {/* 3b. Performance Distribution Radar Chart */}
      <PerformanceRadarChart profile={profile} />

      {/* 4. Unlocked Maps, Completed Levels & Earned Stars */}
      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/90 p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
            <span className="text-[11px] font-bold text-amber-50">
              Maps &amp; Earned Stars
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono tabular-nums">
            <span className="text-amber-200/90">
              Maps {profile.unlockedLevel}/{TOTAL_LEVELS}
            </span>
            <span className="text-emerald-300">
              Done {completedCount}/{TOTAL_LEVELS}
            </span>
            <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold">
              <Star className="w-3 h-3 fill-amber-300" aria-hidden="true" />
              {mapEarnedStars}/{maxStars}
              {bonusStars > 0 ? ` (+${bonusStars})` : ''}
            </span>
          </div>
        </div>
        {bonusStars > 0 && (
          <div className="mb-2 text-[10px] text-amber-200/75 tabular-nums">
            Total Stars: {totalEarnedStars} ({mapEarnedStars} from maps + {bonusStars} from Daily Missions &amp; RP)
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {LEVEL_CONFIGS.map((lvl) => {
            const isUnlocked = lvl.id <= profile.unlockedLevel;
            const isCompleted = profile.completedLevels.includes(lvl.id);
            const stars = profile.levelStars[String(lvl.id)] ?? 0;

            return (
              <div
                key={lvl.id}
                className={`rounded-lg border px-2 py-1.5 ${
                  isCompleted
                    ? 'border-emerald-400/30 bg-emerald-950/25'
                    : isUnlocked
                      ? 'border-amber-100/15 bg-[#0f0906]'
                      : 'border-amber-100/8 bg-[#0b0705]/70 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-amber-300">
                    L{lvl.id}
                  </span>
                  {isUnlocked ? (
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${stars} of 3 stars`}
                    >
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            idx <= stars
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-amber-100/20'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  ) : (
                    <Lock
                      className="w-3 h-3 text-amber-100/45"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-amber-50 truncate">
                  {lvl.name}
                </div>
                <div className="text-[9.5px] text-amber-100/60">
                  {isCompleted
                    ? 'Completed'
                    : isUnlocked
                      ? 'Unlocked'
                      : `Locked (Win L${lvl.id - 1})`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
