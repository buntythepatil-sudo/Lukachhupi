import type * as THREE from 'three';

export type TeamRole = 'hider' | 'seeker';

export type GamePhase = 'start' | 'playing' | 'ended';

export type MatchWinner = 'hiders' | 'seekers' | null;

export type SeekerMode = 'counting' | 'searching' | 'chasing';

export type VehicleType = 'bicycle' | 'scooter';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type PubgGraphicStyle = 'realistic' | 'classic' | 'colorful' | 'movie';

export type AgeGroup = 'child' | 'teen';

export type OutfitStyle =
  | 'shirt_shorts'
  | 'kurta_pyjama'
  | 'frock'
  | 'school_uniform';

export type HairStyle =
  | 'short_part'
  | 'twin_braids'
  | 'curly'
  | 'long_braid'
  | 'swept_back'
  | 'buzz'
  | 'high_bun'
  | 'spiky'
  | 'bob_band'
  | 'wavy';

export type FaceStyle =
  | 'cheerful'
  | 'mischievous'
  | 'calm'
  | 'bright_bindi'
  | 'determined';

export type AccessoryType =
  | 'none'
  | 'gamcha'
  | 'cap'
  | 'spectacles'
  | 'satchel'
  | 'bangles'
  | 'wristwatch';

export type FacialExpression =
  | 'neutral'
  | 'happy'
  | 'laughing'
  | 'excited'
  | 'nervous'
  | 'fear'
  | 'surprise'
  | 'sad'
  | 'determined'
  | 'counting';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'crouch'
  | 'sneak'
  | 'hide_cover'
  | 'counting_eyes_closed'
  | 'tag_lunge'
  | 'ring_bell'
  | 'pump_water'
  | 'caught_funny'
  | 'showcase'
  | 'handshake'
  | 'sit_down'
  | 'sitting'
  | 'stand_up'
  | 'emote_laugh'
  | 'emote_surprise'
  | 'emote_wave'
  | 'emote_dance'
  | 'emote_clap'
  | 'emote_cry'
  | 'emote_chicken'
  | 'emote_nagin'
  | 'emote_banana_slip'
  | 'emote_selfie'
  | 'emote_robot'
  | 'emote_tease'
  | 'ride_bicycle'
  | 'ride_scooter';

export interface CharacterPreset {
  id: string;
  defaultName: string;
  ageGroup: AgeGroup;
  ageLabel: string;
  heightScale: number;
  skinColor: number;
  skinHex: string;
  hairColor: number;
  hairStyle: HairStyle;
  faceStyle: FaceStyle;
  outfitStyle: OutfitStyle;
  outfitColor: number;
  outfitColorHex: string;
  secondaryColor: number;
  sandalColor: number;
  accessory: AccessoryType;
  tagline: string;
}

export interface CharacterCustomization {
  presetId: string;
  name: string;
  outfitStyle: OutfitStyle;
  outfitColor: number;
  accessory: AccessoryType;
}

export interface ParticipantSummary {
  id: string;
  name: string;
  role: TeamRole;
  isPlayer: boolean;
  caught: boolean;
  caughtAtSeconds: number | null;
}

export interface CameraSettings {
  sensitivity: number;
  zoomDistance: number;
  zoomSpeed: number;
  autoFollow: boolean;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface LevelAtmosphere {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  sunDiscColor: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  moteColor: number;
  moteOpacity: number;
}

export interface LevelSpawnPoints {
  previewPos: [number, number, number];
  previewCamPos: [number, number, number];
  previewLookAt: [number, number, number];
  hiders: Array<[number, number, number]>;
  seeker: [number, number, number];
}

export interface MapPreviewMeta {
  gradient: [string, string];
  accent: string;
  badge: string;
  landmark: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  shortName: string;
  description: string;
  hidingFeatures: string;
  difficultyLabel: string;
  seekerSpeedMultiplier: number;
  seekerSightBonus: number;
  searchPauseFactor: number;
  aiHiderSpeedMultiplier: number;
  atmosphere: LevelAtmosphere;
  alwaysUnlocked?: boolean;
  mapPreview?: MapPreviewMeta;
}

export interface HudMatchResult {
  matchId: number;
  levelId: number;
  playerRole: TeamRole;
  playerWon: boolean;
  playerCaught: boolean;
  timeRemaining: number;
  remainingHiders: number;
  totalHiders: number;
  caughtCount: number;
  isOnline: boolean;
}

export type SpectateCameraMode = 'follow' | 'free';

export interface SpectateTargetInfo {
  id: string;
  name: string;
  role: TeamRole;
}

export interface HudSnapshot {
  phase: GamePhase;
  playerRole: TeamRole;
  playerName: string;
  winner: MatchWinner;
  timeRemaining: number;
  countdownSeconds: number;
  isHiding: boolean;
  playerCaught: boolean;
  isExploringSchool: boolean;
  isSpectating: boolean;
  spectatingTargetId: string | null;
  spectatingName: string | null;
  spectatingRole: TeamRole | null;
  spectatingCanCycle: boolean;
  spectateCameraMode: SpectateCameraMode;
  spectateTargets: SpectateTargetInfo[];
  canTag: boolean;
  tagTargetName: string | null;
  canSlapHider: boolean;
  slapTargetName: string | null;
  canSlapNpc: boolean;
  slapNpcLabel: string | null;
  canRingTempleBell: boolean;
  templeBellLabel: string | null;
  canPumpWater: boolean;
  handPumpLabel: string | null;
  canHandshake: boolean;
  handshakeTargetName: string | null;
  canSit: boolean;
  isSitting: boolean;
  seatLabel: string | null;
  activeVehicle: VehicleType | null;
  vehicleTimeRemaining: number;
  vehicleMaxTime: number;
  canDriveVehicle: boolean;
  nearbyVehicleType: VehicleType | null;
  nearbyVehicleLabel: string | null;
  nearestDistance: number;
  seekerMode: SeekerMode;
  hidingSpotLabel: string | null;
  remainingHiders: number;
  totalHiders: number;
  caughtCount: number;
  participants: ParticipantSummary[];
  eventBanner: string | null;
  cameraSettings: CameraSettings;
  audioSettings: AudioSettings;
  graphicsQuality: GraphicsQuality;
  graphicsStyle: PubgGraphicStyle;
  currentLevelId: number;
  unlockedLevel: number;
  newlyUnlockedLevel: number | null;
  levelName: string;
  difficultyLabel: string;
  webglError: string | null;
  matchResult: HudMatchResult | null;
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  blocksSight: boolean;
  minY?: number;
  topY?: number;
  climbable?: boolean;
}

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
  blocksSight: boolean;
  topY?: number;
  climbable?: boolean;
}

export interface MapVehicleSpot {
  id: string;
  type: VehicleType;
  label: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  mesh: THREE.Object3D;
  colliderBox?: BoxCollider;
  colliderCircle?: CircleCollider;
  origBox?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    minY?: number;
    topY?: number;
  };
  origCircle?: {
    x: number;
    z: number;
    radius: number;
  };
}

export interface HouseInterior {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  doorX: number;
  doorZ: number;
  insideX: number;
  insideZ: number;
  roofMeshes: import('three').Mesh[];
}

export interface HidingSpot {
  x: number;
  z: number;
  label: string;
  kind: 'house' | 'tree' | 'well' | 'pump' | 'gully' | 'vehicle' | 'wall';
}

export interface VillageColliders {
  boxes: BoxCollider[];
  circles: CircleCollider[];
  worldRadius: number;
}

export interface SeatSpot {
  id: string;
  x: number;
  z: number;
  seatY: number;
  floorY?: number;
  rotY: number;
  label: string;
  kind: 'charpai' | 'bench' | 'chair' | 'sofa' | 'swing' | 'spin_chair';
  swingPivot?: THREE.Object3D;
  swingRadius?: number;
  swingPhase?: number;
  spinPivot?: THREE.Object3D;
  spinAngle?: number;
  spinVelocity?: number;
}

export interface EscalatorZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startX: number;
  startZ: number;
  startY: number;
  endX: number;
  endZ: number;
  endY: number;
  speed: number;
  direction: 'up' | 'down';
  label: string;
}

export interface MovingTrainCar {
  x: number;
  y: number;
  z: number;
  rotY: number;
  halfWidth: number;
  halfLength: number;
  height: number;
  isEngine: boolean;
}

export interface MovingTrainHazard {
  id: string;
  label: string;
  cars: MovingTrainCar[];
  speed: number;
}

export interface RotatingPlatformZone {
  id: string;
  centerX: number;
  centerZ: number;
  radius: number;
  radiusZ?: number;
  innerRadius?: number;
  surfaceY: number;
  angularSpeed: number;
  rotateYaw?: boolean;
  label: string;
}

export interface InteractiveDoor {
  id: string;
  pivot: THREE.Group;
  hingeX: number;
  hingeZ: number;
  floorY: number;
  closedRotY: number;
  openRotY: number;
  currentAngle: number;
  triggerRadius: number;
  label: string;
}

export interface TempleBellInteractive {
  pivot: THREE.Group;
  clapper: THREE.Group;
  ringWave: THREE.Mesh;
  worldX: number;
  worldY: number;
  worldZ: number;
  swingAngle: number;
  swingVel: number;
  swingDir: number;
  waveProgress: number;
  label: string;
}

export interface HandPumpInteractive {
  id: string;
  handlePivot: THREE.Group;
  waterStream: THREE.Mesh;
  splashDrops: THREE.Group;
  splashRipple: THREE.Mesh;
  bucketWater: THREE.Mesh;
  worldX: number;
  worldY: number;
  worldZ: number;
  handleWorldX: number;
  handleWorldZ: number;
  standX: number;
  standZ: number;
  handleAngle: number;
  pumpCycle: number;
  flowTimer: number;
  fillLevel: number;
  label: string;
}

export interface MinimapRoad {
  x: number;
  z: number;
  width: number;
  length: number;
  rotY: number;
}

export interface MinimapBuilding {
  x: number;
  z: number;
  width: number;
  depth: number;
  rotY: number;
  kind:
    | 'house'
    | 'school'
    | 'temple'
    | 'market'
    | 'shed'
    | 'railway'
    | 'haveli'
    | 'hut'
    | 'stall'
    | 'bridge'
    | 'platform';
}

export interface MinimapLandmark {
  x: number;
  z: number;
  radius: number;
  kind:
    | 'courtyard'
    | 'banyan'
    | 'pond'
    | 'farm'
    | 'well'
    | 'tree'
    | 'garden'
    | 'grass'
    | 'stage';
}

export interface MinimapWaterRect {
  x: number;
  z: number;
  width: number;
  length: number;
  rotY: number;
}

export interface VillageMinimapLayout {
  worldRadius: number;
  groundTint?: string;
  roads: MinimapRoad[];
  waterRects?: MinimapWaterRect[];
  buildings: MinimapBuilding[];
  landmarks: MinimapLandmark[];
}

export interface MinimapActorDot {
  id: string;
  role: TeamRole;
  approxX: number;
  approxZ: number;
  approxRadius: number;
}

export interface MinimapFrame {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  playerRole: TeamRole;
  isSpectating: boolean;
  layout: VillageMinimapLayout;
  others: MinimapActorDot[];
}
