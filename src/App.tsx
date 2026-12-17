import {
  onAuthStateChanged,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bell,
  Bike,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Compass,
  Copy,
  Crown,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Gauge,
  Gift,
  Hand,
  Handshake,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Music,
  Play,
  Power,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Star,
  Target,
  Trophy,
  Unlock,
  User,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CircularMinimap } from './components/CircularMinimap';
import { FriendsPanel } from './components/FriendsPanel';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import {
  PlayerProfilePanel,
  ProfileSyncState,
} from './components/PlayerProfilePanel';
import { PlayerRanksPanel } from './components/PlayerRanksPanel';
import { PrivacySafetyPanel } from './components/PrivacySafetyPanel';
import { ProfileAvatar } from './components/ProfileAvatar';
import {
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';
import {
  RankAndMissionsPanel,
  RankPanelTab,
} from './components/RankAndMissionsPanel';
import { RankEmblem } from './components/RankEmblem';
import { RoomInviteCodeModal } from './components/RoomInviteCodeModal';
import { TouchJoystick } from './components/TouchJoystick';
import {
  WhatsAppInviteButton,
  WhatsAppLogoIcon,
  WhatsAppRoomInvitePanel,
} from './components/WhatsAppInviteButton';
import {
  clearCustomProfilePhoto,
  loadCustomProfilePhoto,
  saveCustomProfilePhoto,
} from './game/profilePhotoService';
import {
  applyMatchToRankAndMissions,
  claimDailyMissionReward,
  claimRpMilestoneReward,
  computePubgRankInfo,
  computeRpLevelInfo,
  countClaimableRewards,
  ensureDailyMissionsFresh,
  equipUnlockedRpTitle,
  loadRankAndMissionsState,
  MatchProgressionUpdate,
  MAX_RP_LEVEL,
  RankAndMissionsState,
  saveRankAndMissionsState,
} from './game/rankAndMissions';
import {
  auth,
  checkGoogleRedirectResult,
  signInWithGoogleRedirect,
  signInWithGoogleResilient,
} from './firebase';
import { createDefaultAudioSettings } from './game/audioEngine';
import {
  buildRoomInviteUrl,
  getShareableAppBaseUrl,
  isAiStudioSharedPreviewHost,
  isPrivateAiStudioDevHost,
  parseInviteLinkTarget,
} from './game/inviteUrl';
import {
  CAMERA_MAX_SENSITIVITY,
  CAMERA_MAX_ZOOM,
  CAMERA_MAX_ZOOM_SPEED,
  CAMERA_MIN_SENSITIVITY,
  CAMERA_MIN_ZOOM,
  CAMERA_MIN_ZOOM_SPEED,
  createDefaultCameraSettings,
} from './game/cameraController';
import {
  ACCESSORY_OPTIONS,
  createCustomizationFromPreset,
  getPresetById,
  OUTFIT_COLOR_SWATCHES,
  OUTFIT_STYLE_OPTIONS,
  VILLAGE_CHARACTER_PRESETS,
} from './game/characterPresets';
import {
  CLASSIC_EMOTE_DEFINITIONS,
  EMOTE_DEFINITIONS,
  EmoteType,
  filterChatMessage,
  FUNNY_EMOTE_DEFINITIONS,
  getEmoteDefinition,
  getLevelSignatureGesture,
  MAX_CHAT_LENGTH,
  MAX_REPORT_DETAILS_LENGTH,
  QUICK_CHAT_MESSAGES,
  REPORT_REASON_OPTIONS,
  ReportReason,
} from './game/chatFilter';
import { ChhupanChhupaiEngine } from './game/engine';
import {
  getLevelConfig,
  isLevelUnlocked,
  LEVEL_CONFIGS,
  TOTAL_LEVELS,
} from './game/levels';
import {
  MultiplayerClient,
  MultiplayerConnectionStatus,
} from './game/multiplayerClient';
import {
  ChatMessagePayload,
  MAX_ROOM_PLAYERS,
  MIN_ONLINE_PLAYERS_TO_START,
  MultiplayerRoomSnapshot,
  PlayerEmotePayload,
  PlayerLiveStatus,
} from './game/multiplayerTypes';
import {
  acceptFriendRequest,
  BlockedRecord,
  blockPlayer,
  cancelFriendRequest,
  declineFriendRequest,
  DirectoryPlayer,
  FriendRecord,
  FriendRequestRecord,
  removeFriend,
  respondToRoomInvite,
  RoomInviteRecord,
  searchPlayersByUsername,
  sendFriendRequest,
  sendRoomInviteToFriend,
  subscribeBlockedUsers,
  subscribeFriendsWithPresence,
  subscribeIncomingFriendRequests,
  subscribeIncomingRoomInvites,
  subscribeOutgoingFriendRequests,
  unblockPlayer,
  upsertDirectoryPresence,
} from './game/friendsService';
import {
  deleteFirestoreAccountClient,
  fetchFirestoreAccountProfileClient,
  FirestoreAccountSessionUser,
  getFirestoreAccountToken,
  loginWithFirestoreAccount,
  logoutFirestoreAccountClient,
  registerWithFirestoreAccount,
  restoreFirestoreAccountSessionClient,
  syncFirestoreAccountProfileClient,
} from './game/firestoreAccountClient';
import {
  appendMatchToSyncDelta,
  applyMatchOutcomeToProfile,
  clampUsername,
  clearPendingSyncDelta,
  createDefaultPlayerProfile,
  fetchCloudProfile,
  getTotalEarnedStars,
  loadLocalPlayerProfile,
  loadPendingSyncDelta,
  mergeCloudAndPendingDelta,
  migrateLegacyCloudDefaultName,
  PlayerStatsProfile,
  PROFILE_USERNAME_MAX_LENGTH,
  saveCloudProfile,
  saveCloudProfileIdentity,
  saveLocalPlayerProfile,
  savePendingSyncDelta,
  sanitizePlayerProfile,
  subscribeToCloudProfile,
} from './game/playerProfile';
import {
  completeVerifiedSoloMatch,
  getVerifiedAuthToken,
  removeLeaderboardAccountData,
  startVerifiedSoloMatch,
  syncLeaderboardIdentity,
  syncSignedPlayerRankProfile,
} from './game/leaderboardService';
import {
  createDefaultPrivacySettings,
  deleteUserAccountAndData,
  fetchCloudPrivacySettings,
  loadLocalPrivacySettings,
  PlayerReportReason,
  PlayerReportRecord,
  PrivacySafetySettings,
  saveCloudPrivacySettings,
  saveLocalPrivacySettings,
  submitPlayerReport,
  subscribeMySubmittedReports,
  subscribePrivacySettings,
} from './game/privacyService';
import {
  AccessoryType,
  AudioSettings,
  CameraSettings,
  CharacterCustomization,
  CharacterPreset,
  GraphicsQuality,
  HudSnapshot,
  MinimapFrame,
  OutfitStyle,
  PubgGraphicStyle,
  TeamRole,
  VehicleType,
} from './game/types';
import {
  getPubgStylePreset,
  loadInitialGraphicsStyle,
  PUBG_GRAPHIC_STYLE_LIST,
  PUBG_QUALITY_OPTIONS,
} from './game/pubgGraphics';

const GRAPHICS_QUALITY_OPTIONS = PUBG_QUALITY_OPTIONS;

const PUBG_CANVAS_FILTER_CLASS: Record<PubgGraphicStyle, string> = {
  realistic: '[filter:contrast(1.08)_saturate(0.95)_brightness(1.01)]',
  classic: '[filter:contrast(1.04)_saturate(1.02)]',
  colorful: '[filter:contrast(1.07)_saturate(1.15)_brightness(1.02)]',
  movie: '[filter:contrast(1.15)_saturate(0.85)_brightness(0.98)]',
};

const PUBG_VIGNETTE_CLASS: Record<PubgGraphicStyle, string> = {
  realistic:
    'bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(8,11,16,0.34)_100%)]',
  classic:
    'bg-[radial-gradient(ellipse_at_center,transparent_64%,rgba(12,10,8,0.22)_100%)]',
  colorful:
    'bg-[radial-gradient(ellipse_at_center,transparent_68%,rgba(8,14,20,0.18)_100%)]',
  movie:
    'bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(6,8,12,0.52)_100%)]',
};

const INITIAL_PROFILE: PlayerStatsProfile = loadLocalPlayerProfile();

const BASE_CUSTOMIZATION: CharacterCustomization =
  createCustomizationFromPreset(VILLAGE_CHARACTER_PRESETS[0]);

const INITIAL_CUSTOMIZATION: CharacterCustomization = {
  ...BASE_CUSTOMIZATION,
  name: INITIAL_PROFILE.identityCustomized
    ? INITIAL_PROFILE.username
    : BASE_CUSTOMIZATION.name,
};

const INITIAL_HUD: HudSnapshot = {
  phase: 'start',
  playerRole: 'hider',
  playerName: INITIAL_CUSTOMIZATION.name,
  winner: null,
  timeRemaining: 180,
  countdownSeconds: 12,
  isHiding: false,
  playerCaught: false,
  isExploringSchool: false,
  isSpectating: false,
  spectatingTargetId: null,
  spectatingName: null,
  spectatingRole: null,
  spectatingCanCycle: false,
  spectateCameraMode: 'follow',
  spectateTargets: [],
  canTag: false,
  tagTargetName: null,
  canSlapHider: false,
  slapTargetName: null,
  canSlapNpc: false,
  slapNpcLabel: null,
  canRingTempleBell: false,
  templeBellLabel: null,
  canPumpWater: false,
  handPumpLabel: null,
  canHandshake: false,
  handshakeTargetName: null,
  canSit: false,
  isSitting: false,
  seatLabel: null,
  activeVehicle: null,
  vehicleTimeRemaining: 5,
  vehicleMaxTime: 5,
  canDriveVehicle: false,
  nearbyVehicleType: null,
  nearbyVehicleLabel: null,
  nearestDistance: 12,
  seekerMode: 'counting',
  hidingSpotLabel: null,
  remainingHiders: 4,
  totalHiders: 4,
  caughtCount: 0,
  participants: [],
  eventBanner: null,
  cameraSettings: createDefaultCameraSettings(),
  audioSettings: createDefaultAudioSettings(),
  graphicsQuality: 'medium',
  graphicsStyle: loadInitialGraphicsStyle(),
  currentLevelId: 1,
  unlockedLevel: INITIAL_PROFILE.unlockedLevel,
  newlyUnlockedLevel: null,
  levelName: LEVEL_CONFIGS[0].name,
  difficultyLabel: LEVEL_CONFIGS[0].difficultyLabel,
  webglError: null,
  matchResult: null,
};

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatLiveStatus(status: PlayerLiveStatus): {
  label: string;
  toneClass: string;
} {
  switch (status) {
    case 'counting':
      return { label: 'Counting', toneClass: 'text-amber-300' };
    case 'seeking':
      return { label: 'Seeking', toneClass: 'text-orange-300' };
    case 'hiding':
      return { label: 'Hiding', toneClass: 'text-emerald-300' };
    case 'moving':
      return { label: 'Moving', toneClass: 'text-sky-300' };
    case 'caught':
      return { label: 'Caught', toneClass: 'text-rose-300' };
    default:
      return { label: 'Ready', toneClass: 'text-amber-100/75' };
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChhupanChhupaiEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const liveStatusRef = useRef<Record<string, PlayerLiveStatus>>({});
  const mutedPlayerIdsRef = useRef<Record<string, boolean>>({});
  const localOnlinePlayerIdRef = useRef<string | null>(null);
  const showChatDrawerRef = useRef(false);
  const hudChatFeedRef = useRef<HTMLDivElement | null>(null);
  const lobbyChatFeedRef = useRef<HTMLDivElement | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [chosenRole, setChosenRole] = useState<TeamRole>('hider');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(
    INITIAL_HUD.currentLevelId,
  );
  const [customization, setCustomization] = useState<CharacterCustomization>(
    INITIAL_CUSTOMIZATION,
  );
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [showCameraSettings, setShowCameraSettings] = useState(false);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [showOnlineRoster, setShowOnlineRoster] = useState(true);
  const [showSpectatorPicker, setShowSpectatorPicker] = useState(false);
  const [initialInviteTarget] = useState(() => parseInviteLinkTarget());
  const [startScreen, setStartScreen] = useState<
    | 'menu'
    | 'levels'
    | 'character'
    | 'online'
    | 'settings'
    | 'profile'
    | 'friends'
    | 'privacy'
    | 'leaderboard'
    | 'ranks'
    | 'player_ranks'
  >(() => (initialInviteTarget.openMultiplayer ? 'online' : 'menu'));
  const startScreenRef = useRef(startScreen);
  startScreenRef.current = startScreen;
  const [rankPanelTab, setRankPanelTab] = useState<RankPanelTab>('points');
  const [privacyReturnScreen, setPrivacyReturnScreen] = useState<
    'menu' | 'settings' | 'friends'
  >('settings');
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [leaderboardRefreshToken, setLeaderboardRefreshToken] = useState(0);
  const activeSoloSessionIdRef = useRef<string | null>(null);

  // Player Profile, Statistics & Cross-Device Firebase Sync state
  const [playerProfile, setPlayerProfile] =
    useState<PlayerStatsProfile>(INITIAL_PROFILE);
  const profileRef = useRef<PlayerStatsProfile>(INITIAL_PROFILE);
  const [customProfilePhoto, setCustomProfilePhoto] = useState<string | null>(
    () => loadCustomProfilePhoto('guest'),
  );
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firestoreAccount, setFirestoreAccount] =
    useState<FirestoreAccountSessionUser | null>(null);
  const firestoreAccountRef = useRef<FirestoreAccountSessionUser | null>(null);
  const cachedAuthTokenRef = useRef<string | null>(null);
  const [syncState, setSyncState] = useState<ProfileSyncState>('offline');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [offerRedirectFallback, setOfferRedirectFallback] = useState(false);
  const [lastMatchEarnedStars, setLastMatchEarnedStars] = useState(0);
  const [rankAndMissions, setRankAndMissions] = useState<RankAndMissionsState>(() =>
    loadRankAndMissionsState('guest', INITIAL_PROFILE),
  );
  const rankAndMissionsRef = useRef<RankAndMissionsState>(rankAndMissions);
  const [lastMatchProgression, setLastMatchProgression] =
    useState<MatchProgressionUpdate | null>(null);
  const [progressionToast, setProgressionToast] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const progressionToastTimerRef = useRef<number | null>(null);
  const cloudCreatedAtRef = useRef<Timestamp | undefined>(undefined);
  const lastRecordedMatchIdRef = useRef<number>(0);

  // Player Privacy & Safety Settings state
  const [privacySettings, setPrivacySettings] = useState<PrivacySafetySettings>(
    () => loadLocalPrivacySettings(),
  );
  const privacySettingsRef = useRef<PrivacySafetySettings>(privacySettings);
  const [submittedReports, setSubmittedReports] = useState<
    PlayerReportRecord[]
  >([]);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const privacyNoticeTimerRef = useRef<number | null>(null);

  // Friends System state (Firestore real-time friends, requests, blocklist, room invites)
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedRecord[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<
    FriendRequestRecord[]
  >([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<
    FriendRequestRecord[]
  >([]);
  const [incomingRoomInvites, setIncomingRoomInvites] = useState<
    RoomInviteRecord[]
  >([]);
  const [dismissedNotifyIds, setDismissedNotifyIds] = useState<
    Record<string, boolean>
  >({});
  const [friendsNotice, setFriendsNotice] = useState<string | null>(null);
  const [lobbyInvitedMap, setLobbyInvitedMap] = useState<Record<string, boolean>>(
    {},
  );
  const pendingInviteFriendRef = useRef<FriendRecord | null>(null);
  const friendsNoticeTimerRef = useRef<number | null>(null);
  const seenRequestIdsRef = useRef<Set<string>>(new Set());
  const requestStreamReadyRef = useRef(false);

  // Real-time online multiplayer room state
  const [mpStatus, setMpStatus] =
    useState<MultiplayerConnectionStatus>('disconnected');
  const [mpRttMs, setMpRttMs] = useState<number | null>(null);
  const [mpOffline, setMpOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );
  const [onlineRoom, setOnlineRoom] = useState<MultiplayerRoomSnapshot | null>(
    null,
  );
  const [localOnlinePlayerId, setLocalOnlinePlayerId] = useState<string | null>(
    null,
  );
  const [liveStatusMap, setLiveStatusMap] = useState<
    Record<string, PlayerLiveStatus>
  >({});
  const [joinCodeInput, setJoinCodeInput] = useState(
    () => initialInviteTarget.roomCode ?? '',
  );
  const [invitedRoomCode, setInvitedRoomCode] = useState<string | null>(
    () => initialInviteTarget.roomCode,
  );
  const [autoJoiningRoomCode, setAutoJoiningRoomCode] = useState<string | null>(
    () => initialInviteTarget.roomCode,
  );
  const autoJoinedRoomCodeRef = useRef<string | null>(null);
  const [createRoomPin, setCreateRoomPin] = useState('');
  const [joinRoomPin, setJoinRoomPin] = useState('');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomActionBusy, setRoomActionBusy] = useState<'create' | 'join' | null>(
    () => (initialInviteTarget.roomCode ? 'join' : null),
  );
  const [copiedNotice, setCopiedNotice] = useState<'code' | 'link' | null>(
    null,
  );
  const [showInviteModal, setShowInviteModal] = useState(false);
  const closeInviteModalOnJoinRef = useRef(false);

  // Real-time room chat, quick chat, emotes, mute & reporting state
  const [chatMessages, setChatMessages] = useState<ChatMessagePayload[]>([]);
  const [mutedPlayerIds, setMutedPlayerIds] = useState<Record<string, boolean>>(
    {},
  );
  const [reportedPlayerIds, setReportedPlayerIds] = useState<
    Record<string, boolean>
  >({});
  const [chatInput, setChatInput] = useState('');
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [showEmotePicker, setShowEmotePicker] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [reportTarget, setReportTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [reportReason, setReportReason] =
    useState<ReportReason>('inappropriate_chat');
  const [reportDetails, setReportDetails] = useState('');
  const [safetyNotice, setSafetyNotice] = useState<string | null>(null);

  const pushSafetyNotice = useCallback((notice: string) => {
    setSafetyNotice(notice);
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
    }
    safetyTimerRef.current = window.setTimeout(() => {
      setSafetyNotice(null);
      safetyTimerRef.current = null;
    }, 3200);
  }, []);

  // Keep refs & 3D engine mute filter synced with React state
  useEffect(() => {
    mutedPlayerIdsRef.current = mutedPlayerIds;
    const mutedSet = new Set(
      Object.keys(mutedPlayerIds).filter((id) => mutedPlayerIds[id]),
    );
    engineRef.current?.setMutedPlayerIds(mutedSet);
  }, [mutedPlayerIds]);

  useEffect(() => {
    showChatDrawerRef.current = showChatDrawer;
    if (showChatDrawer) {
      setUnreadChatCount(0);
    }
  }, [showChatDrawer]);

  useEffect(() => {
    if (hudChatFeedRef.current) {
      hudChatFeedRef.current.scrollTop = hudChatFeedRef.current.scrollHeight;
    }
    if (lobbyChatFeedRef.current) {
      lobbyChatFeedRef.current.scrollTop = lobbyChatFeedRef.current.scrollHeight;
    }
  }, [chatMessages, showChatDrawer]);

  // Keep invite URL navigation in sync if the URL query/hash changes while open
  useEffect(() => {
    const syncInviteFromLocation = () => {
      const target = parseInviteLinkTarget();
      if (!target.openMultiplayer) return;
      if (target.roomCode) {
        setJoinCodeInput(target.roomCode);
        setInvitedRoomCode(target.roomCode);
        if (autoJoinedRoomCodeRef.current !== target.roomCode) {
          setAutoJoiningRoomCode(target.roomCode);
        }
      }
      setStartScreen('online');
    };

    window.addEventListener('popstate', syncInviteFromLocation);
    window.addEventListener('hashchange', syncInviteFromLocation);
    return () => {
      window.removeEventListener('popstate', syncInviteFromLocation);
      window.removeEventListener('hashchange', syncInviteFromLocation);
    };
  }, []);

  // Clear incoming invite URL params once the player enters a room
  useEffect(() => {
    if (!onlineRoom) return;
    setInvitedRoomCode(null);
    setAutoJoiningRoomCode(null);
    try {
      const url = new URL(window.location.href);
      let mutated = false;
      for (const param of ['room', 'join', 'code', 'screen', 'mode', 'invite']) {
        if (url.searchParams.has(param)) {
          url.searchParams.delete(param);
          mutated = true;
        }
      }
      const rawHash = url.hash.replace(/^#\/?/, '').toLowerCase();
      if (
        rawHash === 'online' ||
        rawHash === 'multiplayer' ||
        rawHash.startsWith('room=') ||
        rawHash.startsWith('join=') ||
        rawHash.startsWith('code=')
      ) {
        url.hash = '';
        mutated = true;
      }
      if (mutated) {
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history errors in restricted frames
    }
  }, [onlineRoom?.code]);

  useEffect(() => {
    engineRef.current?.setStartShowcaseMode(
      startScreen === 'menu' ? 'menu' : 'panel',
    );
  }, [startScreen]);

  useEffect(() => {
    profileRef.current = playerProfile;
  }, [playerProfile]);

  const applyResolvedProfile = useCallback((next: PlayerStatsProfile) => {
    profileRef.current = next;
    setPlayerProfile(next);
    if (!firestoreAccountRef.current) {
      saveLocalPlayerProfile(next);
    }
    engineRef.current?.setUnlockedLevel(next.unlockedLevel);
    if (next.identityCustomized) {
      setCustomization((prev) => ({
        ...prev,
        name: next.username.slice(0, 16),
      }));
    } else {
      setCustomization((prev) =>
        prev.name.trim().toLowerCase() === 'raju'
          ? { ...prev, name: next.username.slice(0, 16) }
          : prev,
      );
    }
  }, []);

  const syncWithCloudAccount = useCallback(
    async (user: FirebaseUser) => {
      setSyncState('syncing');
      setSyncError(null);
      try {
        const fetched = await fetchCloudProfile(user.uid);
        const currentLocal = profileRef.current;
        const pendingDelta = loadPendingSyncDelta();

        if (!fetched.exists || !fetched.profile) {
          const suggestedName = currentLocal.identityCustomized
            ? currentLocal.username
            : clampUsername(
                user.displayName?.split(' ')[0] || currentLocal.username,
              );
          const initialCloud: PlayerStatsProfile = {
            ...currentLocal,
            username: suggestedName,
            identityCustomized: true,
          };
          await saveCloudProfileIdentity(
            user.uid,
            suggestedName,
            initialCloud.avatarId,
          );
          clearPendingSyncDelta();
          const refreshed = await fetchCloudProfile(user.uid);
          cloudCreatedAtRef.current = refreshed.createdAt;
          applyResolvedProfile({
            ...(refreshed.profile ?? initialCloud),
            matchesPlayed: Math.max(
              currentLocal.matchesPlayed,
              refreshed.profile?.matchesPlayed ?? 0,
            ),
            matchesWon: Math.max(
              currentLocal.matchesWon,
              refreshed.profile?.matchesWon ?? 0,
            ),
            matchesLost: Math.max(
              currentLocal.matchesLost,
              refreshed.profile?.matchesLost ?? 0,
            ),
            timesAsSeeker: Math.max(
              currentLocal.timesAsSeeker,
              refreshed.profile?.timesAsSeeker ?? 0,
            ),
            successfulHidingRounds: Math.max(
              currentLocal.successfulHidingRounds,
              refreshed.profile?.successfulHidingRounds ?? 0,
            ),
            currentWinStreak: Math.max(
              currentLocal.currentWinStreak,
              refreshed.profile?.currentWinStreak ?? 0,
            ),
            bestWinStreak: Math.max(
              currentLocal.bestWinStreak,
              refreshed.profile?.bestWinStreak ?? 0,
            ),
            unlockedLevel: Math.max(
              currentLocal.unlockedLevel,
              refreshed.profile?.unlockedLevel ?? 1,
            ),
            completedLevels:
              currentLocal.completedLevels.length > 0
                ? currentLocal.completedLevels
                : (refreshed.profile?.completedLevels ?? []),
            levelStars:
              Object.keys(currentLocal.levelStars).length > 0
                ? currentLocal.levelStars
                : (refreshed.profile?.levelStars ?? {}),
            identityCustomized: true,
          });
        } else {
          cloudCreatedAtRef.current = fetched.createdAt;
          const rawMerged = mergeCloudAndPendingDelta(
            fetched.profile,
            currentLocal,
            pendingDelta,
          );
          const { profile: merged } = migrateLegacyCloudDefaultName(rawMerged);
          const identityChanged =
            merged.username !== fetched.profile.username ||
            merged.avatarId !== fetched.profile.avatarId;

          if (identityChanged) {
            await saveCloudProfileIdentity(
              user.uid,
              merged.username,
              merged.avatarId,
              fetched.createdAt,
            );
          }
          clearPendingSyncDelta();
          applyResolvedProfile(merged);
        }
        setSyncState('synced');
      } catch (err) {
        setSyncState('error');
        setSyncError(
          err instanceof Error && err.message.includes('offline')
            ? 'Offline: stats saved locally and will sync when connected.'
            : 'Could not sync right now. Stats remain saved on this device.',
        );
      }
    },
    [applyResolvedProfile],
  );

  useEffect(() => {
    privacySettingsRef.current = privacySettings;
  }, [privacySettings]);

  // Firebase Auth, Real-Time Cloud Profile Sync, Privacy & Friends Listeners
  useEffect(() => {
    let snapshotUnsub: (() => void) | null = null;
    let privacyUnsub: (() => void) | null = null;
    let reportsUnsub: (() => void) | null = null;
    let friendsUnsub: (() => void) | null = null;
    let blockedUnsub: (() => void) | null = null;
    let incomingReqUnsub: (() => void) | null = null;
    let outgoingReqUnsub: (() => void) | null = null;
    let invitesUnsub: (() => void) | null = null;
    let active = true;

    const cleanupUserListeners = () => {
      snapshotUnsub?.();
      snapshotUnsub = null;
      privacyUnsub?.();
      privacyUnsub = null;
      reportsUnsub?.();
      reportsUnsub = null;
      friendsUnsub?.();
      friendsUnsub = null;
      blockedUnsub?.();
      blockedUnsub = null;
      incomingReqUnsub?.();
      incomingReqUnsub = null;
      outgoingReqUnsub?.();
      outgoingReqUnsub = null;
      invitesUnsub?.();
      invitesUnsub = null;
    };

    // Restore persistent account session after Firebase Auth finishes hydrating IndexedDB
    // so neither Google Sign-In nor Username/Password accounts race on cold start.
    void (async () => {
      const [redirectErr] = await Promise.all([
        checkGoogleRedirectResult().catch(() => null),
        auth.authStateReady().catch(() => {}),
      ]);
      if (!active) return;
      if (redirectErr) {
        setSyncError(redirectErr);
      }
      if (auth.currentUser || firestoreAccountRef.current) return;

      const restored = await restoreFirestoreAccountSessionClient();
      if (!active || !restored || auth.currentUser || firestoreAccountRef.current) return;
      firestoreAccountRef.current = restored.account;
      setFirestoreAccount(restored.account);
      applyResolvedProfile(restored.profile);
      setSyncState('synced');
      setSyncError(null);
      setLeaderboardRefreshToken((n) => n + 1);
      void syncSignedPlayerRankProfile({
        username: restored.profile.username,
        avatarId: restored.profile.avatarId,
      }).then((synced) => {
        if (active && synced) {
          reconcileServerRankPoints(
            restored.account.uid,
            synced.rankPoints,
            synced.peakRankPoints,
          );
        }
      });
    })();

    const authUnsub = onAuthStateChanged(auth, (user) => {
      cleanupUserListeners();
      if (!active) return;

      if (!user) {
        setFirebaseUser(null);
        cloudCreatedAtRef.current = undefined;
        if (!firestoreAccountRef.current) {
          setSyncState('offline');
        }
        setFriends([]);
        setBlockedUsers([]);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setIncomingRoomInvites([]);
        setSubmittedReports([]);
        seenRequestIdsRef.current.clear();
        requestStreamReadyRef.current = false;
        return;
      }

      // If signing in with Google, clear any active standalone Firestore account session
      if (firestoreAccountRef.current) {
        void logoutFirestoreAccountClient();
        firestoreAccountRef.current = null;
        setFirestoreAccount(null);
      }
      setAuthBusy(false);
      setSyncError(null);
      setOfferRedirectFallback(false);
      setFirebaseUser(user);
      void syncWithCloudAccount(user).then(async () => {
        if (!active || auth.currentUser?.uid !== user.uid) return;

        try {
          const cloudPrivacy = await fetchCloudPrivacySettings(user.uid);
          if (cloudPrivacy) {
            privacySettingsRef.current = cloudPrivacy;
            setPrivacySettings(cloudPrivacy);
            saveLocalPrivacySettings(cloudPrivacy);
          } else {
            await saveCloudPrivacySettings(
              user.uid,
              privacySettingsRef.current,
            );
          }
        } catch {
          // Keep local privacy settings fallback if offline
        }

        if (!active || auth.currentUser?.uid !== user.uid) return;
        const resolved = profileRef.current;
        void syncSignedPlayerRankProfile({
          username: resolved.username,
          avatarId: resolved.avatarId,
        }).then((synced) => {
          if (!active || auth.currentUser?.uid !== user.uid) return;
          if (synced) {
            reconcileServerRankPoints(
              user.uid,
              synced.rankPoints,
              synced.peakRankPoints,
            );
          }
          setLeaderboardRefreshToken((n) => n + 1);
        });
        void upsertDirectoryPresence(
          user.uid,
          resolved.username,
          resolved.avatarId,
          document.visibilityState !== 'hidden',
          privacySettingsRef.current,
        ).catch(() => {});

        snapshotUnsub = subscribeToCloudProfile(
          user.uid,
          (remoteProfile, createdAt) => {
            cloudCreatedAtRef.current = createdAt;
            applyResolvedProfile(remoteProfile);
            setSyncState('synced');
          },
        );

        privacyUnsub = subscribePrivacySettings(user.uid, (remotePrivacy) => {
          privacySettingsRef.current = remotePrivacy;
          setPrivacySettings(remotePrivacy);
          saveLocalPrivacySettings(remotePrivacy);
        });

        reportsUnsub = subscribeMySubmittedReports(
          user.uid,
          setSubmittedReports,
        );

        friendsUnsub = subscribeFriendsWithPresence(user.uid, setFriends);
        blockedUnsub = subscribeBlockedUsers(user.uid, setBlockedUsers);
        incomingReqUnsub = subscribeIncomingFriendRequests(user.uid, (reqs) => {
          if (requestStreamReadyRef.current) {
            const hasBrandNew = reqs.some(
              (r) => !seenRequestIdsRef.current.has(r.id),
            );
            if (hasBrandNew) {
              engineRef.current?.playUiClick();
            }
          } else {
            requestStreamReadyRef.current = true;
          }
          for (const r of reqs) {
            seenRequestIdsRef.current.add(r.id);
          }
          setIncomingFriendRequests(reqs);
        });
        outgoingReqUnsub = subscribeOutgoingFriendRequests(
          user.uid,
          setOutgoingFriendRequests,
        );
        invitesUnsub = subscribeIncomingRoomInvites(
          user.uid,
          setIncomingRoomInvites,
        );
      });
    });

    return () => {
      active = false;
      authUnsub();
      cleanupUserListeners();
      if (friendsNoticeTimerRef.current !== null) {
        window.clearTimeout(friendsNoticeTimerRef.current);
      }
      if (privacyNoticeTimerRef.current !== null) {
        window.clearTimeout(privacyNoticeTimerRef.current);
      }
    };
  }, [applyResolvedProfile, syncWithCloudAccount]);

  // Directory presence sync & live online heartbeat (respects Appear Offline & Hide Profile privacy)
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;

    const pushPresence = (online: boolean) => {
      const p = profileRef.current;
      void upsertDirectoryPresence(
        uid,
        p.username,
        p.avatarId,
        online,
        privacySettingsRef.current,
      ).catch(() => {});
    };

    pushPresence(document.visibilityState !== 'hidden');

    const heartbeat = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        pushPresence(true);
      }
    }, 45_000);

    const onVisibility = () => {
      pushPresence(document.visibilityState !== 'hidden');
    };
    const onPageHide = () => {
      pushPresence(false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [
    firebaseUser,
    playerProfile.username,
    playerProfile.avatarId,
    privacySettings,
  ]);

  // Auto-send queued friend invite once a freshly created room code arrives
  useEffect(() => {
    if (!onlineRoom || !firebaseUser) return;
    setLobbyInvitedMap({});
    const targetFriend = pendingInviteFriendRef.current;
    if (!targetFriend) return;
    pendingInviteFriendRef.current = null;

    void sendRoomInviteToFriend(
      firebaseUser.uid,
      playerProfile.username,
      playerProfile.avatarId,
      targetFriend.uid,
      onlineRoom.code,
      onlineRoom.levelId,
    )
      .then(() => {
        setLobbyInvitedMap((prev) => ({ ...prev, [targetFriend.uid]: true }));
        pushSafetyNotice(
          `Room ${onlineRoom.code} created & invited ${targetFriend.username}!`,
        );
      })
      .catch(() => {});
  }, [
    onlineRoom?.code,
    firebaseUser,
    playerProfile.username,
    playerProfile.avatarId,
    pushSafetyNotice,
  ]);

  const getCachedAuthTokenSync = useCallback((): string | undefined => {
    return cachedAuthTokenRef.current ?? getFirestoreAccountToken() ?? undefined;
  }, []);

  // Pre-cache verified Auth token so Create/Join Room sends immediately without async token stalls
  useEffect(() => {
    let active = true;
    if (!firebaseUser && !firestoreAccount) {
      cachedAuthTokenRef.current = null;
      return;
    }
    const fsToken = getFirestoreAccountToken();
    if (fsToken) {
      cachedAuthTokenRef.current = fsToken;
    }
    void getVerifiedAuthToken().then((token) => {
      if (active && token) {
        cachedAuthTokenRef.current = token;
      }
    });
    return () => {
      active = false;
    };
  }, [firebaseUser, firestoreAccount]);

  // Pre-warm multiplayer WebSocket as soon as player opens Online/Friends panels so Create/Join is instant
  useEffect(() => {
    if (
      startScreen === 'online' ||
      startScreen === 'friends' ||
      Boolean(onlineRoom) ||
      Boolean(invitedRoomCode)
    ) {
      mpClientRef.current?.ensureConnected();
    }
  }, [startScreen, onlineRoom, invitedRoomCode]);

  // Attach verified Auth token (Google or Firestore Account) to an active online room
  useEffect(() => {
    if ((!firebaseUser && !firestoreAccount) || !onlineRoom?.code) return;
    const syncToken = getCachedAuthTokenSync();
    if (syncToken) {
      mpClientRef.current?.identifyAuth(syncToken, profileRef.current.avatarId);
      return;
    }
    void getVerifiedAuthToken().then((token) => {
      if (token) {
        cachedAuthTokenRef.current = token;
        mpClientRef.current?.identifyAuth(token, profileRef.current.avatarId);
      }
    });
  }, [firebaseUser, firestoreAccount, onlineRoom?.code, getCachedAuthTokenSync]);

  const activeProgressionScope =
    firebaseUser?.uid ?? firestoreAccount?.uid ?? 'guest';

  const showProgressionNotice = useCallback(
    (title: string, subtitle: string, durationMs = 4200) => {
      setProgressionToast({ title, subtitle });
      if (progressionToastTimerRef.current !== null) {
        window.clearTimeout(progressionToastTimerRef.current);
      }
      progressionToastTimerRef.current = window.setTimeout(() => {
        setProgressionToast(null);
        progressionToastTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const reconcileServerRankPoints = useCallback(
    (
      scopeId: string,
      serverRankPoints?: number,
      serverPeakRankPoints?: number,
    ) => {
      if (
        typeof serverRankPoints !== 'number' ||
        !Number.isFinite(serverRankPoints)
      ) {
        return;
      }
      const safePoints = Math.max(1000, Math.floor(serverRankPoints));
      const safePeak = Math.max(
        safePoints,
        typeof serverPeakRankPoints === 'number' &&
          Number.isFinite(serverPeakRankPoints)
          ? Math.floor(serverPeakRankPoints)
          : safePoints,
      );
      const prev = rankAndMissionsRef.current;
      if (prev.rankPoints === safePoints && prev.peakRankPoints === safePeak) {
        return;
      }
      const next: RankAndMissionsState = {
        ...prev,
        rankPoints: safePoints,
        peakRankPoints: Math.max(prev.peakRankPoints, safePeak),
        lastUpdatedAt: Date.now(),
      };
      rankAndMissionsRef.current = next;
      setRankAndMissions(next);
      saveRankAndMissionsState(next, scopeId);
    },
    [],
  );

  // Keep PUBG Rank, RP Pass, Daily Missions & custom profile photo loaded per active account scope
  useEffect(() => {
    const loaded = ensureDailyMissionsFresh(
      loadRankAndMissionsState(activeProgressionScope, profileRef.current),
    );
    rankAndMissionsRef.current = loaded;
    setRankAndMissions(loaded);
    saveRankAndMissionsState(loaded, activeProgressionScope);
    setCustomProfilePhoto(loadCustomProfilePhoto(activeProgressionScope));
  }, [activeProgressionScope]);

  const handleUpdateProfilePhoto = useCallback(
    (photoUrl: string | null) => {
      engineRef.current?.playUiClick();
      if (photoUrl) {
        try {
          const saved = saveCustomProfilePhoto(activeProgressionScope, photoUrl);
          setCustomProfilePhoto(saved);
        } catch {
          // Storage quota or invalid photo format handled inside Profile panel
        }
      } else {
        clearCustomProfilePhoto(activeProgressionScope);
        setCustomProfilePhoto(null);
      }
    },
    [activeProgressionScope],
  );

  const handleClaimDailyMission = useCallback(
    (missionId: string) => {
      engineRef.current?.playUiClick();
      const outcome = claimDailyMissionReward(
        rankAndMissionsRef.current,
        missionId,
      );
      if (!outcome.claimedMission) return;
      rankAndMissionsRef.current = outcome.nextState;
      setRankAndMissions(outcome.nextState);
      saveRankAndMissionsState(outcome.nextState, activeProgressionScope);
      showProgressionNotice(
        `Daily Mission Claimed!`,
        `${outcome.claimedMission.title} · +${outcome.starsAwarded} ★ & +${outcome.rpAwarded} RP`,
      );
    },
    [activeProgressionScope, showProgressionNotice],
  );

  const handleClaimRpReward = useCallback(
    (rpLevel: number) => {
      engineRef.current?.playUiClick();
      const outcome = claimRpMilestoneReward(
        rankAndMissionsRef.current,
        rpLevel,
      );
      if (!outcome.claimedReward) return;
      rankAndMissionsRef.current = outcome.nextState;
      setRankAndMissions(outcome.nextState);
      saveRankAndMissionsState(outcome.nextState, activeProgressionScope);
      const titleSuffix = outcome.claimedReward.titleReward
        ? ` & "${outcome.claimedReward.titleReward}" title`
        : '';
      showProgressionNotice(
        `RP ${rpLevel} Reward Claimed!`,
        `+${outcome.starsAwarded} ★${titleSuffix}`,
      );
    },
    [activeProgressionScope, showProgressionNotice],
  );

  const handleEquipRpTitle = useCallback(
    (title: string | null) => {
      engineRef.current?.playUiClick();
      const next = equipUnlockedRpTitle(rankAndMissionsRef.current, title);
      rankAndMissionsRef.current = next;
      setRankAndMissions(next);
      saveRankAndMissionsState(next, activeProgressionScope);
    },
    [activeProgressionScope],
  );

  // Record ended match outcome once per matchId into local, cloud profile & verified leaderboard
  useEffect(() => {
    const result = hud.matchResult;
    if (!result || result.matchId <= 0) return;
    if (lastRecordedMatchIdRef.current === result.matchId) return;
    lastRecordedMatchIdRef.current = result.matchId;

    const { nextProfile, earnedStars } = applyMatchOutcomeToProfile(
      profileRef.current,
      result,
    );
    setLastMatchEarnedStars(earnedStars);
    applyResolvedProfile(nextProfile);

    // Update PUBG Rank Rating, RP Pass & Daily Mission progress
    const scope = auth.currentUser?.uid ?? firestoreAccountRef.current?.uid ?? 'guest';
    const progression = applyMatchToRankAndMissions(
      rankAndMissionsRef.current,
      result,
      nextProfile.currentWinStreak,
    );
    rankAndMissionsRef.current = progression.nextState;
    setRankAndMissions(progression.nextState);
    saveRankAndMissionsState(progression.nextState, scope);
    setLastMatchProgression(progression);

    if (progression.newlyCompletedMissions.length > 0) {
      const m = progression.newlyCompletedMissions[0];
      showProgressionNotice(
        `Daily Mission Complete: ${m.title}`,
        `Claim +${m.starReward} ★ & +${m.rpReward} RP!`,
        5200,
      );
    } else if (progression.promoted) {
      showProgressionNotice(
        progression.tierPromoted ? `Tier Promoted: ${progression.nextRank.label}!` : `Ranked Up to ${progression.nextRank.label}!`,
        `+${progression.rankDelta} pts · +${progression.rpGained} RP`,
        4800,
      );
    } else if (progression.rpLeveledUp) {
      showProgressionNotice(
        `RP Rank Up: RP ${progression.nextRpLevel}!`,
        `Check RP Pass to claim milestone rewards.`,
        4500,
      );
    }

    const activeUser = auth.currentUser;
    const activeFirestoreAcc = firestoreAccountRef.current;
    if (!result.isOnline) {
      const sessionId = activeSoloSessionIdRef.current;
      activeSoloSessionIdRef.current = null;
      if ((activeUser || activeFirestoreAcc) && sessionId) {
        if (activeFirestoreAcc) {
          setSyncState('syncing');
        }
        void completeVerifiedSoloMatch({
          sessionId,
          outcome: result.playerWon ? 'win' : 'loss',
          remainingHiders: result.remainingHiders,
          caughtCount: result.caughtCount,
          timeRemaining: result.timeRemaining,
          totalHiders: result.totalHiders,
          playerCaught: result.playerCaught,
          username: nextProfile.username,
          avatarId: nextProfile.avatarId,
        })
          .then((res) => {
            if (res.verified) {
              reconcileServerRankPoints(
                scope,
                res.rankPoints,
                res.peakRankPoints,
              );
              setLeaderboardRefreshToken((n) => n + 1);
            }
            if (activeFirestoreAcc) {
              if (res.profile) {
                applyResolvedProfile(
                  sanitizePlayerProfile({
                    ...res.profile,
                    identityCustomized: true,
                  }),
                );
                setSyncState('synced');
                setSyncError(null);
              } else {
                setSyncState('synced');
              }
            }
          })
          .catch(() => {
            if (activeFirestoreAcc) {
              setSyncState('error');
              setSyncError('Match saved locally; cloud sync will retry later.');
            }
          });
      }
    } else {
      if (activeUser || activeFirestoreAcc) {
        window.setTimeout(() => {
          void syncSignedPlayerRankProfile({
            username: nextProfile.username,
            avatarId: nextProfile.avatarId,
          }).then((synced) => {
            if (synced) {
              reconcileServerRankPoints(
                scope,
                synced.rankPoints,
                synced.peakRankPoints,
              );
            }
            setLeaderboardRefreshToken((n) => n + 1);
          });
        }, 550);
      }
      if (activeFirestoreAcc) {
        // Refresh server-authoritative Firestore profile after online match end
        window.setTimeout(() => {
          void fetchFirestoreAccountProfileClient()
            .then((fresh) => {
              applyResolvedProfile(fresh);
              setSyncState('synced');
              setSyncError(null);
            })
            .catch(() => {});
        }, 700);
      }
    }

    if (activeUser) {
      setSyncState('syncing');
      void saveCloudProfile(
        activeUser.uid,
        nextProfile,
        cloudCreatedAtRef.current,
      )
        .then(() => {
          setSyncState('synced');
          setSyncError(null);
        })
        .catch(() => {
          const prevDelta = loadPendingSyncDelta();
          savePendingSyncDelta(
            appendMatchToSyncDelta(
              prevDelta,
              result,
              earnedStars,
              nextProfile.unlockedLevel,
            ),
          );
          setSyncState('error');
          setSyncError('Match saved locally; cloud sync queued.');
        });
    } else if (!activeFirestoreAcc) {
      const prevDelta = loadPendingSyncDelta();
      savePendingSyncDelta(
        appendMatchToSyncDelta(
          prevDelta,
          result,
          earnedStars,
          nextProfile.unlockedLevel,
        ),
      );
    }
  }, [hud.matchResult, applyResolvedProfile]);

  const customizationRef = useRef(customization);
  customizationRef.current = customization;
  const joinRoomPinRef = useRef(joinRoomPin);
  joinRoomPinRef.current = joinRoomPin;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: ChhupanChhupaiEngine | null = null;

    // Start MultiplayerClient BEFORE heavy synchronous Three.js shader compilation
    // so the WebSocket handshake (and invite auto-join) runs concurrently in the background.
    const mpClient = new MultiplayerClient({
      onStatusChange: (status) => {
        setMpStatus(status);
      },
      onConnectionMeta: (meta) => {
        setMpRttMs(meta.rttMs);
        setMpOffline(meta.isOffline);
        engine?.setNetworkRtt(meta.rttMs);
      },
      onRoomChange: (room, playerId) => {
        setRoomError(null);
        setRoomActionBusy(null);
        setOnlineRoom(room);
        setLocalOnlinePlayerId(playerId);
        localOnlinePlayerIdRef.current = playerId;

        if (room && playerId) {
          setAutoJoiningRoomCode(null);
          setInvitedRoomCode(null);
          const nextMap: Record<string, PlayerLiveStatus> = {};
          for (const p of room.players) {
            nextMap[p.id] = p.liveStatus;
          }
          liveStatusRef.current = nextMap;
          setLiveStatusMap(nextMap);

          if (room.phase === 'playing') {
            setShowScoreboard(false);
            setShowCameraSettings(false);
            setShowAudioSettings(false);
            setShowEmotePicker(false);
          }
          if (closeInviteModalOnJoinRef.current) {
            closeInviteModalOnJoinRef.current = false;
            setShowInviteModal(false);
          }
          engine?.syncOnlineRoom(room, playerId);
        } else {
          liveStatusRef.current = {};
          setLiveStatusMap({});
          setChatMessages([]);
          setUnreadChatCount(0);
          setShowChatDrawer(false);
          setShowEmotePicker(false);
          setReportTarget(null);
          closeInviteModalOnJoinRef.current = false;
          setShowInviteModal(false);
          engine?.exitOnlineMode();
        }
      },
      onPositions: (positions, serverTime) => {
        engine?.applyOnlinePositions(positions, serverTime);
        let changed = false;
        const next = { ...liveStatusRef.current };
        for (const p of positions) {
          if (next[p.id] !== p.liveStatus) {
            next[p.id] = p.liveStatus;
            changed = true;
          }
        }
        if (changed) {
          liveStatusRef.current = next;
          setLiveStatusMap(next);
        }
      },
      onMatchEvent: (event) => {
        engine?.handleOnlineMatchEvent(event);
        if (event.eventKind === 'match_end' && event.leaderboardUpdated) {
          setLeaderboardRefreshToken((n) => n + 1);
        }
      },
      onChatHistory: (messages) => {
        setChatMessages(messages.slice(-50));
      },
      onChatMessage: (msg) => {
        setChatMessages((prev) => {
          if (prev.some((existing) => existing.id === msg.id)) {
            return prev;
          }
          return [...prev.slice(-59), msg];
        });

        if (mutedPlayerIdsRef.current[msg.senderId]) {
          return;
        }

        if (msg.kind !== 'emote') {
          engine?.showCharacterChatBubble(msg.senderId, msg.text, false);
        }

        if (
          !showChatDrawerRef.current &&
          msg.senderId !== localOnlinePlayerIdRef.current
        ) {
          setUnreadChatCount((c) => Math.min(99, c + 1));
        }
      },
      onPlayerEmote: (ev: PlayerEmotePayload) => {
        if (mutedPlayerIdsRef.current[ev.senderId]) {
          return;
        }
        const def = getEmoteDefinition(ev.emote);
        engine?.triggerCharacterEmote(
          ev.senderId,
          ev.emote,
          ev.bubbleText ?? def.bubbleText,
        );
      },
      onReportAck: (reportedPlayerId, message) => {
        setReportedPlayerIds((prev) => ({
          ...prev,
          [reportedPlayerId]: true,
        }));
        setReportTarget(null);
        setReportDetails('');
        pushSafetyNotice(message);
      },
      onError: (message) => {
        setAutoJoiningRoomCode(null);
        setRoomActionBusy(null);
        setRoomError(message);
      },
    });
    mpClientRef.current = mpClient;

    if (initialInviteTarget.roomCode) {
      autoJoinedRoomCodeRef.current = initialInviteTarget.roomCode;
      mpClient.joinRoom(
        initialInviteTarget.roomCode,
        customizationRef.current,
        getCachedAuthTokenSync(),
        profileRef.current.avatarId,
        joinRoomPinRef.current.trim() || undefined,
      );
    } else if (
      initialInviteTarget.openMultiplayer ||
      startScreenRef.current === 'online' ||
      startScreenRef.current === 'friends'
    ) {
      mpClient.ensureConnected();
    }

    engine = new ChhupanChhupaiEngine(mount, (snapshot) => {
      setHud(snapshot);
      setSelectedLevelId(snapshot.currentLevelId);
    });
    engineRef.current = engine;
    engine.setStartShowcaseMode(
      initialInviteTarget.openMultiplayer ? 'panel' : 'menu',
    );

    engine.setOnlineCallbacks(
      (state) => mpClient.sendPlayerState(state),
      (targetId) => mpClient.sendTagAttempt(targetId),
      (targetId) => mpClient.sendHiderSlap(targetId),
      (targetId) => mpClient.sendHandshake(targetId),
      () => mpClient.sendTrainHit(),
    );

    return () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
      engine?.setOnlineCallbacks(null, null, null, null, null);
      mpClient.dispose();
      mpClientRef.current = null;
      autoJoinedRoomCodeRef.current = null;
      engine?.dispose();
      engineRef.current = null;
    };
  }, [pushSafetyNotice, getCachedAuthTokenSync, initialInviteTarget]);

  // Auto-join invited room directly when navigating via ?room=CODE / #room=CODE
  useEffect(() => {
    if (!invitedRoomCode || onlineRoom) return;
    if (autoJoinedRoomCodeRef.current === invitedRoomCode) return;
    const mpClient = mpClientRef.current;
    if (!mpClient) return;

    autoJoinedRoomCodeRef.current = invitedRoomCode;
    setAutoJoiningRoomCode(invitedRoomCode);
    setRoomActionBusy('join');
    setRoomError(null);
    setStartScreen('online');

    mpClient.joinRoom(
      invitedRoomCode,
      customizationRef.current,
      getCachedAuthTokenSync(),
      profileRef.current.avatarId,
      joinRoomPinRef.current.trim() || undefined,
    );
  }, [invitedRoomCode, onlineRoom, getCachedAuthTokenSync]);

  // Keep the live 3D character showcase on the start screen synchronized with every edit
  useEffect(() => {
    engineRef.current?.updateStartPreview(customization, chosenRole);
  }, [customization, chosenRole]);

  // Sync character customization updates to the online waiting lobby (debounced for typing)
  useEffect(() => {
    if (!onlineRoom || onlineRoom.phase !== 'lobby') return;
    const timer = window.setTimeout(() => {
      mpClientRef.current?.updateProfile(
        customization,
        hud.unlockedLevel,
        profileRef.current.avatarId,
      );
    }, 180);
    return () => window.clearTimeout(timer);
  }, [customization, hud.unlockedLevel, onlineRoom?.code, onlineRoom?.phase]);

  const handleSelectPreset = (preset: CharacterPreset) => {
    setCustomization((prev) => ({
      ...createCustomizationFromPreset(preset),
      name: playerProfile.identityCustomized
        ? playerProfile.username.slice(0, 16)
        : preset.defaultName,
    }));
  };

  const handleOutfitStyleChange = (outfitStyle: OutfitStyle) => {
    setCustomization((prev) => ({
      ...prev,
      outfitStyle,
      outfitColor:
        outfitStyle === 'school_uniform' &&
        prev.outfitColor !== 0xf4f1e6 &&
        prev.outfitColor !== 0xcce2f5
          ? 0xf4f1e6
          : prev.outfitColor,
    }));
  };

  const handleOutfitColorChange = (outfitColor: number) => {
    setCustomization((prev) => ({
      ...prev,
      outfitColor,
    }));
  };

  const handleAccessoryChange = (accessory: AccessoryType) => {
    setCustomization((prev) => ({ ...prev, accessory }));
  };

  const handleNameChange = (name: string) => {
    setCustomization((prev) => ({
      ...prev,
      name: name.slice(0, PROFILE_USERNAME_MAX_LENGTH),
    }));
  };

  const handleUpdateProfileIdentity = (username: string, avatarId: string) => {
    const cleaned = clampUsername(username, profileRef.current.username);
    const next: PlayerStatsProfile = {
      ...profileRef.current,
      username: cleaned,
      avatarId,
      identityCustomized: true,
    };
    applyResolvedProfile(next);

    const activeUser = auth.currentUser;
    const activeFirestoreAcc = firestoreAccountRef.current;
    if (activeUser) {
      setSyncState('syncing');
      void syncLeaderboardIdentity(cleaned, avatarId).then(() => {
        setLeaderboardRefreshToken((n) => n + 1);
      });
      void saveCloudProfileIdentity(
        activeUser.uid,
        cleaned,
        avatarId,
        cloudCreatedAtRef.current,
      )
        .then(() => {
          setSyncState('synced');
          setSyncError(null);
        })
        .catch(() => {
          setSyncState('error');
          setSyncError('Saved locally; cloud sync will retry later.');
        });
    } else if (activeFirestoreAcc) {
      setSyncState('syncing');
      const updatedAcc: FirestoreAccountSessionUser = {
        ...activeFirestoreAcc,
        username: cleaned,
        avatarId,
      };
      firestoreAccountRef.current = updatedAcc;
      setFirestoreAccount(updatedAcc);
      void syncFirestoreAccountProfileClient(next)
        .then((synced) => {
          applyResolvedProfile(synced);
          setLeaderboardRefreshToken((n) => n + 1);
          setSyncState('synced');
          setSyncError(null);
        })
        .catch(() => {
          setSyncState('error');
          setSyncError('Saved locally; tap Sync to update Firestore.');
        });
    }
  };

  const handleCreateFirestoreAccount = async (
    username: string,
    password: string,
    recoveryEmail?: string,
  ) => {
    setAuthBusy(true);
    setSyncError(null);
    setOfferRedirectFallback(false);
    try {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }
      const { account, profile } = await registerWithFirestoreAccount({
        username,
        password,
        recoveryEmail,
        avatarId: profileRef.current.avatarId,
        initialProfile: profileRef.current,
      });
      firestoreAccountRef.current = account;
      setFirestoreAccount(account);
      clearPendingSyncDelta();
      applyResolvedProfile(profile);
      setSyncState('synced');
      setSyncError(null);
      setLeaderboardRefreshToken((n) => n + 1);
      void syncSignedPlayerRankProfile({
        username: profile.username,
        avatarId: profile.avatarId,
      }).then((synced) => {
        if (synced) {
          reconcileServerRankPoints(
            account.uid,
            synced.rankPoints,
            synced.peakRankPoints,
          );
        }
      });
      pushSafetyNotice(`Account @${account.usernameLower} created & saved in Firestore!`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInFirestoreAccount = async (
    username: string,
    password: string,
  ) => {
    setAuthBusy(true);
    setSyncError(null);
    setOfferRedirectFallback(false);
    try {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }
      const { account, profile } = await loginWithFirestoreAccount({
        username,
        password,
      });
      firestoreAccountRef.current = account;
      setFirestoreAccount(account);
      clearPendingSyncDelta();
      applyResolvedProfile(profile);
      setSyncState('synced');
      setSyncError(null);
      setLeaderboardRefreshToken((n) => n + 1);
      void syncSignedPlayerRankProfile({
        username: profile.username,
        avatarId: profile.avatarId,
      }).then((synced) => {
        if (synced) {
          reconcileServerRankPoints(
            account.uid,
            synced.rankPoints,
            synced.peakRankPoints,
          );
        }
      });
      pushSafetyNotice(`Signed in as @${account.usernameLower}.`);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setSyncError(null);
    setOfferRedirectFallback(false);
    let navigatingAway = false;
    try {
      const result = await signInWithGoogleResilient();
      if (result.redirecting) {
        navigatingAway = true;
        return;
      }
      if (!result.ok) {
        if (result.errorMessage) {
          setSyncError(result.errorMessage);
        }
        setOfferRedirectFallback(Boolean(result.offerRedirectFallback));
      }
    } finally {
      if (!navigatingAway) {
        setAuthBusy(false);
      }
    }
  };

  const handleGoogleSignInRedirect = async () => {
    setAuthBusy(true);
    setSyncError(null);
    setOfferRedirectFallback(false);
    let navigatingAway = false;
    try {
      const result = await signInWithGoogleRedirect();
      if (result.redirecting) {
        navigatingAway = true;
        return;
      }
      if (!result.ok && result.errorMessage) {
        setSyncError(result.errorMessage);
      }
    } finally {
      if (!navigatingAway) {
        setAuthBusy(false);
      }
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      if (firestoreAccountRef.current) {
        await logoutFirestoreAccountClient();
        firestoreAccountRef.current = null;
        setFirestoreAccount(null);
        setSyncState('offline');
        setLeaderboardRefreshToken((n) => n + 1);
      }
      if (auth.currentUser) {
        const p = profileRef.current;
        await upsertDirectoryPresence(
          auth.currentUser.uid,
          p.username,
          p.avatarId,
          false,
          privacySettingsRef.current,
        ).catch(() => {});
        await signOut(auth);
      }
      pushSafetyNotice('Signed out of your account.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleManualProfileSync = () => {
    if (auth.currentUser) {
      void syncWithCloudAccount(auth.currentUser);
      return;
    }
    if (firestoreAccountRef.current) {
      setSyncState('syncing');
      setSyncError(null);
      void syncFirestoreAccountProfileClient(profileRef.current)
        .then((synced) => {
          applyResolvedProfile(synced);
          setSyncState('synced');
          setSyncError(null);
        })
        .catch((err) => {
          setSyncState('error');
          setSyncError(
            err instanceof Error
              ? err.message
              : 'Could not sync with Firestore right now.',
          );
        });
    }
  };

  const showPrivacyNotice = useCallback((msg: string) => {
    setPrivacyNotice(msg);
    if (privacyNoticeTimerRef.current !== null) {
      window.clearTimeout(privacyNoticeTimerRef.current);
    }
    privacyNoticeTimerRef.current = window.setTimeout(() => {
      setPrivacyNotice(null);
      privacyNoticeTimerRef.current = null;
    }, 3400);
  }, []);

  const handleUpdatePrivacySettings = async (
    partial: Partial<PrivacySafetySettings>,
  ) => {
    const next: PrivacySafetySettings = {
      ...privacySettingsRef.current,
      ...partial,
    };
    privacySettingsRef.current = next;
    setPrivacySettings(next);
    saveLocalPrivacySettings(next);

    if (auth.currentUser) {
      try {
        await saveCloudPrivacySettings(auth.currentUser.uid, next);
        const p = profileRef.current;
        await upsertDirectoryPresence(
          auth.currentUser.uid,
          p.username,
          p.avatarId,
          document.visibilityState !== 'hidden',
          next,
        );
        showPrivacyNotice('Privacy settings updated.');
      } catch {
        showPrivacyNotice('Saved locally; cloud sync will retry.');
      }
    } else {
      showPrivacyNotice('Privacy preference saved on this device.');
    }
  };

  const handleSubmitPrivacyReport = async (params: {
    targetUid?: string;
    targetUsername: string;
    reason: PlayerReportReason;
    details: string;
    alsoBlock?: { uid: string; username: string; avatarId: string };
  }) => {
    if (!firebaseUser) return;
    try {
      await submitPlayerReport({
        reporterUid: firebaseUser.uid,
        reporterUsername: playerProfile.username,
        targetUid: params.targetUid,
        targetUsername: params.targetUsername,
        reason: params.reason,
        details: params.details,
        source: 'privacy_settings',
      });
      if (params.alsoBlock) {
        await blockPlayer(firebaseUser.uid, params.alsoBlock);
      }
      showPrivacyNotice(
        params.alsoBlock
          ? `Report submitted and ${params.targetUsername} blocked.`
          : `Safety report submitted for ${params.targetUsername}.`,
      );
    } catch {
      showPrivacyNotice('Could not submit report right now.');
    }
  };

  const handleDeleteFirestoreAccount = async (password: string) => {
    if (!firestoreAccountRef.current) return;
    const deletedUid = firestoreAccountRef.current.uid;
    setAuthBusy(true);
    try {
      await deleteFirestoreAccountClient(password);
      clearCustomProfilePhoto(deletedUid);
      setCustomProfilePhoto(null);
      firestoreAccountRef.current = null;
      setFirestoreAccount(null);
      setLeaderboardRefreshToken((n) => n + 1);
      const freshProfile = createDefaultPlayerProfile();
      const freshPrivacy = createDefaultPrivacySettings();
      privacySettingsRef.current = freshPrivacy;
      setPrivacySettings(freshPrivacy);
      applyResolvedProfile(freshProfile);
      setSyncState('offline');
      setSyncError(null);
      setStartScreen('menu');
      pushSafetyNotice('Your Firestore account and cloud data have been permanently deleted.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const deletedUid = user.uid;
    setAuthBusy(true);
    try {
      await removeLeaderboardAccountData();
      await deleteUserAccountAndData(user);
      clearCustomProfilePhoto(deletedUid);
      setCustomProfilePhoto(null);
      setLeaderboardRefreshToken((n) => n + 1);
      const freshProfile = createDefaultPlayerProfile();
      const freshPrivacy = createDefaultPrivacySettings();
      cloudCreatedAtRef.current = undefined;
      privacySettingsRef.current = freshPrivacy;
      setPrivacySettings(freshPrivacy);
      applyResolvedProfile(freshProfile);
      setFriends([]);
      setBlockedUsers([]);
      setIncomingFriendRequests([]);
      setOutgoingFriendRequests([]);
      setIncomingRoomInvites([]);
      setSubmittedReports([]);
      setSyncState('offline');
      setStartScreen('menu');
      pushSafetyNotice('Your account and cloud data have been permanently deleted.');
    } finally {
      setAuthBusy(false);
    }
  };

  const showFriendsNotice = useCallback((msg: string) => {
    setFriendsNotice(msg);
    if (friendsNoticeTimerRef.current !== null) {
      window.clearTimeout(friendsNoticeTimerRef.current);
    }
    friendsNoticeTimerRef.current = window.setTimeout(() => {
      setFriendsNotice(null);
      friendsNoticeTimerRef.current = null;
    }, 3200);
  }, []);

  const handleSearchPlayers = async (
    queryText: string,
  ): Promise<DirectoryPlayer[]> => {
    if (!firebaseUser) return [];
    try {
      return await searchPlayersByUsername(queryText, firebaseUser.uid);
    } catch {
      showFriendsNotice('Could not search players right now.');
      return [];
    }
  };

  const handleSendFriendRequest = async (target: DirectoryPlayer) => {
    if (!firebaseUser) return;
    try {
      await sendFriendRequest(
        firebaseUser.uid,
        playerProfile.username,
        playerProfile.avatarId,
        target,
      );
      showFriendsNotice(`Friend request sent to ${target.username}.`);
    } catch (err) {
      showFriendsNotice(
        err instanceof Error ? err.message : 'Could not send friend request.',
      );
    }
  };

  const handleCancelFriendRequest = async (targetUid: string) => {
    if (!firebaseUser) return;
    await cancelFriendRequest(firebaseUser.uid, targetUid);
    showFriendsNotice('Friend request cancelled.');
  };

  const handleAcceptFriendRequest = async (req: FriendRequestRecord) => {
    if (!firebaseUser) return;
    try {
      await acceptFriendRequest(
        req,
        playerProfile.username,
        playerProfile.avatarId,
      );
      showFriendsNotice(`${req.fromUsername} added to your friends!`);
    } catch {
      showFriendsNotice('Could not accept friend request.');
    }
  };

  const handleDeclineFriendRequest = async (req: FriendRequestRecord) => {
    await declineFriendRequest(req);
    showFriendsNotice(`Declined request from ${req.fromUsername}.`);
  };

  const handleRemoveFriend = async (friendUid: string) => {
    if (!firebaseUser) return;
    await removeFriend(firebaseUser.uid, friendUid);
    showFriendsNotice('Friend removed.');
  };

  const handleBlockPlayer = async (target: {
    uid: string;
    username: string;
    avatarId: string;
  }) => {
    if (!firebaseUser) return;
    await blockPlayer(firebaseUser.uid, target);
    showFriendsNotice(`Blocked ${target.username}.`);
  };

  const handleUnblockPlayer = async (targetUid: string) => {
    if (!firebaseUser) return;
    await unblockPlayer(firebaseUser.uid, targetUid);
    showFriendsNotice('Player unblocked.');
  };

  const handleInviteFriendToRoom = async (friend: FriendRecord) => {
    if (!firebaseUser) return;
    if (!onlineRoom) {
      pendingInviteFriendRef.current = friend;
      handleCreateRoom();
      setStartScreen('online');
      return;
    }
    try {
      await sendRoomInviteToFriend(
        firebaseUser.uid,
        playerProfile.username,
        playerProfile.avatarId,
        friend.uid,
        onlineRoom.code,
        onlineRoom.levelId,
      );
      setLobbyInvitedMap((prev) => ({ ...prev, [friend.uid]: true }));
      showFriendsNotice(`Invited ${friend.username} to Room ${onlineRoom.code}!`);
      pushSafetyNotice(`Invited ${friend.username} to Room ${onlineRoom.code}!`);
    } catch (err) {
      showFriendsNotice(
        err instanceof Error ? err.message : 'Could not send invite.',
      );
    }
  };

  const handleAcceptRoomInvite = (invite: RoomInviteRecord) => {
    engineRef.current?.playUiClick();
    void respondToRoomInvite(invite.id, 'accepted').catch(() => {});
    if (onlineRoom && onlineRoom.code !== invite.roomCode) {
      mpClientRef.current?.leaveRoom();
    }
    setRoomError(null);
    setJoinCodeInput(invite.roomCode);
    if (hud.phase !== 'start') {
      engineRef.current?.returnToStart();
    }
    setStartScreen('online');
    const mpClient = mpClientRef.current;
    if (!mpClient) return;
    setRoomActionBusy('join');
    const authToken = getCachedAuthTokenSync();
    mpClient.joinRoom(
      invite.roomCode,
      customization,
      authToken,
      profileRef.current.avatarId,
    );
    if (!authToken && (auth.currentUser || firestoreAccountRef.current)) {
      void getVerifiedAuthToken().then((token) => {
        if (token) {
          cachedAuthTokenRef.current = token;
          mpClientRef.current?.identifyAuth(token, profileRef.current.avatarId);
        }
      });
    }
  };

  const handleDismissRoomInvite = (invite: RoomInviteRecord) => {
    void respondToRoomInvite(invite.id, 'dismissed').catch(() => {});
  };

  const handleSelectLevel = (levelId: number) => {
    if (!isLevelUnlocked(levelId, hud.unlockedLevel)) return;
    setSelectedLevelId(levelId);
    if (onlineRoom && localOnlinePlayerId && onlineRoom.hostId === localOnlinePlayerId) {
      handleHostSelectMap(levelId);
      return;
    }
    engineRef.current?.selectLevel(levelId);
  };

  const beginVerifiedSoloSession = (levelId: number, role: TeamRole) => {
    activeSoloSessionIdRef.current = null;
    if (!auth.currentUser && !firestoreAccountRef.current) return;
    const p = profileRef.current;
    void startVerifiedSoloMatch({
      username: p.username,
      avatarId: p.avatarId,
      levelId,
      playerRole: role,
    }).then((sessionId) => {
      activeSoloSessionIdRef.current = sessionId;
    });
  };

  const handleStartMatch = () => {
    // When already in an online multiplayer room, never launch a local solo bot match.
    if (onlineRoom && localOnlinePlayerId) {
      if (onlineRoom.hostId === localOnlinePlayerId) {
        if (onlineRoom.players.length >= MIN_ONLINE_PLAYERS_TO_START) {
          handleHostStartOnlineMatch();
        } else {
          setStartScreen('online');
          setRoomError(
            `Wait for at least 1 friend to join Room ${onlineRoom.code} before starting.`,
          );
        }
      } else {
        setStartScreen('online');
      }
      return;
    }
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    if (hud.currentLevelId !== selectedLevelId) {
      engineRef.current?.selectLevel(selectedLevelId);
    }
    beginVerifiedSoloSession(selectedLevelId, chosenRole);
    engineRef.current?.startMatch(chosenRole, customization);
  };

  const handleExitExplore = () => {
    activeSoloSessionIdRef.current = null;
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    setStartScreen('menu');
    engineRef.current?.exitExploreMode();
  };

  const handleRestart = () => {
    if (onlineRoom && localOnlinePlayerId) return;
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    beginVerifiedSoloSession(hud.currentLevelId, hud.playerRole);
    engineRef.current?.restartMatch();
  };

  const handleSwapSoloRole = () => {
    if (onlineRoom && localOnlinePlayerId) return;
    const nextRole = hud.playerRole === 'hider' ? 'seeker' : 'hider';
    setChosenRole(nextRole);
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    beginVerifiedSoloSession(hud.currentLevelId, nextRole);
    engineRef.current?.startMatch(nextRole, customization);
  };

  const handleNextLevel = () => {
    if (onlineRoom && localOnlinePlayerId) return;
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    const nextLevelId = Math.min(TOTAL_LEVELS, hud.currentLevelId + 1);
    beginVerifiedSoloSession(nextLevelId, hud.playerRole);
    engineRef.current?.advanceToNextLevel();
  };

  const handleSwitchTeam = () => {
    activeSoloSessionIdRef.current = null;
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    setShowSpectatorPicker(false);
    setStartScreen('menu');
    engineRef.current?.returnToStart();
  };

  const handleOpenStartSection = (
    section:
      | 'menu'
      | 'levels'
      | 'character'
      | 'online'
      | 'settings'
      | 'profile'
      | 'friends'
      | 'privacy'
      | 'leaderboard'
      | 'ranks'
      | 'player_ranks',
  ) => {
    engineRef.current?.playUiClick();
    if (section === 'privacy') {
      setPrivacyReturnScreen(
        startScreen === 'settings' || startScreen === 'friends'
          ? startScreen
          : 'menu',
      );
    }
    setStartScreen(section);
  };

  const handleOpenRanksTab = (tab: RankPanelTab) => {
    engineRef.current?.playUiClick();
    setRankPanelTab(tab);
    setStartScreen('ranks');
  };

  const handleQuitGame = () => {
    engineRef.current?.playUiClick();
    const winAny = window as unknown as {
      Capacitor?: { Plugins?: { App?: { exitApp?: () => void } } };
    };
    const navAny = navigator as unknown as {
      app?: { exitApp?: () => void };
    };
    if (winAny.Capacitor?.Plugins?.App?.exitApp) {
      winAny.Capacitor.Plugins.App.exitApp();
      return;
    }
    if (navAny.app?.exitApp) {
      navAny.app.exitApp();
      return;
    }
    try {
      window.close();
    } catch {
      // Browser tab close prevented when not script-opened
    }
    setShowQuitModal(true);
  };

  const handleToggleHide = () => {
    engineRef.current?.toggleHide();
  };

  const handleJump = () => {
    engineRef.current?.triggerJump();
  };

  const handleTag = () => {
    engineRef.current?.tryTag();
  };

  const handleSlapHider = () => {
    engineRef.current?.trySlapHider();
  };

  const handleSlapNpc = () => {
    engineRef.current?.trySlapNpc();
  };

  const handleRingTempleBell = () => {
    engineRef.current?.tryRingTempleBell();
  };

  const handlePumpWater = () => {
    engineRef.current?.tryPumpHandPump();
  };

  const handleHandshake = () => {
    engineRef.current?.tryHandshake();
  };

  const handleToggleSit = () => {
    engineRef.current?.tryToggleSit();
  };

  const handleDriveVehicle = (type: VehicleType) => {
    engineRef.current?.startDrivingVehicle(type);
  };

  const handleDismountVehicle = () => {
    engineRef.current?.dismountVehicle(true);
  };

  const handleVehicleHorn = () => {
    engineRef.current?.triggerVehicleHorn();
  };

  const lastTouchActionMapRef = useRef<Map<string, number>>(new Map());
  const makeTouchActionProps = (
    actionKey: string,
    action: () => void,
    disabled = false,
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (disabled) return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        e.preventDefault();
        lastTouchActionMapRef.current.set(actionKey, performance.now());
        action();
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (disabled) return;
      const lastTouchAt = lastTouchActionMapRef.current.get(actionKey) ?? 0;
      if (performance.now() - lastTouchAt < 400) return;
      action();
    },
  });

  const handleTouchMove = (x: number, y: number) => {
    engineRef.current?.setTouchInput(x, y);
  };

  const handleRecenterCamera = () => {
    engineRef.current?.recenterCamera();
  };

  const handleCameraSettingChange = (partial: Partial<CameraSettings>) => {
    engineRef.current?.updateCameraSettings(partial);
  };

  const handleResetCameraSettings = () => {
    engineRef.current?.resetCameraSettings();
  };

  const handleGraphicsQualityChange = (quality: GraphicsQuality) => {
    engineRef.current?.setGraphicsQuality(quality);
  };

  const handleGraphicsStyleChange = (style: PubgGraphicStyle) => {
    engineRef.current?.setGraphicsStyle(style);
  };

  const handleAudioSettingChange = (partial: Partial<AudioSettings>) => {
    engineRef.current?.updateAudioSettings(partial);
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const registerMinimapListener = useCallback(
    (cb: ((frame: MinimapFrame) => void) | null) => {
      engineRef.current?.setMinimapListener(cb);
    },
    [],
  );

  const handleCreateRoom = (overridePin?: string) => {
    if (roomActionBusy) return;
    setRoomError(null);
    const levelToUse = isLevelUnlocked(hud.currentLevelId, hud.unlockedLevel)
      ? hud.currentLevelId
      : Math.min(hud.currentLevelId, hud.unlockedLevel);
    const rawPin = overridePin !== undefined ? overridePin : createRoomPin;
    const cleanedPin = rawPin.trim();
    if (cleanedPin.length > 0 && cleanedPin.length < 4) {
      setRoomError('Optional room PIN must be 4 to 12 characters.');
      return;
    }
    if (overridePin !== undefined) {
      setCreateRoomPin(cleanedPin);
    }
    const mpClient = mpClientRef.current;
    if (!mpClient) return;
    setRoomActionBusy('create');
    const authToken = getCachedAuthTokenSync();
    mpClient.createRoom(
      customization,
      hud.unlockedLevel,
      levelToUse,
      authToken,
      profileRef.current.avatarId,
      cleanedPin || undefined,
    );
    if (!authToken && (auth.currentUser || firestoreAccountRef.current)) {
      void getVerifiedAuthToken().then((token) => {
        if (token) {
          cachedAuthTokenRef.current = token;
          mpClientRef.current?.identifyAuth(token, profileRef.current.avatarId);
        }
      });
    }
  };

  const handleJoinRoom = (
    e?: React.FormEvent,
    overrideCode?: string,
    overridePin?: string,
  ) => {
    if (e) e.preventDefault();
    if (roomActionBusy) return;
    const cleaned = (overrideCode ?? joinCodeInput).trim().toUpperCase();
    if (cleaned.length < 4) {
      setRoomError('Enter a valid room code to join.');
      return;
    }
    setRoomError(null);
    const cleanedPin = (overridePin !== undefined ? overridePin : joinRoomPin).trim();
    const mpClient = mpClientRef.current;
    if (!mpClient) return;
    setRoomActionBusy('join');
    const authToken = getCachedAuthTokenSync();
    mpClient.joinRoom(
      cleaned,
      customization,
      authToken,
      profileRef.current.avatarId,
      cleanedPin || undefined,
    );
    if (!authToken && (auth.currentUser || firestoreAccountRef.current)) {
      void getVerifiedAuthToken().then((token) => {
        if (token) {
          cachedAuthTokenRef.current = token;
          mpClientRef.current?.identifyAuth(token, profileRef.current.avatarId);
        }
      });
    }
  };

  const handleDismissInvitedRoom = () => {
    setInvitedRoomCode(null);
    setAutoJoiningRoomCode(null);
    setRoomActionBusy(null);
    try {
      const url = new URL(window.location.href);
      let mutated = false;
      for (const param of ['room', 'join', 'code', 'screen', 'mode', 'invite']) {
        if (url.searchParams.has(param)) {
          url.searchParams.delete(param);
          mutated = true;
        }
      }
      const rawHash = url.hash.replace(/^#\/?/, '').toLowerCase();
      if (
        rawHash === 'online' ||
        rawHash === 'multiplayer' ||
        rawHash.startsWith('room=') ||
        rawHash.startsWith('join=') ||
        rawHash.startsWith('code=')
      ) {
        url.hash = '';
        mutated = true;
      }
      if (mutated) {
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history errors in restricted frames
    }
  };

  const handleToggleRoomLock = () => {
    if (!onlineRoom || !localOnlinePlayerId || onlineRoom.hostId !== localOnlinePlayerId) {
      return;
    }
    setRoomError(null);
    mpClientRef.current?.toggleRoomLock(!onlineRoom.isLocked);
  };

  const handleHostSelectMap = (levelId: number) => {
    if (!isLevelUnlocked(levelId, hud.unlockedLevel)) return;
    setRoomError(null);
    engineRef.current?.playUiClick();
    setOnlineRoom((prev) => (prev ? { ...prev, levelId } : prev));
    engineRef.current?.previewOnlineLobbyMap(levelId);
    mpClientRef.current?.selectMap(levelId, hud.unlockedLevel);
  };

  const handleHostStartOnlineMatch = () => {
    setRoomError(null);
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    mpClientRef.current?.startMatch();
  };

  const handleHostReturnToLobby = () => {
    setRoomError(null);
    mpClientRef.current?.returnToLobby();
  };

  const handleLeaveOnlineRoom = () => {
    setRoomError(null);
    setShowScoreboard(false);
    setShowCameraSettings(false);
    setShowAudioSettings(false);
    mpClientRef.current?.leaveRoom();
  };

  const handleCopyRoomText = (mode: 'code' | 'link') => {
    if (!onlineRoom) return;
    const text =
      mode === 'code'
        ? onlineRoom.code
        : buildRoomInviteUrl(onlineRoom.code);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedNotice(mode);
    window.setTimeout(() => {
      setCopiedNotice((prev) => (prev === mode ? null : prev));
    }, 1800);
  };

  const handleSendChat = (rawText?: string, isQuickChat = false) => {
    if (!onlineRoom || !localOnlinePlayerId) return;
    const source = rawText ?? chatInput;
    const filtered = filterChatMessage(source);
    if (filtered.empty) return;
    mpClientRef.current?.sendChat(filtered.text, isQuickChat);
    if (!isQuickChat) {
      setChatInput('');
    }
    if (filtered.wasFiltered) {
      pushSafetyNotice('Message cleaned by chat filter.');
    }
  };

  const handleSendEmote = (emote: EmoteType, levelSpecial = false) => {
    if (hud.phase === 'playing' && hud.playerCaught) return;
    if (onlineRoom && localOnlinePlayerId) {
      mpClientRef.current?.sendEmote(emote, levelSpecial);
    } else if (levelSpecial) {
      const activeLevelId =
        hud.phase === 'playing' ? hud.currentLevelId : selectedLevelId;
      const sig = getLevelSignatureGesture(activeLevelId);
      engineRef.current?.triggerLocalEmote(sig.emote, sig.bubbleText);
    } else {
      const def = getEmoteDefinition(emote);
      engineRef.current?.triggerLocalEmote(emote, def.bubbleText);
    }
    setShowEmotePicker(false);
  };

  useEffect(() => {
    if (hud.phase !== 'playing' || !hud.playerCaught) {
      setShowSpectatorPicker(false);
    } else {
      setShowEmotePicker(false);
    }
  }, [hud.phase, hud.playerCaught]);

  const handleToggleMutePlayer = (playerId: string, playerName: string) => {
    if (playerId === localOnlinePlayerId) return;
    setMutedPlayerIds((prev) => {
      const nextMuted = !prev[playerId];
      pushSafetyNotice(
        nextMuted
          ? `Muted ${playerName}. You will not see their messages or emotes.`
          : `Unmuted ${playerName}.`,
      );
      return {
        ...prev,
        [playerId]: nextMuted,
      };
    });
  };

  const handleOpenReportModal = (playerId: string, playerName: string) => {
    if (playerId === localOnlinePlayerId) return;
    setReportTarget({ id: playerId, name: playerName });
    setReportReason('inappropriate_chat');
    setReportDetails('');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    mpClientRef.current?.reportPlayer(
      reportTarget.id,
      reportReason,
      reportDetails,
    );
    if (firebaseUser) {
      void submitPlayerReport({
        reporterUid: firebaseUser.uid,
        reporterUsername: playerProfile.username,
        targetUsername: reportTarget.name,
        reason: reportReason,
        details: reportDetails,
        source: 'multiplayer_room',
      }).catch(() => {});
    }
  };

  const selectedPreset = getPresetById(customization.presetId);
  const displayChosenName =
    customization.name.trim() || selectedPreset.defaultName;
  const effectiveLevelId = hud.phase === 'start' ? selectedLevelId : hud.currentLevelId;
  const activeLevel = getLevelConfig(effectiveLevelId);
  const nextLevelConfig =
    hud.currentLevelId < TOTAL_LEVELS
      ? getLevelConfig(hud.currentLevelId + 1)
      : null;

  const visibleIncomingRoomInvites =
    privacySettings.roomInvitePolicy === 'nobody' ? [] : incomingRoomInvites;

  const isInOnlineRoom = onlineRoom !== null && localOnlinePlayerId !== null;
  const isOnlineHost =
    isInOnlineRoom && onlineRoom.hostId === localOnlinePlayerId;
  const onlineNextSeeker = isInOnlineRoom
    ? onlineRoom.players.find((p) => p.id === onlineRoom.nextSeekerId) ?? null
    : null;

  const hiders = hud.participants.filter((p) => p.role === 'hider');
  const caughtHiders = hiders.filter((p) => p.caught);
  const survivingHiders = hiders.filter((p) => !p.caught);
  const seeker = hud.participants.find((p) => p.role === 'seeker');

  const playerWon =
    hud.winner !== null &&
    ((hud.winner === 'hiders' && hud.playerRole === 'hider') ||
      (hud.winner === 'seekers' && hud.playerRole === 'seeker'));
  const canPlayNextLevel =
    !isInOnlineRoom &&
    playerWon &&
    nextLevelConfig !== null &&
    isLevelUnlocked(nextLevelConfig.id, hud.unlockedLevel);

  const activePubgStyle = getPubgStylePreset(hud.graphicsStyle);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1b140f]">
      {/* Isolated WebGL canvas mount — never re-created by React HUD state */}
      <div
        ref={canvasMountRef}
        className={`w-full h-full ${PUBG_CANVAS_FILTER_CLASS[hud.graphicsStyle]}`}
      />
      {/* Subtle PUBG-style edge vignette over the 3D scene (non-interactive, no backdrop-filter) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] ${PUBG_VIGNETTE_CLASS[hud.graphicsStyle]}`}
      />

      {/* Graceful WebGL error fallback */}
      {hud.webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b140f]/95 p-6">
          <div className="max-w-md rounded-xl border border-amber-200/20 bg-[#261b14] p-6 text-center">
            <h2 className="font-display text-2xl font-semibold text-amber-50">
              3D View Unavailable
            </h2>
            <p className="mt-2 text-sm text-amber-100/80">{hud.webglError}</p>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {hud.phase === 'playing' && !hud.webglError && (
        <>
          {/* Top-left Circular Minimap (hidden while seeker counts with eyes closed) + compact clickable Timer */}
          <div className="pointer-events-none absolute top-2.5 left-1.5 sm:top-3 sm:left-2 z-20 flex items-start gap-1.5 sm:gap-2.5">
            {!(hud.countdownSeconds > 0 && hud.playerRole === 'seeker') && (
              <CircularMinimap
                registerListener={registerMinimapListener}
                playerRole={hud.playerRole}
                isSpectating={hud.isSpectating}
              />
            )}

            <div className="pointer-events-auto relative flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2">
              {hud.isExploringSchool ? (
                <>
                  <div className="inline-flex items-center gap-1.5 min-h-[28px] sm:min-h-[40px] rounded-lg border border-amber-300/40 bg-[#1d140e]/90 px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-bold tracking-wide text-amber-200 whitespace-nowrap shrink-0">
                    <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>1995 SCHOOL · EXPLORE</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleExitExplore}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 min-h-[28px] sm:min-h-[40px] rounded-lg border border-amber-200/35 bg-[#322117]/95 hover:bg-[#452c1d] px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-bold text-amber-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <LogOut className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>EXIT SCHOOL</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowScoreboard((prev) => !prev);
                      setShowCameraSettings(false);
                      setShowAudioSettings(false);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-expanded={showScoreboard}
                    aria-label="Match timer and scoreboard"
                    title="Click to view remaining and caught players"
                    className={`inline-flex items-center gap-1 sm:gap-1.5 min-h-[28px] sm:min-h-[42px] rounded-lg border px-1.5 sm:px-3 py-0.5 sm:py-2 font-mono text-[11px] sm:text-base font-bold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      showScoreboard
                        ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                        : hud.countdownSeconds === 0 && hud.timeRemaining <= 15
                          ? 'bg-rose-950/92 hover:bg-rose-900 text-rose-100 border-rose-400/70'
                          : 'bg-[#1d140e]/85 hover:bg-[#2c1f16] text-amber-300 border-amber-100/20'
                    }`}
                  >
                    <Clock className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span>{formatClock(hud.timeRemaining)}</span>
                  </button>

                  <div
                    aria-label={`${hud.remainingHiders} of ${hud.totalHiders} players still hiding`}
                    title={`${hud.remainingHiders} of ${hud.totalHiders} players still hiding`}
                    className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[26px] sm:min-h-[42px] rounded-lg border border-amber-100/20 bg-[#1d140e]/85 px-1.5 sm:px-3 py-0.5 sm:py-2 text-[10px] sm:text-sm font-semibold text-amber-50 whitespace-nowrap shrink-0"
                  >
                    <EyeOff
                      className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline text-amber-100/75">
                      Still Hiding:
                    </span>
                    <span className="font-mono font-bold tabular-nums text-emerald-300">
                      {hud.remainingHiders}/{hud.totalHiders}
                    </span>
                  </div>
                </>
              )}

              {showScoreboard && !hud.isExploringSchool && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute top-full left-0 mt-1.5 w-[228px] sm:w-[252px] max-w-[calc(100vw-6rem)] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border border-amber-200/20 bg-[#1f150f]/95 p-3 sm:p-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-amber-100/12 pb-2">
                    <h2 className="font-display text-sm font-semibold text-amber-50">
                      Match Scoreboard
                    </h2>
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      {formatClock(hud.timeRemaining)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-3 text-xs max-h-[260px] overflow-y-auto pr-0.5">
                    <div>
                      <div className="flex items-center justify-between text-amber-200/85 font-semibold">
                        <span>Remaining Hiders</span>
                        <span className="tabular-nums">
                          {survivingHiders.length}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-1 text-amber-50/90">
                        {survivingHiders.length > 0 ? (
                          survivingHiders.map((h) => (
                            <div
                              key={h.id}
                              className="flex items-center justify-between"
                            >
                              <span className="truncate pr-2">
                                {h.name}
                                {h.isPlayer ? ' (You)' : ''}
                              </span>
                              <span className="text-amber-200/70 shrink-0">
                                {isInOnlineRoom
                                  ? formatLiveStatus(
                                      liveStatusMap[h.id] ?? 'moving',
                                    ).label
                                  : 'Hiding'}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-amber-100/50">None remaining</div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-amber-100/12 pt-2.5">
                      <div className="flex items-center justify-between text-amber-200/85 font-semibold">
                        <span>Caught Players</span>
                        <span className="tabular-nums">
                          {caughtHiders.length}
                        </span>
                      </div>
                      <div className="mt-1.5 space-y-1 text-amber-100/75">
                        {caughtHiders.length > 0 ? (
                          caughtHiders.map((h) => (
                            <div
                              key={h.id}
                              className="flex items-center justify-between"
                            >
                              <span className="truncate pr-2">
                                {h.name}
                                {h.isPlayer ? ' (You)' : ''}
                              </span>
                              <span className="font-mono tabular-nums text-amber-200/65 shrink-0">
                                {h.caughtAtSeconds !== null
                                  ? formatClock(h.caughtAtSeconds)
                                  : 'Caught'}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-amber-100/50">
                            No one caught yet
                          </div>
                        )}
                      </div>
                    </div>

                    {seeker && (
                      <div className="border-t border-amber-100/12 pt-2.5 flex items-center justify-between text-amber-100/80">
                        <span>Seeker</span>
                        <span className="font-semibold text-amber-50">
                          {seeker.name}
                          {seeker.isPlayer ? ' (You)' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top-right Sound, Mute, Behind-Player Camera, Camera Settings & Restart buttons */}
          <div className="absolute top-2.5 right-1.5 sm:top-3.5 sm:right-3.5 z-10 flex items-center gap-[3px] sm:gap-2">
            <button
              type="button"
              onClick={handleToggleMute}
              onPointerDown={(e) => e.stopPropagation()}
              title={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={hud.audioSettings.muted}
              className={`inline-flex items-center justify-center min-w-[28px] min-h-[30px] sm:min-w-[42px] sm:min-h-[42px] rounded-lg border px-1 sm:px-2.5 py-1 sm:py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                hud.audioSettings.muted
                  ? 'bg-amber-500/25 text-amber-200 border-amber-300'
                  : 'bg-[#1d140e]/82 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
              }`}
            >
              {hud.audioSettings.muted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAudioSettings((prev) => !prev);
                setShowCameraSettings(false);
                setShowScoreboard(false);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-expanded={showAudioSettings}
              aria-label="Sound and music volume settings"
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg border px-1 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                showAudioSettings
                  ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                  : 'bg-[#1d140e]/82 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
              }`}
            >
              <Music className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Sound</span>
            </button>

            <button
              type="button"
              onClick={handleRecenterCamera}
              title="Return camera behind character (R)"
              aria-label="Center camera behind character"
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg bg-[#1d140e]/82 hover:bg-[#2c1f16] active:scale-[0.98] border border-amber-100/20 px-1 sm:px-3.5 py-1 sm:py-2 text-xs sm:text-sm font-semibold text-amber-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Behind View</span>
              <span className="hidden sm:inline md:hidden">Center</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowCameraSettings((prev) => !prev);
                setShowAudioSettings(false);
                setShowScoreboard(false);
              }}
              aria-expanded={showCameraSettings}
              aria-label="Camera and graphics settings"
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg border px-1 sm:px-3.5 py-1 sm:py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                showCameraSettings
                  ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                  : 'bg-[#1d140e]/82 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowInviteModal(true);
                setShowAudioSettings(false);
                setShowCameraSettings(false);
                setShowScoreboard(false);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={
                isInOnlineRoom
                  ? `Invite friend via room code ${onlineRoom.code}`
                  : 'Invite friend via code'
              }
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg border px-1.5 sm:px-3.5 py-1 sm:py-2 text-[10px] sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                showInviteModal
                  ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                  : 'bg-[#1d140e]/82 hover:bg-[#2c1f16] text-amber-100 border-amber-300/35'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="hidden sm:inline">Invite</span>
            </button>

            {isInOnlineRoom && (
              <button
                type="button"
                onClick={() => {
                  setShowOnlineRoster((prev) => !prev);
                  setShowAudioSettings(false);
                  setShowCameraSettings(false);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                aria-expanded={showOnlineRoster}
                aria-label="Toggle live players status"
                className={`inline-flex items-center justify-center gap-0.5 sm:gap-1.5 min-h-[30px] sm:min-h-[42px] rounded-lg border px-1.5 sm:px-3 py-1 sm:py-2 text-[10px] sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  showOnlineRoster
                    ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                    : 'bg-[#1d140e]/82 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
                }`}
              >
                <Users className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  {onlineRoom.players.length}/{MAX_ROOM_PLAYERS}
                </span>
              </button>
            )}

            {isInOnlineRoom ? (
              <button
                type="button"
                onClick={handleLeaveOnlineRoom}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={hud.playerCaught ? 'Exit match' : 'Leave online room'}
                className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg active:scale-[0.98] border px-1.5 sm:px-3.5 py-1 sm:py-2 text-[10.5px] sm:text-sm font-semibold text-amber-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  hud.playerCaught
                    ? 'bg-[#3a1f18]/92 hover:bg-[#4e261d] border-rose-300/35'
                    : 'bg-[#1d140e]/82 hover:bg-[#3a1f18] border-amber-100/20'
                }`}
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className={hud.playerCaught ? 'inline' : 'hidden sm:inline'}>
                  {hud.playerCaught ? 'Exit' : 'Leave'}
                </span>
              </button>
            ) : hud.playerCaught ? (
              <button
                type="button"
                onClick={handleSwitchTeam}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Exit to main menu"
                className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg bg-[#3a1f18]/92 hover:bg-[#4e261d] active:scale-[0.98] border border-rose-300/35 px-1.5 sm:px-3.5 py-1 sm:py-2 text-[10.5px] sm:text-sm font-semibold text-amber-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Exit</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRestart}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Restart match"
                className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[28px] min-h-[30px] sm:min-h-[42px] rounded-lg bg-[#1d140e]/82 hover:bg-[#2c1f16] active:scale-[0.98] border border-amber-100/20 px-1 sm:px-3.5 py-1 sm:py-2 text-xs sm:text-sm font-semibold text-amber-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Restart</span>
              </button>
            )}
          </div>

          {/* Connection status banner during live online match when unstable or offline */}
          {isInOnlineRoom && (mpStatus !== 'connected' || mpOffline) && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute top-11 sm:top-14 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 rounded-lg border border-amber-300/45 bg-[#1d140e]/92 px-2.5 py-1 text-[11px] font-semibold text-amber-200 shadow-lg whitespace-nowrap"
            >
              <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              <span>
                {mpOffline
                  ? 'Internet offline — waiting to reconnect...'
                  : 'Reconnecting to match...'}
              </span>
            </div>
          )}

          {/* Live Online Players Name & Status Panel (visible during multiplayer matches) */}
          {isInOnlineRoom &&
            showOnlineRoster &&
            !showAudioSettings &&
            !showCameraSettings && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute top-12 sm:top-16 right-2 sm:right-3.5 z-10 w-[238px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-amber-200/20 bg-[#1d140e]/92 px-3 py-2.5 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2 border-b border-amber-100/12 pb-1.5">
                  <span className="text-[11px] font-bold tracking-wide text-amber-200 truncate">
                    Room {onlineRoom.code} · Round {onlineRoom.roundNumber}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(true)}
                      aria-label="Invite friend via room code"
                      className="inline-flex items-center gap-1 rounded-md border border-amber-300/35 bg-amber-500/15 hover:bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" aria-hidden="true" />
                      <span>Invite</span>
                    </button>
                    <span className="text-[11px] font-mono tabular-nums text-amber-100/70">
                      {onlineRoom.players.length}/{MAX_ROOM_PLAYERS}
                    </span>
                  </div>
                </div>
                <div className="mt-2 space-y-1.5 max-h-[215px] overflow-y-auto pr-0.5 text-xs">
                  {onlineRoom.players.map((p) => {
                    const statusKey: PlayerLiveStatus = p.caught
                      ? 'caught'
                      : liveStatusMap[p.id] ?? p.liveStatus;
                    const badge = formatLiveStatus(statusKey);
                    const isMe = p.id === localOnlinePlayerId;
                    const isMuted = Boolean(mutedPlayerIds[p.id]);
                    const isReported = Boolean(reportedPlayerIds[p.id]);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-1.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              p.connected === false
                                ? 'bg-amber-300 animate-pulse'
                                : p.role === 'seeker'
                                  ? 'bg-amber-400'
                                  : p.caught
                                    ? 'bg-rose-400'
                                    : 'bg-emerald-400'
                            }`}
                          />
                          <span className="truncate text-amber-50/95 font-medium">
                            {p.name}
                            {isMe ? ' (You)' : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-[11px] font-semibold ${
                              p.connected === false
                                ? 'text-amber-300'
                                : badge.toneClass
                            }`}
                          >
                            {p.connected === false
                              ? 'Reconnecting'
                              : p.role === 'seeker'
                                ? `Seeker · ${badge.label}`
                                : badge.label}
                          </span>
                          {!isMe && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleMutePlayer(p.id, p.name)
                                }
                                title={isMuted ? `Unmute ${p.name}` : `Mute ${p.name}`}
                                aria-label={
                                  isMuted ? `Unmute ${p.name}` : `Mute ${p.name}`
                                }
                                aria-pressed={isMuted}
                                className={`inline-flex items-center justify-center w-6 h-6 rounded border transition-colors cursor-pointer ${
                                  isMuted
                                    ? 'bg-rose-900/70 border-rose-400/50 text-rose-200'
                                    : 'bg-[#140d09]/70 border-amber-100/15 text-amber-100/70 hover:text-amber-50'
                                }`}
                              >
                                {isMuted ? (
                                  <VolumeX className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenReportModal(p.id, p.name)
                                }
                                disabled={isReported}
                                title={
                                  isReported
                                    ? `Reported ${p.name}`
                                    : `Report ${p.name}`
                                }
                                aria-label={
                                  isReported
                                    ? `Reported ${p.name}`
                                    : `Report ${p.name}`
                                }
                                className={`inline-flex items-center justify-center w-6 h-6 rounded border transition-colors ${
                                  isReported
                                    ? 'bg-[#140d09]/50 border-amber-100/10 text-amber-100/35 cursor-not-allowed'
                                    : 'bg-[#140d09]/70 border-amber-100/15 text-amber-100/70 hover:text-rose-200 hover:border-rose-400/45 cursor-pointer'
                                }`}
                              >
                                <Flag className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Expandable Sound & Music Volume Panel */}
          {showAudioSettings && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-12 sm:top-16 right-2 sm:right-3.5 z-20 w-[264px] sm:w-[276px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-amber-200/20 bg-[#1f150f]/95 p-3 sm:p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-amber-100/12 pb-2">
                <h2 className="font-display text-base font-semibold text-amber-50">
                  1995 Village Audio
                </h2>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  {hud.audioSettings.muted ? 'Unmute' : 'Mute All'}
                </button>
              </div>

              <div className="mt-3 space-y-3.5 text-xs">
                <div>
                  <div className="flex items-center justify-between text-amber-100/90 font-medium">
                    <label htmlFor="hud-music-vol">Background Music</label>
                    <span className="font-mono tabular-nums text-amber-300">
                      {Math.round(hud.audioSettings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    id="hud-music-vol"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={hud.audioSettings.musicVolume}
                    onChange={(e) =>
                      handleAudioSettingChange({
                        musicVolume: parseFloat(e.target.value),
                        muted: false,
                      })
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-amber-100/90 font-medium">
                    <label htmlFor="hud-sfx-vol">Sound Effects &amp; Village</label>
                    <span className="font-mono tabular-nums text-amber-300">
                      {Math.round(hud.audioSettings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    id="hud-sfx-vol"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={hud.audioSettings.sfxVolume}
                    onChange={(e) =>
                      handleAudioSettingChange({
                        sfxVolume: parseFloat(e.target.value),
                        muted: false,
                      })
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-amber-100/12 pt-3">
                  <span className="text-amber-100/90 font-medium">Mute Audio</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hud.audioSettings.muted}
                    onClick={handleToggleMute}
                    className={`min-w-[54px] min-h-[30px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      hud.audioSettings.muted
                        ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                        : 'bg-[#140d09] text-amber-100/70 border-amber-100/20'
                    }`}
                  >
                    {hud.audioSettings.muted ? 'Muted' : 'On'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Expandable Camera Settings Panel */}
          {showCameraSettings && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-12 sm:top-16 right-2 sm:right-3.5 z-20 w-[268px] sm:w-[284px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-amber-200/20 bg-[#1f150f]/95 p-3 sm:p-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-amber-100/12 pb-2">
                <h2 className="font-display text-base font-semibold text-amber-50">
                  Camera &amp; Graphics
                </h2>
                <button
                  type="button"
                  onClick={handleResetCameraSettings}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  Reset
                </button>
              </div>

              <div className="mt-3 space-y-3.5 text-xs">
                {/* Rotation Sensitivity */}
                <div>
                  <div className="flex items-center justify-between text-amber-100/90 font-medium">
                    <label htmlFor="cam-sensitivity">Rotation Sensitivity</label>
                    <span className="font-mono tabular-nums text-amber-300">
                      {hud.cameraSettings.sensitivity.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="cam-sensitivity"
                    type="range"
                    min={CAMERA_MIN_SENSITIVITY}
                    max={CAMERA_MAX_SENSITIVITY}
                    step={0.05}
                    value={hud.cameraSettings.sensitivity}
                    onChange={(e) =>
                      handleCameraSettingChange({
                        sensitivity: parseFloat(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Zoom Distance */}
                <div>
                  <div className="flex items-center justify-between text-amber-100/90 font-medium">
                    <label htmlFor="cam-zoom-distance">Zoom Distance</label>
                    <span className="font-mono tabular-nums text-amber-300">
                      {hud.cameraSettings.zoomDistance.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    id="cam-zoom-distance"
                    type="range"
                    min={CAMERA_MIN_ZOOM}
                    max={CAMERA_MAX_ZOOM}
                    step={0.2}
                    value={hud.cameraSettings.zoomDistance}
                    onChange={(e) =>
                      handleCameraSettingChange({
                        zoomDistance: parseFloat(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Zoom Speed */}
                <div>
                  <div className="flex items-center justify-between text-amber-100/90 font-medium">
                    <label htmlFor="cam-zoom-speed">Zoom Speed</label>
                    <span className="font-mono tabular-nums text-amber-300">
                      {hud.cameraSettings.zoomSpeed.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="cam-zoom-speed"
                    type="range"
                    min={CAMERA_MIN_ZOOM_SPEED}
                    max={CAMERA_MAX_ZOOM_SPEED}
                    step={0.1}
                    value={hud.cameraSettings.zoomSpeed}
                    onChange={(e) =>
                      handleCameraSettingChange({
                        zoomSpeed: parseFloat(e.target.value),
                      })
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Auto-Follow Toggle */}
                <div className="flex items-center justify-between border-t border-amber-100/12 pt-3">
                  <span className="text-amber-100/90 font-medium">
                    Auto-Follow While Moving
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hud.cameraSettings.autoFollow}
                    onClick={() =>
                      handleCameraSettingChange({
                        autoFollow: !hud.cameraSettings.autoFollow,
                      })
                    }
                    className={`min-w-[54px] min-h-[30px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      hud.cameraSettings.autoFollow
                        ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                        : 'bg-[#140d09] text-amber-100/70 border-amber-100/20'
                    }`}
                  >
                    {hud.cameraSettings.autoFollow ? 'On' : 'Off'}
                  </button>
                </div>

                {/* Graphics Quality Selector */}
                <div className="border-t border-amber-100/12 pt-3 space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between text-amber-100/90 font-medium mb-1.5">
                      <span>Graphics Quality</span>
                      <span className="font-mono text-[11px] uppercase text-amber-300">
                        {GRAPHICS_QUALITY_OPTIONS.find((o) => o.id === hud.graphicsQuality)?.label ??
                          hud.graphicsQuality}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                        const active = hud.graphicsQuality === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleGraphicsQualityChange(opt.id)}
                            aria-pressed={active}
                            className={`min-h-[30px] rounded-lg border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              active
                                ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                : 'bg-[#140d09] text-amber-100/75 border-amber-100/20 hover:border-amber-200/40'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-amber-100/90 font-medium mb-1.5">
                      <span>Style</span>
                      <span className="font-mono text-[11px] uppercase text-amber-300">
                        {activePubgStyle.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {PUBG_GRAPHIC_STYLE_LIST.map((preset) => {
                        const active = hud.graphicsStyle === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleGraphicsStyleChange(preset.id)}
                            aria-pressed={active}
                            className={`min-h-[28px] rounded-lg border px-1 py-1 text-[10px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              active
                                ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                : 'bg-[#140d09] text-amber-100/75 border-amber-100/20 hover:border-amber-200/40'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="border-t border-amber-100/12 pt-2.5 text-[11px] text-amber-100/65 leading-relaxed">
                  PC: WASD move · Space jump · Drag rotate · Scroll zoom · R center.
                  <br />
                  Mobile: Joystick move · JUMP button · Swipe rotate · Pinch zoom.
                </div>
              </div>
            </div>
          )}

          {/* Seeker Eyes-Closed Blindfold Counting Screen (prevents peeking while counting) */}
          {hud.countdownSeconds > 0 && hud.playerRole === 'seeker' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-[9] flex items-center justify-center bg-[#0d0806]/96 p-6"
            >
              <div className="w-full max-w-md rounded-2xl border border-amber-300/35 bg-[#1b120c] px-6 py-7 text-center shadow-2xl">
                <div className="mx-auto inline-flex items-center justify-center w-12 h-12 rounded-xl border border-amber-300/30 bg-[#2a1c12] text-amber-300">
                  <EyeOff className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-300/90">
                  Eyes Closed · Counting
                </div>
                <div className="mt-2 font-mono text-6xl font-extrabold tabular-nums text-amber-50">
                  {hud.countdownSeconds}
                </div>
                <p className="mt-3 text-sm text-amber-100/85 leading-relaxed">
                  Keep your eyes closed! Hiders are dispersing behind walls, trees, vehicles, and inside village buildings.
                </p>
              </div>
            </div>
          )}

          {/* Clear Pre-Search Countdown Banner for Hiders */}
          {hud.countdownSeconds > 0 && hud.playerRole === 'hider' && (
            <div className="pointer-events-none absolute top-[118px] sm:top-16 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100vw-1rem)] rounded-xl bg-[#1d140e]/92 border border-amber-300/45 px-3 sm:px-4 py-1.5 sm:py-2 text-center shadow-xl">
              <div className="text-[11px] sm:text-sm font-bold text-amber-200 tabular-nums whitespace-nowrap">
                Hide now! Seeker counting:{' '}
                <span className="font-mono text-amber-50">
                  {hud.countdownSeconds}s
                </span>
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] text-amber-100/75 hidden sm:block">
                Hide behind walls, trees, vehicles, or inside open buildings
              </div>
            </div>
          )}

          {/* Transient top-center match event notice (shifted slightly when Free Cam bar sits at top) */}
          {hud.eventBanner &&
            !(hud.countdownSeconds > 0 && hud.playerRole === 'hider') && (
              <div
                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 max-w-[calc(100vw-1rem)] truncate rounded-lg bg-[#1d140e]/88 border border-amber-200/25 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-medium text-amber-50 text-center ${
                  hud.playerCaught &&
                  hud.isSpectating &&
                  hud.spectateCameraMode === 'free'
                    ? 'top-[142px] sm:top-[114px]'
                    : 'top-[118px] sm:top-16'
                }`}
              >
                {hud.eventBanner}
              </div>
            )}

          {/* Caught Player Spectator Mode HUD (Follow active hiders/seeker + Free Camera, portrait-first) */}
          {hud.playerCaught && (
            <>
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1rem)] max-w-[388px] rounded-2xl border border-amber-200/35 bg-[#1a120c]/94 px-2.5 sm:px-3 py-2 shadow-2xl ${
                  hud.isSpectating && hud.spectateCameraMode === 'free'
                    ? 'top-[86px] sm:top-16'
                    : 'bottom-3 sm:bottom-5'
                }`}
              >
                {/* Row 1: Spectator status + Camera Mode Switcher (Follow vs Free Cam) + Active Players Picker */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-300 shrink-0">
                    <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Spectating</span>
                  </div>

                  {hud.isSpectating && (
                    <div className="flex items-center gap-1 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          engineRef.current?.setSpectateCameraMode('follow')
                        }
                        aria-pressed={hud.spectateCameraMode === 'follow'}
                        className={`inline-flex items-center gap-1 min-h-[28px] rounded-lg border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          hud.spectateCameraMode === 'follow'
                            ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                            : 'bg-[#261a12] hover:bg-[#342318] text-amber-100/85 border-amber-100/20'
                        }`}
                      >
                        <User className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Follow</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowSpectatorPicker(false);
                          engineRef.current?.setSpectateCameraMode('free');
                        }}
                        aria-pressed={hud.spectateCameraMode === 'free'}
                        className={`inline-flex items-center gap-1 min-h-[28px] rounded-lg border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          hud.spectateCameraMode === 'free'
                            ? 'bg-sky-400 text-[#0f172a] border-sky-200'
                            : 'bg-[#261a12] hover:bg-[#342318] text-amber-100/85 border-amber-100/20'
                        }`}
                      >
                        <Video className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Free Cam</span>
                      </button>

                      {hud.spectateTargets.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setShowSpectatorPicker((prev) => !prev)
                          }
                          aria-expanded={showSpectatorPicker}
                          aria-label="Choose active player camera"
                          className={`inline-flex items-center gap-1 min-h-[28px] rounded-lg border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                            showSpectatorPicker
                              ? 'bg-amber-500/25 text-amber-100 border-amber-300'
                              : 'bg-[#261a12] hover:bg-[#342318] text-amber-100/85 border-amber-100/20'
                          }`}
                        >
                          <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="tabular-nums">
                            {hud.spectateTargets.length}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Collapsible Active Players List (all remaining hiders + seeker) */}
                {hud.isSpectating &&
                  showSpectatorPicker &&
                  hud.spectateTargets.length > 0 && (
                    <div className="mt-2 rounded-xl border border-amber-100/15 bg-[#120c08]/95 p-1.5 max-h-[144px] overflow-y-auto">
                      <div className="px-1.5 pb-1 text-[10px] font-semibold text-amber-200/75 flex items-center justify-between">
                        <span>Active Players</span>
                        <span>Tap to watch</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {hud.spectateTargets.map((target) => {
                          const isWatched =
                            hud.spectateCameraMode === 'follow' &&
                            hud.spectatingTargetId === target.id;
                          return (
                            <button
                              key={target.id}
                              type="button"
                              onClick={() => {
                                engineRef.current?.setSpectateTarget(target.id);
                                setShowSpectatorPicker(false);
                              }}
                              className={`flex items-center justify-between gap-1.5 min-h-[30px] rounded-lg border px-2 py-1 text-left text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                isWatched
                                  ? 'bg-amber-500/25 border-amber-300 text-amber-50'
                                  : 'bg-[#1d140e] hover:bg-[#2a1d14] border-amber-100/12 text-amber-100/90'
                              }`}
                            >
                              <span className="truncate">{target.name}</span>
                              <span
                                className={`text-[9px] font-bold uppercase shrink-0 px-1 py-0.5 rounded ${
                                  target.role === 'seeker'
                                    ? 'bg-orange-500/25 text-orange-300'
                                    : 'bg-emerald-500/20 text-emerald-300'
                                }`}
                              >
                                {target.role === 'seeker' ? 'Seeker' : 'Hider'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {/* Row 2: Active Camera Info + Prev/Next Player Switcher */}
                {hud.isSpectating && hud.spectateCameraMode === 'free' ? (
                  <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-amber-100/12 pt-1.5 text-[10px] sm:text-[11px]">
                    <span className="text-sky-200/90 truncate">
                      Free Camera · Joystick fly · Swipe look
                    </span>
                    <span className="text-amber-200/90 font-mono tabular-nums whitespace-nowrap shrink-0">
                      {hud.remainingHiders} hiding · {formatClock(hud.timeRemaining)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-center gap-1.5 border-t border-amber-100/12 pt-1.5">
                    {hud.spectatingCanCycle && (
                      <button
                        type="button"
                        onClick={() =>
                          engineRef.current?.cycleSpectateTarget(-1)
                        }
                        aria-label="Previous player camera"
                        className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg border border-amber-100/20 bg-[#2a1d14] hover:bg-[#3a281c] text-amber-100 transition-colors cursor-pointer shrink-0"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}

                    <div className="flex-1 min-w-0 text-center px-1">
                      <div className="flex items-center justify-center gap-1.5 min-w-0">
                        <span className="text-[11px] sm:text-xs font-bold text-amber-50 truncate">
                          {hud.spectatingName
                            ? `Watching ${hud.spectatingName}`
                            : 'Caught! Switching to spectator view...'}
                        </span>
                        {hud.spectatingRole && (
                          <span
                            className={`text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                              hud.spectatingRole === 'seeker'
                                ? 'bg-orange-500/25 text-orange-300 border border-orange-400/35'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            }`}
                          >
                            {hud.spectatingRole === 'seeker' ? 'Seeker' : 'Hider'}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] sm:text-[11px] text-amber-200/80 whitespace-nowrap tabular-nums">
                        {hud.remainingHiders}{' '}
                        {hud.remainingHiders === 1 ? 'hider' : 'hiders'} hiding ·{' '}
                        {formatClock(hud.timeRemaining)} left
                      </div>
                    </div>

                    {hud.spectatingCanCycle && (
                      <button
                        type="button"
                        onClick={() =>
                          engineRef.current?.cycleSpectateTarget(1)
                        }
                        aria-label="Next player camera"
                        className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-lg border border-amber-100/20 bg-[#2a1d14] hover:bg-[#3a281c] text-amber-100 transition-colors cursor-pointer shrink-0"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Free Camera Flight Controls (portrait joystick + altitude Up/Down; never moves caught player) */}
              {hud.isSpectating && hud.spectateCameraMode === 'free' && (
                <>
                  <div className="absolute bottom-4 left-3 sm:bottom-5 sm:left-5 z-10 flex flex-col items-start gap-1.5">
                    <TouchJoystick onMove={handleTouchMove} />
                    <div className="pointer-events-none text-[10px] sm:text-xs font-semibold text-sky-200 bg-[#141c24]/85 border border-sky-300/30 px-2 py-0.5 rounded">
                      <span className="sm:hidden">FREE CAM FLY</span>
                      <span className="hidden sm:inline">
                        WASD fly · Space/Shift up/down · Drag look · F follow
                      </span>
                    </div>
                  </div>

                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute bottom-4 right-3 sm:bottom-6 sm:right-5 z-10 flex flex-col items-end gap-1.5 select-none touch-none"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        engineRef.current?.setFreeCamVerticalInput(1);
                      }}
                      onPointerUp={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      onPointerLeave={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      onPointerCancel={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      aria-label="Fly camera up"
                      className="inline-flex items-center justify-center gap-1 min-w-[82px] sm:min-w-[100px] min-h-[42px] sm:min-h-[46px] rounded-xl border border-sky-300/35 bg-[#15202b]/90 hover:bg-[#1e2d3b] active:bg-sky-400 active:text-[#0f172a] px-3 py-2 text-xs font-bold text-sky-100 shadow-lg cursor-pointer touch-none select-none"
                    >
                      <ArrowUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>UP</span>
                    </button>

                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        engineRef.current?.setFreeCamVerticalInput(-1);
                      }}
                      onPointerUp={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      onPointerLeave={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      onPointerCancel={() =>
                        engineRef.current?.setFreeCamVerticalInput(0)
                      }
                      aria-label="Fly camera down"
                      className="inline-flex items-center justify-center gap-1 min-w-[82px] sm:min-w-[100px] min-h-[42px] sm:min-h-[46px] rounded-xl border border-sky-300/35 bg-[#15202b]/90 hover:bg-[#1e2d3b] active:bg-sky-400 active:text-[#0f172a] px-3 py-2 text-xs font-bold text-sky-100 shadow-lg cursor-pointer touch-none select-none"
                    >
                      <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>DOWN</span>
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {/* Bottom-left Mobile Touch Joystick + desktop hint */}
          {!hud.playerCaught && (
            <div className="absolute bottom-4 left-3 sm:bottom-5 sm:left-5 z-10 flex flex-col items-start gap-2">
              <TouchJoystick onMove={handleTouchMove} />
              <div className="pointer-events-none hidden sm:block text-xs text-amber-50/85 bg-[#1d140e]/75 px-2.5 py-1 rounded">
                {hud.playerRole === 'hider'
                  ? 'WASD move · Space jump · C hide · F handshake · G sit · E slap · B bell'
                  : 'WASD move · Space jump · G sit · E tag/slap · B bell'}
              </div>
            </div>
          )}

          {/* Bottom-right role action column: HANDSHAKE, SIT/STAND, RING BELL, SLAP, JUMP, HIDE / TAG */}
          {!hud.playerCaught &&
            !(hud.countdownSeconds > 0 && hud.playerRole === 'seeker') && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerMove={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              className="absolute bottom-4 right-3 sm:bottom-6 sm:right-5 z-10 flex flex-col items-end gap-1.5 sm:gap-2 touch-none select-none"
            >
              {hud.canHandshake && (
                <button
                  type="button"
                  {...makeTouchActionProps('shake', handleHandshake)}
                  aria-label={
                    hud.handshakeTargetName
                      ? `Shake hands with ${hud.handshakeTargetName}`
                      : 'Shake hands with nearby player'
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[40px] sm:min-h-[44px] rounded-xl border border-emerald-200/80 bg-[#237a57] hover:bg-[#2a8f67] active:scale-[0.97] px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-bold tracking-wide text-white shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-200"
                >
                  <Handshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>SHAKE</span>
                </button>
              )}

              {(hud.canSit || hud.isSitting) && (() => {
                const isSwingSeat = Boolean(
                  hud.seatLabel?.toLowerCase().includes('swing'),
                );
                return (
                  <button
                    type="button"
                    {...makeTouchActionProps('sit', handleToggleSit)}
                    aria-label={
                      hud.isSitting
                        ? `${isSwingSeat ? 'Get off' : 'Stand up from'} ${hud.seatLabel ?? 'seat'}`
                        : `${isSwingSeat ? 'Swing on' : 'Sit on'} ${hud.seatLabel ?? 'seat'}`
                    }
                    className={`inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[40px] sm:min-h-[44px] rounded-xl border px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-bold tracking-wide shadow-lg transition-colors active:scale-[0.97] whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200 ${
                      hud.isSitting
                        ? 'border-amber-200/90 bg-amber-500 hover:bg-amber-400 text-[#1d140e]'
                        : 'border-amber-200/55 bg-[#2a1d14]/92 hover:bg-[#3a291c] text-amber-50'
                    }`}
                  >
                    <Armchair className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {hud.isSitting
                        ? isSwingSeat
                          ? 'GET OFF'
                          : 'STAND'
                        : isSwingSeat
                          ? 'SWING'
                          : 'SIT'}
                    </span>
                  </button>
                );
              })()}

              {hud.canDriveVehicle &&
                (hud.activeVehicle ? (
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="w-[152px] sm:w-[172px] rounded-xl border border-amber-200/75 bg-[#1d140e]/92 px-2.5 py-1.5 shadow-lg">
                      <div className="flex items-center justify-between text-[11px] font-bold text-amber-100">
                        <span className="inline-flex items-center gap-1">
                          {hud.activeVehicle === 'scooter' ? (
                            <Gauge className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                          ) : (
                            <Bike className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {hud.activeVehicle === 'scooter' ? 'SCOOTER' : 'BICYCLE'}
                          </span>
                        </span>
                        <span className="tabular-nums text-amber-300">
                          {hud.vehicleTimeRemaining.toFixed(1)}s
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-amber-100/15">
                        <div
                          className={`h-full rounded-full transition-[width] duration-75 ${
                            hud.activeVehicle === 'scooter'
                              ? 'bg-sky-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                (hud.vehicleTimeRemaining /
                                  Math.max(0.1, hud.vehicleMaxTime)) *
                                  100,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        {...makeTouchActionProps('vehicle-horn', handleVehicleHorn)}
                        aria-label={
                          hud.activeVehicle === 'scooter'
                            ? 'Honk Scooter Horn'
                            : 'Ring Bicycle Bell'
                        }
                        className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[42px] rounded-xl border border-amber-200/70 bg-amber-500 hover:bg-amber-400 active:scale-[0.97] px-2.5 sm:px-3 py-1.5 text-xs font-bold tracking-wide text-[#1d140e] shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{hud.activeVehicle === 'scooter' ? 'HORN' : 'BELL'}</span>
                      </button>
                      <button
                        type="button"
                        {...makeTouchActionProps('vehicle-park', handleDismountVehicle)}
                        aria-label="Park Vehicle"
                        className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[42px] rounded-xl border border-amber-100/35 bg-[#2a1d14]/95 hover:bg-[#3b291c] active:scale-[0.97] px-2.5 sm:px-3 py-1.5 text-xs font-bold tracking-wide text-amber-50 shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer"
                      >
                        <span>PARK</span>
                      </button>
                    </div>
                  </div>
                ) : hud.nearbyVehicleType ? (
                  <button
                    type="button"
                    {...makeTouchActionProps('ride-nearby-vehicle', () =>
                      handleDriveVehicle(hud.nearbyVehicleType!),
                    )}
                    aria-label={`Ride ${hud.nearbyVehicleLabel ?? hud.nearbyVehicleType} (${hud.vehicleTimeRemaining.toFixed(1)}s left)`}
                    className={`inline-flex items-center justify-center gap-1.5 min-w-[116px] sm:min-w-[132px] min-h-[42px] sm:min-h-[46px] rounded-xl border active:scale-[0.97] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold tracking-wide shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer ${
                      hud.nearbyVehicleType === 'scooter'
                        ? 'border-sky-300/75 bg-[#12334a]/94 hover:bg-[#194463] text-sky-50'
                        : 'border-emerald-300/75 bg-[#13382e]/94 hover:bg-[#194a3d] text-emerald-50'
                    }`}
                  >
                    {hud.nearbyVehicleType === 'scooter' ? (
                      <Gauge className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                    ) : (
                      <Bike className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {hud.nearbyVehicleType === 'scooter'
                        ? 'RIDE SCOOTER'
                        : 'RIDE CYCLE'}
                    </span>
                    <span className="text-[11px] font-semibold opacity-90 tabular-nums">
                      {Math.ceil(hud.vehicleTimeRemaining)}s
                    </span>
                  </button>
                ) : null)}

              {hud.canRingTempleBell && (
                <button
                  type="button"
                  {...makeTouchActionProps('bell', handleRingTempleBell)}
                  aria-label={
                    hud.templeBellLabel
                      ? `Ring ${hud.templeBellLabel}`
                      : 'Ring Temple Bell'
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[44px] sm:min-h-[48px] rounded-xl border border-amber-200/85 bg-[#c8861e] hover:bg-[#da9527] active:scale-[0.97] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold tracking-wide text-[#1d140e] shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>RING BELL</span>
                </button>
              )}

              {hud.canPumpWater && (
                <button
                  type="button"
                  {...makeTouchActionProps('pump', handlePumpWater)}
                  aria-label={
                    hud.handPumpLabel
                      ? `Pump water at ${hud.handPumpLabel}`
                      : 'Pump Hand Pump Water'
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[44px] sm:min-h-[48px] rounded-xl border border-sky-200/85 bg-[#0284c7] hover:bg-[#0396e0] active:scale-[0.97] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold tracking-wide text-white shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-200"
                >
                  <Droplets className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>PUMP WATER</span>
                </button>
              )}

              {hud.playerRole === 'hider' && hud.canSlapHider ? (
                <button
                  type="button"
                  {...makeTouchActionProps('slap-hider', handleSlapHider)}
                  aria-label={
                    hud.slapTargetName
                      ? `Slap ${hud.slapTargetName}`
                      : 'Slap nearby hider'
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[44px] sm:min-h-[48px] rounded-xl border border-amber-200/80 bg-[#d96b27] hover:bg-[#e87933] active:scale-[0.97] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold tracking-wide text-white shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>SLAP</span>
                </button>
              ) : hud.canSlapNpc ? (
                <button
                  type="button"
                  {...makeTouchActionProps('slap-npc', handleSlapNpc)}
                  aria-label={
                    hud.slapNpcLabel
                      ? `Slap ${hud.slapNpcLabel}`
                      : 'Slap nearby villager'
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[44px] sm:min-h-[48px] rounded-xl border border-amber-200/80 bg-[#d96b27] hover:bg-[#e87933] active:scale-[0.97] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold tracking-wide text-white shadow-lg transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>SLAP</span>
                </button>
              ) : null}

              <button
                type="button"
                {...makeTouchActionProps('jump', handleJump)}
                aria-label="Jump"
                className="inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[92px] sm:min-w-[116px] min-h-[38px] sm:min-h-[44px] rounded-xl border border-amber-100/25 bg-[#1d140e]/88 hover:bg-[#2d2017] active:scale-[0.97] px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold tracking-wide text-amber-50 transition-colors whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <ArrowUp
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>JUMP</span>
              </button>

              {hud.playerRole === 'hider' ? (
                <button
                  type="button"
                  {...makeTouchActionProps('hide', handleToggleHide)}
                  aria-pressed={hud.isHiding}
                  className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-w-[92px] sm:min-w-[116px] min-h-[46px] sm:min-h-[54px] rounded-xl border px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold tracking-wide transition-colors active:scale-[0.97] whitespace-nowrap shrink-0 touch-none select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    hud.isHiding
                      ? 'bg-amber-500 text-[#1d140e] border-amber-200 shadow-md'
                      : 'bg-[#1d140e]/88 hover:bg-[#2d2017] text-amber-50 border-amber-100/25'
                  }`}
                >
                  <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{hud.isHiding ? 'HIDING' : 'HIDE'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  {...makeTouchActionProps('tag', handleTag, !hud.canTag)}
                  disabled={!hud.canTag}
                  className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 min-w-[92px] sm:min-w-[116px] min-h-[46px] sm:min-h-[54px] rounded-xl border px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold tracking-wide transition-colors active:scale-[0.97] whitespace-nowrap shrink-0 touch-none select-none focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    hud.canTag
                      ? 'bg-[#d96b27] hover:bg-[#e87933] text-white border-amber-200/80 shadow-lg cursor-pointer'
                      : 'bg-[#1d140e]/65 text-amber-100/45 border-amber-100/15 cursor-not-allowed'
                  }`}
                >
                  <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>TAG</span>
                </button>
              )}
            </div>
          )}

          {/* Expressive Emotes (Solo, Explore & Online) + Online Multiplayer Chat HUD Controls */}
          {(!hud.playerCaught || isInOnlineRoom) && (
            <>
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute z-20 flex items-center gap-1.5 sm:gap-2 ${
                  !hud.playerCaught
                    ? 'bottom-4 sm:bottom-6 right-[112px] sm:right-[140px]'
                    : hud.spectateCameraMode === 'free'
                      ? 'bottom-[114px] sm:bottom-6 right-3 sm:right-[120px]'
                      : 'bottom-[114px] sm:bottom-6 right-3 sm:right-5'
                }`}
              >
                {!hud.playerCaught && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmotePicker((prev) => !prev);
                      setShowChatDrawer(false);
                    }}
                    aria-expanded={showEmotePicker}
                    aria-label="Open expressions and emotes"
                    title="Expressions & Emotes"
                    className={`inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      showEmotePicker
                        ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                        : 'bg-[#1d140e]/88 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
                    }`}
                  >
                    <Smile className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Emote</span>
                  </button>
                )}

                {isInOnlineRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowChatDrawer((prev) => !prev);
                      setShowEmotePicker(false);
                    }}
                    aria-expanded={showChatDrawer}
                    aria-label={
                      hud.playerCaught
                        ? 'Toggle spectator chat'
                        : 'Toggle room chat'
                    }
                    title={
                      hud.playerCaught
                        ? 'Spectator Chat (hidden from active players)'
                        : 'Room Chat & Quick Chat'
                    }
                    className={`relative inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] sm:min-w-[48px] sm:min-h-[48px] rounded-xl border px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      showChatDrawer
                        ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                        : 'bg-[#1d140e]/88 hover:bg-[#2c1f16] text-amber-50 border-amber-100/20'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {hud.playerCaught ? 'Spec Chat' : 'Chat'}
                    </span>
                    {unreadChatCount > 0 && !showChatDrawer && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-[#d96b27] border border-amber-200 px-1 text-[10px] font-extrabold text-white flex items-center justify-center tabular-nums">
                        {unreadChatCount}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {/* Compact Funny Gestures & Emotes Picker (disabled while spectating) */}
              {showEmotePicker && !hud.playerCaught && (() => {
                const levelSpecial = getLevelSignatureGesture(hud.currentLevelId);
                return (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute bottom-[74px] sm:bottom-[88px] right-2 sm:right-5 z-20 w-[246px] sm:w-[278px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-xl border border-amber-200/25 bg-[#1f150f]/96 p-2 sm:p-2.5 shadow-2xl"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-amber-100/12">
                      <span className="text-[10.5px] sm:text-[11px] font-bold text-amber-200">
                        Funny Gestures &amp; Emotes
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowEmotePicker(false)}
                        aria-label="Close emotes"
                        className="text-amber-100/70 hover:text-amber-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Level Signature Funny Gesture — unique per map (Levels 1-30) */}
                    <button
                      type="button"
                      onClick={() => handleSendEmote(levelSpecial.emote, true)}
                      className="w-full mb-2 flex items-center gap-2 rounded-lg border border-amber-400/55 bg-gradient-to-r from-amber-500/22 via-orange-500/18 to-amber-400/12 hover:from-amber-500/32 hover:to-orange-500/28 px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-xl leading-none shrink-0">
                        {levelSpecial.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                            L{hud.currentLevelId} Map Special
                          </span>
                        </div>
                        <div className="text-[11.5px] font-bold text-amber-50 truncate">
                          {levelSpecial.label}
                        </div>
                      </div>
                      <span className="text-[9.5px] font-bold text-amber-200/90 shrink-0">
                        Play
                      </span>
                    </button>

                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200/65 mb-1">
                      Funny Moves
                    </div>
                    <div className="grid grid-cols-3 gap-1 sm:gap-1.5 mb-2">
                      {FUNNY_EMOTE_DEFINITIONS.map((em) => (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => handleSendEmote(em.id)}
                          className="flex flex-col items-center justify-center min-h-[42px] sm:min-h-[46px] rounded-lg border border-amber-300/20 bg-[#17100b] hover:bg-[#2b1d14] hover:border-amber-300/50 px-1.5 py-1 transition-colors cursor-pointer"
                        >
                          <span className="text-base sm:text-lg leading-none">
                            {em.icon}
                          </span>
                          <span className="mt-0.5 text-[9.5px] sm:text-[10px] font-semibold text-amber-100/95 truncate max-w-full">
                            {em.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200/55 mb-1">
                      Classic Emotes
                    </div>
                    <div className="grid grid-cols-3 gap-1 sm:gap-1.5">
                      {CLASSIC_EMOTE_DEFINITIONS.map((em) => (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => handleSendEmote(em.id)}
                          className="flex flex-col items-center justify-center min-h-[40px] sm:min-h-[44px] rounded-lg border border-amber-100/14 bg-[#150e0a] hover:bg-[#2a1c14] hover:border-amber-300/45 px-1.5 py-1 transition-colors cursor-pointer"
                        >
                          <span className="text-base leading-none">
                            {em.icon}
                          </span>
                          <span className="mt-0.5 text-[9.5px] font-semibold text-amber-100/85 truncate max-w-full">
                            {em.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Expandable In-Match Room Chat & Quick Chat Drawer */}
              {isInOnlineRoom && showChatDrawer && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute right-2 sm:right-5 z-20 w-[calc(100vw-1rem)] max-w-[348px] max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#1f150f]/96 p-2.5 sm:p-3.5 shadow-2xl ${
                    hud.playerCaught
                      ? 'bottom-[164px] sm:bottom-[88px]'
                      : 'bottom-[74px] sm:bottom-[88px]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-amber-100/12 pb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MessageSquare
                        className="w-4 h-4 text-amber-300 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-amber-50 truncate">
                        {hud.playerCaught
                          ? `Spectator Chat (${onlineRoom.code})`
                          : `Room Chat (${onlineRoom.code})`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <WhatsAppInviteButton
                        compact
                        roomCode={onlineRoom.code}
                        hostName={displayChosenName}
                        mapName={getLevelConfig(onlineRoom.levelId).name}
                        hasPasscode={onlineRoom.hasPasscode}
                        playerCount={onlineRoom.players.length}
                        maxPlayers={MAX_ROOM_PLAYERS}
                        label="WhatsApp"
                      />
                      <button
                        type="button"
                        onClick={() => setShowChatDrawer(false)}
                        aria-label="Close chat"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-100/75 hover:bg-[#2c1f16] hover:text-amber-50 cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {hud.playerCaught ? (
                    <div className="mt-2 rounded-lg border border-sky-400/30 bg-sky-950/55 px-2.5 py-1.5 text-[10.5px] text-sky-200 leading-snug">
                      Spectator-only chat: hidden from the Seeker and active hiders so hiding spots stay fair.
                    </div>
                  ) : (
                    /* Quick Funny Gestures & Emotes Strip inside Chat Drawer (active players only) */
                    (() => {
                      const levelSig = getLevelSignatureGesture(onlineRoom.levelId);
                      return (
                        <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
                          <button
                            type="button"
                            onClick={() => handleSendEmote(levelSig.emote, true)}
                            title={`L${onlineRoom.levelId} Special: ${levelSig.label}`}
                            className="shrink-0 inline-flex items-center justify-center gap-1 min-h-[34px] rounded-lg border border-amber-400/55 bg-amber-500/20 hover:bg-amber-500/30 px-2 py-1 text-[11px] font-bold text-amber-100 transition-colors cursor-pointer"
                          >
                            <span>{levelSig.icon}</span>
                            <span>{levelSig.label}</span>
                          </button>
                          {EMOTE_DEFINITIONS.map((em) => (
                            <button
                              key={em.id}
                              type="button"
                              onClick={() => handleSendEmote(em.id)}
                              title={em.label}
                              className="shrink-0 inline-flex items-center justify-center gap-1 min-w-[34px] min-h-[34px] rounded-lg border border-amber-100/15 bg-[#150e0a] hover:bg-[#2b1d14] hover:border-amber-300/40 px-2 py-1 text-[11px] font-semibold text-amber-100 transition-colors cursor-pointer"
                            >
                              <span>{em.icon}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })()
                  )}

                  {/* Live Message Feed (filtered by per-player Mute) */}
                  <div
                    ref={hudChatFeedRef}
                    className="mt-2 h-[146px] overflow-y-auto rounded-xl border border-amber-100/12 bg-[#140d09]/95 p-2.5 space-y-1.5 text-xs"
                  >
                    {chatMessages.filter((m) => !mutedPlayerIds[m.senderId])
                      .length === 0 ? (
                      <div className="text-[11px] text-amber-100/45 text-center py-8">
                        Say hello or use a quick chat below!
                      </div>
                    ) : (
                      chatMessages
                        .filter((m) => !mutedPlayerIds[m.senderId])
                        .map((msg) => {
                          const isMe = msg.senderId === localOnlinePlayerId;
                          const isReported = Boolean(
                            reportedPlayerIds[msg.senderId],
                          );
                          return (
                            <div
                              key={msg.id}
                              className="flex items-start justify-between gap-1.5 rounded-lg bg-[#1d140e]/85 px-2 py-1"
                            >
                              <div className="min-w-0 leading-snug break-words">
                                {msg.spectatorOnly && (
                                  <span className="mr-1 inline-block rounded bg-sky-500/20 border border-sky-400/35 px-1 py-0.2 text-[9px] font-bold uppercase text-sky-300">
                                    Spec
                                  </span>
                                )}
                                <span
                                  className={`font-bold ${
                                    msg.senderRole === 'seeker'
                                      ? 'text-orange-300'
                                      : isMe
                                        ? 'text-amber-300'
                                        : 'text-emerald-300'
                                  }`}
                                >
                                  {msg.senderName}
                                  {isMe ? ' (You)' : ''}:
                                </span>{' '}
                                <span
                                  className={
                                    msg.kind === 'emote'
                                      ? 'italic text-amber-200/90'
                                      : 'text-amber-50/95'
                                  }
                                >
                                  {msg.text}
                                </span>
                                {msg.wasFiltered && (
                                  <span className="ml-1 text-[9px] text-amber-200/50">
                                    (filtered)
                                  </span>
                                )}
                              </div>
                              {!isMe && (
                                <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMutePlayer(
                                        msg.senderId,
                                        msg.senderName,
                                      )
                                    }
                                    title={`Mute ${msg.senderName}`}
                                    aria-label={`Mute ${msg.senderName}`}
                                    className="text-amber-100/50 hover:text-amber-200 cursor-pointer"
                                  >
                                    <VolumeX
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isReported}
                                    onClick={() =>
                                      handleOpenReportModal(
                                        msg.senderId,
                                        msg.senderName,
                                      )
                                    }
                                    title={`Report ${msg.senderName}`}
                                    aria-label={`Report ${msg.senderName}`}
                                    className={
                                      isReported
                                        ? 'text-amber-100/25 cursor-not-allowed'
                                        : 'text-amber-100/50 hover:text-rose-300 cursor-pointer'
                                    }
                                  >
                                    <Flag
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                    )}
                  </div>

                  {/* Quick Chat Presets (active players only; hidden for spectators) */}
                  {!hud.playerCaught && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {QUICK_CHAT_MESSAGES.map((qc) => (
                        <button
                          key={qc.id}
                          type="button"
                          onClick={() => handleSendChat(qc.text, true)}
                          className="rounded-lg border border-amber-100/15 bg-[#150e0a] hover:bg-[#2a1c14] hover:border-amber-300/40 px-2 py-1 text-[10px] font-semibold text-amber-100/90 transition-colors cursor-pointer"
                        >
                          {qc.text}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Live Text Chat Composer */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChat();
                    }}
                    className="mt-2 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) =>
                        setChatInput(e.target.value.slice(0, MAX_CHAT_LENGTH))
                      }
                      placeholder="Type a message..."
                      maxLength={MAX_CHAT_LENGTH}
                      className="flex-1 min-w-0 min-h-[36px] sm:min-h-[40px] rounded-lg border border-amber-100/20 bg-[#120b08] px-2.5 py-1.5 text-xs text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                    />
                    <button
                      type="submit"
                      aria-label="Send chat message"
                      className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] shrink-0 rounded-lg bg-[#d96b27] hover:bg-[#e57731] text-white transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Floating Daily Mission & PUBG Rank / RP Notification Toast */}
      {progressionToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto fixed top-3 left-1/2 z-50 w-[min(92vw,390px)] -translate-x-1/2 rounded-xl border border-amber-300/65 bg-[#1b110a]/96 px-3.5 py-2.5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Gift
                className="w-4 h-4 text-amber-300 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-amber-200 truncate">
                  {progressionToast.title}
                </div>
                <div className="text-[11px] text-amber-50/90 truncate">
                  {progressionToast.subtitle}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setProgressionToast(null)}
              aria-label="Dismiss notification"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-200/75 hover:text-amber-50 hover:bg-amber-200/10 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Start Phase: Beautiful 9:16 Portrait 3D Main Menu + Connected Game Screens */}
      {hud.phase === 'start' && !hud.webglError && (() => {
        const currentRankInfo = computePubgRankInfo(rankAndMissions.rankPoints);
        const currentRpInfo = computeRpLevelInfo(rankAndMissions.rpTotal);
        const claimableCounts = countClaimableRewards(rankAndMissions);
        const totalCombinedStars =
          getTotalEarnedStars(playerProfile) + rankAndMissions.bonusStars;

        const startContainerWidthClass =
          startScreen === 'ranks'
            ? 'max-w-[780px]'
            : startScreen === 'player_ranks' || startScreen === 'leaderboard'
              ? 'max-w-[580px]'
              : startScreen === 'profile'
                ? 'max-w-[520px]'
                : 'max-w-[430px]';

        return (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden">
          <div
            className={`relative flex h-full w-full ${startContainerWidthClass} flex-col justify-between px-3 pt-3 pb-3 sm:px-4 sm:pt-4 sm:pb-4 transition-[max-width] duration-200`}
          >
            {/* MAIN MENU SCREEN */}
            {startScreen === 'menu' ? (
              <>
                {/* Top Profile Shortcut + Daily Task Icon + Audio Toggle + Title Lockup */}
                <header className="pointer-events-auto flex flex-col items-center shrink-0">
                  <div className="flex w-full items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('profile')}
                      aria-label="Open player profile and statistics"
                      className="inline-flex items-center gap-2 min-w-0 min-h-[38px] rounded-xl border border-amber-200/25 bg-[#1b120c]/85 hover:bg-[#2a1c13] px-2 py-1 pr-2.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <ProfileAvatar
                        avatarId={playerProfile.avatarId}
                        photoUrl={customProfilePhoto}
                        alt={playerProfile.username}
                        sizeClass="w-7 h-7"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-bold text-amber-50 truncate max-w-[110px]">
                            {playerProfile.username}
                          </span>
                          {(firebaseUser || firestoreAccount) && (
                            <Cloud
                              className="w-3 h-3 text-emerald-300 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[9.5px] font-mono tabular-nums text-amber-300/95">
                          <span className={currentRankInfo.tier.textClass}>
                            {currentRankInfo.shortLabel}
                          </span>
                          <span className="text-sky-300">
                            RP {currentRpInfo.level}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <Star
                              className="w-2.5 h-2.5 fill-amber-300 text-amber-300"
                              aria-hidden="true"
                            />
                            {totalCombinedStars}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <PWAInstallButton variant="header" />
                      <button
                        type="button"
                        onClick={() => handleOpenRanksTab('missions')}
                        title="Daily Missions & Rank"
                        aria-label="Open Daily Missions and Rank"
                        className="relative inline-flex items-center justify-center w-[38px] h-[38px] rounded-xl border border-amber-300/35 bg-[#1b120c]/85 hover:bg-[#2a1c13] text-amber-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 shrink-0"
                      >
                        <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {claimableCounts.total > 0 && (
                          <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[16px] h-[16px] rounded-full bg-amber-400 px-1 font-mono text-[9.5px] font-extrabold text-[#1c1108] shadow">
                            {claimableCounts.total}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleMute}
                        title={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                        aria-label={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                        aria-pressed={hud.audioSettings.muted}
                        className={`inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[38px] rounded-xl border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 shrink-0 ${
                          hud.audioSettings.muted
                            ? 'bg-amber-500/25 text-amber-200 border-amber-300'
                            : 'bg-[#1b120c]/82 hover:bg-[#2a1c13] text-amber-50 border-amber-200/25'
                        }`}
                      >
                        {hud.audioSettings.muted ? (
                          <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-4 h-4 shrink-0 text-amber-300" aria-hidden="true" />
                        )}
                        <span className="text-[10px] whitespace-nowrap">
                          {hud.audioSettings.muted ? 'Muted' : 'Music'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <h1 className="font-display mt-1.5 text-center text-[21px] sm:text-[25px] font-bold tracking-wide text-amber-50 leading-tight text-balance drop-shadow-[0_3px_12px_rgba(16,9,4,0.95)]">
                    GULLY CHHUPAN CHHUPAI 1995
                  </h1>

                  <p className="mt-0.5 text-center text-[11px] sm:text-xs font-medium text-amber-100/95 truncate max-w-full drop-shadow-[0_2px_8px_rgba(16,9,4,0.95)]">
                    Level {activeLevel.id} · {activeLevel.name} · {displayChosenName}
                  </p>
                </header>

                {/* Open Center Stage for 3D Village & Animated Village Characters */}
                <div className="flex-1 min-h-0" aria-hidden="true" />

                {/* Bottom 9:16 Vertical Menu Dock */}
                <nav
                  aria-label="Main Menu"
                  className="pointer-events-auto w-full shrink-0 rounded-2xl border border-amber-200/25 bg-[#1b120c]/88 p-2.5 sm:p-3 shadow-2xl"
                >
                  {/* Solo Role Selector OR Live Multiplayer Room Status Bar */}
                  {isInOnlineRoom ? (
                    <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-950/55 px-2.5 py-1.5">
                      <div className="min-w-0 text-[11px] font-semibold text-emerald-100 truncate">
                        <span>Room {onlineRoom.code}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {onlineRoom.players.length}/{MAX_ROOM_PLAYERS} Players
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{getLevelConfig(onlineRoom.levelId).shortName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleLeaveOnlineRoom}
                        className="inline-flex items-center gap-1 min-h-[28px] rounded-lg border border-emerald-200/25 bg-[#160f0a]/80 hover:bg-[#2d1812] px-2 py-0.5 text-[10.5px] font-semibold text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        <LogOut className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Leave</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 mb-2">
                      <button
                        type="button"
                        onClick={() => {
                          engineRef.current?.playUiClick();
                          setChosenRole('hider');
                        }}
                        aria-pressed={chosenRole === 'hider'}
                        className={`flex items-center justify-center gap-1.5 min-h-[34px] rounded-xl border px-2 py-1 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          chosenRole === 'hider'
                            ? 'bg-amber-500/22 border-amber-300 text-amber-50'
                            : 'bg-[#130c08]/85 border-amber-100/15 text-amber-100/75 hover:border-amber-200/35'
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>Play as Hider</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          engineRef.current?.playUiClick();
                          setChosenRole('seeker');
                        }}
                        aria-pressed={chosenRole === 'seeker'}
                        className={`flex items-center justify-center gap-1.5 min-h-[34px] rounded-xl border px-2 py-1 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          chosenRole === 'seeker'
                            ? 'bg-[#d96b27]/28 border-amber-300 text-amber-50'
                            : 'bg-[#130c08]/85 border-amber-100/15 text-amber-100/75 hover:border-amber-200/35'
                        }`}
                      >
                        <Search className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>Play as Seeker</span>
                      </button>
                    </div>
                  )}

                  {/* Large Primary PLAY / START ROOM MATCH Button */}
                  <button
                    type="button"
                    onClick={handleStartMatch}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] sm:min-h-[52px] rounded-xl bg-[#d96b27] hover:bg-[#e87933] active:scale-[0.985] border border-amber-200/45 px-4 py-2.5 text-sm sm:text-base font-bold tracking-wide text-white shadow-lg transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                  >
                    {isInOnlineRoom ? (
                      isOnlineHost ? (
                        onlineRoom.players.length >= MIN_ONLINE_PLAYERS_TO_START ? (
                          <>
                            <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              START ROOM MATCH ({onlineRoom.players.length} Players)
                            </span>
                          </>
                        ) : (
                          <>
                            <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span className="truncate">
                              OPEN ROOM {onlineRoom.code} · Waiting for Friend
                            </span>
                          </>
                        )
                      ) : (
                        <>
                          <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            OPEN ROOM {onlineRoom.code} · Waiting for Host
                          </span>
                        </>
                      )
                    ) : (
                      <>
                        <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
                        <span>PLAY</span>
                        <span className="text-xs font-semibold text-amber-100/90 truncate">
                          · {activeLevel.shortName}
                        </span>
                      </>
                    )}
                  </button>

                  {/* Dedicated Big Points Banner -> Opens Full Points & Rank Screen */}
                  <button
                    type="button"
                    onClick={() => handleOpenRanksTab('points')}
                    className={`mt-2 w-full flex items-center justify-between gap-2.5 min-h-[48px] rounded-xl border px-3 py-1.5 text-left transition-all cursor-pointer hover:brightness-110 focus-visible:outline-2 focus-visible:outline-amber-300 ${currentRankInfo.tier.borderClass} bg-gradient-to-r from-[#2b1a0f]/95 via-[#22150d]/95 to-[#18100a]/95 shadow-md`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankEmblem
                        tierId={currentRankInfo.tier.id}
                        division={currentRankInfo.division}
                        size="sm"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-lg sm:text-xl font-black tracking-tight text-amber-50 tabular-nums">
                            {currentRankInfo.points.toLocaleString()}
                          </span>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            PTS
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-100/75 truncate">
                          <span className={currentRankInfo.tier.textClass}>
                            {currentRankInfo.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 tabular-nums">
                            RP {currentRpInfo.level}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      {claimableCounts.total > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] rounded-full bg-amber-400 px-1.5 font-mono text-[10px] font-black text-[#1c1108]">
                          {claimableCounts.total}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-400/15 border border-amber-300/35 px-2 py-1 text-[11px] font-extrabold text-amber-200 whitespace-nowrap">
                        <span>POINTS</span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </span>
                    </div>
                  </button>

                  {/* 2x2 Menu Navigation Grid: MULTIPLAYER, LEVELS, CHARACTER, FRIENDS */}
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('online')}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl border px-2.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                        isInOnlineRoom
                          ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200 hover:border-emerald-300'
                          : 'bg-[#261911]/92 hover:bg-[#322117] border-amber-100/20 text-amber-50'
                      }`}
                    >
                      <Users className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {isInOnlineRoom
                          ? `ROOM (${onlineRoom.players.length}/${MAX_ROOM_PLAYERS})`
                          : 'MULTIPLAYER'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('levels')}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-100/20 bg-[#261911]/92 hover:bg-[#322117] px-2.5 py-2 text-xs sm:text-sm font-bold text-amber-50 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <MapPin className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        LEVELS ({hud.unlockedLevel}/{TOTAL_LEVELS})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('character')}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-100/20 bg-[#261911]/92 hover:bg-[#322117] px-2.5 py-2 text-xs sm:text-sm font-bold text-amber-50 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <User className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>CHARACTER</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('friends')}
                      className="relative inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-100/20 bg-[#261911]/92 hover:bg-[#322117] px-2.5 py-2 text-xs sm:text-sm font-bold text-amber-50 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <UserPlus className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>FRIENDS</span>
                      {incomingFriendRequests.length + visibleIncomingRoomInvites.length > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-rose-600 px-1 font-mono text-[10px] font-bold text-white">
                          {incomingFriendRequests.length + visibleIncomingRoomInvites.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* PLAYER RANKS + LEADERBOARD Row */}
                  <div className="mt-1.5 sm:mt-2 grid grid-cols-2 gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('player_ranks')}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] rounded-xl border border-amber-300/40 bg-[#2a1a10]/95 hover:bg-[#3a2415] px-2.5 py-1.5 text-xs sm:text-sm font-bold text-amber-200 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Crown className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>PLAYER RANKS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('leaderboard')}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] rounded-xl border border-amber-300/35 bg-[#28190f]/95 hover:bg-[#362213] px-2.5 py-1.5 text-xs sm:text-sm font-bold text-amber-200 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Trophy className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>LEADERBOARD</span>
                    </button>
                  </div>

                  {/* PROFILE + SETTINGS + QUIT Row */}
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('profile')}
                      className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[40px] rounded-xl border border-amber-200/20 bg-[#1e140e]/92 hover:bg-[#2c1d14] px-2 py-1.5 text-[11px] sm:text-xs font-bold text-amber-100 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>PROFILE</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('settings')}
                      className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[40px] rounded-xl border border-amber-200/20 bg-[#1e140e]/92 hover:bg-[#2c1d14] px-2 py-1.5 text-[11px] sm:text-xs font-bold text-amber-100 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      <span>SETTINGS</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleQuitGame}
                      className="inline-flex items-center justify-center gap-1 min-h-[38px] sm:min-h-[40px] rounded-xl border border-amber-100/15 bg-[#130c08]/88 hover:bg-[#2c1712] px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-amber-100/85 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Power className="w-3.5 h-3.5 shrink-0 text-amber-200/80" aria-hidden="true" />
                      <span>QUIT</span>
                    </button>
                  </div>
                </nav>
              </>
            ) : (
              /* SUB-SCREENS CONNECTED FROM MAIN MENU (Levels, Character, Multiplayer, Settings, Profile, Friends, Leaderboard) */
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto flex flex-col flex-1 min-h-0 overflow-hidden rounded-2xl border border-amber-200/25 bg-[#1e140e]/92 px-3 py-2.5 sm:px-4 sm:py-3.5 shadow-2xl"
              >
                {/* Sub-Screen Header with Back & Sound Toggle */}
                <div className="flex items-center justify-between gap-2 pb-2 sm:pb-2.5 border-b border-amber-100/12 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenStartSection(
                        startScreen === 'privacy' ? privacyReturnScreen : 'menu',
                      )
                    }
                    className="inline-flex items-center gap-1 min-h-[36px] rounded-lg border border-amber-100/20 bg-[#150e0a]/90 hover:bg-[#2a1c14] px-2.5 py-1 text-xs font-bold text-amber-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {startScreen === 'privacy' && privacyReturnScreen === 'settings'
                        ? 'Settings'
                        : startScreen === 'privacy' && privacyReturnScreen === 'friends'
                          ? 'Friends'
                          : 'Menu'}
                    </span>
                  </button>

                  <h2 className="font-display text-sm sm:text-base font-bold text-amber-50 truncate">
                    {startScreen === 'levels' && `Levels (${hud.unlockedLevel}/${TOTAL_LEVELS})`}
                    {startScreen === 'character' && 'Character'}
                    {startScreen === 'online' &&
                      (isInOnlineRoom
                        ? `Room ${onlineRoom.code}`
                        : 'Multiplayer')}
                    {startScreen === 'settings' && 'Settings'}
                    {startScreen === 'profile' && 'Profile & Stats'}
                    {startScreen === 'friends' && 'Friends'}
                    {startScreen === 'privacy' && 'Privacy & Safety'}
                    {startScreen === 'leaderboard' && 'Global Leaderboard'}
                    {startScreen === 'ranks' && 'Points & Rank'}
                    {startScreen === 'player_ranks' && 'Player Ranks'}
                  </h2>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    title={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                    aria-label={hud.audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                    className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg border shrink-0 transition-colors cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      hud.audioSettings.muted
                        ? 'bg-amber-500/25 text-amber-200 border-amber-300'
                        : 'bg-[#150e0a]/80 text-amber-100/85 border-amber-100/15 hover:border-amber-200/35'
                    }`}
                  >
                    {hud.audioSettings.muted ? (
                      <VolumeX className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Scroll-safe Body */}
                <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-0.5 touch-pan-y overscroll-contain">
                  {/* SUB-SCREEN 0: Player Profile, Statistics & Cloud Sync */}
                  {startScreen === 'profile' && (
                    <PlayerProfilePanel
                      profile={playerProfile}
                      customPhotoUrl={customProfilePhoto}
                      onUpdateProfilePhoto={handleUpdateProfilePhoto}
                      firebaseUser={firebaseUser}
                      firestoreAccount={firestoreAccount}
                      syncState={syncState}
                      syncError={syncError}
                      authBusy={authBusy}
                      rankAndMissions={rankAndMissions}
                      onOpenRankAndMissions={() => handleOpenRanksTab('points')}
                      onUpdateIdentity={handleUpdateProfileIdentity}
                      onCreateFirestoreAccount={handleCreateFirestoreAccount}
                      onSignInFirestoreAccount={handleSignInFirestoreAccount}
                      onSignInGoogle={handleGoogleSignIn}
                      onSignInGoogleRedirect={
                        offerRedirectFallback
                          ? handleGoogleSignInRedirect
                          : undefined
                      }
                      onSignOutGoogle={handleGoogleSignOut}
                      onManualSync={handleManualProfileSync}
                    />
                  )}

                  {/* SUB-SCREEN 0E: Spacious Points Showcase, Rank Tiers, RP Pass & Daily Missions */}
                  {startScreen === 'ranks' && (
                    <RankAndMissionsPanel
                      state={rankAndMissions}
                      initialTab={rankPanelTab}
                      playerUsername={playerProfile.username}
                      playerAvatarId={playerProfile.avatarId}
                      playerPhotoUrl={customProfilePhoto}
                      currentWinStreak={playerProfile.currentWinStreak}
                      matchesWon={playerProfile.matchesWon}
                      matchesPlayed={playerProfile.matchesPlayed}
                      totalStars={totalCombinedStars}
                      onClaimMission={handleClaimDailyMission}
                      onClaimRpReward={handleClaimRpReward}
                      onEquipTitle={handleEquipRpTitle}
                      onPlayNow={() => handleOpenStartSection('menu')}
                    />
                  )}

                  {/* SUB-SCREEN 0F: Player Ranks List (#1-#100 Players + 8 Competitive Tiers) */}
                  {startScreen === 'player_ranks' && (
                    <PlayerRanksPanel
                      firebaseUser={firebaseUser}
                      firestoreAccount={firestoreAccount}
                      authBusy={authBusy}
                      syncError={syncError}
                      playerUsername={playerProfile.username}
                      playerAvatarId={playerProfile.avatarId}
                      playerPhotoUrl={customProfilePhoto}
                      matchesWon={playerProfile.matchesWon}
                      matchesPlayed={playerProfile.matchesPlayed}
                      rankAndMissions={rankAndMissions}
                      refreshToken={leaderboardRefreshToken}
                      onCreateFirestoreAccount={handleCreateFirestoreAccount}
                      onSignInFirestoreAccount={handleSignInFirestoreAccount}
                      onSignInGoogle={handleGoogleSignIn}
                      onSignInGoogleRedirect={
                        offerRedirectFallback
                          ? handleGoogleSignInRedirect
                          : undefined
                      }
                    />
                  )}

                  {/* SUB-SCREEN 0B: Friends, Search, Requests & Room Invites */}
                  {startScreen === 'friends' && (
                    <FriendsPanel
                      firebaseUser={firebaseUser}
                      firestoreAccount={firestoreAccount}
                      authBusy={authBusy}
                      syncError={syncError}
                      friends={friends}
                      blockedUsers={blockedUsers}
                      incomingRequests={incomingFriendRequests}
                      outgoingRequests={outgoingFriendRequests}
                      incomingInvites={visibleIncomingRoomInvites}
                      activeRoomCode={onlineRoom?.code ?? null}
                      friendsNotice={friendsNotice}
                      onCreateFirestoreAccount={handleCreateFirestoreAccount}
                      onSignInFirestoreAccount={handleSignInFirestoreAccount}
                      onSignInGoogle={handleGoogleSignIn}
                      onSignInGoogleRedirect={
                        offerRedirectFallback
                          ? handleGoogleSignInRedirect
                          : undefined
                      }
                      onSearchPlayers={handleSearchPlayers}
                      onSendRequest={handleSendFriendRequest}
                      onCancelRequest={handleCancelFriendRequest}
                      onAcceptRequest={handleAcceptFriendRequest}
                      onDeclineRequest={handleDeclineFriendRequest}
                      onRemoveFriend={handleRemoveFriend}
                      onBlockPlayer={handleBlockPlayer}
                      onUnblockPlayer={handleUnblockPlayer}
                      onInviteFriend={handleInviteFriendToRoom}
                      onAcceptRoomInvite={handleAcceptRoomInvite}
                      onDismissRoomInvite={handleDismissRoomInvite}
                    />
                  )}

                  {/* SUB-SCREEN 0C: Player Privacy & Safety Settings */}
                  {startScreen === 'privacy' && (
                    <PrivacySafetyPanel
                      firebaseUser={firebaseUser}
                      firestoreAccount={firestoreAccount}
                      authBusy={authBusy}
                      syncError={syncError}
                      privacySettings={privacySettings}
                      privacyNotice={privacyNotice}
                      friends={friends}
                      blockedUsers={blockedUsers}
                      submittedReports={submittedReports}
                      roomPlayers={(onlineRoom?.players ?? [])
                        .filter((p) => p.id !== localOnlinePlayerId)
                        .map((p) => ({ id: p.id, name: p.name }))}
                      onCreateFirestoreAccount={handleCreateFirestoreAccount}
                      onSignInFirestoreAccount={handleSignInFirestoreAccount}
                      onSignInGoogle={handleGoogleSignIn}
                      onSignInGoogleRedirect={
                        offerRedirectFallback
                          ? handleGoogleSignInRedirect
                          : undefined
                      }
                      onSignOutGoogle={handleGoogleSignOut}
                      onDeleteAccount={handleDeleteAccount}
                      onDeleteFirestoreAccount={handleDeleteFirestoreAccount}
                      onUpdatePrivacySettings={handleUpdatePrivacySettings}
                      onSearchPlayers={handleSearchPlayers}
                      onBlockPlayer={handleBlockPlayer}
                      onUnblockPlayer={handleUnblockPlayer}
                      onSubmitReport={handleSubmitPrivacyReport}
                    />
                  )}

                  {/* SUB-SCREEN 0D: Global Leaderboard (Daily / Weekly / All-Time Top 100) */}
                  {startScreen === 'leaderboard' && (
                    <LeaderboardPanel
                      firebaseUser={firebaseUser}
                      firestoreAccount={firestoreAccount}
                      authBusy={authBusy}
                      syncError={syncError}
                      playerUsername={playerProfile.username}
                      playerAvatarId={playerProfile.avatarId}
                      playerPhotoUrl={customProfilePhoto}
                      refreshToken={leaderboardRefreshToken}
                      onCreateFirestoreAccount={handleCreateFirestoreAccount}
                      onSignInFirestoreAccount={handleSignInFirestoreAccount}
                      onSignInGoogle={handleGoogleSignIn}
                      onSignInGoogleRedirect={
                        offerRedirectFallback
                          ? handleGoogleSignInRedirect
                          : undefined
                      }
                    />
                  )}

                  {/* SUB-SCREEN 1: 8-Level Map Selection Screen */}
                  {startScreen === 'levels' && (
                    <div className="mt-2 sm:mt-3">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5 sm:mb-2">
                    <span className="text-[11px] sm:text-xs font-semibold text-amber-200/90 whitespace-nowrap">
                      Select Playable Map
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] text-amber-100/65 truncate">
                      ★ {getTotalEarnedStars(playerProfile)}/{TOTAL_LEVELS * 3} Earned
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {LEVEL_CONFIGS.map((lvl) => {
                      const isUnlocked = isLevelUnlocked(lvl.id, hud.unlockedLevel);
                      const isSelected = lvl.id === selectedLevelId;
                      const lvlStars =
                        playerProfile.levelStars[String(lvl.id)] ?? 0;
                      const badgeText = lvl.alwaysUnlocked
                        ? lvl.id >= 16
                          ? 'Modern 3D'
                          : 'Pixar 3D'
                        : null;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => handleSelectLevel(lvl.id)}
                          aria-pressed={isSelected}
                          className={`flex flex-col items-start min-w-0 rounded-lg sm:rounded-xl border px-2 py-1.5 sm:px-2.5 sm:py-2 text-left transition-all touch-manipulation select-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-300 ${
                            isSelected
                              ? 'bg-amber-500/26 border-amber-300 ring-1 ring-amber-300/75 text-amber-50 shadow-[0_0_12px_rgba(251,191,36,0.18)] cursor-pointer'
                              : isUnlocked
                                ? 'bg-[#150e0a]/85 border-amber-100/15 text-amber-100/90 hover:border-amber-200/40 cursor-pointer'
                                : 'bg-[#120c08]/70 border-amber-100/10 text-amber-100/45 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-1 min-w-0">
                            <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[11px] font-bold tracking-wide text-amber-300 whitespace-nowrap">
                              {isSelected && (
                                <Check
                                  className="w-3 h-3 text-amber-200 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>L{lvl.id}</span>
                              {badgeText && (
                                <span className="rounded bg-amber-400/20 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-200">
                                  {badgeText}
                                </span>
                              )}
                            </span>
                            {isUnlocked ? (
                              <span className="inline-flex items-center gap-0.5 shrink-0">
                                {[1, 2, 3].map((idx) => (
                                  <Star
                                    key={idx}
                                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                                      idx <= lvlStars
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-amber-100/20'
                                    }`}
                                    aria-hidden="true"
                                  />
                                ))}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-amber-100/50 whitespace-nowrap shrink-0">
                                <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                                Locked
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] sm:text-xs font-bold leading-tight text-amber-50 truncate w-full">
                            {lvl.name}
                          </div>
                          <div className="mt-0.5 text-[9px] sm:text-[10px] leading-tight text-amber-100/65 truncate sm:whitespace-normal sm:line-clamp-2 w-full">
                            {isUnlocked
                              ? lvl.hidingFeatures
                              : `Win L${lvl.id - 1} to unlock`}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact Selected Map Brief */}
                  <div className="mt-2 rounded-lg bg-[#150e0a]/85 border border-amber-100/12 px-2.5 py-1.5 text-[10px] sm:text-[11px] text-amber-100/80 leading-snug space-y-1.5">
                    {activeLevel.mapPreview && (
                      <div
                        className="w-full h-7 rounded-md border border-white/15 px-2 flex items-center justify-between text-[10px] font-bold text-white"
                        style={{
                          background: `linear-gradient(135deg, ${activeLevel.mapPreview.gradient[0]} 0%, ${activeLevel.mapPreview.gradient[1]} 70%, ${activeLevel.mapPreview.accent} 100%)`,
                        }}
                      >
                        <span className="truncate drop-shadow">
                          {activeLevel.mapPreview.landmark}
                        </span>
                        <span className="text-[8.5px] uppercase tracking-wider bg-black/35 px-1.5 py-0.5 rounded shrink-0">
                          {activeLevel.mapPreview.badge}
                        </span>
                      </div>
                    )}
                    <div className="line-clamp-2">
                      <span className="font-semibold text-amber-200">
                        {activeLevel.name}:
                      </span>{' '}
                      {activeLevel.description}
                    </div>
                  </div>

                  {/* Start Screen Quick Audio Sliders */}
                  <div className="mt-2 grid grid-cols-2 gap-2.5 rounded-lg bg-[#150e0a]/75 border border-amber-100/12 px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <div>
                      <div className="flex items-center justify-between text-amber-100/80">
                        <label htmlFor="start-music-vol">Music</label>
                        <span className="font-mono tabular-nums text-amber-300">
                          {Math.round(hud.audioSettings.musicVolume * 100)}%
                        </span>
                      </div>
                      <input
                        id="start-music-vol"
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={hud.audioSettings.musicVolume}
                        onChange={(e) =>
                          handleAudioSettingChange({
                            musicVolume: parseFloat(e.target.value),
                            muted: false,
                          })
                        }
                        className="mt-0.5 w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-amber-100/80">
                        <label htmlFor="start-sfx-vol">Sound FX</label>
                        <span className="font-mono tabular-nums text-amber-300">
                          {Math.round(hud.audioSettings.sfxVolume * 100)}%
                        </span>
                      </div>
                      <input
                        id="start-sfx-vol"
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={hud.audioSettings.sfxVolume}
                        onChange={(e) =>
                          handleAudioSettingChange({
                            sfxVolume: parseFloat(e.target.value),
                            muted: false,
                          })
                        }
                        className="mt-0.5 w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Start Screen Compact PUBG Graphics Quality & Style Switcher */}
                  <div className="mt-2 space-y-1.5 rounded-lg bg-[#150e0a]/75 border border-amber-100/12 px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-amber-100/85 whitespace-nowrap">
                        Graphics
                      </span>
                      <div className="grid grid-cols-3 gap-1 w-[168px] sm:w-[206px]">
                        {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                          const active = hud.graphicsQuality === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleGraphicsQualityChange(opt.id)}
                              aria-pressed={active}
                              className={`min-h-[24px] sm:min-h-[26px] rounded-md border px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                                active
                                  ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                  : 'bg-[#1e140e] text-amber-100/75 border-amber-100/15 hover:border-amber-200/40'
                              }`}
                            >
                              <span className="sm:hidden">{opt.shortLabel}</span>
                              <span className="hidden sm:inline">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-amber-100/85 whitespace-nowrap">
                        Style
                      </span>
                      <div className="grid grid-cols-4 gap-1 w-[168px] sm:w-[206px]">
                        {PUBG_GRAPHIC_STYLE_LIST.map((preset) => {
                          const active = hud.graphicsStyle === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleGraphicsStyleChange(preset.id)}
                              aria-pressed={active}
                              className={`min-h-[22px] sm:min-h-[24px] rounded-md border px-1 py-0.5 text-[9px] sm:text-[10px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                                active
                                  ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                  : 'bg-[#1e140e] text-amber-100/75 border-amber-100/15 hover:border-amber-200/40'
                              }`}
                            >
                              <span className="sm:hidden">{preset.shortLabel}</span>
                              <span className="hidden sm:inline">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

                  {/* SUB-SCREEN 2: Character Selection & Customization */}
                  {startScreen === 'character' && (
                    <div className="mt-2 sm:mt-3">
                  {/* 1. Character Name Input */}
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="character-name-input"
                      className="text-[11px] sm:text-xs font-semibold text-amber-200/90 shrink-0"
                    >
                      Character Name
                    </label>
                    <input
                      id="character-name-input"
                      type="text"
                      value={customization.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder={selectedPreset.defaultName}
                      maxLength={16}
                      className="w-36 sm:w-48 min-w-0 rounded-lg border border-amber-100/20 bg-[#140d09]/90 px-2.5 py-1 text-xs sm:text-sm font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                    />
                  </div>

                  {/* 2. 10 Village Children & Teenagers Selector Grid */}
                  <div className="mt-2.5 sm:mt-3">
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-amber-200/90 truncate">
                        Choose Character (10 Kids &amp; Teens)
                      </span>
                      <span className="text-[10px] sm:text-[11px] text-amber-100/65 whitespace-nowrap shrink-0">
                        {selectedPreset.ageLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                      {VILLAGE_CHARACTER_PRESETS.map((preset) => {
                        const isSelected = customization.presetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectPreset(preset)}
                            aria-pressed={isSelected}
                            className={`flex flex-col items-center min-w-0 rounded-lg border px-0.5 py-1 sm:px-1.5 sm:py-1.5 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              isSelected
                                ? 'bg-amber-500/22 border-amber-300 text-amber-50'
                                : 'bg-[#150e0a]/80 border-amber-100/12 text-amber-100/80 hover:border-amber-200/35'
                            }`}
                          >
                            <ProfileAvatar
                              avatarId={preset.id}
                              sizeClass="w-6 h-6 sm:w-7 sm:h-7 mb-0.5"
                            />
                            <span className="text-[9.5px] sm:text-[11px] font-semibold leading-tight truncate w-full">
                              {preset.defaultName}
                            </span>
                            <span className="text-[8px] sm:text-[9px] text-amber-100/60 leading-none mt-0.5">
                              {preset.ageGroup === 'child' ? 'Kid' : 'Teen'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Authentic Indian Kids Outfit Style */}
                  <div className="mt-2.5 sm:mt-3">
                    <div className="text-[11px] sm:text-xs font-semibold text-amber-200/90 mb-1">
                      Indian Kids Outfit
                    </div>
                    <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                      {OUTFIT_STYLE_OPTIONS.map((opt) => {
                        const active = customization.outfitStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleOutfitStyleChange(opt.id)}
                            aria-pressed={active}
                            className={`min-w-0 rounded-lg border px-1 sm:px-2 py-1 sm:py-1.5 text-[9.5px] sm:text-[11px] font-semibold leading-tight whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              active
                                ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                : 'bg-[#150e0a]/80 text-amber-100/80 border-amber-100/15 hover:border-amber-200/35'
                            }`}
                          >
                            {opt.id === 'school_uniform' ? (
                              <>
                                <span className="sm:hidden">Uniform</span>
                                <span className="hidden sm:inline">{opt.label}</span>
                              </>
                            ) : opt.id === 'shirt_shorts' ? (
                              <>
                                <span className="sm:hidden">Shirt</span>
                                <span className="hidden sm:inline">{opt.label}</span>
                              </>
                            ) : opt.id === 'kurta_pyjama' ? (
                              <>
                                <span className="sm:hidden">Kurta</span>
                                <span className="hidden sm:inline">{opt.label}</span>
                              </>
                            ) : (
                              <>
                                <span className="sm:hidden">Frock</span>
                                <span className="hidden sm:inline">{opt.label}</span>
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Outfit Colour Swatches */}
                  <div className="mt-2.5">
                    <div className="text-[11px] sm:text-xs font-semibold text-amber-200/90 mb-1">
                      Outfit Colour
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      {OUTFIT_COLOR_SWATCHES.map((swatch) => {
                        const active = customization.outfitColor === swatch.color;
                        return (
                          <button
                            key={swatch.name}
                            type="button"
                            title={swatch.name}
                            aria-label={swatch.name}
                            aria-pressed={active}
                            onClick={() => handleOutfitColorChange(swatch.color)}
                            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              active
                                ? 'border-amber-200 scale-110 shadow-md'
                                : 'border-amber-100/25 hover:scale-105'
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. Accessories */}
                  <div className="mt-2.5">
                    <div className="text-[11px] sm:text-xs font-semibold text-amber-200/90 mb-1">
                      Accessory
                    </div>
                    <div className="flex flex-wrap gap-1 sm:gap-1.5">
                      {ACCESSORY_OPTIONS.map((acc) => {
                        const active = customization.accessory === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => handleAccessoryChange(acc.id)}
                            aria-pressed={active}
                            className={`rounded-lg border px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                              active
                                ? 'bg-amber-500/25 text-amber-50 border-amber-300'
                                : 'bg-[#150e0a]/80 text-amber-100/75 border-amber-100/15 hover:border-amber-200/35'
                            }`}
                          >
                            {acc.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-SCREEN 3: Real-Time Online Multiplayer Rooms (Up to 10 Real Players) */}
              {startScreen === 'online' && (
                <div className="mt-2 sm:mt-3 space-y-2 sm:space-y-3">
                  {roomError && (
                    <div className="rounded-lg border border-rose-400/40 bg-rose-950/75 px-2.5 py-1.5 text-[11px] font-medium text-rose-100">
                      {roomError}
                    </div>
                  )}

                  {isPrivateAiStudioDevHost() && getShareableAppBaseUrl() && (
                    <div className="rounded-xl border border-amber-300/35 bg-amber-950/45 p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] sm:text-xs font-bold text-amber-100">
                          Host from the Shared App to invite friends
                        </div>
                        <p className="mt-0.5 text-[10px] sm:text-[11px] text-amber-100/75 leading-snug">
                          This developer preview is private (friends see Google 403) and uses a separate server. Open the Shared App to create a room your friends can join.
                        </p>
                      </div>
                      <a
                        href={buildRoomInviteUrl(null, undefined, {
                          openMultiplayerWhenNoRoom: true,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-3.5 py-1.5 text-xs font-bold text-[#1d140e] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Open Shared App</span>
                      </a>
                    </div>
                  )}

                  {!isInOnlineRoom ? (
                    <>
                      {invitedRoomCode && (
                        <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/65 p-2.5 sm:p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#1b9c4b] text-white shrink-0">
                                {autoJoiningRoomCode === invitedRoomCode ? (
                                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <WhatsAppLogoIcon className="w-4 h-4" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[11px] sm:text-xs font-bold text-emerald-100">
                                  {autoJoiningRoomCode === invitedRoomCode
                                    ? `Joining Room ${invitedRoomCode}...`
                                    : `You're Invited to Room ${invitedRoomCode}!`}
                                </div>
                                <p className="text-[10px] text-emerald-200/80 leading-snug">
                                  {autoJoiningRoomCode === invitedRoomCode
                                    ? 'Connecting you straight into your friend’s room...'
                                    : 'Enter the PIN if required or tap below to retry joining.'}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleDismissInvitedRoom}
                              aria-label="Dismiss room invite"
                              className="inline-flex items-center justify-center w-6 h-6 rounded-md text-emerald-200/70 hover:bg-emerald-900/60 hover:text-white cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          {autoJoiningRoomCode !== invitedRoomCode && (
                            <>
                              <input
                                id="invited-room-pin-input"
                                type="password"
                                inputMode="text"
                                value={joinRoomPin}
                                onChange={(e) =>
                                  setJoinRoomPin(
                                    e.target.value
                                      .replace(/[^A-Za-z0-9]/g, '')
                                      .slice(0, 12),
                                  )
                                }
                                placeholder="Optional Room PIN (only if host set one)"
                                maxLength={12}
                                autoComplete="off"
                                aria-label="Optional room PIN for invited room"
                                className="w-full min-h-[34px] rounded-lg border border-emerald-300/25 bg-[#0e2217] px-2.5 py-1 text-[11px] text-emerald-50 placeholder:text-emerald-200/45 focus:border-emerald-300 focus:outline-none select-text"
                              />
                              <button
                                type="button"
                                disabled={roomActionBusy !== null}
                                onClick={() => {
                                  setAutoJoiningRoomCode(invitedRoomCode);
                                  handleJoinRoom(undefined, invitedRoomCode);
                                }}
                                className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#1b9c4b] hover:bg-[#22b358] disabled:opacity-70 active:scale-[0.98] px-3 py-1.5 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-emerald-300"
                              >
                                {roomActionBusy === 'join' ? (
                                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                                ) : (
                                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                                )}
                                <span>
                                  {roomActionBusy === 'join'
                                    ? `Joining ${invitedRoomCode}...`
                                    : `Join Room ${invitedRoomCode} Now`}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2.5 sm:p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] sm:text-xs font-bold text-amber-50">
                            Host a New Room
                          </span>
                          <span className="text-[10px] sm:text-[11px] text-amber-300/90 font-semibold whitespace-nowrap">
                            Up to {MAX_ROOM_PLAYERS} Players
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] sm:text-[11px] text-amber-100/70 leading-snug">
                          Create a private room code to play live with friends across devices. Seeker rotates every round.
                        </p>
                        <div className="mt-2 flex items-center gap-1.5">
                          <input
                            id="create-room-pin-input"
                            type="password"
                            inputMode="text"
                            value={createRoomPin}
                            onChange={(e) =>
                              setCreateRoomPin(
                                e.target.value
                                  .replace(/[^A-Za-z0-9]/g, '')
                                  .slice(0, 12),
                              )
                            }
                            placeholder="Optional PIN (4-12 chars)"
                            maxLength={12}
                            autoComplete="off"
                            aria-label="Optional private room PIN"
                            className="flex-1 min-w-0 min-h-[34px] rounded-lg border border-amber-100/15 bg-[#110b08] px-2.5 py-1 text-[11px] text-amber-50 placeholder:text-amber-100/40 focus:border-amber-300 focus:outline-none select-text"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={roomActionBusy !== null}
                          onClick={() => handleCreateRoom()}
                          className="mt-2 w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[44px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] disabled:opacity-70 active:scale-[0.98] px-3 py-2 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-amber-300"
                        >
                          {roomActionBusy === 'create' ? (
                            <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin shrink-0" aria-hidden="true" />
                          ) : (
                            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">
                            {roomActionBusy === 'create'
                              ? 'Creating Room...'
                              : `Create Room (${displayChosenName})`}
                          </span>
                        </button>
                      </div>

                      <form
                        onSubmit={handleJoinRoom}
                        className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2.5 sm:p-3.5"
                      >
                        <label
                          htmlFor="join-room-code-input"
                          className="block text-[11px] sm:text-xs font-bold text-amber-50"
                        >
                          Join Friend&apos;s Room
                        </label>
                        <p className="mt-0.5 text-[10px] sm:text-[11px] text-amber-100/70">
                          Enter the 6-character code shared by the host.
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <input
                            id="join-room-code-input"
                            type="text"
                            value={joinCodeInput}
                            onChange={(e) =>
                              setJoinCodeInput(
                                e.target.value
                                  .toUpperCase()
                                  .replace(/[^A-Z0-9]/g, '')
                                  .slice(0, 6),
                              )
                            }
                            placeholder="e.g. K7M9P2"
                            maxLength={6}
                            autoComplete="off"
                            className="flex-1 min-w-0 min-h-[38px] sm:min-h-[44px] rounded-lg border border-amber-100/20 bg-[#110b08] px-2.5 sm:px-3 py-1.5 font-mono text-xs sm:text-sm font-bold tracking-[0.14em] sm:tracking-[0.2em] uppercase text-amber-50 placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                          />
                          <button
                            type="submit"
                            disabled={roomActionBusy !== null}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[44px] rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-70 active:scale-[0.98] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-bold text-[#1d140e] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-amber-200"
                          >
                            {roomActionBusy === 'join' && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                            )}
                            <span>{roomActionBusy === 'join' ? 'Joining...' : 'Join Room'}</span>
                          </button>
                        </div>
                        <div className="mt-1.5">
                          <input
                            id="join-room-pin-input"
                            type="password"
                            inputMode="text"
                            value={joinRoomPin}
                            onChange={(e) =>
                              setJoinRoomPin(
                                e.target.value
                                  .replace(/[^A-Za-z0-9]/g, '')
                                  .slice(0, 12),
                              )
                            }
                            placeholder="Room PIN (if host set one)"
                            maxLength={12}
                            autoComplete="off"
                            aria-label="Room PIN if required"
                            className="w-full min-h-[32px] rounded-lg border border-amber-100/15 bg-[#110b08] px-2.5 py-1 text-[11px] text-amber-50 placeholder:text-amber-100/40 focus:border-amber-300 focus:outline-none select-text"
                          />
                        </div>
                      </form>

                      <WhatsAppInviteButton label="Invite Friends via WhatsApp" />
                    </>
                  ) : (
                    <>
                      {/* Active Waiting Lobby Header with Room Code, Privacy & Connection Status */}
                      <div className="rounded-xl border border-amber-300/35 bg-[#150e0a]/90 p-2.5 sm:p-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-200/80">
                              <span>Room Code</span>
                              {onlineRoom.isLocked && (
                                <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-rose-300">
                                  <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                                  Locked
                                </span>
                              )}
                              {onlineRoom.hasPasscode && (
                                <span className="text-[9.5px] font-bold text-amber-300">
                                  PIN
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-lg sm:text-2xl font-extrabold tracking-[0.18em] text-amber-300 leading-tight">
                              {onlineRoom.code}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isOnlineHost && (
                              <button
                                type="button"
                                onClick={handleToggleRoomLock}
                                title={
                                  onlineRoom.isLocked
                                    ? 'Unlock room so friends can join'
                                    : 'Lock room to block new joins'
                                }
                                aria-label={
                                  onlineRoom.isLocked
                                    ? 'Unlock room'
                                    : 'Lock room'
                                }
                                className={`inline-flex items-center gap-1 min-h-[34px] sm:min-h-[38px] rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  onlineRoom.isLocked
                                    ? 'border-rose-400/45 bg-rose-950/60 text-rose-200 hover:bg-rose-900/60'
                                    : 'border-amber-100/20 bg-[#231811] hover:bg-[#312118] text-amber-50'
                                }`}
                              >
                                {onlineRoom.isLocked ? (
                                  <Lock className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Unlock className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span className="hidden sm:inline">
                                  {onlineRoom.isLocked ? 'Locked' : 'Lock'}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleCopyRoomText('code')}
                              className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[38px] rounded-lg border border-amber-100/20 bg-[#231811] hover:bg-[#312118] px-2 py-1 text-[11px] font-semibold text-amber-50 transition-colors cursor-pointer"
                            >
                              {copiedNotice === 'code' ? (
                                <Check className="w-3 h-3 text-emerald-300" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{copiedNotice === 'code' ? 'Copied' : 'Code'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyRoomText('link')}
                              className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[38px] rounded-lg border border-amber-100/20 bg-[#231811] hover:bg-[#312118] px-2 py-1 text-[11px] font-semibold text-amber-50 transition-colors cursor-pointer"
                            >
                              {copiedNotice === 'link' ? (
                                <Check className="w-3 h-3 text-emerald-300" aria-hidden="true" />
                              ) : (
                                <Link2 className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>{copiedNotice === 'link' ? 'Copied' : 'Link'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowInviteModal(true)}
                              aria-label="Invite friend via code"
                              className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[38px] rounded-lg border border-amber-300/45 bg-[#d96b27] hover:bg-[#e57731] px-2.5 py-1 text-[11px] font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>Invite</span>
                            </button>
                          </div>
                        </div>

                        <div className="mt-2">
                          <WhatsAppRoomInvitePanel
                            roomCode={onlineRoom.code}
                            hostName={displayChosenName}
                            mapName={getLevelConfig(onlineRoom.levelId).name}
                            hasPasscode={onlineRoom.hasPasscode}
                            roomPin={isOnlineHost ? createRoomPin : undefined}
                            playerCount={onlineRoom.players.length}
                            maxPlayers={MAX_ROOM_PLAYERS}
                          />
                        </div>

                        {isAiStudioSharedPreviewHost() && (
                          <p className="mt-1.5 text-[10px] text-amber-100/65 leading-snug">
                            If a friend hits Google 403 on the link, enable link sharing via AI Studio&apos;s Share button (or deploy publicly).
                          </p>
                        )}

                        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium">
                          {mpOffline ? (
                            <>
                              <WifiOff className="w-3 h-3 text-rose-300 shrink-0" aria-hidden="true" />
                              <span className="text-rose-200">
                                Internet offline — waiting to reconnect...
                              </span>
                            </>
                          ) : mpStatus === 'connected' ? (
                            <>
                              <Wifi className="w-3 h-3 text-emerald-300 shrink-0" aria-hidden="true" />
                              <span className="text-emerald-200/90">
                                Connected
                                {mpRttMs !== null ? ` · ${mpRttMs}ms` : ''}
                              </span>
                            </>
                          ) : (
                            <>
                              <WifiOff className="w-3 h-3 text-amber-300 animate-pulse shrink-0" aria-hidden="true" />
                              <span className="text-amber-300">
                                {mpStatus === 'reconnecting'
                                  ? 'Reconnecting to room...'
                                  : 'Connecting to room...'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Quick Invite Friends Strip inside Waiting Lobby */}
                      {firebaseUser && (
                        <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2 sm:p-2.5">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-200">
                              <UserPlus className="w-3 h-3" aria-hidden="true" />
                              <span>Invite Friends</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenStartSection('friends')}
                              className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                            >
                              Manage Friends
                            </button>
                          </div>

                          {friends.length === 0 ? (
                            <p className="text-[10px] text-amber-100/60">
                              Add friends from the Friends screen to invite them with one tap.
                            </p>
                          ) : (
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                              {friends.map((friend) => {
                                const sent = Boolean(lobbyInvitedMap[friend.uid]);
                                return (
                                  <button
                                    key={friend.uid}
                                    type="button"
                                    onClick={() => handleInviteFriendToRoom(friend)}
                                    className={`inline-flex items-center gap-1.5 shrink-0 rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                      sent
                                        ? 'border-emerald-400/40 bg-emerald-950/55 text-emerald-200'
                                        : 'border-amber-100/15 bg-[#1e140e] hover:border-amber-300/45 text-amber-50'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        friend.isOnline
                                          ? 'bg-emerald-400'
                                          : 'bg-stone-500'
                                      }`}
                                    />
                                    <span className="max-w-[78px] truncate">
                                      {friend.username}
                                    </span>
                                    <span className="text-[9.5px] font-bold text-amber-300">
                                      {sent ? 'Sent' : 'Invite'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Waiting Lobby Joined Players Roster */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2 sm:p-2.5">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-bold text-amber-200 whitespace-nowrap">
                            Players ({onlineRoom.players.length}/{MAX_ROOM_PLAYERS})
                          </span>
                          {onlineNextSeeker && (
                            <span className="text-[10px] text-amber-300/90 font-medium truncate">
                              Next Seeker: {onlineNextSeeker.name}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 max-h-[84px] sm:max-h-[120px] overflow-y-auto pr-0.5">
                          {onlineRoom.players.map((p) => {
                            const preset = getPresetById(p.customization.presetId);
                            const isMe = p.id === localOnlinePlayerId;
                            const isNextSeeker = p.id === onlineRoom.nextSeekerId;
                            const isMuted = Boolean(mutedPlayerIds[p.id]);
                            const isReported = Boolean(reportedPlayerIds[p.id]);
                            return (
                              <div
                                key={p.id}
                                className="flex items-center justify-between gap-1.5 rounded-lg border border-amber-100/10 bg-[#1e140e]/90 px-2 py-1 text-[11px]"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-amber-100/35 shrink-0"
                                    style={{ backgroundColor: preset.skinHex }}
                                  />
                                  <span className="font-semibold text-amber-50 truncate">
                                    {p.name}
                                    {isMe ? ' (You)' : ''}
                                  </span>
                                  {p.isHost && (
                                    <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-amber-300 shrink-0">
                                      <Crown className="w-2.5 h-2.5" aria-hidden="true" />
                                      Host
                                    </span>
                                  )}
                                  {p.connected === false && (
                                    <span className="text-[9.5px] font-semibold text-amber-300 animate-pulse shrink-0">
                                      Reconnecting
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <span
                                    className={`text-[9.5px] font-semibold ${
                                      isNextSeeker
                                        ? 'text-orange-300'
                                        : 'text-amber-100/65'
                                    }`}
                                  >
                                    {isNextSeeker ? 'Seeker Next' : 'Hider'}
                                  </span>
                                  {!isMe && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleMutePlayer(p.id, p.name)
                                        }
                                        title={
                                          isMuted
                                            ? `Unmute ${p.name}`
                                            : `Mute ${p.name}`
                                        }
                                        aria-label={
                                          isMuted
                                            ? `Unmute ${p.name}`
                                            : `Mute ${p.name}`
                                        }
                                        aria-pressed={isMuted}
                                        className={`inline-flex items-center justify-center w-5 h-5 rounded border transition-colors cursor-pointer ${
                                          isMuted
                                            ? 'bg-rose-900/70 border-rose-400/50 text-rose-200'
                                            : 'bg-[#140d09]/70 border-amber-100/15 text-amber-100/75 hover:text-amber-50'
                                        }`}
                                      >
                                        {isMuted ? (
                                          <VolumeX
                                            className="w-2.5 h-2.5"
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <Volume2
                                            className="w-2.5 h-2.5"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isReported}
                                        onClick={() =>
                                          handleOpenReportModal(p.id, p.name)
                                        }
                                        title={
                                          isReported
                                            ? `Reported ${p.name}`
                                            : `Report ${p.name}`
                                        }
                                        aria-label={
                                          isReported
                                            ? `Reported ${p.name}`
                                            : `Report ${p.name}`
                                        }
                                        className={`inline-flex items-center justify-center w-5 h-5 rounded border transition-colors ${
                                          isReported
                                            ? 'bg-[#140d09]/50 border-amber-100/10 text-amber-100/35 cursor-not-allowed'
                                            : 'bg-[#140d09]/70 border-amber-100/15 text-amber-100/75 hover:text-rose-200 hover:border-rose-400/45 cursor-pointer'
                                        }`}
                                      >
                                        <Flag
                                          className="w-2.5 h-2.5"
                                          aria-hidden="true"
                                        />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Map Selection: Host picks from Unlocked Maps; Guests see synced map */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2 sm:p-2.5">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-bold text-amber-200 truncate">
                            {isOnlineHost
                              ? `Map (${hud.unlockedLevel}/${TOTAL_LEVELS} unlocked)`
                              : 'Selected Map'}
                          </span>
                          <span className="text-[10px] font-semibold text-amber-300 whitespace-nowrap">
                            L{onlineRoom.levelId} ·{' '}
                            {getLevelConfig(onlineRoom.levelId).shortName}
                          </span>
                        </div>

                        {isOnlineHost ? (
                          <div className="grid grid-cols-2 gap-1 max-h-[96px] sm:max-h-[136px] overflow-y-auto pr-0.5 touch-pan-y overscroll-contain">
                            {LEVEL_CONFIGS.map((lvl) => {
                              const unlocked = isLevelUnlocked(lvl.id, hud.unlockedLevel);
                              const selected = lvl.id === onlineRoom.levelId;
                              return (
                                <button
                                  key={lvl.id}
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => handleHostSelectMap(lvl.id)}
                                  aria-pressed={selected}
                                  className={`flex items-center justify-between gap-1 min-w-0 rounded-md border px-2 py-1 text-left text-[10px] sm:text-[11px] font-semibold transition-all touch-manipulation select-none active:scale-[0.98] ${
                                    selected
                                      ? 'bg-amber-500/28 border-amber-300 ring-1 ring-amber-300/60 text-amber-50 cursor-pointer'
                                      : unlocked
                                        ? 'bg-[#1c130d] border-amber-100/15 text-amber-100/85 hover:border-amber-200/40 cursor-pointer'
                                        : 'bg-[#120c08] border-amber-100/8 text-amber-100/40 cursor-not-allowed'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1 truncate">
                                    {selected && (
                                      <Check className="w-2.5 h-2.5 text-amber-200 shrink-0" aria-hidden="true" />
                                    )}
                                    <span className="truncate">
                                      {lvl.id}. {lvl.shortName}
                                    </span>
                                  </span>
                                  {!unlocked && (
                                    <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (() => {
                          const onlineLvl = getLevelConfig(onlineRoom.levelId);
                          const preview = onlineLvl.mapPreview;
                          return (
                            <div className="space-y-1">
                              {preview && (
                                <div
                                  className="w-full h-8 rounded-md border border-white/15 px-2 flex items-center justify-between text-[10px] font-bold text-white"
                                  style={{
                                    background: `linear-gradient(135deg, ${preview.gradient[0]} 0%, ${preview.gradient[1]} 70%, ${preview.accent} 100%)`,
                                  }}
                                >
                                  <span className="truncate drop-shadow">
                                    {preview.landmark}
                                  </span>
                                  <span className="text-[9px] uppercase tracking-wider bg-black/35 px-1.5 py-0.5 rounded shrink-0">
                                    {preview.badge}
                                  </span>
                                </div>
                              )}
                              <div className="text-[11px] text-amber-100/80 truncate">
                                {onlineLvl.name} —{' '}
                                <span className="text-amber-100/60">
                                  {onlineLvl.description}
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Waiting Lobby Live Chat, Quick Chat & Emotes */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-2 sm:p-2.5">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-200">
                            <MessageSquare
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                            <span>Room Chat &amp; Emotes</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[9.5px] text-amber-100/60">
                            <ShieldCheck
                              className="w-2.5 h-2.5 text-emerald-300"
                              aria-hidden="true"
                            />
                            Filtered
                          </span>
                        </div>

                        {/* Funny Gesture & Emote Triggers (also plays live on the 3D preview character!) */}
                        {(() => {
                          const lobbyLevelId = onlineRoom ? onlineRoom.levelId : selectedLevelId;
                          const lobbySpecial = getLevelSignatureGesture(lobbyLevelId);
                          return (
                            <div className="flex items-center gap-1 mb-1.5 overflow-x-auto pb-0.5">
                              <button
                                type="button"
                                onClick={() => handleSendEmote(lobbySpecial.emote, true)}
                                title={`L${lobbyLevelId} Special: ${lobbySpecial.label}`}
                                className="shrink-0 inline-flex items-center justify-center gap-1 min-h-[28px] rounded-md border border-amber-400/55 bg-amber-500/20 hover:bg-amber-500/30 px-1.5 py-0.5 text-[9.5px] sm:text-[10.5px] font-bold text-amber-100 transition-colors cursor-pointer"
                              >
                                <span>{lobbySpecial.icon}</span>
                                <span>{lobbySpecial.label}</span>
                              </button>
                              {EMOTE_DEFINITIONS.map((em) => (
                                <button
                                  key={em.id}
                                  type="button"
                                  onClick={() => handleSendEmote(em.id)}
                                  title={em.label}
                                  className="shrink-0 inline-flex items-center justify-center gap-0.5 min-w-[28px] min-h-[28px] rounded-md border border-amber-100/15 bg-[#1d140e] hover:bg-[#2b1d14] hover:border-amber-300/40 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-100 transition-colors cursor-pointer"
                                >
                                  <span>{em.icon}</span>
                                </button>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Lobby Chat Feed */}
                        <div
                          ref={lobbyChatFeedRef}
                          className="h-[62px] sm:h-[88px] overflow-y-auto rounded-lg border border-amber-100/12 bg-[#100a07] p-1.5 space-y-1 text-[10.5px]"
                        >
                          {chatMessages.filter((m) => !mutedPlayerIds[m.senderId])
                            .length === 0 ? (
                            <div className="text-amber-100/40 text-center py-3">
                              Chat or tap an emote while waiting...
                            </div>
                          ) : (
                            chatMessages
                              .filter((m) => !mutedPlayerIds[m.senderId])
                              .map((msg) => {
                                const isMe = msg.senderId === localOnlinePlayerId;
                                const isReported = Boolean(
                                  reportedPlayerIds[msg.senderId],
                                );
                                return (
                                  <div
                                    key={msg.id}
                                    className="flex items-start justify-between gap-1.5 leading-snug"
                                  >
                                    <div className="min-w-0 break-words">
                                      <span
                                        className={`font-bold ${
                                          isMe
                                            ? 'text-amber-300'
                                            : 'text-emerald-300'
                                        }`}
                                      >
                                        {msg.senderName}
                                        {isMe ? ' (You)' : ''}:
                                      </span>{' '}
                                      <span
                                        className={
                                          msg.kind === 'emote'
                                            ? 'italic text-amber-200/90'
                                            : 'text-amber-50/90'
                                        }
                                      >
                                        {msg.text}
                                      </span>
                                      {msg.wasFiltered && (
                                        <span className="ml-1 text-[9px] text-amber-200/50">
                                          (filtered)
                                        </span>
                                      )}
                                    </div>
                                    {!isMe && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleToggleMutePlayer(
                                              msg.senderId,
                                              msg.senderName,
                                            )
                                          }
                                          title={`Mute ${msg.senderName}`}
                                          aria-label={`Mute ${msg.senderName}`}
                                          className="text-amber-100/45 hover:text-amber-200 cursor-pointer"
                                        >
                                          <VolumeX
                                            className="w-2.5 h-2.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isReported}
                                          onClick={() =>
                                            handleOpenReportModal(
                                              msg.senderId,
                                              msg.senderName,
                                            )
                                          }
                                          title={`Report ${msg.senderName}`}
                                          aria-label={`Report ${msg.senderName}`}
                                          className={
                                            isReported
                                              ? 'text-amber-100/20 cursor-not-allowed'
                                              : 'text-amber-100/45 hover:text-rose-300 cursor-pointer'
                                          }
                                        >
                                          <Flag
                                            className="w-2.5 h-2.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                          )}
                        </div>

                        {/* Quick Chat Chips */}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {QUICK_CHAT_MESSAGES.slice(0, 4).map((qc) => (
                            <button
                              key={qc.id}
                              type="button"
                              onClick={() => handleSendChat(qc.text, true)}
                              className="rounded border border-amber-100/15 bg-[#1d140e] hover:bg-[#2a1c14] hover:border-amber-300/40 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-100/90 transition-colors cursor-pointer"
                            >
                              {qc.text}
                            </button>
                          ))}
                        </div>

                        {/* Lobby Chat Input */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSendChat();
                          }}
                          className="mt-1.5 flex items-center gap-1.5 min-w-0"
                        >
                          <input
                            type="text"
                            value={chatInput}
                            onChange={(e) =>
                              setChatInput(
                                e.target.value.slice(0, MAX_CHAT_LENGTH),
                              )
                            }
                            placeholder="Chat with room..."
                            maxLength={MAX_CHAT_LENGTH}
                            className="flex-1 min-w-0 min-h-[34px] rounded-lg border border-amber-100/20 bg-[#100a07] px-2.5 py-1 text-[11px] text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                          />
                          <button
                            type="submit"
                            aria-label="Send message"
                            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] shrink-0 rounded-lg bg-[#d96b27] hover:bg-[#e57731] text-white transition-colors cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </form>
                      </div>

                      {/* Lobby Actions moved to pinned footer below so Start Game stays visible on mobile without scrolling */}
                    </>
                  )}
                </div>
              )}

                  {/* SUB-SCREEN 4: Settings (Install App, Privacy & Safety, Sound, Graphics, Controls) */}
                  {startScreen === 'settings' && (
                    <div className="mt-2.5 space-y-3 text-xs">
                      {/* Download / Install App Card (Phone & PC) */}
                      <PWAInstallButton variant="card" />

                      {/* Privacy & Safety Entry Card */}
                      <button
                        type="button"
                        onClick={() => handleOpenStartSection('privacy')}
                        className="w-full flex items-center justify-between gap-2 rounded-xl border border-amber-300/30 bg-[#18100b] hover:bg-[#241710] px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-300/30 shrink-0">
                            <ShieldCheck className="w-4 h-4 text-amber-300" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-amber-50 truncate">
                              Privacy &amp; Safety Settings
                            </div>
                            <div className="text-[10px] text-amber-100/70 truncate">
                              Requests, online status, invites, blocks, report &amp; account
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                      </button>

                      {/* Sound Section */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-200">
                            Sound &amp; 1995 Village Music
                          </span>
                          <button
                            type="button"
                            onClick={handleToggleMute}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                              hud.audioSettings.muted
                                ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                : 'bg-[#1e140e] text-amber-100/80 border-amber-100/20'
                            }`}
                          >
                            {hud.audioSettings.muted ? 'Muted' : 'Sound On'}
                          </button>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-amber-100/85">
                            <label htmlFor="menu-music-vol">Background Music</label>
                            <span className="font-mono tabular-nums text-amber-300">
                              {Math.round(hud.audioSettings.musicVolume * 100)}%
                            </span>
                          </div>
                          <input
                            id="menu-music-vol"
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={hud.audioSettings.musicVolume}
                            onChange={(e) =>
                              handleAudioSettingChange({
                                musicVolume: parseFloat(e.target.value),
                                muted: false,
                              })
                            }
                            className="mt-1 w-full accent-amber-400 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-amber-100/85">
                            <label htmlFor="menu-sfx-vol">Sound Effects &amp; Village</label>
                            <span className="font-mono tabular-nums text-amber-300">
                              {Math.round(hud.audioSettings.sfxVolume * 100)}%
                            </span>
                          </div>
                          <input
                            id="menu-sfx-vol"
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={hud.audioSettings.sfxVolume}
                            onChange={(e) =>
                              handleAudioSettingChange({
                                sfxVolume: parseFloat(e.target.value),
                                muted: false,
                              })
                            }
                            className="mt-1 w-full accent-amber-400 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* PUBG Graphics Quality & Style Section */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-3 space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-bold text-amber-200">
                              Graphics Quality
                            </span>
                            <span className="font-mono text-[11px] uppercase text-amber-300">
                              {GRAPHICS_QUALITY_OPTIONS.find((o) => o.id === hud.graphicsQuality)?.label ??
                                hud.graphicsQuality}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                              const active = hud.graphicsQuality === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    engineRef.current?.playUiClick();
                                    handleGraphicsQualityChange(opt.id);
                                  }}
                                  aria-pressed={active}
                                  className={`min-h-[34px] rounded-lg border px-2 py-1 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                                    active
                                      ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                      : 'bg-[#1e140e] text-amber-100/75 border-amber-100/15 hover:border-amber-200/40'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="border-t border-amber-100/10 pt-2.5">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-amber-200">
                              Style
                            </span>
                            <span className="font-mono text-[11px] uppercase text-amber-300">
                              {activePubgStyle.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {PUBG_GRAPHIC_STYLE_LIST.map((preset) => {
                              const active = hud.graphicsStyle === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    engineRef.current?.playUiClick();
                                    handleGraphicsStyleChange(preset.id);
                                  }}
                                  aria-pressed={active}
                                  className={`min-h-[32px] rounded-lg border px-1.5 py-1 text-[11px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                                    active
                                      ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                      : 'bg-[#1e140e] text-amber-100/75 border-amber-100/15 hover:border-amber-200/40'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>
                          <p className="mt-1.5 text-[10px] text-amber-100/65">
                            {activePubgStyle.description}
                          </p>
                        </div>
                      </div>

                      {/* Controls & Camera Section */}
                      <div className="rounded-xl border border-amber-100/15 bg-[#150e0a]/85 p-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-200">
                            Camera &amp; Controls
                          </span>
                          <button
                            type="button"
                            onClick={handleResetCameraSettings}
                            className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-amber-100/85">
                            <label htmlFor="menu-cam-sens">Rotation Sensitivity</label>
                            <span className="font-mono tabular-nums text-amber-300">
                              {hud.cameraSettings.sensitivity.toFixed(2)}×
                            </span>
                          </div>
                          <input
                            id="menu-cam-sens"
                            type="range"
                            min={CAMERA_MIN_SENSITIVITY}
                            max={CAMERA_MAX_SENSITIVITY}
                            step={0.05}
                            value={hud.cameraSettings.sensitivity}
                            onChange={(e) =>
                              handleCameraSettingChange({
                                sensitivity: parseFloat(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-amber-400 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-amber-100/85">
                            <label htmlFor="menu-cam-zoom">Zoom Distance</label>
                            <span className="font-mono tabular-nums text-amber-300">
                              {hud.cameraSettings.zoomDistance.toFixed(1)}m
                            </span>
                          </div>
                          <input
                            id="menu-cam-zoom"
                            type="range"
                            min={CAMERA_MIN_ZOOM}
                            max={CAMERA_MAX_ZOOM}
                            step={0.2}
                            value={hud.cameraSettings.zoomDistance}
                            onChange={(e) =>
                              handleCameraSettingChange({
                                zoomDistance: parseFloat(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-amber-400 cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-amber-100/85">
                            <label htmlFor="menu-cam-zoom-spd">Zoom Speed</label>
                            <span className="font-mono tabular-nums text-amber-300">
                              {hud.cameraSettings.zoomSpeed.toFixed(2)}×
                            </span>
                          </div>
                          <input
                            id="menu-cam-zoom-spd"
                            type="range"
                            min={CAMERA_MIN_ZOOM_SPEED}
                            max={CAMERA_MAX_ZOOM_SPEED}
                            step={0.1}
                            value={hud.cameraSettings.zoomSpeed}
                            onChange={(e) =>
                              handleCameraSettingChange({
                                zoomSpeed: parseFloat(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-amber-400 cursor-pointer"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-amber-100/85">Auto-Follow Movement</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={hud.cameraSettings.autoFollow}
                            onClick={() =>
                              handleCameraSettingChange({
                                autoFollow: !hud.cameraSettings.autoFollow,
                              })
                            }
                            className={`min-w-[52px] min-h-[28px] rounded-lg border px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                              hud.cameraSettings.autoFollow
                                ? 'bg-amber-500 text-[#1d140e] border-amber-200'
                                : 'bg-[#1e140e] text-amber-100/75 border-amber-100/20'
                            }`}
                          >
                            {hud.cameraSettings.autoFollow ? 'On' : 'Off'}
                          </button>
                        </div>

                        <div className="border-t border-amber-100/12 pt-2 text-[11px] text-amber-100/70 leading-relaxed">
                          Mobile: Left joystick move · JUMP button · HIDE / TAG button · Swipe camera · Pinch zoom.
                          <br />
                          Desktop: WASD move · Space jump · C hide · E tag · Drag rotate · R center.
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Pinned Solo Team Selection + Play Button (shown in Levels & Character sub-screens) */}
                {(startScreen === 'levels' || startScreen === 'character') &&
                  !isInOnlineRoom && (
                    <div className="mt-2 sm:mt-3 border-t border-amber-100/12 pt-2 sm:pt-3 shrink-0">
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.playUiClick();
                            setChosenRole('hider');
                          }}
                          aria-pressed={chosenRole === 'hider'}
                          className={`flex items-center gap-1.5 sm:gap-2 min-w-0 rounded-lg sm:rounded-xl border px-2.5 py-1.5 sm:px-3 sm:py-2 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                            chosenRole === 'hider'
                              ? 'bg-amber-500/20 border-amber-300 text-amber-50'
                              : 'bg-[#150e0a]/80 border-amber-100/15 text-amber-100/75 hover:border-amber-200/35'
                          }`}
                        >
                          <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-xs font-bold leading-tight">Hider</div>
                            <div className="text-[9.5px] sm:text-[10px] text-amber-100/70 truncate">12s hide · 3m</div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.playUiClick();
                            setChosenRole('seeker');
                          }}
                          aria-pressed={chosenRole === 'seeker'}
                          className={`flex items-center gap-1.5 sm:gap-2 min-w-0 rounded-lg sm:rounded-xl border px-2.5 py-1.5 sm:px-3 sm:py-2 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                            chosenRole === 'seeker'
                              ? 'bg-[#d96b27]/25 border-amber-300 text-amber-50'
                              : 'bg-[#150e0a]/80 border-amber-100/15 text-amber-100/75 hover:border-amber-200/35'
                          }`}
                        >
                          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <div className="text-[11px] sm:text-xs font-bold leading-tight">Seeker</div>
                            <div className="text-[9.5px] sm:text-[10px] text-amber-100/70 truncate">Count 12s · Tag 4</div>
                          </div>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleStartMatch}
                        className="mt-2 sm:mt-3 w-full min-h-[40px] sm:min-h-[46px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] active:scale-[0.98] px-3 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        Play Level {activeLevel.id}: {activeLevel.shortName} ({displayChosenName})
                      </button>
                    </div>
                  )}

                {/* Pinned Online Room Start / Leave Footer (always visible on mobile without scrolling past chat) */}
                {startScreen === 'online' && isInOnlineRoom && (
                  <div className="mt-2 sm:mt-3 border-t border-amber-100/15 pt-2 sm:pt-3 shrink-0 space-y-1.5">
                    {isOnlineHost ? (
                      <button
                        type="button"
                        onClick={handleHostStartOnlineMatch}
                        disabled={
                          onlineRoom.players.length <
                          MIN_ONLINE_PLAYERS_TO_START
                        }
                        className={`w-full inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-[46px] rounded-xl px-3 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          onlineRoom.players.length >=
                          MIN_ONLINE_PLAYERS_TO_START
                            ? 'bg-[#d96b27] hover:bg-[#e57731] active:scale-[0.98] text-white shadow-lg cursor-pointer'
                            : 'bg-[#2a1d15] text-amber-100/45 border border-amber-100/15 cursor-not-allowed'
                        }`}
                      >
                        <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {onlineRoom.players.length >=
                          MIN_ONLINE_PLAYERS_TO_START
                            ? `Start Game (${onlineRoom.players.length} Players)`
                            : `Need ${MIN_ONLINE_PLAYERS_TO_START}+ Players to Start`}
                        </span>
                      </button>
                    ) : (
                      <div className="rounded-xl border border-amber-200/25 bg-[#150e0a]/90 px-3 py-2 text-center text-xs font-semibold text-amber-200">
                        Waiting for host to start Room {onlineRoom.code}...
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleLeaveOnlineRoom}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-xl border border-amber-100/15 bg-[#150e0a]/80 hover:bg-[#2d1812] px-3 py-1.5 text-[11px] font-semibold text-amber-100/85 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Leave Room</span>
                    </button>
                  </div>
                )}

                {/* Quick button back to active room if player edited character while waiting */}
                {startScreen !== 'online' && isInOnlineRoom && (
                  <div className="mt-2 sm:mt-3 shrink-0 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenStartSection('online')}
                      className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-[#1d140e] transition-colors cursor-pointer"
                    >
                      <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Back to Room {onlineRoom.code} ({onlineRoom.players.length}/{MAX_ROOM_PLAYERS})
                      </span>
                    </button>
                    <WhatsAppInviteButton
                      compact
                      roomCode={onlineRoom.code}
                      hostName={displayChosenName}
                      mapName={getLevelConfig(onlineRoom.levelId).name}
                      hasPasscode={onlineRoom.hasPasscode}
                      playerCount={onlineRoom.players.length}
                      maxPlayers={MAX_ROOM_PLAYERS}
                      label="WhatsApp"
                      className="min-h-[40px] sm:min-h-[44px] shrink-0"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* Quit Confirmation Modal (shown on browsers where programmatic window.close is restricted) */}
      {showQuitModal && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#120b07]/78 p-4"
        >
          <div className="w-full max-w-[340px] rounded-2xl border border-amber-200/25 bg-[#1f150f] p-5 text-center shadow-2xl">
            <h2 className="font-display text-lg font-bold text-amber-50">
              Leave the Village?
            </h2>
            <p className="mt-1.5 text-xs text-amber-100/80 leading-relaxed">
              Your unlocked levels ({hud.unlockedLevel}/{TOTAL_LEVELS}) and character settings are saved. You can safely close this browser tab or return to play.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.playUiClick();
                  setShowQuitModal(false);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-[#d96b27] hover:bg-[#e57731] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Complete Overlay with Full Scoreboard & Next Level Progression */}
      {hud.phase === 'ended' && !hud.webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#18100a]/62 p-3 sm:p-5">
          <div className="w-full max-w-md max-h-[94dvh] overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#201610]/96 px-4 py-4 sm:px-7 sm:py-6 text-center shadow-2xl">
            <p className="text-[11px] sm:text-xs font-semibold tracking-wider text-amber-300/90">
              Level {hud.currentLevelId} · {hud.levelName} ·{' '}
              {playerWon ? 'Victory' : 'Match Complete'}
            </p>
            <h2 className="font-display mt-0.5 text-xl sm:text-3xl font-bold text-amber-50 text-balance">
              {hud.winner === 'hiders' ? 'Hiders Win!' : 'Seekers Win!'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-amber-100/80">
              {hud.winner === 'hiders'
                ? `${hud.remainingHiders} ${hud.remainingHiders === 1 ? 'hider' : 'hiders'} survived until the 3-minute timer ran out.`
                : `All ${hud.totalHiders} hiders were caught with ${formatClock(hud.timeRemaining)} remaining.`}
            </p>
            {hud.playerCaught && hud.playerRole === 'hider' && (
              <p className="mt-1 text-[11px] font-semibold text-sky-300/90">
                You were caught and spectated the rest of the round.
              </p>
            )}

            {lastMatchEarnedStars > 0 && (
              <div className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-[#150e0a]/90 px-3 py-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${
                        idx <= lastMatchEarnedStars
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-amber-100/20'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="text-[11px] font-bold text-amber-200 tabular-nums">
                  {lastMatchEarnedStars} {lastMatchEarnedStars === 1 ? 'Star' : 'Stars'} · Streak {playerProfile.currentWinStreak}
                </span>
              </div>
            )}

            {/* Post-Match PUBG Rank Rating, RP Gained & Daily Mission Progress */}
            {lastMatchProgression && (() => {
              const rpAfter = computeRpLevelInfo(rankAndMissions.rpTotal);
              const readyMissions = rankAndMissions.dailyMissions.filter(
                (m) => !m.claimed && m.progress >= m.target,
              );
              const deltaPositive = lastMatchProgression.rankDelta >= 0;
              return (
                <div className="mt-2.5 rounded-xl border border-amber-200/25 bg-[#150e0a]/92 p-2.5 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <RankEmblem
                        tierId={lastMatchProgression.nextRank.tier.id}
                        division={lastMatchProgression.nextRank.division}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-extrabold truncate ${lastMatchProgression.nextRank.tier.textClass}`}>
                            {lastMatchProgression.nextRank.label}
                          </span>
                          {lastMatchProgression.promoted && (
                            <span className="text-[10px] font-extrabold text-amber-300">
                              · RANK UP!
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-amber-100/70 tabular-nums">
                          {lastMatchProgression.nextRank.points} pts · RP {rpAfter.level}/{MAX_RP_LEVEL}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div
                        className={`text-xs font-extrabold ${
                          deltaPositive ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {deltaPositive
                          ? `+${lastMatchProgression.rankDelta}`
                          : lastMatchProgression.rankDelta}{' '}
                        pts
                      </div>
                      <div className="text-[10.5px] font-bold text-sky-300">
                        +{lastMatchProgression.rpGained} RP
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-amber-100/12">
                    <div
                      className="h-full rounded-full bg-amber-300 transition-all duration-300"
                      style={{
                        width: `${Math.round(lastMatchProgression.nextRank.progressRatio * 100)}%`,
                      }}
                    />
                  </div>

                  {readyMissions.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-amber-100/12 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-bold text-amber-300 truncate">
                          Mission Complete: {readyMissions[0].title}
                        </div>
                        <div className="text-[10px] text-amber-100/75 tabular-nums">
                          Reward: +{readyMissions[0].starReward} ★ · +{readyMissions[0].rpReward} RP
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleClaimDailyMission(readyMissions[0].id)
                        }
                        className="inline-flex items-center justify-center gap-1 min-h-[34px] rounded-lg bg-amber-400 hover:bg-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-[#1c1108] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Claim</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {hud.newlyUnlockedLevel !== null && (
              <div className="mt-2.5 rounded-lg bg-emerald-950/75 border border-emerald-400/35 px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-emerald-200">
                New Map Unlocked: Level {hud.newlyUnlockedLevel} —{' '}
                {getLevelConfig(hud.newlyUnlockedLevel).name}!
              </div>
            )}

            {/* End-of-Match Scoreboard */}
            <div className="mt-3 rounded-xl bg-[#160f0b]/85 border border-amber-100/12 p-3 sm:p-4 text-left text-[11px] sm:text-xs">
              <div className="flex items-center justify-between text-amber-200/90 font-semibold border-b border-amber-100/12 pb-1.5">
                <span>Match Scoreboard</span>
                <span className="tabular-nums">
                  {hud.caughtCount} Caught · {hud.remainingHiders} Survived
                </span>
              </div>

              <div className="mt-2 space-y-1 max-h-[120px] sm:max-h-[180px] overflow-y-auto pr-0.5">
                {hiders.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between text-amber-50/90"
                  >
                    <span className="truncate pr-2">
                      {h.name}
                      {h.isPlayer ? ' (You)' : ''}
                    </span>
                    <span
                      className={
                        h.caught
                          ? 'text-amber-300/80 font-medium tabular-nums shrink-0'
                          : 'text-emerald-300 font-medium shrink-0'
                      }
                    >
                      {h.caught
                        ? `Caught (${formatClock(h.caughtAtSeconds ?? 0)})`
                        : 'Survived'}
                    </span>
                  </div>
                ))}
              </div>

              {seeker && (
                <div className="mt-2.5 border-t border-amber-100/12 pt-2 flex items-center justify-between text-amber-100/80">
                  <span>
                    Seeker: {seeker.name}
                    {seeker.isPlayer ? ' (You)' : ''}
                  </span>
                  <span className="tabular-nums font-medium text-amber-200">
                    {hud.caughtCount}/{hud.totalHiders} tagged
                  </span>
                </div>
              )}
            </div>

            {isInOnlineRoom && (
              <div className="mt-3 rounded-xl border border-amber-100/15 bg-[#160f0b]/90 p-3 text-left">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold text-amber-200">
                    Post-Match Chat &amp; Emotes
                  </span>
                  <div className="flex items-center gap-1 overflow-x-auto max-w-[65%]">
                    {(() => {
                      const postSig = getLevelSignatureGesture(onlineRoom.levelId);
                      return (
                        <button
                          type="button"
                          onClick={() => handleSendEmote(postSig.emote, true)}
                          title={`L${onlineRoom.levelId} Special: ${postSig.label}`}
                          className="shrink-0 inline-flex items-center justify-center px-1.5 h-7 rounded border border-amber-400/55 bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-100 cursor-pointer"
                        >
                          {postSig.icon}
                        </button>
                      );
                    })()}
                    {EMOTE_DEFINITIONS.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => handleSendEmote(em.id)}
                        title={em.label}
                        className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded border border-amber-100/15 bg-[#1e140e] hover:border-amber-300/45 text-sm cursor-pointer"
                      >
                        {em.icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-h-[72px] overflow-y-auto space-y-1 text-[11px] text-amber-50/90 mb-2">
                  {chatMessages
                    .filter((m) => !mutedPlayerIds[m.senderId])
                    .slice(-6)
                    .map((msg) => (
                      <div key={msg.id} className="truncate">
                        <span className="font-bold text-amber-300">
                          {msg.senderName}:
                        </span>{' '}
                        <span>{msg.text}</span>
                      </div>
                    ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) =>
                      setChatInput(e.target.value.slice(0, MAX_CHAT_LENGTH))
                    }
                    placeholder="Say gg or chat..."
                    maxLength={MAX_CHAT_LENGTH}
                    className="flex-1 min-w-0 min-h-[34px] sm:min-h-[36px] rounded-lg border border-amber-100/20 bg-[#100a07] px-2.5 py-1 text-xs text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
                  />
                  <button
                    type="submit"
                    aria-label="Send post-match chat"
                    className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] shrink-0 rounded-lg bg-[#d96b27] hover:bg-[#e57731] text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>
            )}

            {isInOnlineRoom && onlineNextSeeker && (
              <div className="mt-2.5 rounded-lg border border-amber-300/30 bg-[#150e0a]/90 px-3 py-1.5 text-[11px] sm:text-xs text-amber-200">
                Seeker rotates next round to{' '}
                <span className="font-bold text-amber-50">
                  {onlineNextSeeker.name}
                </span>
                .
              </div>
            )}

            {isInOnlineRoom ? (
              <div className="mt-3 space-y-2">
                {onlineRoom.players.length < MAX_ROOM_PLAYERS && (
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-300/40 bg-[#2a1c13] hover:bg-[#382519] px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>Invite Friend via Code ({onlineRoom.code})</span>
                  </button>
                )}
                {isOnlineHost ? (
                  <>
                    <button
                      type="button"
                      onClick={handleHostStartOnlineMatch}
                      disabled={
                        onlineRoom.players.length < MIN_ONLINE_PLAYERS_TO_START
                      }
                      className={`w-full inline-flex items-center justify-center gap-2 min-h-[42px] sm:min-h-[48px] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-200 ${
                        onlineRoom.players.length >= MIN_ONLINE_PLAYERS_TO_START
                          ? 'bg-[#d96b27] hover:bg-[#e57731] active:scale-[0.98] text-white cursor-pointer'
                          : 'bg-[#2a1d15] text-amber-100/45 border border-amber-100/15 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Next Round (Rotate Seeker)</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleHostReturnToLobby}
                        className="flex-1 inline-flex items-center justify-center min-h-[40px] sm:min-h-[44px] rounded-xl bg-[#2c1e15] hover:bg-[#3a281d] border border-amber-100/20 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-amber-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Back to Lobby
                      </button>
                      <button
                        type="button"
                        onClick={handleLeaveOnlineRoom}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl bg-[#2c1e15] hover:bg-[#3a1f18] border border-amber-100/20 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-amber-100/85 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Leave</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-xl border border-amber-200/20 bg-[#150e0a]/85 px-3 py-2.5 text-[11px] sm:text-xs font-semibold text-amber-200">
                      Waiting for host to start the next round or return to lobby...
                    </div>
                    <button
                      type="button"
                      onClick={handleLeaveOnlineRoom}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[44px] rounded-xl bg-[#2c1e15] hover:bg-[#3a1f18] border border-amber-100/20 px-4 py-2 text-xs sm:text-sm font-semibold text-amber-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Leave Room</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                {canPlayNextLevel && nextLevelConfig && (
                  <button
                    type="button"
                    onClick={handleNextLevel}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 min-h-[42px] sm:min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1d140e] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
                  >
                    <span className="truncate">
                      Next Level: {nextLevelConfig.id}. {nextLevelConfig.name}
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowInviteModal(true)}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-300/35 bg-[#2a1c13] hover:bg-[#382519] px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>Invite Friend via Room Code</span>
                </button>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[46px] rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                      canPlayNextLevel
                        ? 'bg-[#2c1e15] hover:bg-[#3a281d] border border-amber-100/20 text-amber-50'
                        : 'bg-[#d96b27] hover:bg-[#e57731] text-white'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span>Play Again</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSwapSoloRole}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[46px] rounded-xl bg-[#2c1e15] hover:bg-[#3a281d] border border-amber-100/20 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-amber-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <span>
                      {hud.playerRole === 'hider'
                        ? 'Play as Seeker'
                        : 'Play as Hider'}
                    </span>
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      activeSoloSessionIdRef.current = null;
                      setShowScoreboard(false);
                      setShowCameraSettings(false);
                      setShowAudioSettings(false);
                      setStartScreen('leaderboard');
                      engineRef.current?.returnToStart();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#26190f] hover:bg-[#352214] border border-amber-300/30 px-3 py-1.5 text-[11px] sm:text-xs font-bold text-amber-200 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>Leaderboard</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSwitchTeam}
                    className="inline-flex items-center justify-center min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#18100b] hover:bg-[#2a1d15] border border-amber-100/15 px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-amber-100/85 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    Main Menu
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Report Player Modal */}
      {reportTarget && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#140d09]/75 p-3 sm:p-5"
        >
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#1f150f] p-4 sm:p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-100/12 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Flag className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base sm:text-lg font-bold text-amber-50 truncate">
                  Report {reportTarget.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Close report dialog"
                className="text-amber-100/70 hover:text-amber-50 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-[11px] sm:text-xs text-amber-100/75">
              Help keep Gully Chhupan Chhupai 1995 friendly for everyone. Select a reason:
            </p>

            <div className="mt-2 space-y-1.5">
              {REPORT_REASON_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium cursor-pointer transition-colors ${
                    reportReason === opt.id
                      ? 'bg-amber-500/20 border-amber-300 text-amber-50'
                      : 'bg-[#150e0a] border-amber-100/15 text-amber-100/80 hover:border-amber-200/35'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={opt.id}
                    checked={reportReason === opt.id}
                    onChange={() => setReportReason(opt.id)}
                    className="accent-amber-400"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div className="mt-2.5">
              <label
                htmlFor="report-details-input"
                className="block text-[10.5px] sm:text-[11px] font-semibold text-amber-200/85 mb-1"
              >
                Optional note
              </label>
              <input
                id="report-details-input"
                type="text"
                value={reportDetails}
                onChange={(e) =>
                  setReportDetails(
                    e.target.value.slice(0, MAX_REPORT_DETAILS_LENGTH),
                  )
                }
                placeholder="Describe what happened..."
                maxLength={MAX_REPORT_DETAILS_LENGTH}
                className="w-full min-h-[36px] sm:min-h-[40px] rounded-lg border border-amber-100/20 bg-[#120b08] px-3 py-1.5 text-xs text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
              />
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="flex-1 min-h-[40px] sm:min-h-[44px] rounded-xl border border-amber-100/20 bg-[#2c1e15] hover:bg-[#3a281d] px-4 py-2 text-xs font-semibold text-amber-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] sm:min-h-[44px] rounded-xl bg-rose-700 hover:bg-rose-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Incoming Friend Request & Room Invite Notification Toast */}
      {(() => {
        const pendingInvite = visibleIncomingRoomInvites.find(
          (inv) =>
            !dismissedNotifyIds[`inv:${inv.id}:${inv.updatedAtMs}`] &&
            inv.roomCode !== onlineRoom?.code,
        );
        const pendingReq = incomingFriendRequests.find(
          (req) => !dismissedNotifyIds[`req:${req.id}`],
        );
        if (!pendingInvite && !pendingReq) return null;

        if (pendingInvite) {
          const inviteKey = `inv:${pendingInvite.id}:${pendingInvite.updatedAtMs}`;
          const lvl = getLevelConfig(pendingInvite.levelId);
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-[390px] rounded-xl border border-emerald-300/45 bg-[#19120c]/96 px-3 py-2 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ProfileAvatar
                    avatarId={pendingInvite.fromAvatarId}
                    sizeClass="w-8 h-8"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-emerald-200 truncate">
                      Room Invite · {pendingInvite.fromUsername}
                    </div>
                    <div className="text-[10px] text-amber-100/80 truncate">
                      Join Room {pendingInvite.roomCode} ({lvl.shortName})
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAcceptRoomInvite(pendingInvite)}
                    className="min-h-[28px] rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                  >
                    Join
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedNotifyIds((prev) => ({
                        ...prev,
                        [inviteKey]: true,
                      }))
                    }
                    aria-label="Dismiss notification"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-100/65 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        }

        if (pendingReq && hud.phase === 'start' && startScreen !== 'friends') {
          const reqKey = `req:${pendingReq.id}`;
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-1.5rem)] max-w-[390px] rounded-xl border border-amber-300/45 bg-[#1f150f]/96 px-3 py-2 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-amber-50 truncate">
                      {pendingReq.fromUsername} sent a friend request
                    </div>
                    <div className="text-[10px] text-amber-200/75">
                      Tap Accept or open Friends
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleAcceptFriendRequest(pendingReq)}
                    className="min-h-[28px] rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[10.5px] font-bold text-white cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenStartSection('friends')}
                    className="min-h-[28px] rounded-lg border border-amber-200/25 bg-[#2a1c13] px-2 py-1 text-[10.5px] font-semibold text-amber-100 cursor-pointer"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedNotifyIds((prev) => ({
                        ...prev,
                        [reqKey]: true,
                      }))
                    }
                    aria-label="Dismiss notification"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-amber-100/65 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          );
        }

        return null;
      })()}

      {/* Invite Friend via Room Code Modal (works from waiting room, live online game, solo game, and post-match) */}
      {showInviteModal && (
        <RoomInviteCodeModal
          roomCode={onlineRoom?.code ?? null}
          roomPhase={onlineRoom?.phase}
          levelId={onlineRoom ? onlineRoom.levelId : hud.currentLevelId}
          mapName={
            getLevelConfig(onlineRoom ? onlineRoom.levelId : hud.currentLevelId)
              .name
          }
          playerCount={onlineRoom ? onlineRoom.players.length : 1}
          maxPlayers={MAX_ROOM_PLAYERS}
          hostName={displayChosenName}
          isHost={isOnlineHost}
          isLocked={Boolean(onlineRoom?.isLocked)}
          hasPasscode={Boolean(onlineRoom?.hasPasscode)}
          roomPin={isOnlineHost ? createRoomPin : undefined}
          countdownSeconds={hud.countdownSeconds}
          roomError={roomError}
          busyAction={roomActionBusy}
          friends={firebaseUser ? friends : []}
          invitedFriendMap={lobbyInvitedMap}
          onInviteFriend={handleInviteFriendToRoom}
          onToggleLock={handleToggleRoomLock}
          onCreateRoomForCurrentMap={(pin) => {
            closeInviteModalOnJoinRef.current = false;
            setStartScreen('online');
            handleCreateRoom(pin ?? '');
          }}
          onJoinRoomByCode={(code, pin) => {
            closeInviteModalOnJoinRef.current = true;
            setJoinCodeInput(code);
            handleJoinRoom(undefined, code, pin ?? '');
          }}
          onClose={() => {
            closeInviteModalOnJoinRef.current = false;
            setShowInviteModal(false);
          }}
        />
      )}

      {/* Transient Safety / Mute / Report Confirmation Notice */}
      {safetyNotice && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1rem)] truncate rounded-xl border border-amber-300/40 bg-[#1f150f]/95 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-amber-100 shadow-xl">
          {safetyNotice}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
