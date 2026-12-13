import * as THREE from 'three';
import { VillageTextureSet } from './textures';
import {
  GraphicsQuality,
  SeatSpot,
  VillageColliders,
  VillageMinimapLayout,
} from './types';
import {
  Point3Like,
  resolveLargeAnimalCapsuleCollision,
  segmentIntersectsLargeAnimal,
} from './collisionSolver';
import { EmoteType, getLevelSignatureGesture } from './chatFilter';
import {
  AnimalAnimMode,
  AnimalRig,
  AnimalSpecies,
  createAmbientCharpaiMesh,
  createAmbientVendorDisplay,
  createCricketSetProps,
  createMatchCricketBall,
  createNpcAssetPool,
  createVillageAnimal,
  createVillagerNpc,
  NpcAssetPool,
  VillagerAnimMode,
  VillagerArchetype,
  VillagerRig,
} from './villageNpcModels';

type QualityTier = GraphicsQuality;
const QUALITY_RANK: Record<QualityTier, number> = { low: 0, medium: 1, high: 2 };

interface Waypoint2D {
  x: number;
  z: number;
}

interface SlappableHumanEntry {
  id: string;
  label: string;
  rig: VillagerRig;
  minQuality: QualityTier;
  isSeated: boolean;
  slapTimer: number;
  slapDuration: number;
  baseRotY: number;
  bubbleSprite: THREE.Sprite | null;
  bubbleTimer: number;
}

export interface SlappableNpcTarget {
  id: string;
  label: string;
  x: number;
  z: number;
}

function getHumanNpcLabel(archetype: VillagerArchetype, context?: string): string {
  if (context === 'teacher') return 'School Teacher';
  if (context === 'student') return 'School Student';
  if (context === 'cyclist') return 'Cyclist Kid';
  if (context === 'seller') return 'Shopkeeper';
  if (context === 'cricket') return 'Cricket Kid';
  if (context === 'stadium_batter') return 'Batsman';
  if (context === 'stadium_bowler') return 'Fast Bowler';
  if (context === 'stadium_keeper') return 'Wicketkeeper';
  if (context === 'stadium_umpire') return 'Match Umpire';
  if (context === 'stadium_fielder') return 'Fielder';
  switch (archetype) {
    case 'elder':
      return 'Village Elder';
    case 'woman':
      return 'Village Aunty';
    case 'vendor':
      return 'Shopkeeper';
    case 'child_boy':
    case 'child_girl':
      return 'Village Kid';
    case 'cricketer_blue':
    case 'cricketer_gold':
      return 'Cricketer';
    case 'umpire':
      return 'Umpire';
    case 'man':
    default:
      return 'Villager';
  }
}

function createNpcReactionBubbleSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;

  // Crisp 1990s comic speech pill
  ctx.fillStyle = 'rgba(255, 248, 232, 0.96)';
  ctx.strokeStyle = '#c84b24';
  ctx.lineWidth = 6;
  const rx = 10;
  const ry = 10;
  const rw = 236;
  const rh = 58;
  const rad = 20;
  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.lineTo(rx + rw - rad, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
  ctx.lineTo(rx + rw, ry + rh - rad);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
  ctx.lineTo(rx + rw * 0.5 + 10, ry + rh);
  ctx.lineTo(rx + rw * 0.5, ry + rh + 12);
  ctx.lineTo(rx + rw * 0.5 - 10, ry + rh);
  ctx.lineTo(rx + rad, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
  ctx.lineTo(rx, ry + rad);
  ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#23160d';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.52, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export type FunnyNpcActivity =
  | 'dance'
  | 'selfie'
  | 'laugh'
  | 'slip'
  | 'wave'
  | 'talk'
  | 'chicken'
  | 'nagin'
  | 'robot'
  | 'tease';

export type NpcFunnySoundCallback = (
  kind:
    | 'laugh'
    | 'selfie_flash'
    | 'slip'
    | 'wave'
    | 'dance'
    | 'chicken'
    | 'nagin'
    | 'robot'
    | 'tease'
    | 'dog_tail'
    | 'goat_munch',
  distance: number,
) => void;

function emoteToNpcFunnyActivity(emote: EmoteType): FunnyNpcActivity {
  switch (emote) {
    case 'banana_slip':
      return 'slip';
    case 'chicken':
      return 'chicken';
    case 'nagin':
      return 'nagin';
    case 'selfie':
      return 'selfie';
    case 'robot':
      return 'robot';
    case 'tease':
      return 'tease';
    case 'dance':
      return 'dance';
    case 'laugh':
      return 'laugh';
    case 'wave':
      return 'wave';
    default:
      return 'laugh';
  }
}

function npcActivityToCueKind(
  act: FunnyNpcActivity,
): 'laugh' | 'selfie_flash' | 'slip' | 'wave' | 'dance' | 'chicken' | 'nagin' | 'robot' | 'tease' {
  switch (act) {
    case 'selfie':
      return 'selfie_flash';
    case 'slip':
      return 'slip';
    case 'laugh':
      return 'laugh';
    case 'dance':
      return 'dance';
    case 'chicken':
      return 'chicken';
    case 'nagin':
      return 'nagin';
    case 'robot':
      return 'robot';
    case 'tease':
      return 'tease';
    default:
      return 'wave';
  }
}

interface WalkerNpc {
  kind: 'walker' | 'cyclist';
  rig: VillagerRig;
  slapState: SlappableHumanEntry;
  waypoints: Waypoint2D[];
  wpIndex: number;
  x: number;
  z: number;
  rotY: number;
  baseSpeed: number;
  currentSpeed: number;
  pauseTimer: number;
  pauseCooldown: number;
  funnyActivity: FunnyNpcActivity | null;
  funnyDuration: number;
  lastFunnyActivity: FunnyNpcActivity | null;
  funnySeed: number;
  funnySoundPlayed: boolean;
  radius: number;
  minQuality: QualityTier;
  lodOffset: number;
  accumDt: number;
}

interface StationaryNpc {
  rig: VillagerRig;
  slapState: SlappableHumanEntry;
  mode: VillagerAnimMode;
  x: number;
  z: number;
  rotY: number;
  funnyActivity: FunnyNpcActivity | null;
  funnyTimer: number;
  funnyDuration: number;
  funnyCooldown: number;
  lastFunnyActivity: FunnyNpcActivity | null;
  funnySeed: number;
  canDoFunny: boolean;
  minQuality: QualityTier;
  lodOffset: number;
  accumDt: number;
}

interface CricketScene {
  group: THREE.Group;
  batter: VillagerRig;
  bowler: VillagerRig;
  fielder: VillagerRig;
  batterSlap: SlappableHumanEntry;
  bowlerSlap: SlappableHumanEntry;
  fielderSlap: SlappableHumanEntry;
  ball: THREE.Mesh;
  centerX: number;
  centerZ: number;
  dirX: number;
  dirZ: number;
  pitchLen: number;
  phase: number;
  minQuality: QualityTier;
  lodOffset: number;
  accumDt: number;
}

interface StadiumFielderNpc {
  rig: VillagerRig;
  slap: SlappableHumanEntry;
  homeX: number;
  homeZ: number;
  baseRotY: number;
  minQuality: QualityTier;
}

interface StadiumCricketMatch {
  group: THREE.Group;
  striker: VillagerRig;
  strikerSlap: SlappableHumanEntry;
  nonStriker: VillagerRig;
  nonStrikerSlap: SlappableHumanEntry;
  bowler: VillagerRig;
  bowlerSlap: SlappableHumanEntry;
  keeper: VillagerRig;
  keeperSlap: SlappableHumanEntry;
  mainUmpire: VillagerRig;
  mainUmpireSlap: SlappableHumanEntry;
  squareUmpire: VillagerRig;
  squareUmpireSlap: SlappableHumanEntry;
  fielders: StadiumFielderNpc[];
  ball: THREE.Group;
  deliveryIndex: number;
  phase: number;
  lodOffset: number;
  accumDt: number;
}

interface AnimalNpc {
  rig: AnimalRig;
  species: AnimalSpecies;
  seed: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  waypoints: Waypoint2D[];
  wpIndex: number;
  x: number;
  z: number;
  rotY: number;
  baseSpeed: number;
  currentSpeed: number;
  state: AnimalAnimMode;
  stateTimer: number;
  soundCooldown: number;
  stuckTimer: number;
  radius: number;
  minQuality: QualityTier;
  lodOffset: number;
  accumDt: number;
}

interface MapNpcBlueprint {
  walkers: Array<{
    archetype: VillagerArchetype;
    waypoints: Waypoint2D[];
    speed: number;
    prop?: 'stick' | 'matka' | 'basket' | 'jhola';
    minQuality: QualityTier;
  }>;
  cyclists: Array<{
    archetype: 'child_boy' | 'child_girl';
    waypoints: Waypoint2D[];
    speed: number;
    minQuality: QualityTier;
  }>;
  charpaiSitters: Array<{
    x: number;
    z: number;
    rotY: number;
    spawnCharpaiMesh: boolean;
    occupants: Array<{ archetype: VillagerArchetype; sideOffset: number }>;
    minQuality: QualityTier;
  }>;
  marketPairs: Array<{
    sellerX: number;
    sellerZ: number;
    sellerRotY: number;
    buyerX: number;
    buyerZ: number;
    buyerRotY: number;
    buyerArchetype: VillagerArchetype;
    spawnDisplay?: boolean;
    minQuality: QualityTier;
  }>;
  chatGroups: Array<{
    x: number;
    z: number;
    archetypes: [VillagerArchetype, VillagerArchetype];
    minQuality: QualityTier;
  }>;
  cricket?: {
    x: number;
    z: number;
    rotY: number;
    pitchLen?: number;
    minQuality: QualityTier;
  };
  stadiumCricketMatch?: boolean;
  classroomSessions?: Array<{
    teacher?: {
      x: number;
      z: number;
      rotY: number;
      archetype: 'elder' | 'man' | 'woman';
      minQuality: QualityTier;
    };
    students: Array<{
      x: number;
      z: number;
      rotY: number;
      archetype: 'child_boy' | 'child_girl';
      minQuality: QualityTier;
    }>;
  }>;
  animals: Array<{
    species: AnimalSpecies;
    x: number;
    z: number;
    roamRadius: number;
    waypoints?: Waypoint2D[];
    initialState?: AnimalAnimMode;
    minQuality: QualityTier;
  }>;
}

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function getBlueprintForLevel(levelId: number): MapNpcBlueprint {
  switch (levelId) {
    // LEVEL 1: Traditional Village (uses existing static charpais & East Village Market)
    case 1:
      return {
        walkers: [
          {
            archetype: 'woman',
            prop: 'matka',
            speed: 1.25,
            minQuality: 'low',
            waypoints: [
              { x: 0.4, z: -16.5 },
              { x: 0.4, z: 4.5 },
              { x: 18.2, z: 4.5 },
              { x: 18.2, z: -15.5 },
            ],
          },
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.95,
            minQuality: 'low',
            waypoints: [
              { x: -19.2, z: -14.5 },
              { x: -19.2, z: 14.5 },
              { x: -2.5, z: 18.2 },
              { x: -2.5, z: -14.5 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.45,
            minQuality: 'medium',
            waypoints: [
              { x: 21.4, z: -16.5 },
              { x: 21.4, z: 14.5 },
              { x: 2.5, z: 18.5 },
              { x: 2.5, z: -16.5 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.3,
            minQuality: 'high',
            waypoints: [
              { x: -19.5, z: -17.5 },
              { x: 16.5, z: -17.5 },
              { x: 16.5, z: -3.0 },
              { x: -19.5, z: -3.0 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.2,
            minQuality: 'medium',
            waypoints: [
              { x: -29.8, z: -2.0 },
              { x: -29.8, z: 6.5 },
              { x: -20.5, z: 18.8 },
              { x: -20.5, z: -2.0 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'matka',
            speed: 1.18,
            minQuality: 'high',
            waypoints: [
              { x: 28.8, z: -10.5 },
              { x: 29.0, z: 12.0 },
              { x: 22.0, z: 12.0 },
              { x: 22.0, z: -10.5 },
            ],
          },
        ],
        cyclists: [
          {
            archetype: 'child_boy',
            speed: 3.35,
            minQuality: 'low',
            waypoints: [
              { x: -19.5, z: -15.5 },
              { x: 19.5, z: -15.5 },
              { x: 19.5, z: 18.5 },
              { x: -19.5, z: 18.5 },
            ],
          },
        ],
        charpaiSitters: [
          // Existing static charpais in village.ts!
          {
            x: -4.6,
            z: -3.6,
            rotY: 0.3,
            spawnCharpaiMesh: false,
            occupants: [
              { archetype: 'elder', sideOffset: 0.28 },
            ],
            minQuality: 'low',
          },
          {
            x: -13.2,
            z: 14.2,
            rotY: Math.PI / 2,
            spawnCharpaiMesh: false,
            occupants: [
              { archetype: 'man', sideOffset: -0.35 },
              { archetype: 'elder', sideOffset: 0.38 },
            ],
            minQuality: 'medium',
          },
          {
            x: 13.0,
            z: 14.0,
            rotY: Math.PI / 2,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'woman', sideOffset: 0.0 }],
            minQuality: 'high',
          },
        ],
        marketPairs: [
          // East Village Market (x = 27.6, z = 4.5, stalls facing -X toward market street x ~ 24.5)
          {
            sellerX: 25.8,
            sellerZ: -0.7,
            sellerRotY: -Math.PI / 2,
            buyerX: 24.1,
            buyerZ: -0.6,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'man',
            minQuality: 'low',
          },
          {
            sellerX: 26.1,
            sellerZ: 5.3,
            sellerRotY: -Math.PI / 2,
            buyerX: 24.3,
            buyerZ: 5.4,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'low',
          },
          {
            sellerX: 25.8,
            sellerZ: 11.3,
            sellerRotY: -Math.PI / 2,
            buyerX: 24.1,
            buyerZ: 11.1,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'elder',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          {
            x: -7.5,
            z: 4.8,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
          {
            x: 8.6,
            z: -5.4,
            archetypes: ['woman', 'woman'],
            minQuality: 'high',
          },
          {
            x: 2.8,
            z: -4.2,
            archetypes: ['elder', 'man'],
            minQuality: 'medium',
          },
        ],
        cricket: {
          x: -2.2,
          z: 22.8,
          rotY: Math.PI / 2,
          pitchLen: 6.2,
          minQuality: 'low',
        },
        animals: [
          {
            species: 'cow',
            x: -6.5,
            z: -16.8,
            roamRadius: 6.5,
            minQuality: 'low',
          },
          {
            species: 'buffalo',
            x: 15.8,
            z: 25.5,
            roamRadius: 5.2,
            initialState: 'graze',
            minQuality: 'low',
          },
          {
            species: 'goat',
            x: -17.2,
            z: 19.8,
            roamRadius: 5.0,
            minQuality: 'low',
          },
          {
            species: 'dog',
            x: 4.2,
            z: 7.4,
            roamRadius: 8.5,
            minQuality: 'low',
          },
          {
            species: 'cow',
            x: 17.5,
            z: -19.5,
            roamRadius: 5.5,
            initialState: 'rest',
            minQuality: 'medium',
          },
          {
            species: 'goat',
            x: -18.5,
            z: 22.4,
            roamRadius: 4.5,
            minQuality: 'medium',
          },
          {
            species: 'dog',
            x: 22.2,
            z: 2.2,
            roamRadius: 6.5,
            minQuality: 'high',
          },
          {
            species: 'chicken',
            x: -11.4,
            z: 10.6,
            roamRadius: 4.0,
            initialState: 'peck',
            minQuality: 'low',
          },
          {
            species: 'chicken',
            x: -13.2,
            z: 12.1,
            roamRadius: 3.8,
            initialState: 'walk',
            minQuality: 'medium',
          },
          {
            species: 'cat',
            x: 11.8,
            z: -7.6,
            roamRadius: 5.2,
            initialState: 'groom',
            minQuality: 'low',
          },
        ],
      };

    // LEVEL 2: School Campus (1995 Prathmik Vidyalaya)
    case 2:
      return {
        walkers: [
          {
            // School student strolling along North veranda & courtyard
            archetype: 'child_boy',
            prop: 'jhola',
            speed: 1.48,
            minQuality: 'low',
            waypoints: [
              { x: -16.2, z: -12.4 },
              { x: 14.5, z: -12.4 },
              { x: 16.5, z: 3.5 },
              { x: -16.5, z: 3.5 },
            ],
          },
          {
            // School girl walking between West wing classrooms & courtyard hand pump
            archetype: 'child_girl',
            prop: 'jhola',
            speed: 1.38,
            minQuality: 'low',
            waypoints: [
              { x: -17.4, z: -8.5 },
              { x: -17.4, z: 11.5 },
              { x: -8.5, z: 13.0 },
              { x: -12.5, z: -9.8 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.35,
            minQuality: 'medium',
            waypoints: [
              { x: -16.8, z: -10.8 },
              { x: 16.8, z: -10.8 },
              { x: 16.8, z: 16.8 },
              { x: -16.8, z: 16.8 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.25,
            minQuality: 'high',
            waypoints: [
              { x: -14.5, z: 17.2 },
              { x: 14.5, z: 17.2 },
              { x: 14.5, z: 25.0 },
              { x: -14.5, z: 25.0 },
            ],
          },
        ],
        cyclists: [
          {
            archetype: 'child_girl',
            speed: 3.15,
            minQuality: 'low',
            waypoints: [
              { x: -15.5, z: 17.5 },
              { x: 15.5, z: 17.5 },
              { x: 15.5, z: 24.5 },
              { x: -15.5, z: 24.5 },
            ],
          },
        ],
        charpaiSitters: [
          {
            x: -11.5,
            z: 24.5,
            rotY: 0,
            spawnCharpaiMesh: true,
            occupants: [{ archetype: 'elder', sideOffset: 0.0 }],
            minQuality: 'low',
          },
        ],
        marketPairs: [
          // Chaat/snack vendor right outside school south gate
          {
            sellerX: 8.4,
            sellerZ: 24.8,
            sellerRotY: -Math.PI / 2,
            buyerX: 6.6,
            buyerZ: 24.8,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'child_boy',
            spawnDisplay: true,
            minQuality: 'low',
          },
        ],
        chatGroups: [
          {
            x: -14.2,
            z: -7.5,
            archetypes: ['child_girl', 'child_girl'],
            minQuality: 'low',
          },
          {
            x: -8.6,
            z: 12.6,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
          {
            x: 13.5,
            z: 4.8,
            archetypes: ['child_boy', 'child_boy'],
            minQuality: 'medium',
          },
        ],
        classroomSessions: [
          {
            // Active 1995 village class inside Class 3-4 Room (center: x=-3.5, z=-17.5)
            teacher: {
              x: -3.5,
              z: -19.2,
              rotY: 0,
              archetype: 'elder',
              minQuality: 'low',
            },
            students: [
              { x: -5.62, z: -17.4, rotY: Math.PI, archetype: 'child_boy', minQuality: 'low' },
              { x: -1.38, z: -17.4, rotY: Math.PI, archetype: 'child_girl', minQuality: 'low' },
              { x: -5.62, z: -15.96, rotY: Math.PI, archetype: 'child_girl', minQuality: 'low' },
              { x: -1.38, z: -15.96, rotY: Math.PI, archetype: 'child_boy', minQuality: 'medium' },
            ],
          },
          {
            // Seated study pair inside Class 1-2 Room (center: x=-13.5, z=-17.5)
            students: [
              { x: -15.62, z: -17.4, rotY: Math.PI, archetype: 'child_boy', minQuality: 'medium' },
              { x: -11.38, z: -17.4, rotY: Math.PI, archetype: 'child_girl', minQuality: 'medium' },
            ],
          },
        ],
        cricket: {
          // Sunny school playground!
          x: -2.0,
          z: 5.5,
          rotY: 0.2,
          pitchLen: 6.6,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: -19.5, z: 23.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'buffalo', x: 20.5, z: 25.5, roamRadius: 4.2, initialState: 'graze', minQuality: 'low' },
          { species: 'goat', x: -16.2, z: 26.0, roamRadius: 4.0, minQuality: 'low' },
          { species: 'dog', x: 2.5, z: 21.5, roamRadius: 7.0, minQuality: 'low' },
          { species: 'dog', x: -9.5, z: 14.5, roamRadius: 5.5, minQuality: 'high' },
          { species: 'cat', x: 14.2, z: 12.5, roamRadius: 4.8, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: -17.5, z: 22.0, roamRadius: 3.6, initialState: 'peck', minQuality: 'medium' },
        ],
      };

    // LEVEL 3: Mango Farm (Upgraded 1990s Indian Village Mango Orchard)
    case 3:
      return {
        walkers: [
          // Orchard farmer carrying freshly picked mango basket along outer mud loop
          {
            archetype: 'man',
            prop: 'basket',
            speed: 1.32,
            minQuality: 'low',
            waypoints: [
              { x: -36, z: -26 },
              { x: -36, z: 26 },
              { x: 0, z: 36 },
              { x: 36, z: 26 },
              { x: 36, z: -26 },
              { x: 0, z: -36 },
            ],
          },
          // Village woman carrying clay water matka between hand pump, well & farmhouse
          {
            archetype: 'woman',
            prop: 'matka',
            speed: 1.18,
            minQuality: 'low',
            waypoints: [
              { x: 0, z: -9.5 },
              { x: 0, z: 2.0 },
              { x: -18, z: 2.0 },
              { x: -18, z: -4.5 },
              { x: 0, z: -4.5 },
            ],
          },
          // Elder orchard caretaker inspecting mango rows along main E-W track
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.92,
            minQuality: 'low',
            waypoints: [
              { x: -34, z: 2.0 },
              { x: 34, z: 2.0 },
            ],
          },
          // Farmer hauling harvested mangoes between North & South orchard tracks
          {
            archetype: 'man',
            prop: 'basket',
            speed: 1.28,
            minQuality: 'medium',
            waypoints: [
              { x: 0, z: -34 },
              { x: 0, z: 34 },
              { x: 18, z: 36 },
              { x: 36, z: 36 },
              { x: 36, z: 2.0 },
              { x: 0, z: 2.0 },
            ],
          },
          // Orchard helper carrying cloth harvest jhola along western packing lane
          {
            archetype: 'woman',
            prop: 'jhola',
            speed: 1.16,
            minQuality: 'medium',
            waypoints: [
              { x: -36, z: -34 },
              { x: -36, z: 34 },
              { x: -20, z: 36 },
              { x: 0, z: 36 },
            ],
          },
        ],
        // Keep Mango Farm strictly vehicle-free (no bicycles)
        cyclists: [],
        charpaiSitters: [
          // Farmers resting on the Farmhouse Courtyard shade charpais (use map's charpais)
          {
            x: -8.4,
            z: -4.6,
            rotY: Math.PI / 2,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'elder', sideOffset: -0.25 }],
            minQuality: 'low',
          },
          {
            x: -19.8,
            z: -8.8,
            rotY: 0.15,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'man', sideOffset: 0.15 }],
            minQuality: 'medium',
          },
        ],
        marketPairs: [
          // Farmers sorting & inspecting freshly harvested mangoes in the Farmhouse Courtyard
          {
            sellerX: 5.0,
            sellerZ: -5.6,
            sellerRotY: Math.PI,
            buyerX: 5.0,
            buyerZ: -4.0,
            buyerRotY: 0,
            buyerArchetype: 'woman',
            spawnDisplay: false,
            minQuality: 'low',
          },
          // Mango packing & weighing outside West Packing Shed
          {
            sellerX: -19.5,
            sellerZ: -4.2,
            sellerRotY: Math.PI / 2,
            buyerX: -17.9,
            buyerZ: -4.2,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'man',
            spawnDisplay: true,
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          // Farmers chatting near the Courtyard Hand Pump
          {
            x: 6.2,
            z: 0.4,
            archetypes: ['man', 'woman'],
            minQuality: 'low',
          },
          // Orchard helpers talking near the Old Stone Well
          {
            x: -8.2,
            z: 8.6,
            archetypes: ['elder', 'man'],
            minQuality: 'medium',
          },
        ],
        cricket: {
          x: 8.2,
          z: 7.4,
          rotY: Math.PI / 2,
          pitchLen: 5.4,
          minQuality: 'medium',
        },
        animals: [
          { species: 'cow', x: -6.5, z: 16.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'buffalo', x: 10.5, z: 16.2, roamRadius: 4.8, initialState: 'graze', minQuality: 'low' },
          { species: 'goat', x: -28.0, z: 16.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'dog', x: 2.5, z: -2.2, roamRadius: 6.5, minQuality: 'low' },
          { species: 'cow', x: 28.5, z: -18.5, roamRadius: 4.5, minQuality: 'medium' },
          { species: 'goat', x: -28.5, z: -28.5, roamRadius: 4.5, minQuality: 'high' },
          { species: 'chicken', x: -6.8, z: -6.4, roamRadius: 4.2, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: -4.2, z: -8.2, roamRadius: 3.8, initialState: 'walk', minQuality: 'medium' },
          { species: 'cat', x: 11.2, z: -6.8, roamRadius: 5.0, initialState: 'groom', minQuality: 'low' },
        ],
      };

    // LEVEL 4: Old Market (Upgraded 1990s Indian Village Bazaar)
    case 4:
      return {
        walkers: [
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.25,
            minQuality: 'low',
            waypoints: [
              { x: 0, z: -32 },
              { x: 0, z: 32 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.35,
            minQuality: 'low',
            waypoints: [
              { x: -17.5, z: -18.0 },
              { x: 17.5, z: -18.0 },
              { x: 17.5, z: 18.0 },
              { x: -17.5, z: 18.0 },
            ],
          },
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.92,
            minQuality: 'medium',
            waypoints: [
              { x: -34.5, z: 0 },
              { x: 20.5, z: 0 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'jhola',
            speed: 1.25,
            minQuality: 'high',
            waypoints: [
              { x: -35.0, z: -34.0 },
              { x: 35.0, z: -34.0 },
              { x: 35.0, z: 34.0 },
              { x: -35.0, z: 34.0 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [
          {
            x: 24.5,
            z: 6.2,
            rotY: Math.PI,
            spawnCharpaiMesh: true,
            occupants: [{ archetype: 'elder', sideOffset: 0 }],
            minQuality: 'low',
          },
        ],
        marketPairs: [
          // Outside Gupta Kirana Store (-3.4, -10.0)
          {
            sellerX: -2.4,
            sellerZ: -10.0,
            sellerRotY: Math.PI / 2,
            buyerX: -0.9,
            buyerZ: -10.0,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'low',
          },
          // Outside Sharma Mithai & Halwai (3.4, -10.0)
          {
            sellerX: 2.4,
            sellerZ: -10.0,
            sellerRotY: -Math.PI / 2,
            buyerX: 0.9,
            buyerZ: -10.0,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'man',
            minQuality: 'low',
          },
          // West Sabzi Mandi Vegetable Stall Vendor & Shopper (-26, -2.5)
          {
            sellerX: -22.8,
            sellerZ: -3.2,
            sellerRotY: 0,
            buyerX: -22.8,
            buyerZ: -1.6,
            buyerRotY: Math.PI,
            buyerArchetype: 'woman',
            minQuality: 'low',
          },
          // Outside Raju Chai & Samosa (3.4, 10.0)
          {
            sellerX: 2.4,
            sellerZ: 10.0,
            sellerRotY: -Math.PI / 2,
            buyerX: 0.9,
            buyerZ: 10.0,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'elder',
            minQuality: 'medium',
          },
          // Outside Verma Cloth House (-3.4, 10.0)
          {
            sellerX: -2.4,
            sellerZ: 10.0,
            sellerRotY: Math.PI / 2,
            buyerX: -0.9,
            buyerZ: 10.0,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'medium',
          },
          // Second Sabzi Mandi Stall Vendor (-29.2, 3.2)
          {
            sellerX: -29.2,
            sellerZ: 3.2,
            sellerRotY: Math.PI,
            buyerX: -29.2,
            buyerZ: 1.6,
            buyerRotY: 0,
            buyerArchetype: 'man',
            minQuality: 'high',
          },
        ],
        chatGroups: [
          {
            x: 23.0,
            z: -1.5,
            archetypes: ['man', 'elder'],
            minQuality: 'low',
          },
          {
            x: -5.2,
            z: 18.2,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'medium',
          },
        ],
        cricket: {
          x: 0.0,
          z: 38.5,
          rotY: Math.PI / 2,
          pitchLen: 5.8,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: -34.5, z: -20.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'buffalo', x: 34.5, z: -20.5, roamRadius: 4.5, initialState: 'rest', minQuality: 'low' },
          { species: 'goat', x: -34.5, z: 20.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'dog', x: 1.8, z: 18.0, roamRadius: 6.5, minQuality: 'low' },
          { species: 'dog', x: -17.5, z: 6.0, roamRadius: 5.0, minQuality: 'high' },
          { species: 'cat', x: 10.5, z: -14.0, roamRadius: 5.2, initialState: 'idle', minQuality: 'low' },
          { species: 'cat', x: -14.0, z: 14.2, roamRadius: 4.6, initialState: 'groom', minQuality: 'medium' },
          { species: 'chicken', x: -31.0, z: 16.5, roamRadius: 4.0, initialState: 'peck', minQuality: 'low' },
        ],
      };

    // LEVEL 5: Railway Colony (Upgraded 1990s Indian Railway Residential Colony)
    case 5:
      return {
        walkers: [
          // Railway station staff worker walking Platform No. 1 checking platform
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.38,
            minQuality: 'low',
            waypoints: [
              { x: -28, z: -21.0 },
              { x: 28, z: -21.0 },
            ],
          },
          // Colony resident carrying market basket along Station Road & Middle Lane
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -19.5, z: -5.5 },
              { x: 19.5, z: -5.5 },
              { x: 19.5, z: 16.5 },
              { x: -19.5, z: 16.5 },
            ],
          },
          // Retired railway elder strolling Central Avenue & South Garden Lane
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.94,
            minQuality: 'low',
            waypoints: [
              { x: 0, z: -5.5 },
              { x: 0, z: 16.5 },
              { x: 19.5, z: 16.5 },
              { x: 19.5, z: 36.5 },
              { x: -19.5, z: 36.5 },
              { x: -19.5, z: 16.5 },
              { x: 0, z: 16.5 },
            ],
          },
          // Railway lineman / technician walking outer station avenue & east alley
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.34,
            minQuality: 'medium',
            waypoints: [
              { x: -38.5, z: -5.5 },
              { x: 38.5, z: -5.5 },
              { x: 38.5, z: 36.5 },
              { x: 19.5, z: 36.5 },
            ],
          },
          // Colony homemaker walking with clay pot along west alley
          {
            archetype: 'woman',
            prop: 'matka',
            speed: 1.15,
            minQuality: 'medium',
            waypoints: [
              { x: -38.5, z: 16.5 },
              { x: -19.5, z: 16.5 },
              { x: -19.5, z: 36.5 },
              { x: -38.5, z: 36.5 },
            ],
          },
        ],
        // Keep Railway Colony strictly vehicle-free
        cyclists: [],
        charpaiSitters: [
          // Residents relaxing on Colony Garden Park benches (reusing map benches)
          {
            x: -7.8,
            z: 24.2,
            rotY: 0,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'elder', sideOffset: -0.22 }],
            minQuality: 'low',
          },
          {
            x: 7.8,
            z: 29.4,
            rotY: Math.PI,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'woman', sideOffset: 0.15 }],
            minQuality: 'medium',
          },
        ],
        marketPairs: [
          // Platform No. 1 Chai & Book Stall vendor with passenger
          {
            sellerX: -16.4,
            sellerZ: -19.4,
            sellerRotY: Math.PI / 2,
            buyerX: -14.8,
            buyerZ: -19.4,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'man',
            spawnDisplay: false,
            minQuality: 'low',
          },
          // Passenger & railway clerk outside Station Ticket Hall entrance
          {
            sellerX: -11.0,
            sellerZ: -8.6,
            sellerRotY: 0,
            buyerX: -11.0,
            buyerZ: -7.1,
            buyerRotY: Math.PI,
            buyerArchetype: 'woman',
            spawnDisplay: false,
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          // Railway staff talking outside Waiting Hall entrance
          {
            x: 11.2,
            z: -8.2,
            archetypes: ['man', 'elder'],
            minQuality: 'low',
          },
          // Colony neighbors chatting on Central Garden walkway
          {
            x: 3.6,
            z: 26.8,
            archetypes: ['woman', 'child_girl'],
            minQuality: 'medium',
          },
        ],
        cricket: {
          x: 0.0,
          z: 40.5,
          rotY: Math.PI / 2,
          pitchLen: 5.8,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: -34.0, z: 16.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'buffalo', x: 35.5, z: 36.5, roamRadius: 4.5, initialState: 'graze', minQuality: 'low' },
          { species: 'goat', x: -24.5, z: 39.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'dog', x: 3.5, z: -5.5, roamRadius: 6.5, minQuality: 'low' },
          { species: 'dog', x: -22.5, z: -21.0, roamRadius: 5.0, minQuality: 'high' },
          { species: 'cat', x: 14.5, z: 16.5, roamRadius: 5.0, initialState: 'groom', minQuality: 'low' },
          { species: 'chicken', x: -28.0, z: 34.5, roamRadius: 4.0, initialState: 'peck', minQuality: 'medium' },
        ],
      };

    // LEVEL 6: Haunted Haveli (sparse mysterious exterior caretakers & garden animals)
    case 6:
      return {
        walkers: [
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.85,
            minQuality: 'low',
            waypoints: [
              { x: -36.0, z: -36.5 },
              { x: 36.0, z: -36.5 },
              { x: 36.0, z: 42.5 },
              { x: -36.0, z: 42.5 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.15,
            minQuality: 'medium',
            waypoints: [
              { x: -9.5, z: -6.5 },
              { x: 9.5, z: -6.5 },
              { x: 9.5, z: 18.5 },
              { x: -9.5, z: 18.5 },
            ],
          },
        ],
        cyclists: [
          {
            archetype: 'child_boy',
            speed: 3.0,
            minQuality: 'low',
            waypoints: [
              { x: -35.5, z: 43.0 },
              { x: 35.5, z: 43.0 },
              { x: 35.5, z: -36.5 },
              { x: -35.5, z: -36.5 },
            ],
          },
        ],
        charpaiSitters: [
          {
            x: 11.2,
            z: 36.5,
            rotY: Math.PI,
            spawnCharpaiMesh: true,
            occupants: [{ archetype: 'elder', sideOffset: 0 }],
            minQuality: 'low',
          },
        ],
        marketPairs: [
          // Lantern-lit evening tea & flower stall outside the old haveli entrance gate
          {
            sellerX: -9.5,
            sellerZ: 36.8,
            sellerRotY: Math.PI / 2,
            buyerX: -7.8,
            buyerZ: 36.8,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'woman',
            spawnDisplay: true,
            minQuality: 'low',
          },
        ],
        chatGroups: [
          {
            x: 7.5,
            z: 41.2,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
        ],
        cricket: {
          x: 0.0,
          z: 50.8,
          rotY: Math.PI / 2,
          pitchLen: 5.8,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: -36.5, z: 39.5, roamRadius: 4.5, initialState: 'rest', minQuality: 'low' },
          { species: 'buffalo', x: 36.5, z: 39.5, roamRadius: 4.5, initialState: 'rest', minQuality: 'low' },
          { species: 'goat', x: -36.5, z: -8.5, roamRadius: 4.0, minQuality: 'low' },
          { species: 'dog', x: 0.0, z: 22.5, roamRadius: 5.5, minQuality: 'low' },
          { species: 'cat', x: 16.5, z: 28.0, roamRadius: 5.5, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: -24.5, z: 36.5, roamRadius: 3.8, initialState: 'peck', minQuality: 'medium' },
        ],
      };

    // LEVEL 7: River Village (Additively Enhanced 1990s Riverside Village)
    case 7:
      return {
        walkers: [
          // Preserved woman with clay matka crossing bridges
          {
            archetype: 'woman',
            prop: 'matka',
            speed: 1.25,
            minQuality: 'low',
            waypoints: [
              { x: -12.5, z: -18.0 },
              { x: 12.5, z: -18.0 },
              { x: 12.5, z: 0.0 },
              { x: -12.5, z: 0.0 },
            ],
          },
          // Preserved fisherman carrying basket across center & south bridges
          {
            archetype: 'man',
            prop: 'basket',
            speed: 1.35,
            minQuality: 'low',
            waypoints: [
              { x: -12.5, z: 0.0 },
              { x: 12.5, z: 0.0 },
              { x: 12.5, z: 18.0 },
              { x: -12.5, z: 18.0 },
            ],
          },
          // Preserved village elder strolling the west lane
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.95,
            minQuality: 'low',
            waypoints: [
              { x: -26.5, z: -30.0 },
              { x: -26.5, z: 30.0 },
            ],
          },
          // Additional resident strolling the east courtyard lane & south footbridge
          {
            archetype: 'woman',
            prop: 'jhola',
            speed: 1.18,
            minQuality: 'medium',
            waypoints: [
              { x: 26.5, z: -30.0 },
              { x: 26.5, z: 36.0 },
              { x: -12.5, z: 36.0 },
              { x: -12.5, z: 18.0 },
              { x: 12.5, z: 18.0 },
              { x: 12.5, z: -36.0 },
              { x: 26.5, z: -36.0 },
            ],
          },
          // Additional villager walking the outer west stone path near courtyard houses
          {
            archetype: 'man',
            prop: 'basket',
            speed: 1.24,
            minQuality: 'medium',
            waypoints: [
              { x: -45.5, z: -26.0 },
              { x: -45.5, z: 26.0 },
              { x: -26.5, z: 36.0 },
              { x: -26.5, z: -36.0 },
            ],
          },
        ],
        // Strictly vehicle-free riverside village
        cyclists: [],
        charpaiSitters: [
          {
            x: -16.5,
            z: 8.5,
            rotY: 0,
            spawnCharpaiMesh: true,
            occupants: [{ archetype: 'elder', sideOffset: 0 }],
            minQuality: 'low',
          },
          {
            x: 16.5,
            z: -8.5,
            rotY: 0,
            spawnCharpaiMesh: true,
            occupants: [{ archetype: 'woman', sideOffset: 0 }],
            minQuality: 'medium',
          },
          // Elder resting on the new Chaupal shade charpai
          {
            x: 18.5,
            z: 26.2,
            rotY: 0,
            spawnCharpaiMesh: false,
            occupants: [{ archetype: 'elder', sideOffset: -0.22 }],
            minQuality: 'medium',
          },
        ],
        marketPairs: [
          // Preserved riverbank ghat produce & fish vendor
          {
            sellerX: -14.8,
            sellerZ: 14.5,
            sellerRotY: Math.PI / 2,
            buyerX: -13.1,
            buyerZ: 14.5,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'woman',
            spawnDisplay: true,
            minQuality: 'low',
          },
        ],
        chatGroups: [
          {
            x: 13.8,
            z: 4.5,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
          // Villagers chatting near West River Ghat steps
          {
            x: -11.2,
            z: -7.0,
            archetypes: ['woman', 'elder'],
            minQuality: 'medium',
          },
        ],
        cricket: {
          x: 20.0,
          z: 11.5,
          rotY: 0,
          pitchLen: 6.0,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: -22.5, z: -12.0, roamRadius: 5.0, minQuality: 'low' },
          { species: 'buffalo', x: 10.2, z: -9.5, roamRadius: 3.5, initialState: 'graze', minQuality: 'low' },
          { species: 'goat', x: 22.5, z: -14.0, roamRadius: 5.0, minQuality: 'low' },
          { species: 'dog', x: -12.5, z: 6.5, roamRadius: 6.5, minQuality: 'low' },
          { species: 'buffalo', x: -10.5, z: -24.5, roamRadius: 4.0, initialState: 'rest', minQuality: 'medium' },
          { species: 'cow', x: 34.5, z: 22.5, roamRadius: 4.5, minQuality: 'high' },
          { species: 'chicken', x: -24.0, z: 14.5, roamRadius: 4.0, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 24.5, z: 18.0, roamRadius: 3.8, initialState: 'walk', minQuality: 'medium' },
          { species: 'cat', x: -17.0, z: -14.5, roamRadius: 4.8, initialState: 'groom', minQuality: 'low' },
        ],
      };

    // LEVELS 9-15: Pixar 3D Maps ambient residents & animals
    case 9:
    case 10:
    case 11:
    case 12:
    case 13:
    case 14:
    case 15:
      return {
        walkers: [
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.3,
            minQuality: 'low',
            waypoints: [
              { x: -12.0, z: -12.0 },
              { x: 12.0, z: -12.0 },
              { x: 12.0, z: 12.0 },
              { x: -12.0, z: 12.0 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.35,
            minQuality: 'low',
            waypoints: [
              { x: 14.0, z: -8.0 },
              { x: -14.0, z: -8.0 },
              { x: -14.0, z: 8.0 },
              { x: 14.0, z: 8.0 },
            ],
          },
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.95,
            minQuality: 'medium',
            waypoints: [
              { x: -18.0, z: -16.0 },
              { x: -18.0, z: 16.0 },
              { x: 18.0, z: 16.0 },
              { x: 18.0, z: -16.0 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          {
            x: -7.5,
            z: 6.5,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
          {
            x: 7.5,
            z: -6.5,
            archetypes: ['woman', 'elder'],
            minQuality: 'medium',
          },
        ],
        animals:
          levelId === 15
            ? [
                { species: 'dog', x: -8.5, z: 11.0, roamRadius: 5.0, minQuality: 'low' },
                { species: 'goat', x: 12.0, z: -11.5, roamRadius: 4.5, minQuality: 'medium' },
                { species: 'cat', x: 8.5, z: 10.5, roamRadius: 4.6, initialState: 'idle', minQuality: 'low' },
                { species: 'chicken', x: -13.5, z: -8.5, roamRadius: 3.8, initialState: 'peck', minQuality: 'low' },
              ]
            : [
                { species: 'dog', x: -9.5, z: 9.5, roamRadius: 5.5, minQuality: 'low' },
                { species: 'goat', x: 10.5, z: -10.5, roamRadius: 5.0, minQuality: 'medium' },
                { species: 'cow', x: -19.0, z: 15.0, roamRadius: 4.0, minQuality: 'high' },
                { species: 'cat', x: 11.5, z: 8.5, roamRadius: 4.6, initialState: 'groom', minQuality: 'low' },
                { species: 'chicken', x: -13.5, z: -10.5, roamRadius: 4.0, initialState: 'peck', minQuality: 'low' },
              ],
      };

    // LEVEL 16: Statue of Unity – Gujarat (Tourists, guides, security guards, vendors)
    case 16:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.25,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: 12 },
              { x: 12, z: 12 },
              { x: 12, z: -4 },
              { x: -12, z: -4 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.32,
            minQuality: 'low',
            waypoints: [
              { x: -20, z: -4 },
              { x: 20, z: -4 },
              { x: 20, z: 16 },
              { x: -20, z: 16 },
            ],
          },
          {
            archetype: 'tourist',
            speed: 1.18,
            minQuality: 'medium',
            waypoints: [
              { x: -22, z: 14 },
              { x: 0, z: 32 },
              { x: 22, z: 14 },
              { x: 0, z: 22 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          { sellerX: -17.5, sellerZ: 24.5, sellerRotY: Math.PI / 2, buyerX: -15.6, buyerZ: 24.5, buyerRotY: -Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'low' },
          { sellerX: 17.5, sellerZ: 24.5, sellerRotY: -Math.PI / 2, buyerX: 15.6, buyerZ: 24.5, buyerRotY: Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'medium' },
        ],
        chatGroups: [
          { x: -6.5, z: 4.0, archetypes: ['professor', 'tourist'], minQuality: 'low' },
          { x: 7.0, z: 16.5, archetypes: ['tourist', 'child_boy'], minQuality: 'low' },
        ],
        animals: [
          { species: 'dog', x: -16, z: 28, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: 16, z: 28, roamRadius: 4.5, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: -30, z: 12, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 30, z: 12, roamRadius: 4, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 17: International Cricket Stadium (Live NPC Cricket Match + Spectators, ground staff, security guards, commentators)
    case 17:
      return {
        walkers: [
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.35,
            minQuality: 'low',
            waypoints: [
              { x: -34, z: -18 },
              { x: 34, z: -18 },
              { x: 34, z: 18 },
              { x: -34, z: 18 },
            ],
          },
          {
            archetype: 'cashier',
            prop: 'jhola',
            speed: 1.25,
            minQuality: 'low',
            waypoints: [
              { x: -30, z: -24 },
              { x: 30, z: -24 },
              { x: 30, z: 24 },
              { x: -30, z: 24 },
            ],
          },
          {
            archetype: 'tourist',
            speed: 1.2,
            minQuality: 'medium',
            waypoints: [
              { x: -36, z: 12 },
              { x: -16, z: 36 },
              { x: 16, z: 36 },
              { x: 36, z: 12 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          { x: -10, z: 34, archetypes: ['professor', 'tourist'], minQuality: 'low' },
          { x: 10, z: -34, archetypes: ['security', 'man'], minQuality: 'low' },
          { x: -30, z: 0, archetypes: ['tourist', 'student'], minQuality: 'medium' },
        ],
        stadiumCricketMatch: true,
        animals: [
          { species: 'dog', x: -32, z: -28, roamRadius: 4.5, minQuality: 'low' },
          { species: 'cat', x: 32, z: -28, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'chicken', x: -26, z: 28, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 26, z: 28, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
        ],
      };

    // LEVEL 18: India Gate – New Delhi (Security guards, sightseeing tourists, chaat/kulfi vendors, families, park animals)
    case 18:
      return {
        walkers: [
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.28,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: -20 },
              { x: 12, z: -20 },
              { x: 12, z: 0 },
              { x: -12, z: 0 },
            ],
          },
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -4.5, z: 26 },
              { x: 4.5, z: 26 },
              { x: 4.5, z: 2 },
              { x: -4.5, z: 2 },
            ],
          },
          {
            archetype: 'student',
            prop: 'basket',
            speed: 1.18,
            minQuality: 'medium',
            waypoints: [
              { x: -21, z: -18 },
              { x: -21, z: 14 },
              { x: -21, z: 26 },
              { x: 0, z: 26 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          { sellerX: -10.4, sellerZ: 21.5, sellerRotY: -Math.PI / 2, buyerX: -11.9, buyerZ: 21.5, buyerRotY: Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'low' },
          { sellerX: 10.4, sellerZ: 21.5, sellerRotY: Math.PI / 2, buyerX: 11.9, buyerZ: 21.5, buyerRotY: -Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'medium' },
        ],
        chatGroups: [
          { x: -11, z: -24, archetypes: ['tourist', 'woman'], minQuality: 'low' },
          { x: 11, z: -24, archetypes: ['tourist', 'student'], minQuality: 'low' },
          { x: 0, z: 31, archetypes: ['man', 'tourist'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -22, z: 31, roamRadius: 4.5, minQuality: 'low' },
          { species: 'dog', x: 22, z: 31, roamRadius: 4.5, minQuality: 'low' },
          { species: 'chicken', x: -24, z: -22, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 24, z: -22, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
        ],
      };

    // LEVEL 19: International Airport (Passengers, pilots, airport staff, security personnel)
    case 19:
      return {
        walkers: [
          {
            archetype: 'pilot',
            prop: 'jhola',
            speed: 1.4,
            minQuality: 'low',
            waypoints: [
              { x: -22, z: -10 },
              { x: 22, z: -10 },
              { x: 22, z: 0 },
              { x: -22, z: 0 },
            ],
          },
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.28,
            minQuality: 'low',
            waypoints: [
              { x: -18, z: 16 },
              { x: 18, z: 16 },
              { x: 18, z: -6 },
              { x: -18, z: -6 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.3,
            minQuality: 'medium',
            waypoints: [
              { x: -24, z: 4 },
              { x: 24, z: 4 },
              { x: 24, z: 14 },
              { x: -24, z: 14 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          { x: -10, z: 21, archetypes: ['cashier', 'tourist'], minQuality: 'low' },
          { x: 10, z: -13, archetypes: ['pilot', 'tourist'], minQuality: 'low' },
          { x: 22, z: 12, archetypes: ['tourist', 'security'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -10, z: 31, roamRadius: 4, minQuality: 'low' },
          { species: 'dog', x: 10, z: 31, roamRadius: 4, minQuality: 'low' },
          { species: 'cat', x: -24, z: 31, roamRadius: 3.5, initialState: 'idle', minQuality: 'low' },
          { species: 'cat', x: 24, z: 31, roamRadius: 3.5, initialState: 'groom', minQuality: 'low' },
        ],
      };

    // LEVEL 20: Modern University Campus (Students, professors, security guards, campus staff)
    case 20:
      return {
        walkers: [
          {
            archetype: 'student',
            prop: 'jhola',
            speed: 1.38,
            minQuality: 'low',
            waypoints: [
              { x: -16, z: -20 },
              { x: 16, z: -20 },
              { x: 16, z: 20 },
              { x: -16, z: 20 },
            ],
          },
          {
            archetype: 'professor',
            prop: 'stick',
            speed: 1.05,
            minQuality: 'low',
            waypoints: [
              { x: 0, z: -22 },
              { x: 0, z: 22 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -18, z: 0 },
              { x: 18, z: 0 },
              { x: 18, z: 24 },
              { x: -18, z: 24 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          { x: -4, z: -16, archetypes: ['professor', 'student'], minQuality: 'low' },
          { x: 12, z: 14, archetypes: ['student', 'child_girl'], minQuality: 'low' },
          { x: -14, z: 22, archetypes: ['student', 'cashier'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -24, z: 18, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: 22, z: -18, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'chicken', x: -10, z: 30, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'dog', x: 10, z: 30, roamRadius: 4.5, minQuality: 'low' },
        ],
      };

    // LEVEL 21: Indian Marriage Celebration (Wedding guests, bride & groom, photographers, musicians, caterers)
    case 21:
      return {
        walkers: [
          {
            archetype: 'woman',
            speed: 1.15,
            minQuality: 'low',
            waypoints: [
              { x: -14, z: -8 },
              { x: 14, z: -8 },
              { x: 14, z: 14 },
              { x: -14, z: 14 },
            ],
          },
          {
            archetype: 'cashier',
            prop: 'basket',
            speed: 1.3,
            minQuality: 'low',
            waypoints: [
              { x: 18, z: -12 },
              { x: 18, z: 16 },
              { x: 25, z: 16 },
              { x: 25, z: -12 },
            ],
          },
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -10, z: -12 },
              { x: 10, z: -12 },
              { x: 10, z: 12 },
              { x: -10, z: 12 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          // Bride & Groom greeting guests by the wedding stage!
          { x: 0, z: -12.5, archetypes: ['bride', 'groom'], minQuality: 'low' },
          // Musicians & festive wedding guests near the Mandap
          { x: -14, z: 10, archetypes: ['man', 'elder'], minQuality: 'low' },
          { x: 14, z: 10, archetypes: ['woman', 'child_girl'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -18, z: 28, roamRadius: 4.5, minQuality: 'low' },
          { species: 'cat', x: 18, z: 28, roamRadius: 4.5, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: -24, z: -24, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 24, z: -24, roamRadius: 4, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 22: ValueMart Hypermarket (Shoppers, cashiers, stock workers, security guards)
    case 22:
      return {
        walkers: [
          {
            archetype: 'shopper',
            prop: 'basket',
            speed: 1.2,
            minQuality: 'low',
            waypoints: [
              { x: -19.5, z: -15 },
              { x: 19.5, z: -15 },
              { x: 19.5, z: 15 },
              { x: -19.5, z: 15 },
            ],
          },
          {
            archetype: 'cashier',
            prop: 'jhola',
            speed: 1.3,
            minQuality: 'low',
            waypoints: [
              { x: -10.5, z: -15 },
              { x: -10.5, z: 15 },
              { x: 10.5, z: 15 },
              { x: 10.5, z: -15 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -24, z: 26 },
              { x: 24, z: 26 },
              { x: 24, z: 16 },
              { x: -24, z: 16 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          { sellerX: -12, sellerZ: 25.5, sellerRotY: Math.PI / 2, buyerX: -10.2, buyerZ: 25.5, buyerRotY: -Math.PI / 2, buyerArchetype: 'shopper', minQuality: 'low' },
          { sellerX: 12, sellerZ: 25.5, sellerRotY: -Math.PI / 2, buyerX: 10.2, buyerZ: 25.5, buyerRotY: Math.PI / 2, buyerArchetype: 'shopper', minQuality: 'medium' },
        ],
        chatGroups: [
          { x: 0, z: 0, archetypes: ['shopper', 'cashier'], minQuality: 'low' },
          { x: -19.5, z: 0, archetypes: ['shopper', 'woman'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'cat', x: -28, z: -18, roamRadius: 3.5, initialState: 'idle', minQuality: 'low' },
          { species: 'dog', x: 28, z: -18, roamRadius: 3.5, minQuality: 'low' },
          { species: 'cat', x: -28, z: 26, roamRadius: 3.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: 28, z: 26, roamRadius: 3.5, minQuality: 'low' },
        ],
      };

    // LEVEL 23: Luxury Mega Shopping Mall (Upscale shoppers, employees, security guards)
    case 23:
      return {
        walkers: [
          {
            archetype: 'shopper',
            prop: 'jhola',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: -14 },
              { x: 12, z: -14 },
              { x: 12, z: 14 },
              { x: -12, z: 14 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.32,
            minQuality: 'low',
            waypoints: [
              { x: -20, z: -20 },
              { x: 20, z: -20 },
              { x: 20, z: 20 },
              { x: -20, z: 20 },
            ],
          },
          {
            archetype: 'professor',
            speed: 1.15,
            minQuality: 'medium',
            waypoints: [
              { x: -22, z: -8 },
              { x: -22, z: 8 },
              { x: 22, z: 8 },
              { x: 22, z: -8 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [],
        chatGroups: [
          { x: -9, z: 9, archetypes: ['shopper', 'woman'], minQuality: 'low' },
          { x: 9, z: -9, archetypes: ['shopper', 'cashier'], minQuality: 'low' },
          { x: 0, z: 20, archetypes: ['tourist', 'student'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -14, z: 28, roamRadius: 4, minQuality: 'low' },
          { species: 'cat', x: 14, z: 28, roamRadius: 4, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: -14, z: -28, roamRadius: 4, minQuality: 'low' },
          { species: 'cat', x: 14, z: -28, roamRadius: 4, initialState: 'idle', minQuality: 'low' },
        ],
      };

    // LEVEL 24: Statue of Liberty – New York (Tourists, guides, vendors, harbor security)
    case 24:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.24,
            minQuality: 'low',
            waypoints: [
              { x: -18, z: 6 },
              { x: 18, z: 6 },
              { x: 18, z: 28 },
              { x: -18, z: 28 },
            ],
          },
          {
            archetype: 'security',
            prop: 'stick',
            speed: 1.32,
            minQuality: 'low',
            waypoints: [
              { x: -28, z: 4 },
              { x: 28, z: 4 },
              { x: 28, z: -10 },
              { x: -28, z: -10 },
            ],
          },
          {
            archetype: 'tourist',
            speed: 1.18,
            minQuality: 'medium',
            waypoints: [
              { x: -10, z: 12 },
              { x: 10, z: 12 },
              { x: 10, z: 34 },
              { x: -10, z: 34 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          { sellerX: -12, sellerZ: 28, sellerRotY: Math.PI / 2, buyerX: -10.2, buyerZ: 28, buyerRotY: -Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'low' },
        ],
        chatGroups: [
          { x: 6, z: 12, archetypes: ['professor', 'tourist'], minQuality: 'low' },
          { x: -8, z: 22, archetypes: ['tourist', 'child_boy'], minQuality: 'medium' },
        ],
        animals: [
          { species: 'dog', x: -26, z: 28, roamRadius: 4.5, minQuality: 'low' },
          { species: 'cat', x: 26, z: 28, roamRadius: 4.5, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: -30, z: -4, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 30, z: -4, roamRadius: 4, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 25: Rio de Janeiro – Brazil (Tourists, beach visitors, vendors, local residents)
    case 25:
      return {
        walkers: [
          {
            archetype: 'beachgoer',
            speed: 1.28,
            minQuality: 'low',
            waypoints: [
              { x: -24, z: 21 },
              { x: 24, z: 21 },
              { x: 24, z: 28 },
              { x: -24, z: 28 },
            ],
          },
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -20, z: 8 },
              { x: 20, z: 8 },
              { x: 20, z: -6 },
              { x: -20, z: -6 },
            ],
          },
          {
            archetype: 'beachgoer',
            prop: 'basket',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -18, z: 26 },
              { x: 18, z: 26 },
              { x: 18, z: 18 },
              { x: -18, z: 18 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          { sellerX: -20, sellerZ: 21.5, sellerRotY: Math.PI / 2, buyerX: -18.2, buyerZ: 21.5, buyerRotY: -Math.PI / 2, buyerArchetype: 'beachgoer', minQuality: 'low' },
          { sellerX: 20, sellerZ: 21.5, sellerRotY: -Math.PI / 2, buyerX: 18.2, buyerZ: 21.5, buyerRotY: Math.PI / 2, buyerArchetype: 'tourist', minQuality: 'medium' },
        ],
        chatGroups: [
          { x: -6, z: 22, archetypes: ['beachgoer', 'tourist'], minQuality: 'low' },
          { x: 10, z: 8, archetypes: ['man', 'student'], minQuality: 'low' },
        ],
        animals: [
          { species: 'dog', x: -14, z: 28, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: 14, z: 12, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'chicken', x: -22, z: -6, roamRadius: 4, initialState: 'peck', minQuality: 'low' },
          { species: 'chicken', x: 22, z: -6, roamRadius: 4, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 26: Eiffel Tower – Paris (Tourists, café patrons, strolling locals & park pets)
    case 26:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.24,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: 4 },
              { x: 12, z: 4 },
              { x: 12, z: -22 },
              { x: -12, z: -22 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -16, z: 12 },
              { x: 16, z: 12 },
              { x: 16, z: 34 },
              { x: -16, z: 34 },
            ],
          },
          {
            archetype: 'man',
            speed: 1.26,
            minQuality: 'medium',
            waypoints: [
              { x: -24, z: -28 },
              { x: 24, z: -28 },
              { x: 24, z: -6 },
              { x: -24, z: -6 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          {
            sellerX: -19.2,
            sellerZ: 10.2,
            sellerRotY: Math.PI / 2,
            buyerX: -17.4,
            buyerZ: 10.2,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'tourist',
            minQuality: 'low',
          },
          {
            sellerX: 19.2,
            sellerZ: 10.2,
            sellerRotY: -Math.PI / 2,
            buyerX: 17.4,
            buyerZ: 10.2,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          { x: -6, z: 16, archetypes: ['tourist', 'woman'], minQuality: 'low' },
          { x: 6, z: -24, archetypes: ['man', 'student'], minQuality: 'low' },
        ],
        animals: [
          { species: 'dog', x: -10, z: 28, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: 10, z: 28, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: -12, z: -24, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
          { species: 'cat', x: 12, z: -24, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 27: Sydney Opera House – Australia (Harbour tourists, café guests & coastal pets)
    case 27:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.24,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: 2 },
              { x: 12, z: 2 },
              { x: 12, z: 20 },
              { x: -12, z: 20 },
            ],
          },
          {
            archetype: 'beachgoer',
            prop: 'basket',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -24, z: -28 },
              { x: 24, z: -28 },
              { x: 24, z: -5 },
              { x: -24, z: -5 },
            ],
          },
          {
            archetype: 'woman',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -15, z: 10 },
              { x: 15, z: 10 },
              { x: 15, z: 34 },
              { x: -15, z: 34 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          {
            sellerX: 19.2,
            sellerZ: 8.2,
            sellerRotY: -Math.PI / 2,
            buyerX: 17.4,
            buyerZ: 8.2,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'tourist',
            minQuality: 'low',
          },
          {
            sellerX: -19.2,
            sellerZ: 8.2,
            sellerRotY: Math.PI / 2,
            buyerX: -17.4,
            buyerZ: 8.2,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'beachgoer',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          { x: -6, z: 14, archetypes: ['tourist', 'beachgoer'], minQuality: 'low' },
          { x: 8, z: -26, archetypes: ['man', 'woman'], minQuality: 'low' },
        ],
        animals: [
          { species: 'dog', x: -10, z: 30, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: 10, z: 30, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: -14, z: -26, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
          { species: 'cat', x: 14, z: -26, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 28: Burj Khalifa – Dubai (Downtown boulevard tourists, fountain viewers & pets)
    case 28:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.26,
            minQuality: 'low',
            waypoints: [
              { x: -14, z: 2 },
              { x: 14, z: 2 },
              { x: 14, z: -28 },
              { x: -14, z: -28 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.24,
            minQuality: 'low',
            waypoints: [
              { x: -21, z: 2 },
              { x: -21, z: 22 },
              { x: 0, z: 22 },
              { x: 0, z: 2 },
            ],
          },
          {
            archetype: 'man',
            speed: 1.26,
            minQuality: 'medium',
            waypoints: [
              { x: 21, z: 2 },
              { x: 21, z: 22 },
              { x: 0, z: 22 },
              { x: 0, z: 2 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          {
            sellerX: -22.2,
            sellerZ: 10.2,
            sellerRotY: Math.PI / 2,
            buyerX: -20.4,
            buyerZ: 10.2,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'tourist',
            minQuality: 'low',
          },
          {
            sellerX: 22.2,
            sellerZ: 10.2,
            sellerRotY: -Math.PI / 2,
            buyerX: 20.4,
            buyerZ: 10.2,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          { x: -2.2, z: 18, archetypes: ['tourist', 'woman'], minQuality: 'low' },
          { x: 8, z: -28, archetypes: ['man', 'student'], minQuality: 'low' },
        ],
        animals: [
          { species: 'cat', x: -10, z: 36, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: 10, z: 36, roamRadius: 5, minQuality: 'low' },
          { species: 'cat', x: -14, z: -28, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
          { species: 'dog', x: 14, z: -28, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 29: Venice Grand Canal – Italy (Piazza tourists, canal café pairs & Venetian cats/dogs)
    case 29:
      return {
        walkers: [
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.24,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: -11 },
              { x: 12, z: -11 },
              { x: 12, z: 12 },
              { x: -12, z: 12 },
            ],
          },
          {
            archetype: 'woman',
            prop: 'basket',
            speed: 1.22,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: -29 },
              { x: 12, z: -29 },
              { x: 24, z: -29 },
              { x: -12, z: -29 },
            ],
          },
          {
            archetype: 'man',
            speed: 1.25,
            minQuality: 'medium',
            waypoints: [
              { x: -10, z: 22 },
              { x: 10, z: 22 },
              { x: 10, z: 35 },
              { x: -10, z: 35 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          {
            sellerX: -12.8,
            sellerZ: 4.0,
            sellerRotY: Math.PI / 2,
            buyerX: -11.0,
            buyerZ: 4.0,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'tourist',
            minQuality: 'low',
          },
          {
            sellerX: 14.2,
            sellerZ: 12.0,
            sellerRotY: -Math.PI / 2,
            buyerX: 12.4,
            buyerZ: 12.0,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          { x: -4.5, z: 20, archetypes: ['tourist', 'woman'], minQuality: 'low' },
          { x: 10, z: -29, archetypes: ['man', 'student'], minQuality: 'low' },
        ],
        animals: [
          { species: 'cat', x: -10, z: 35, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: 10, z: 35, roamRadius: 4.8, minQuality: 'low' },
          { species: 'cat', x: -12, z: -29, roamRadius: 4.2, initialState: 'walk', minQuality: 'low' },
          { species: 'dog', x: 12, z: -29, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 30: Shibuya Crossing – Tokyo (Scramble pedestrians, Hachiko visitors & Tokyo shiba/cats)
    case 30:
      return {
        walkers: [
          {
            archetype: 'student',
            prop: 'jhola',
            speed: 1.32,
            minQuality: 'low',
            waypoints: [
              { x: -10, z: -4 },
              { x: 10, z: 12 },
              { x: -10, z: 12 },
              { x: 10, z: -4 },
            ],
          },
          {
            archetype: 'tourist',
            prop: 'jhola',
            speed: 1.26,
            minQuality: 'low',
            waypoints: [
              { x: -12, z: -24 },
              { x: 12, z: -24 },
              { x: 12, z: -6 },
              { x: -12, z: -6 },
            ],
          },
          {
            archetype: 'woman',
            speed: 1.28,
            minQuality: 'medium',
            waypoints: [
              { x: -12, z: 16 },
              { x: 12, z: 16 },
              { x: 12, z: 34 },
              { x: -12, z: 34 },
            ],
          },
        ],
        cyclists: [],
        charpaiSitters: [],
        marketPairs: [
          {
            sellerX: -17.8,
            sellerZ: 4.0,
            sellerRotY: Math.PI / 2,
            buyerX: -16.0,
            buyerZ: 4.0,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'student',
            minQuality: 'low',
          },
          {
            sellerX: 17.8,
            sellerZ: 4.0,
            sellerRotY: -Math.PI / 2,
            buyerX: 16.0,
            buyerZ: 4.0,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'tourist',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          { x: -4.2, z: 19.5, archetypes: ['student', 'tourist'], minQuality: 'low' },
          { x: 6.0, z: -24.0, archetypes: ['woman', 'man'], minQuality: 'low' },
        ],
        animals: [
          { species: 'dog', x: -8, z: 34, roamRadius: 4.5, minQuality: 'low' },
          { species: 'cat', x: 8, z: 34, roamRadius: 4.5, initialState: 'groom', minQuality: 'low' },
          { species: 'dog', x: -12, z: -24, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
          { species: 'cat', x: 12, z: -24, roamRadius: 4.5, initialState: 'walk', minQuality: 'low' },
        ],
      };

    // LEVEL 8: Festival Village (Diwali & Mela)
    case 8:
    default:
      return {
        walkers: [
          {
            archetype: 'woman',
            prop: 'jhola',
            speed: 1.35,
            minQuality: 'low',
            waypoints: [
              { x: -16.5, z: -16.5 },
              { x: 16.5, z: -16.5 },
              { x: 16.5, z: 16.5 },
              { x: -16.5, z: 16.5 },
            ],
          },
          {
            archetype: 'man',
            prop: 'jhola',
            speed: 1.4,
            minQuality: 'low',
            waypoints: [
              { x: 0, z: -24 },
              { x: 0, z: 22 },
            ],
          },
          {
            archetype: 'elder',
            prop: 'stick',
            speed: 0.95,
            minQuality: 'medium',
            waypoints: [
              { x: -24, z: 0 },
              { x: 24, z: 0 },
            ],
          },
        ],
        cyclists: [
          {
            archetype: 'child_boy',
            speed: 3.15,
            minQuality: 'low',
            waypoints: [
              { x: -16.5, z: -16.5 },
              { x: 16.5, z: -16.5 },
              { x: 16.5, z: 16.5 },
              { x: -16.5, z: 16.5 },
            ],
          },
        ],
        charpaiSitters: [
          {
            x: -21.5,
            z: 10.5,
            rotY: 0,
            spawnCharpaiMesh: true,
            occupants: [
              { archetype: 'elder', sideOffset: -0.32 },
              { archetype: 'woman', sideOffset: 0.34 },
            ],
            minQuality: 'low',
          },
        ],
        marketPairs: [
          // Chaat & Golgappa Stall (-8.8, -7.5, facing +X)
          {
            sellerX: -7.1,
            sellerZ: -7.5,
            sellerRotY: Math.PI / 2,
            buyerX: -5.4,
            buyerZ: -7.5,
            buyerRotY: -Math.PI / 2,
            buyerArchetype: 'child_girl',
            minQuality: 'low',
          },
          // Hot Jalebi Stall (8.8, -7.5, facing -X)
          {
            sellerX: 7.1,
            sellerZ: -7.5,
            sellerRotY: -Math.PI / 2,
            buyerX: 5.4,
            buyerZ: -7.5,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'man',
            minQuality: 'low',
          },
          // Bangle & Mehndi Stall (8.8, 7.5, facing -X)
          {
            sellerX: 7.1,
            sellerZ: 7.5,
            sellerRotY: -Math.PI / 2,
            buyerX: 5.4,
            buyerZ: 7.5,
            buyerRotY: Math.PI / 2,
            buyerArchetype: 'woman',
            minQuality: 'medium',
          },
        ],
        chatGroups: [
          {
            x: -3.5,
            z: 5.2,
            archetypes: ['child_boy', 'child_girl'],
            minQuality: 'low',
          },
          {
            x: 3.5,
            z: -3.8,
            archetypes: ['woman', 'elder'],
            minQuality: 'high',
          },
        ],
        cricket: {
          x: -22.5,
          z: -21.5,
          rotY: 0.35,
          pitchLen: 5.8,
          minQuality: 'low',
        },
        animals: [
          { species: 'cow', x: 22.0, z: -12.0, roamRadius: 5.0, minQuality: 'low' },
          { species: 'buffalo', x: -24.5, z: 22.5, roamRadius: 4.5, initialState: 'rest', minQuality: 'low' },
          { species: 'goat', x: 23.0, z: 14.5, roamRadius: 4.5, minQuality: 'low' },
          { species: 'dog', x: 1.8, z: 12.5, roamRadius: 7.5, minQuality: 'low' },
          { species: 'dog', x: -16.5, z: -2.0, roamRadius: 6.0, minQuality: 'high' },
          { species: 'cat', x: -14.5, z: 12.5, roamRadius: 5.0, initialState: 'idle', minQuality: 'low' },
          { species: 'chicken', x: 18.5, z: 20.5, roamRadius: 3.8, initialState: 'peck', minQuality: 'low' },
        ],
      };
  }
}

// Reusable scratch output to keep per-frame allocations at ZERO
const _avoidOut = { x: 0, z: 0 };

/** Deterministic integer hash [0..mod-1] so multiplayer clients share consistent animal rhythms with zero network traffic. */
function detAnimalRoll(seed: number, step: number, mod: number): number {
  const h = Math.imul(seed * 73 + step * 31 + 17, 2654435761) >>> 0;
  return h % mod;
}

export type AnimalSoundCallback = (
  species: AnimalSpecies,
  distance: number,
  excited: boolean,
) => void;

export class VillageNpcSystem {
  public readonly group: THREE.Group;
  private pool: NpcAssetPool;
  private colliders: VillageColliders;
  private waterRects: NonNullable<VillageMinimapLayout['waterRects']>;
  private grazeZones: Array<{ x: number; z: number; rx: number; rz: number }> = [];
  private levelId: number;
  private quality: QualityTier = 'high';

  private walkers: WalkerNpc[] = [];
  private stationary: StationaryNpc[] = [];
  private slappableHumans: SlappableHumanEntry[] = [];
  private cricket: CricketScene | null = null;
  private stadiumMatch: StadiumCricketMatch | null = null;
  private animals: AnimalNpc[] = [];
  private extraProps: Array<{ obj: THREE.Object3D; minQuality: QualityTier }> = [];
  private ambientPropColliders: Array<{
    x: number;
    z: number;
    halfW: number;
    halfD: number;
    rotY: number;
    topY: number;
    minQuality: QualityTier;
  }> = [];
  private ambientSeats: Array<{ seat: SeatSpot; minQuality: QualityTier }> = [];

  private frameCounter = 0;
  private simTime = 0;

  private registerSlappableHuman(
    id: string,
    label: string,
    rig: VillagerRig,
    minQuality: QualityTier,
    isSeated: boolean,
    baseRotY: number,
  ): SlappableHumanEntry {
    const entry: SlappableHumanEntry = {
      id,
      label,
      rig,
      minQuality,
      isSeated,
      slapTimer: 0,
      slapDuration: 1.25,
      baseRotY,
      bubbleSprite: null,
      bubbleTimer: 0,
    };
    this.slappableHumans.push(entry);
    return entry;
  }

  constructor(
    levelId: number,
    textures: VillageTextureSet,
    colliders: VillageColliders,
    minimapLayout: VillageMinimapLayout,
    initialQuality: QualityTier,
  ) {
    this.levelId = levelId;
    this.colliders = colliders;
    this.waterRects = minimapLayout.waterRects ?? [];
    this.grazeZones = (minimapLayout.landmarks ?? [])
      .filter((lm) => lm.kind === 'farm' || lm.kind === 'grass' || lm.kind === 'garden')
      .map((lm) => ({
        x: lm.x,
        z: lm.z,
        rx: Math.max(2.5, lm.radius || 3.0),
        rz: Math.max(2.5, lm.radius || 3.0),
      }));
    this.quality = initialQuality;

    this.group = new THREE.Group();
    this.group.name = `AmbientVillageLife_L${levelId}`;
    this.group.userData.isAmbientNpc = true;

    this.pool = createNpcAssetPool(textures);
    this.buildFromBlueprint(getBlueprintForLevel(levelId));
    this.setGraphicsQuality(initialQuality);
  }

  private isPointInWater(x: number, z: number, pad = 0.7): boolean {
    for (let i = 0; i < this.waterRects.length; i++) {
      const w = this.waterRects[i];
      if (
        x > w.x - w.width * 0.5 - pad &&
        x < w.x + w.width * 0.5 + pad &&
        z > w.z - w.length * 0.5 - pad &&
        z < w.z + w.length * 0.5 + pad
      ) {
        // Allow River Village wooden bridges (at z = -18, 0, +18)
        if (
          this.levelId === 7 &&
          (Math.abs(z + 18) < 2.2 || Math.abs(z) < 2.2 || Math.abs(z - 18) < 2.2)
        ) {
          continue;
        }
        return true;
      }
    }
    return false;
  }

  private isPointBlocked(x: number, z: number, radius: number): boolean {
    const maxR = this.colliders.worldRadius - 1.8;
    if (x * x + z * z > maxR * maxR) return true;
    if (this.isPointInWater(x, z, radius + 0.35)) return true;

    const boxes = this.colliders.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        x > b.minX - radius &&
        x < b.maxX + radius &&
        z > b.minZ - radius &&
        z < b.maxZ + radius
      ) {
        return true;
      }
    }
    const circles = this.colliders.circles;
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = x - c.x;
      const dz = z - c.z;
      const rr = c.radius + radius;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  }

  /**
   * Finds the closest obstacle-free spot near (x, z) so no NPC or animal ever
   * spawns overlapping a wall, tree, stall, or water body.
   */
  private findClearSpot(x: number, z: number, radius: number): Waypoint2D {
    if (!this.isPointBlocked(x, z, radius)) return { x, z };
    for (let ring = 1; ring <= 8; ring++) {
      const dist = ring * 0.85;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        const nx = x + Math.cos(ang) * dist;
        const nz = z + Math.sin(ang) * dist;
        if (!this.isPointBlocked(nx, nz, radius)) {
          return { x: nx, z: nz };
        }
      }
    }
    return { x, z };
  }

  private isPointInGrazeZone(x: number, z: number, margin = 1.6): boolean {
    for (let i = 0; i < this.grazeZones.length; i++) {
      const g = this.grazeZones[i];
      if (
        Math.abs(x - g.x) <= g.rx + margin &&
        Math.abs(z - g.z) <= g.rz + margin
      ) {
        return true;
      }
    }
    return false;
  }

  private resolveMovementObstacles(
    x: number,
    z: number,
    radius: number,
    out: { x: number; z: number },
  ): void {
    let rx = x;
    let rz = z;
    const boxes = this.colliders.boxes;
    const circles = this.colliders.circles;

    // 2 solver passes eliminate corner clipping where resolving wall A nudges into wall B or a tree
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        // Ignore overhead roofs/balconies & flush ground strips
        if ((b.minY ?? 0) >= 1.8 || (b.topY ?? 3) <= 0.08) continue;
        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            // Inside box: eject along shallowest axis
            const dLeft = Math.abs(rx - b.minX);
            const dRight = Math.abs(b.maxX - rx);
            const dTop = Math.abs(rz - b.minZ);
            const dBot = Math.abs(b.maxZ - rz);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) rx = b.minX - radius;
            else if (m === dRight) rx = b.maxX + radius;
            else if (m === dTop) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }

      // Push gently out of circular obstacles (tree trunks, pillars, wells, haystacks)
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        const dx = rx - c.x;
        const dz = rz - c.z;
        const rr = c.radius + radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < rr * rr && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = rr - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        }
      }

      // Keep out of water rects (except bridges on River Village)
      if (this.isPointInWater(rx, rz, radius + 0.25)) {
        for (let i = 0; i < this.waterRects.length; i++) {
          const w = this.waterRects[i];
          const minX = w.x - w.width * 0.5 - radius - 0.3;
          const maxX = w.x + w.width * 0.5 + radius + 0.3;
          const minZ = w.z - w.length * 0.5 - radius - 0.3;
          const maxZ = w.z + w.length * 0.5 + radius + 0.3;
          if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
            const dL = Math.abs(rx - minX);
            const dR = Math.abs(maxX - rx);
            const dT = Math.abs(rz - minZ);
            const dB = Math.abs(maxZ - rz);
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) rx = minX;
            else if (m === dR) rx = maxX;
            else if (m === dT) rz = minZ;
            else rz = maxZ;
          }
        }
      }
    }

    // Clamp inside world boundary
    const maxR = this.colliders.worldRadius - 1.6;
    const lenSq = rx * rx + rz * rz;
    if (lenSq > maxR * maxR) {
      const len = Math.sqrt(lenSq);
      rx = (rx / len) * maxR;
      rz = (rz / len) * maxR;
    }

    out.x = rx;
    out.z = rz;
  }

  private buildFromBlueprint(bp: MapNpcBlueprint): void {
    let seed = this.levelId * 31 + 7;
    let lodCounter = 0;

    // 1. Walking villagers
    for (const w of bp.walkers) {
      const clearWaypoints = w.waypoints.map((pt) =>
        this.findClearSpot(pt.x, pt.z, 0.55),
      );
      const start = clearWaypoints[0];
      const next = clearWaypoints[1] ?? start;
      const rig = createVillagerNpc(this.pool, {
        archetype: w.archetype,
        seed: seed++,
        withWalkingStick: w.prop === 'stick',
        withMatka: w.prop === 'matka',
        withBasket: w.prop === 'basket',
        withJhola: w.prop === 'jhola',
      });
      const rotY = Math.atan2(next.x - start.x, next.z - start.z);
      rig.root.position.set(start.x, 0, start.z);
      rig.root.rotation.y = rotY;
      this.group.add(rig.root);

      const slapState = this.registerSlappableHuman(
        `npc_walk_${this.levelId}_${lodCounter}`,
        getHumanNpcLabel(w.archetype),
        rig,
        w.minQuality,
        false,
        rotY,
      );

      this.walkers.push({
        kind: 'walker',
        rig,
        slapState,
        waypoints: clearWaypoints,
        wpIndex: 1 % clearWaypoints.length,
        x: start.x,
        z: start.z,
        rotY,
        baseSpeed: w.speed,
        currentSpeed: w.speed,
        pauseTimer: 0,
        pauseCooldown: 4.5 + ((seed * 3) % 7),
        funnyActivity: null,
        funnyDuration: 0,
        lastFunnyActivity: null,
        funnySeed: seed * 13 + lodCounter * 7 + this.levelId * 29,
        funnySoundPlayed: false,
        radius: 0.45,
        minQuality: w.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      });
    }

    // 2. Cycling children
    for (const c of bp.cyclists) {
      const clearWaypoints = c.waypoints.map((pt) =>
        this.findClearSpot(pt.x, pt.z, 0.72),
      );
      const start = clearWaypoints[0];
      const next = clearWaypoints[1] ?? start;
      const rig = createVillagerNpc(this.pool, {
        archetype: c.archetype,
        seed: seed++,
        withBike: true,
      });
      const rotY = Math.atan2(next.x - start.x, next.z - start.z);
      rig.root.position.set(start.x, 0, start.z);
      rig.root.rotation.y = rotY;
      this.group.add(rig.root);

      const slapState = this.registerSlappableHuman(
        `npc_cycle_${this.levelId}_${lodCounter}`,
        getHumanNpcLabel(c.archetype, 'cyclist'),
        rig,
        c.minQuality,
        false,
        rotY,
      );

      this.walkers.push({
        kind: 'cyclist',
        rig,
        slapState,
        waypoints: clearWaypoints,
        wpIndex: 1 % clearWaypoints.length,
        x: start.x,
        z: start.z,
        rotY,
        baseSpeed: c.speed,
        currentSpeed: c.speed,
        pauseTimer: 0,
        pauseCooldown: 999,
        funnyActivity: null,
        funnyDuration: 0,
        lastFunnyActivity: null,
        funnySeed: seed * 11,
        funnySoundPlayed: false,
        radius: 0.65,
        minQuality: c.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      });
    }

    // 3. Villagers sitting on charpais outside houses
    for (const ch of bp.charpaiSitters) {
      let cx = ch.x;
      let cz = ch.z;
      if (ch.spawnCharpaiMesh) {
        const spot = this.findClearSpot(cx, cz, 1.05);
        cx = spot.x;
        cz = spot.z;
        const charpaiMesh = createAmbientCharpaiMesh(this.pool);
        charpaiMesh.position.set(cx, 0, cz);
        charpaiMesh.rotation.y = ch.rotY;
        this.group.add(charpaiMesh);
        this.extraProps.push({ obj: charpaiMesh, minQuality: ch.minQuality });
        this.ambientPropColliders.push({
          x: cx,
          z: cz,
          halfW: 0.52,
          halfD: 0.94,
          rotY: ch.rotY,
          topY: 0.54,
          minQuality: ch.minQuality,
        });
      }

      // Compute charpai local axes: length along local Z, facing outward along local +X
      const cosR = Math.cos(ch.rotY);
      const sinR = Math.sin(ch.rotY);
      const seatFaceRot = ch.rotY + Math.PI / 2;

      for (const occ of ch.occupants) {
        // Sit cleanly near the outer long edge (+0.28 along local X, sideOffset along local Z)
        const localX = 0.28;
        const localZ = occ.sideOffset;
        const wx = cx + localX * cosR + localZ * sinR;
        const wz = cz - localX * sinR + localZ * cosR;

        const rig = createVillagerNpc(this.pool, {
          archetype: occ.archetype,
          seed: seed++,
        });
        rig.root.position.set(wx, 0, wz);
        rig.root.rotation.y = seatFaceRot;
        rig.shadowPlane.visible = false; // Seated on charpai weave
        rig.updatePose('sit_charpai', 0.016, 0);
        this.group.add(rig.root);

        const slapState = this.registerSlappableHuman(
          `npc_sit_${this.levelId}_${lodCounter}`,
          getHumanNpcLabel(occ.archetype),
          rig,
          ch.minQuality,
          true,
          seatFaceRot,
        );

        this.stationary.push({
          rig,
          slapState,
          mode: 'sit_charpai',
          x: wx,
          z: wz,
          rotY: seatFaceRot,
          funnyActivity: null,
          funnyTimer: 0,
          funnyDuration: 0,
          funnyCooldown: 6 + ((seed * 5) % 10),
          lastFunnyActivity: null,
          funnySeed: seed * 17 + lodCounter * 11,
          canDoFunny: false, // Charpai sitters stay seated comfortably
          minQuality: ch.minQuality,
          lodOffset: lodCounter++,
          accumDt: 0,
        });
      }

      // Expose unoccupied spots on spawned ambient charpais so players can sit on charpais in every map!
      if (ch.spawnCharpaiMesh) {
        const candidateOffsets = [-0.45, 0.45];
        let addedOnFront = 0;
        for (let oi = 0; oi < candidateOffsets.length; oi++) {
          const offsetZ = candidateOffsets[oi];
          const occupied = ch.occupants.some(
            (occ) => Math.abs(occ.sideOffset - offsetZ) < 0.42,
          );
          if (occupied) continue;
          const localX = 0.32;
          const sx = cx + localX * cosR + offsetZ * sinR;
          const sz = cz - localX * sinR + offsetZ * cosR;
          this.ambientSeats.push({
            minQuality: ch.minQuality,
            seat: {
              id: `npc_charpai_${this.levelId}_${lodCounter}_${oi}`,
              x: sx,
              z: sz,
              seatY: 0.49,
              rotY: seatFaceRot,
              label: 'Charpai',
              kind: 'charpai',
            },
          });
          addedOnFront++;
        }
        // If both front spots are taken by villagers, offer the opposite long edge of the charpai
        if (addedOnFront === 0) {
          const localX = -0.32;
          const sx = cx + localX * cosR;
          const sz = cz - localX * sinR;
          this.ambientSeats.push({
            minQuality: ch.minQuality,
            seat: {
              id: `npc_charpai_back_${this.levelId}_${lodCounter}`,
              x: sx,
              z: sz,
              seatY: 0.49,
              rotY: ch.rotY - Math.PI / 2,
              label: 'Charpai',
              kind: 'charpai',
            },
          });
        }
      }
    }

    // 4. Market sellers & buyers
    for (const mp of bp.marketPairs) {
      const sPos = this.findClearSpot(mp.sellerX, mp.sellerZ, 0.42);
      const bPos = this.findClearSpot(mp.buyerX, mp.buyerZ, 0.42);

      const sellerFace = Math.atan2(bPos.x - sPos.x, bPos.z - sPos.z);
      const buyerFace = Math.atan2(sPos.x - bPos.x, sPos.z - bPos.z);

      if (mp.spawnDisplay) {
        const display = createAmbientVendorDisplay(this.pool);
        const dispX = (sPos.x + bPos.x) * 0.5;
        const dispZ = (sPos.z + bPos.z) * 0.5;
        display.position.set(dispX, 0, dispZ);
        display.rotation.y = sellerFace;
        this.group.add(display);
        this.extraProps.push({ obj: display, minQuality: mp.minQuality });
        this.ambientPropColliders.push({
          x: dispX,
          z: dispZ,
          halfW: 0.76,
          halfD: 0.52,
          rotY: sellerFace,
          topY: 0.52,
          minQuality: mp.minQuality,
        });
      }

      const sellerRig = createVillagerNpc(this.pool, {
        archetype: 'vendor',
        seed: seed++,
      });
      sellerRig.root.position.set(sPos.x, 0, sPos.z);
      sellerRig.root.rotation.y = sellerFace;
      sellerRig.updatePose('sell', 0.016, 0);
      this.group.add(sellerRig.root);
      const sellerSlap = this.registerSlappableHuman(
        `npc_sell_${this.levelId}_${lodCounter}`,
        getHumanNpcLabel('vendor', 'seller'),
        sellerRig,
        mp.minQuality,
        false,
        sellerFace,
      );
      this.stationary.push({
        rig: sellerRig,
        slapState: sellerSlap,
        mode: 'sell',
        x: sPos.x,
        z: sPos.z,
        rotY: sellerFace,
        funnyActivity: null,
        funnyTimer: 0,
        funnyDuration: 0,
        funnyCooldown: 7 + ((seed * 3) % 9),
        lastFunnyActivity: null,
        funnySeed: seed * 19 + lodCounter * 5,
        canDoFunny: true,
        minQuality: mp.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      });

      const buyerRig = createVillagerNpc(this.pool, {
        archetype: mp.buyerArchetype,
        seed: seed++,
        withBasket: mp.buyerArchetype === 'woman',
        withJhola: mp.buyerArchetype !== 'woman',
      });
      buyerRig.root.position.set(bPos.x, 0, bPos.z);
      buyerRig.root.rotation.y = buyerFace;
      buyerRig.updatePose('buy', 0.016, 0);
      this.group.add(buyerRig.root);
      const buyerSlap = this.registerSlappableHuman(
        `npc_buy_${this.levelId}_${lodCounter}`,
        getHumanNpcLabel(mp.buyerArchetype),
        buyerRig,
        mp.minQuality,
        false,
        buyerFace,
      );
      this.stationary.push({
        rig: buyerRig,
        slapState: buyerSlap,
        mode: 'buy',
        x: bPos.x,
        z: bPos.z,
        rotY: buyerFace,
        funnyActivity: null,
        funnyTimer: 0,
        funnyDuration: 0,
        funnyCooldown: 5.5 + ((seed * 7) % 10),
        lastFunnyActivity: null,
        funnySeed: seed * 23 + lodCounter * 3,
        canDoFunny: true,
        minQuality: mp.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      });
    }

    // 5. Chatting pairs (children & villagers)
    for (const cg of bp.chatGroups) {
      const center = this.findClearSpot(cg.x, cg.z, 0.9);
      const offsets = [-0.62, 0.62];
      for (let i = 0; i < 2; i++) {
        const px = center.x + offsets[i];
        const pz = center.z;
        const rotY = i === 0 ? Math.PI / 2 : -Math.PI / 2;
        const rig = createVillagerNpc(this.pool, {
          archetype: cg.archetypes[i],
          seed: seed++,
        });
        rig.root.position.set(px, 0, pz);
        rig.root.rotation.y = rotY;
        rig.updatePose('talk', 0.016, 0);
        this.group.add(rig.root);

        const slapState = this.registerSlappableHuman(
          `npc_chat_${this.levelId}_${lodCounter}`,
          getHumanNpcLabel(cg.archetypes[i]),
          rig,
          cg.minQuality,
          false,
          rotY,
        );

        this.stationary.push({
          rig,
          slapState,
          mode: 'talk',
          x: px,
          z: pz,
          rotY,
          funnyActivity: null,
          funnyTimer: 0,
          funnyDuration: 0,
          funnyCooldown: 4.5 + ((seed * 5) % 8),
          lastFunnyActivity: null,
          funnySeed: seed * 29 + lodCounter * 7,
          canDoFunny: true,
          minQuality: cg.minQuality,
          lodOffset: lodCounter++,
          accumDt: 0,
        });
      }
    }

    // 5b. Village school classroom sessions (Teacher at blackboard + Seated students at wooden benches)
    if (bp.classroomSessions) {
      for (const session of bp.classroomSessions) {
        if (session.teacher) {
          const t = session.teacher;
          const teacherRig = createVillagerNpc(this.pool, {
            archetype: t.archetype,
            seed: seed++,
            withSpectacles: true,
            withChalkStick: true,
          });
          teacherRig.root.position.set(t.x, 0, t.z);
          teacherRig.root.rotation.y = t.rotY;
          teacherRig.updatePose('teach', 0.016, 0);
          this.group.add(teacherRig.root);

          const slapState = this.registerSlappableHuman(
            `npc_teacher_${this.levelId}_${lodCounter}`,
            getHumanNpcLabel(t.archetype, 'teacher'),
            teacherRig,
            t.minQuality,
            false,
            t.rotY,
          );

          this.stationary.push({
            rig: teacherRig,
            slapState,
            mode: 'teach',
            x: t.x,
            z: t.z,
            rotY: t.rotY,
            funnyActivity: null,
            funnyTimer: 0,
            funnyDuration: 0,
            funnyCooldown: 999,
            lastFunnyActivity: null,
            funnySeed: seed,
            canDoFunny: false,
            minQuality: t.minQuality,
            lodOffset: lodCounter++,
            accumDt: 0,
          });
        }

        for (const st of session.students) {
          const stRig = createVillagerNpc(this.pool, {
            archetype: st.archetype,
            seed: seed++,
          });
          stRig.root.position.set(st.x, 0, st.z);
          stRig.root.rotation.y = st.rotY;
          stRig.updatePose('sit_bench', 0.016, 0);
          this.group.add(stRig.root);

          const slapState = this.registerSlappableHuman(
            `npc_student_${this.levelId}_${lodCounter}`,
            getHumanNpcLabel(st.archetype, 'student'),
            stRig,
            st.minQuality,
            true,
            st.rotY,
          );

          this.stationary.push({
            rig: stRig,
            slapState,
            mode: 'sit_bench',
            x: st.x,
            z: st.z,
            rotY: st.rotY,
            funnyActivity: null,
            funnyTimer: 0,
            funnyDuration: 0,
            funnyCooldown: 999,
            lastFunnyActivity: null,
            funnySeed: seed,
            canDoFunny: false,
            minQuality: st.minQuality,
            lodOffset: lodCounter++,
            accumDt: 0,
          });
        }
      }
    }

    // 6. Children playing gully cricket!
    if (bp.cricket) {
      const cr = bp.cricket;
      const center = this.findClearSpot(cr.x, cr.z, 1.8);
      const pitchLen = cr.pitchLen ?? 6.0;
      const dirX = Math.sin(cr.rotY);
      const dirZ = Math.cos(cr.rotY);
      const perpX = dirZ;
      const perpZ = -dirX;

      const cGroup = new THREE.Group();
      this.group.add(cGroup);

      const { stumps, ball } = createCricketSetProps(this.pool);
      const halfP = pitchLen * 0.5;
      stumps.position.set(
        center.x - dirX * (halfP + 0.55),
        0,
        center.z - dirZ * (halfP + 0.55),
      );
      stumps.rotation.y = cr.rotY;
      cGroup.add(stumps, ball);

      const batter = createVillagerNpc(this.pool, {
        archetype: 'child_boy',
        seed: seed++,
        withCricketBat: true,
      });
      batter.root.position.set(center.x - dirX * halfP, 0, center.z - dirZ * halfP);
      batter.root.rotation.y = cr.rotY;
      cGroup.add(batter.root);

      const bowler = createVillagerNpc(this.pool, {
        archetype: 'child_boy',
        seed: seed++,
      });
      bowler.root.position.set(center.x + dirX * halfP, 0, center.z + dirZ * halfP);
      bowler.root.rotation.y = cr.rotY + Math.PI;
      cGroup.add(bowler.root);

      const fielder = createVillagerNpc(this.pool, {
        archetype: 'child_girl',
        seed: seed++,
      });
      fielder.root.position.set(
        center.x + perpX * 2.5 - dirX * 0.4,
        0,
        center.z + perpZ * 2.5 - dirZ * 0.4,
      );
      const fielderRot = Math.atan2(
        batter.root.position.x - fielder.root.position.x,
        batter.root.position.z - fielder.root.position.z,
      );
      fielder.root.rotation.y = fielderRot;
      cGroup.add(fielder.root);

      const batterSlap = this.registerSlappableHuman(
        `npc_cr_bat_${this.levelId}`,
        getHumanNpcLabel('child_boy', 'cricket'),
        batter,
        cr.minQuality,
        false,
        cr.rotY,
      );
      const bowlerSlap = this.registerSlappableHuman(
        `npc_cr_bowl_${this.levelId}`,
        getHumanNpcLabel('child_boy', 'cricket'),
        bowler,
        cr.minQuality,
        false,
        cr.rotY + Math.PI,
      );
      const fielderSlap = this.registerSlappableHuman(
        `npc_cr_fld_${this.levelId}`,
        getHumanNpcLabel('child_girl', 'cricket'),
        fielder,
        cr.minQuality,
        false,
        fielderRot,
      );

      this.cricket = {
        group: cGroup,
        batter,
        bowler,
        fielder,
        batterSlap,
        bowlerSlap,
        fielderSlap,
        ball,
        centerX: center.x,
        centerZ: center.z,
        dirX,
        dirZ,
        pitchLen,
        phase: 0,
        minQuality: cr.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      };
    }

    // 6b. Live International Stadium Cricket Match (Level 17: 2 Batsmen, Fast Bowler, Wicketkeeper, 2 Umpires & 5 Chasing Fielders!)
    if (bp.stadiumCricketMatch) {
      const mGroup = new THREE.Group();
      this.group.add(mGroup);

      const ball = createMatchCricketBall(this.pool);
      ball.position.set(0.65, 1.0, -16.0);
      mGroup.add(ball);

      // Team Blue Striker Batsman at South popping crease facing North bowler
      const striker = createVillagerNpc(this.pool, {
        archetype: 'cricketer_blue',
        seed: seed++,
        withCricketBat: true,
        withCricketHelmet: true,
        withCricketPads: true,
      });
      striker.root.position.set(0.0, 0, 8.0);
      striker.root.rotation.y = Math.PI;
      mGroup.add(striker.root);

      // Team Blue Non-Striker Batsman at North popping crease facing South
      const nonStriker = createVillagerNpc(this.pool, {
        archetype: 'cricketer_blue',
        seed: seed++,
        withCricketBat: true,
        withCricketHelmet: true,
        withCricketPads: true,
      });
      nonStriker.root.position.set(-1.35, 0, -7.8);
      nonStriker.root.rotation.y = 0;
      mGroup.add(nonStriker.root);

      // Team Gold Fast Bowler at North run-up mark facing South
      const bowler = createVillagerNpc(this.pool, {
        archetype: 'cricketer_gold',
        seed: seed++,
        withCricketCap: true,
      });
      bowler.root.position.set(0.65, 0, -16.8);
      bowler.root.rotation.y = 0;
      mGroup.add(bowler.root);

      // Team Gold Wicketkeeper crouched behind South stumps facing North
      const keeper = createVillagerNpc(this.pool, {
        archetype: 'cricketer_gold',
        seed: seed++,
        withCricketHelmet: true,
        withCricketPads: true,
        withKeeperGloves: true,
      });
      keeper.root.position.set(0.0, 0, 12.2);
      keeper.root.rotation.y = Math.PI;
      mGroup.add(keeper.root);

      // Main Umpire behind North stumps (signals FOUR & SIX!)
      const mainUmpire = createVillagerNpc(this.pool, {
        archetype: 'umpire',
        seed: seed++,
        withUmpireHat: true,
      });
      mainUmpire.root.position.set(0.0, 0, -11.4);
      mainUmpire.root.rotation.y = 0;
      mGroup.add(mainUmpire.root);

      // Square-Leg Umpire watching striker's crease
      const squareUmpire = createVillagerNpc(this.pool, {
        archetype: 'umpire',
        seed: seed++,
        withUmpireHat: true,
      });
      squareUmpire.root.position.set(-11.8, 0, 8.2);
      squareUmpire.root.rotation.y = Math.PI / 2;
      mGroup.add(squareUmpire.root);

      const strikerSlap = this.registerSlappableHuman(
        `npc_stad_striker_${this.levelId}`,
        getHumanNpcLabel('cricketer_blue', 'stadium_batter'),
        striker,
        'low',
        false,
        Math.PI,
      );
      const nonStrikerSlap = this.registerSlappableHuman(
        `npc_stad_nonstriker_${this.levelId}`,
        getHumanNpcLabel('cricketer_blue', 'stadium_batter'),
        nonStriker,
        'low',
        false,
        0,
      );
      const bowlerSlap = this.registerSlappableHuman(
        `npc_stad_bowler_${this.levelId}`,
        getHumanNpcLabel('cricketer_gold', 'stadium_bowler'),
        bowler,
        'low',
        false,
        0,
      );
      const keeperSlap = this.registerSlappableHuman(
        `npc_stad_keeper_${this.levelId}`,
        getHumanNpcLabel('cricketer_gold', 'stadium_keeper'),
        keeper,
        'low',
        false,
        Math.PI,
      );
      const mainUmpireSlap = this.registerSlappableHuman(
        `npc_stad_umpire1_${this.levelId}`,
        getHumanNpcLabel('umpire', 'stadium_umpire'),
        mainUmpire,
        'low',
        false,
        0,
      );
      const squareUmpireSlap = this.registerSlappableHuman(
        `npc_stad_umpire2_${this.levelId}`,
        getHumanNpcLabel('umpire', 'stadium_umpire'),
        squareUmpire,
        'medium',
        false,
        Math.PI / 2,
      );

      // 5 Active Outfield & Ring Fielders (Cover, Long-On, Mid-Wicket, Mid-Off, Fine Leg)
      const fielderSpecs: Array<{ x: number; z: number; minQuality: QualityTier }> = [
        { x: -14.5, z: 1.5, minQuality: 'low' },    // [0] Cover
        { x: 11.5, z: -15.5, minQuality: 'low' },   // [1] Long-On
        { x: 15.0, z: 2.5, minQuality: 'low' },     // [2] Mid-Wicket
        { x: -10.5, z: -16.5, minQuality: 'low' },  // [3] Mid-Off
        { x: 9.5, z: 17.2, minQuality: 'medium' },  // [4] Fine Leg
      ];
      const fielders: StadiumFielderNpc[] = [];
      for (let fi = 0; fi < fielderSpecs.length; fi++) {
        const fs = fielderSpecs[fi];
        const rig = createVillagerNpc(this.pool, {
          archetype: 'cricketer_gold',
          seed: seed++,
          withCricketCap: true,
        });
        const faceRot = Math.atan2(0.0 - fs.x, 8.0 - fs.z);
        rig.root.position.set(fs.x, 0, fs.z);
        rig.root.rotation.y = faceRot;
        mGroup.add(rig.root);
        const slap = this.registerSlappableHuman(
          `npc_stad_fld_${this.levelId}_${fi}`,
          getHumanNpcLabel('cricketer_gold', 'stadium_fielder'),
          rig,
          fs.minQuality,
          false,
          faceRot,
        );
        fielders.push({
          rig,
          slap,
          homeX: fs.x,
          homeZ: fs.z,
          baseRotY: faceRot,
          minQuality: fs.minQuality,
        });
      }

      this.stadiumMatch = {
        group: mGroup,
        striker,
        strikerSlap,
        nonStriker,
        nonStrikerSlap,
        bowler,
        bowlerSlap,
        keeper,
        keeperSlap,
        mainUmpire,
        mainUmpireSlap,
        squareUmpire,
        squareUmpireSlap,
        fielders,
        ball,
        deliveryIndex: 0,
        phase: 0,
        lodOffset: lodCounter++,
        accumDt: 0,
      };
    }

    // 7. Village Animals: Cows, Buffaloes, Goats, Indie Dogs, Cats & Chickens
    for (const an of bp.animals) {
      const anSeed = seed++;
      const anRadius =
        an.species === 'cow' || an.species === 'buffalo'
          ? 0.78
          : an.species === 'chicken'
            ? 0.24
            : an.species === 'cat'
              ? 0.3
              : 0.42;
      const home = this.findClearSpot(an.x, an.z, anRadius);
      const rig = createVillageAnimal(this.pool, an.species, anSeed);
      const initRot = ((anSeed * 1.17) % (Math.PI * 2)) - Math.PI;
      rig.root.position.set(home.x, 0, home.z);
      rig.root.rotation.y = initRot;

      const baseSpeed =
        an.species === 'dog'
          ? 2.1
          : an.species === 'cat'
            ? 1.45
            : an.species === 'goat'
              ? 1.35
              : an.species === 'chicken'
                ? 1.15
                : an.species === 'cow'
                  ? 0.85
                  : 0.72;

      // Build gentle natural roam loop around home spot, biasing grazers toward nearby grass/farms!
      const roamPoints: Waypoint2D[] = [];
      let nearestGraze: { x: number; z: number; rx: number; rz: number } | null = null;
      if (
        an.species === 'cow' ||
        an.species === 'buffalo' ||
        an.species === 'goat' ||
        an.species === 'chicken'
      ) {
        let bestDistSq = (an.roamRadius + 10) * (an.roamRadius + 10);
        for (let g = 0; g < this.grazeZones.length; g++) {
          const gz = this.grazeZones[g];
          const dSq = (gz.x - home.x) ** 2 + (gz.z - home.z) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            nearestGraze = gz;
          }
        }
      }

      const count = 4;
      for (let i = 0; i < count; i++) {
        if (i === 1 && nearestGraze) {
          // Pull one graze waypoint naturally toward the nearest grass/farm patch edge
          const gx = nearestGraze.x + ((anSeed % 3) - 1) * Math.min(2.2, nearestGraze.rx * 0.45);
          const gz = nearestGraze.z + (((anSeed >> 1) % 3) - 1) * Math.min(2.2, nearestGraze.rz * 0.45);
          const dx = gx - home.x;
          const dz = gz - home.z;
          const d = Math.hypot(dx, dz) || 1;
          const maxPull = Math.min(d, an.roamRadius * 1.15);
          roamPoints.push(
            this.findClearSpot(
              home.x + (dx / d) * maxPull,
              home.z + (dz / d) * maxPull,
              anRadius,
            ),
          );
          continue;
        }
        const ang = (i / count) * Math.PI * 2 + (anSeed % 5) * 0.4;
        const r = an.roamRadius * (0.55 + ((i + anSeed) % 3) * 0.18);
        roamPoints.push(
          this.findClearSpot(
            home.x + Math.cos(ang) * r,
            home.z + Math.sin(ang) * r,
            anRadius,
          ),
        );
      }

      const defaultInit: AnimalAnimMode =
        an.species === 'chicken'
          ? anSeed % 2 === 0
            ? 'peck'
            : 'walk'
          : an.species === 'cat'
            ? anSeed % 2 === 0
              ? 'groom'
              : 'walk'
            : an.species === 'dog'
              ? anSeed % 2 === 0
                ? 'sniff'
                : 'walk'
              : anSeed % 2 === 0
                ? 'walk'
                : 'graze';
      const initState = an.initialState ?? defaultInit;
      rig.updatePose(initState, 0.016, 0);
      this.group.add(rig.root);

      this.animals.push({
        rig,
        species: an.species,
        seed: anSeed,
        homeX: home.x,
        homeZ: home.z,
        roamRadius: an.roamRadius,
        waypoints: roamPoints,
        wpIndex: 0,
        x: home.x,
        z: home.z,
        rotY: initRot,
        baseSpeed,
        currentSpeed: 0,
        state: initState,
        stateTimer: 3.5 + (anSeed % 6),
        soundCooldown: 4.5 + (anSeed % 11) * 1.4,
        stuckTimer: 0,
        radius: anRadius,
        minQuality: an.minQuality,
        lodOffset: lodCounter++,
        accumDt: 0,
      });
    }
  }

  public setGraphicsQuality(quality: QualityTier): void {
    this.quality = quality;
    const rank = QUALITY_RANK[quality];
    const allowShadows = quality === 'high';

    const applyShadow = (obj: THREE.Object3D, cast: boolean) => {
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh && child.geometry !== this.pool.shadowGeo) {
          child.castShadow = cast;
        }
      });
    };

    for (const w of this.walkers) {
      const enabled = QUALITY_RANK[w.minQuality] <= rank;
      w.rig.root.visible = enabled;
      applyShadow(w.rig.root, allowShadows && enabled);
    }
    for (const s of this.stationary) {
      const enabled = QUALITY_RANK[s.minQuality] <= rank;
      s.rig.root.visible = enabled;
      applyShadow(s.rig.root, allowShadows && enabled);
    }
    for (const p of this.extraProps) {
      p.obj.visible = QUALITY_RANK[p.minQuality] <= rank;
    }
    if (this.cricket) {
      const enabled = QUALITY_RANK[this.cricket.minQuality] <= rank;
      this.cricket.group.visible = enabled;
      applyShadow(this.cricket.group, allowShadows && enabled);
    }
    if (this.stadiumMatch) {
      this.stadiumMatch.group.visible = true;
      this.stadiumMatch.squareUmpire.root.visible = QUALITY_RANK['medium'] <= rank;
      applyShadow(this.stadiumMatch.group, allowShadows);
      for (const f of this.stadiumMatch.fielders) {
        const enabled = QUALITY_RANK[f.minQuality] <= rank;
        f.rig.root.visible = enabled;
      }
    }
    for (const a of this.animals) {
      const enabled = QUALITY_RANK[a.minQuality] <= rank;
      a.rig.root.visible = enabled;
      applyShadow(a.rig.root, allowShadows && enabled);
    }
  }

  private pickNextFunnyActivity(
    seed: number,
    step: number,
    last: FunnyNpcActivity | null,
    allowSlip: boolean,
  ): FunnyNpcActivity {
    // Every single level (1-30) showcases its own signature funny gesture alongside classic comedy moves!
    const levelSig = getLevelSignatureGesture(this.levelId);
    const sigActivity = emoteToNpcFunnyActivity(levelSig.emote);
    const basePool: FunnyNpcActivity[] =
      this.levelId === 20 || this.levelId === 21
        ? ['dance', 'nagin', 'laugh', 'selfie', 'tease', 'wave']
        : this.levelId >= 26
          ? ['selfie', 'tease', 'robot', 'wave', 'laugh', 'dance']
          : this.levelId === 16 || this.levelId === 18 || this.levelId === 23 || this.levelId === 24
            ? ['selfie', 'chicken', 'wave', 'laugh', 'dance', 'tease']
            : this.levelId === 25
              ? ['dance', 'nagin', 'selfie', 'laugh', 'chicken', 'wave']
              : ['laugh', 'chicken', 'nagin', 'wave', 'selfie', 'dance', 'tease', 'robot'];
    if (allowSlip || sigActivity !== 'slip') {
      // Double-weight the level's signature funny gesture so each map feels uniquely comedic!
      basePool.push(sigActivity, sigActivity);
    }
    if (allowSlip) {
      basePool.push('slip');
    }
    const idx = detAnimalRoll(seed, step, basePool.length);
    let chosen = basePool[idx];
    if (chosen === last) {
      chosen = basePool[(idx + 1) % basePool.length];
    }
    if (!allowSlip && chosen === 'slip') {
      chosen = 'tease';
    }
    return chosen;
  }

  private showFunnyReactionBubble(
    entry: SlappableHumanEntry,
    activity: FunnyNpcActivity,
  ): void {
    // Keep Android UI clean: only pop occasional comic speech bubbles on medium/high or nearby
    if (this.quality === 'low') return;
    const levelSig = getLevelSignatureGesture(this.levelId);
    const sigActivity = emoteToNpcFunnyActivity(levelSig.emote);
    // Strip leading emoji characters so the 2D canvas bubble renders crisp bold text on every device
    const sigText = levelSig.bubbleText.replace(/^[^\p{L}\p{N}]+/u, '').trim() || levelSig.label;
    const text =
      activity === sigActivity
        ? sigText
        : activity === 'laugh'
          ? 'Hahaha!'
          : activity === 'selfie'
            ? 'Cheese!'
            : activity === 'slip'
              ? 'Whoa!'
              : activity === 'dance'
                ? 'Balle!'
                : activity === 'chicken'
                  ? 'Bawk bawk!'
                  : activity === 'nagin'
                    ? 'Been bajao!'
                    : activity === 'robot'
                      ? 'Beep boop!'
                      : activity === 'tease'
                        ? 'Catch me!'
                        : activity === 'wave'
                          ? 'Namaste!'
                          : 'Arre Wah!';
    if (entry.bubbleSprite) {
      entry.rig.root.remove(entry.bubbleSprite);
      const oldMat = entry.bubbleSprite.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
    }
    const sprite = createNpcReactionBubbleSprite(text);
    sprite.position.set(0, 2.02, 0);
    entry.rig.root.add(sprite);
    entry.bubbleSprite = sprite;
    entry.bubbleTimer = 1.6;
  }

  /**
   * Advances all ambient villagers, children, cricket play, and animals.
   * Zero per-frame heap allocations; distance-based LOD keeps Android smooth.
   * When `playerIsHiding` is true, NPCs & animals strictly ignore `playerPos`
   * so hidden players are NEVER revealed to seekers!
   */
  public update(
    dt: number,
    cameraPos: THREE.Vector3,
    playerPos?: THREE.Vector3 | null,
    onAnimalSound?: AnimalSoundCallback,
    onFunnySound?: NpcFunnySoundCallback,
    playerIsHiding = false,
  ): void {
    const safeDt = Math.min(dt, 0.05);
    this.frameCounter++;
    this.simTime += safeDt;
    const rank = QUALITY_RANK[this.quality];
    const camX = cameraPos.x;
    const camZ = cameraPos.z;
    const nearSq = this.quality === 'low' ? 18 * 18 : 26 * 26;
    const midSq = this.quality === 'low' ? 38 * 38 : 48 * 48;
    const cullSq = this.quality === 'low' ? 48 * 48 : 64 * 64;

    // Strict hide-and-seek fairness: never react to or look at crouching/hiding players!
    const hasPlayer = Boolean(playerPos) && !playerIsHiding;
    const px = hasPlayer && playerPos ? playerPos.x : 9999;
    const pz = hasPlayer && playerPos ? playerPos.z : 9999;
    const funnyStepBucket = Math.floor(this.simTime * 0.4);

    // 1. Update walking villagers & cycling children
    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i];
      if (QUALITY_RANK[w.minQuality] > rank) continue;

      const dCamSq = (w.x - camX) * (w.x - camX) + (w.z - camZ) * (w.z - camZ);
      const inRange = dCamSq < cullSq;
      w.rig.root.visible = inRange;
      if (!inRange) continue;

      // Distance-based LOD frame throttling (always 60Hz while actively reacting to a slap)
      const isSlapped = w.slapState.slapTimer > 0;
      const stride = isSlapped ? 1 : dCamSq < nearSq ? 1 : dCamSq < midSq ? 2 : 4;
      w.accumDt += safeDt;
      if ((this.frameCounter + w.lodOffset) % stride !== 0) continue;
      const stepDt = w.accumDt;
      w.accumDt = 0;

      if (isSlapped) {
        w.slapState.slapTimer = Math.max(0, w.slapState.slapTimer - stepDt);
        w.currentSpeed = THREE.MathUtils.damp(w.currentSpeed, 0, 12, stepDt);
        const progress = 1 - w.slapState.slapTimer / w.slapState.slapDuration;
        w.rig.updatePose('slapped', stepDt, 0, progress);
        continue;
      }

      // Independent, varied funny pauses (dancing, selfies, laughing, slipping harmlessly, waving, talking!)
      if (w.kind === 'walker') {
        if (w.pauseTimer > 0) {
          w.pauseTimer -= stepDt;
          w.currentSpeed = THREE.MathUtils.damp(w.currentSpeed, 0, 7, stepDt);
          const act = w.funnyActivity;
          if (act) {
            const elapsedAct = Math.max(0, w.funnyDuration - w.pauseTimer);
            const prog = w.funnyDuration > 0.05 ? Math.min(1, elapsedAct / w.funnyDuration) : 0;
            w.rig.updatePose(act, stepDt, 0, prog);
            if (
              !w.funnySoundPlayed &&
              onFunnySound &&
              dCamSq < 22 * 22 &&
              (act !== 'selfie' || prog >= 0.45)
            ) {
              w.funnySoundPlayed = true;
              onFunnySound(npcActivityToCueKind(act), Math.sqrt(dCamSq));
            }
          } else {
            w.rig.updatePose('idle', stepDt, w.currentSpeed);
          }
          if (w.pauseTimer <= 0) {
            w.funnyActivity = null;
          }
          continue;
        }
        w.pauseCooldown -= stepDt;
        if (w.pauseCooldown <= 0) {
          const nextAct = this.pickNextFunnyActivity(
            w.funnySeed,
            funnyStepBucket + i * 5,
            w.lastFunnyActivity,
            true,
          );
          const dur =
            nextAct === 'slip'
              ? 1.75
              : nextAct === 'dance'
                ? 3.2 + (detAnimalRoll(w.funnySeed, funnyStepBucket, 3) * 0.5)
                : 2.3 + (detAnimalRoll(w.funnySeed, funnyStepBucket + 1, 3) * 0.55);
          w.funnyActivity = nextAct;
          w.lastFunnyActivity = nextAct;
          w.funnyDuration = dur;
          w.pauseTimer = dur;
          w.funnySoundPlayed = false;
          w.pauseCooldown = 8.5 + detAnimalRoll(w.funnySeed, funnyStepBucket + 2, 10) * 1.1;
          if (dCamSq < 18 * 18 && detAnimalRoll(w.funnySeed, funnyStepBucket + 4, 3) === 0) {
            this.showFunnyReactionBubble(w.slapState, nextAct);
          }
          continue;
        }
      }

      const wp = w.waypoints[w.wpIndex];
      const toX = wp.x - w.x;
      const toZ = wp.z - w.z;
      const distSq = toX * toX + toZ * toZ;

      if (distSq < 1.35 * 1.35) {
        w.wpIndex = (w.wpIndex + 1) % w.waypoints.length;
      }

      const dist = Math.sqrt(distSq) || 1;
      let dirX = toX / dist;
      let dirZ = toZ / dist;

      // Polite soft yield away from player (NPC moves gently aside, never blocks player)
      if (hasPlayer) {
        const fromPx = w.x - px;
        const fromPz = w.z - pz;
        const pDistSq = fromPx * fromPx + fromPz * fromPz;
        if (pDistSq < 2.2 * 2.2 && pDistSq > 0.01) {
          const pDist = Math.sqrt(pDistSq);
          const push = (2.2 - pDist) / 2.2;
          dirX += (fromPx / pDist) * push * 0.95;
          dirZ += (fromPz / pDist) * push * 0.95;
        }
      }

      // Natural person-to-person personal space avoidance (prevents walking through other NPCs)
      for (let j = 0; j < this.walkers.length; j++) {
        if (j === i) continue;
        const other = this.walkers[j];
        if (!other.rig.root.visible) continue;
        const ox = w.x - other.x;
        const oz = w.z - other.z;
        const sep = w.radius + other.radius + 0.55;
        const oDistSq = ox * ox + oz * oz;
        if (oDistSq < sep * sep && oDistSq > 1e-4) {
          const oDist = Math.sqrt(oDistSq);
          const repel = (sep - oDist) / sep;
          dirX += (ox / oDist) * repel * 1.15;
          dirZ += (oz / oDist) * repel * 1.15;
        }
      }
      for (let j = 0; j < this.stationary.length; j++) {
        const st = this.stationary[j];
        if (!st.rig.root.visible) continue;
        const ox = w.x - st.x;
        const oz = w.z - st.z;
        const sep = w.radius + 0.95;
        const oDistSq = ox * ox + oz * oz;
        if (oDistSq < sep * sep && oDistSq > 1e-4) {
          const oDist = Math.sqrt(oDistSq);
          const repel = (sep - oDist) / sep;
          dirX += (ox / oDist) * repel * 1.25;
          dirZ += (oz / oDist) * repel * 1.25;
        }
      }

      // Normalize desired direction
      const dLen = Math.hypot(dirX, dirZ) || 1;
      dirX /= dLen;
      dirZ /= dLen;

      const targetRot = Math.atan2(dirX, dirZ);
      const steerDelta = normalizeAngle(targetRot - w.rotY);
      w.rotY = dampAngle(w.rotY, targetRot, w.kind === 'cyclist' ? 4.5 : 5.5, stepDt);

      // Slow slightly on sharp turns
      const turnFactor = Math.max(0.45, 1 - Math.abs(steerDelta) * 0.45);
      w.currentSpeed = THREE.MathUtils.damp(
        w.currentSpeed,
        w.baseSpeed * turnFactor,
        6,
        stepDt,
      );

      const nextX = w.x + Math.sin(w.rotY) * w.currentSpeed * stepDt;
      const nextZ = w.z + Math.cos(w.rotY) * w.currentSpeed * stepDt;
      this.resolveMovementObstacles(nextX, nextZ, w.radius, _avoidOut);

      // Hard personal-space enforcement against stationary NPCs & other walkers after wall resolution
      for (let j = 0; j < this.stationary.length; j++) {
        const st = this.stationary[j];
        if (!st.rig.root.visible) continue;
        const ox = _avoidOut.x - st.x;
        const oz = _avoidOut.z - st.z;
        const minD = w.radius + 0.45;
        const dSq = ox * ox + oz * oz;
        if (dSq < minD * minD && dSq > 1e-5) {
          const d = Math.sqrt(dSq);
          _avoidOut.x = st.x + (ox / d) * minD;
          _avoidOut.z = st.z + (oz / d) * minD;
        }
      }

      // If stuck against an obstacle, advance to next waypoint cleanly
      const movedSq =
        (_avoidOut.x - w.x) * (_avoidOut.x - w.x) +
        (_avoidOut.z - w.z) * (_avoidOut.z - w.z);
      if (movedSq < 0.0001 && w.currentSpeed > 0.4) {
        w.wpIndex = (w.wpIndex + 1) % w.waypoints.length;
      }

      w.x = _avoidOut.x;
      w.z = _avoidOut.z;
      w.rig.root.position.set(w.x, 0, w.z);
      w.rig.root.rotation.y = w.rotY;
      // Subtle lean into corners while cycling
      if (w.kind === 'cyclist') {
        w.rig.root.rotation.z = THREE.MathUtils.damp(
          w.rig.root.rotation.z,
          THREE.MathUtils.clamp(-steerDelta * 0.25, -0.18, 0.18),
          7,
          stepDt,
        );
      }

      w.rig.updatePose(
        w.kind === 'cyclist' ? 'cycle' : 'walk',
        stepDt,
        w.currentSpeed,
        0,
        THREE.MathUtils.clamp(steerDelta, -0.8, 0.8),
      );
    }

    // 2. Update stationary villagers (charpai sitters, market buyers/sellers, chatting kids)
    for (let i = 0; i < this.stationary.length; i++) {
      const s = this.stationary[i];
      if (QUALITY_RANK[s.minQuality] > rank) continue;

      const dCamSq = (s.x - camX) * (s.x - camX) + (s.z - camZ) * (s.z - camZ);
      const inRange = dCamSq < cullSq;
      s.rig.root.visible = inRange;
      if (!inRange) continue;

      const isSlapped = s.slapState.slapTimer > 0;
      const stride = isSlapped ? 1 : dCamSq < nearSq ? 1 : dCamSq < midSq ? 3 : 6;
      s.accumDt += safeDt;
      if ((this.frameCounter + s.lodOffset) % stride !== 0) continue;
      const stepDt = s.accumDt;
      s.accumDt = 0;

      if (isSlapped) {
        s.slapState.slapTimer = Math.max(0, s.slapState.slapTimer - stepDt);
        const progress = 1 - s.slapState.slapTimer / s.slapState.slapDuration;
        s.rig.updatePose(
          s.slapState.isSeated ? 'slapped_seated' : 'slapped',
          stepDt,
          0,
          progress,
        );
      } else {
        if (!s.slapState.isSeated) {
          s.rig.root.rotation.y = dampAngle(
            s.rig.root.rotation.y,
            s.rotY,
            6,
            stepDt,
          );
        }
        let activeMode: VillagerAnimMode = s.mode;
        let activeProg = 0;
        if (s.canDoFunny) {
          if (s.funnyTimer > 0 && s.funnyActivity) {
            s.funnyTimer -= stepDt;
            activeMode = s.funnyActivity;
            activeProg =
              s.funnyDuration > 0.05
                ? Math.min(1, Math.max(0, 1 - s.funnyTimer / s.funnyDuration))
                : 0;
            if (s.funnyTimer <= 0) {
              s.funnyActivity = null;
            }
          } else {
            s.funnyCooldown -= stepDt;
            if (s.funnyCooldown <= 0) {
              const nextAct = this.pickNextFunnyActivity(
                s.funnySeed,
                funnyStepBucket + i * 7,
                s.lastFunnyActivity,
                false,
              );
              const dur = 2.6 + detAnimalRoll(s.funnySeed, funnyStepBucket + 3, 4) * 0.55;
              s.funnyActivity = nextAct;
              s.lastFunnyActivity = nextAct;
              s.funnyDuration = dur;
              s.funnyTimer = dur;
              s.funnyCooldown = 9.0 + detAnimalRoll(s.funnySeed, funnyStepBucket + 5, 10) * 1.15;
              activeMode = nextAct;
              if (onFunnySound && dCamSq < 20 * 20) {
                onFunnySound(npcActivityToCueKind(nextAct), Math.sqrt(dCamSq));
              }
              if (dCamSq < 16 * 16 && detAnimalRoll(s.funnySeed, funnyStepBucket + 6, 4) === 0) {
                this.showFunnyReactionBubble(s.slapState, nextAct);
              }
            }
          }
        }
        s.rig.updatePose(activeMode, stepDt, 0, activeProg);
      }
    }

    // 3. Update gully cricket scene (bowler -> bouncing pitch delivery -> bat drive -> fielder return!)
    if (this.cricket && QUALITY_RANK[this.cricket.minQuality] <= rank) {
      const cr = this.cricket;
      const dCamSq =
        (cr.centerX - camX) * (cr.centerX - camX) +
        (cr.centerZ - camZ) * (cr.centerZ - camZ);
      const inRange = dCamSq < cullSq;
      cr.group.visible = inRange;
      if (inRange) {
        const stride = dCamSq < nearSq ? 1 : dCamSq < midSq ? 2 : 4;
        cr.accumDt += safeDt;
        if ((this.frameCounter + cr.lodOffset) % stride === 0) {
          const stepDt = cr.accumDt;
          cr.accumDt = 0;

          // 4.2-second full gully cricket delivery cycle
          cr.phase = (cr.phase + stepDt / 4.2) % 1;
          const p = cr.phase;

          const halfP = cr.pitchLen * 0.5;
          const batX = cr.centerX - cr.dirX * halfP;
          const batZ = cr.centerZ - cr.dirZ * halfP;
          const bowlX = cr.centerX + cr.dirX * halfP;
          const bowlZ = cr.centerZ + cr.dirZ * halfP;
          const fldX = cr.fielder.root.position.x;
          const fldZ = cr.fielder.root.position.z;

          // Bowler run-up position offset
          const runUpBack =
            p < 0.36 ? (1 - p / 0.36) * 1.45 : Math.min(1, (p - 0.85) / 0.15) * 1.45;
          cr.bowler.root.position.set(
            bowlX + cr.dirX * Math.max(0, runUpBack),
            0,
            bowlZ + cr.dirZ * Math.max(0, runUpBack),
          );

          // Ball trajectory across 4 phases
          if (p < 0.34) {
            // In bowler's hand during run-up
            cr.ball.position.set(
              cr.bowler.root.position.x + 0.18,
              0.92 + Math.sin(p * 18) * 0.12,
              cr.bowler.root.position.z,
            );
          } else if (p < 0.53) {
            // Bowled down the pitch with one crisp bounce at 70% length!
            const u = (p - 0.34) / 0.19;
            const bx = THREE.MathUtils.lerp(bowlX, batX, u);
            const bz = THREE.MathUtils.lerp(bowlZ, batZ, u);
            const bounceY =
              u < 0.72
                ? Math.max(0.08, (1 - (u / 0.72) * (u / 0.72)) * 1.18)
                : Math.sin(((u - 0.72) / 0.28) * Math.PI * 0.85) * 0.68 + 0.08;
            cr.ball.position.set(bx, bounceY, bz);
          } else if (p < 0.78) {
            // Hit sweetly off the bat in an arc toward the fielder!
            const u = (p - 0.53) / 0.25;
            const bx = THREE.MathUtils.lerp(batX, fldX, u);
            const bz = THREE.MathUtils.lerp(batZ, fldZ, u);
            const arcY = 0.45 + Math.sin(u * Math.PI) * 1.35;
            cr.ball.position.set(bx, arcY, bz);
          } else {
            // Fielder lobs ball cleanly back to bowler
            const u = (p - 0.78) / 0.22;
            const bx = THREE.MathUtils.lerp(fldX, bowlX, u);
            const bz = THREE.MathUtils.lerp(fldZ, bowlZ, u);
            const arcY = 0.85 + Math.sin(u * Math.PI) * 1.1;
            cr.ball.position.set(bx, arcY, bz);
          }

          const anyCricketSlapped =
            cr.batterSlap.slapTimer > 0 ||
            cr.bowlerSlap.slapTimer > 0 ||
            cr.fielderSlap.slapTimer > 0;
          const updateCricketer = (
            rig: VillagerRig,
            slap: SlappableHumanEntry,
            normalMode: VillagerAnimMode,
          ) => {
            if (slap.slapTimer > 0) {
              slap.slapTimer = Math.max(0, slap.slapTimer - stepDt);
              const prog = 1 - slap.slapTimer / slap.slapDuration;
              rig.updatePose('slapped', stepDt, 0, prog);
            } else {
              rig.root.rotation.y = dampAngle(
                rig.root.rotation.y,
                slap.baseRotY,
                6,
                stepDt,
              );
              rig.updatePose(normalMode, stepDt, 0, p);
            }
          };

          updateCricketer(cr.batter, cr.batterSlap, 'cricket_bat');
          updateCricketer(cr.bowler, cr.bowlerSlap, 'cricket_bowl');
          updateCricketer(cr.fielder, cr.fielderSlap, 'cricket_field');
          if (anyCricketSlapped) {
            cr.ball.visible = true;
          }
        }
      }
    }

    // 3b. Update Live International Stadium Cricket Match (Level 17: 4 rotating deliveries!)
    if (this.stadiumMatch) {
      const sm = this.stadiumMatch;
      const dCamSq = camX * camX + camZ * camZ;
      const inRange = dCamSq < cullSq * 1.45;
      sm.group.visible = inRange;
      if (inRange) {
        const stride = dCamSq < nearSq * 1.6 ? 1 : dCamSq < midSq * 1.5 ? 2 : 4;
        sm.accumDt += safeDt;
        if ((this.frameCounter + sm.lodOffset) % stride === 0) {
          const stepDt = sm.accumDt;
          sm.accumDt = 0;

          // 6.2-second delivery cycle rotating through Cover Drive (2 runs), Lofted SIX, Mid-Wicket FOUR, and Wicketkeeper Catch
          const nextPhase = sm.phase + stepDt / 6.2;
          if (nextPhase >= 1) {
            sm.deliveryIndex = (sm.deliveryIndex + 1) % 4;
          }
          sm.phase = nextPhase % 1;
          const p = sm.phase;
          const del = sm.deliveryIndex;

          // Helper to update any match NPC while preserving slap reactions
          const updateMatchNpc = (
            rig: VillagerRig,
            slap: SlappableHumanEntry,
            mode: VillagerAnimMode,
            targetYaw: number,
            moveSpeed: number,
            actionPhase: number,
          ) => {
            if (slap.slapTimer > 0) {
              slap.slapTimer = Math.max(0, slap.slapTimer - stepDt);
              const prog = 1 - slap.slapTimer / slap.slapDuration;
              rig.updatePose('slapped', stepDt, 0, prog);
            } else {
              rig.root.rotation.y = dampAngle(rig.root.rotation.y, targetYaw, 8, stepDt);
              rig.updatePose(mode, stepDt, moveSpeed, actionPhase);
            }
          };

          // ---- 1. FAST BOWLER RUN-UP, FOLLOW-THROUGH & WALK-BACK ----
          let bowlerZ = -16.8;
          let bowlerYaw = 0;
          let bowlerMode: VillagerAnimMode = 'cricket_bowl';
          let bowlerSpeed = 0;
          let bowlerPhase = 0.5;
          if (p < 0.28) {
            const u = p / 0.28;
            bowlerZ = THREE.MathUtils.lerp(-16.8, -8.8, u);
            bowlerMode = 'cricket_bowl';
            bowlerPhase = u * 0.36; // Drives windmill overarm release right at u=1
          } else if (p < 0.36) {
            const u = (p - 0.28) / 0.08;
            bowlerZ = THREE.MathUtils.lerp(-8.8, -6.9, u);
            bowlerMode = 'walk';
            bowlerSpeed = 4.2;
          } else if (p < 0.78) {
            bowlerZ = -6.9;
            bowlerMode = 'cricket_bowl';
            bowlerPhase = 0.65;
          } else {
            const u = (p - 0.78) / 0.22;
            bowlerZ = THREE.MathUtils.lerp(-6.9, -16.8, u);
            bowlerYaw = Math.PI;
            bowlerMode = 'walk';
            bowlerSpeed = 3.2;
          }
          sm.bowler.root.position.set(0.65, 0, bowlerZ);
          updateMatchNpc(sm.bowler, sm.bowlerSlap, bowlerMode, bowlerYaw, bowlerSpeed, bowlerPhase);

          // ---- 2. BATSMEN (STRIKER SHOT + RUNNING BETWEEN THE WICKETS!) ----
          let strikerX = 0.0;
          let strikerZ = 8.0;
          let strikerYaw = Math.PI;
          let strikerMode: VillagerAnimMode = 'cricket_bat';
          let strikerSpeed = 0;
          let strikerAction = 0.1;

          let nonStrikerX = -1.35;
          let nonStrikerZ = -7.8;
          let nonStrikerYaw = 0;
          let nonStrikerMode: VillagerAnimMode = 'idle';
          let nonStrikerSpeed = 0;

          if (p >= 0.34 && p < 0.54) {
            // Crisp front-foot drive / lofted swing timed to ball arrival at p = 0.44
            strikerAction = 0.42 + ((p - 0.34) / 0.2) * 0.24;
            // Non-striker backs up cleanly out of the crease
            nonStrikerZ = THREE.MathUtils.lerp(-7.8, -6.2, (p - 0.34) / 0.2);
            nonStrikerMode = 'walk';
            nonStrikerSpeed = 2.0;
          } else if ((del === 0 || del === 2) && p >= 0.54 && p < 0.90) {
            // Running a crisp 2 runs between the wickets (out & back on opposite sides of pitch!)
            const u = (p - 0.54) / 0.36;
            const goingOut = u < 0.5;
            const legT = goingOut ? u * 2 : (u - 0.5) * 2;
            strikerX = 1.05;
            nonStrikerX = -1.25;
            if (goingOut) {
              strikerZ = THREE.MathUtils.lerp(8.0, -7.8, legT);
              strikerYaw = Math.PI;
              nonStrikerZ = THREE.MathUtils.lerp(-6.2, 8.0, legT);
              nonStrikerYaw = 0;
            } else {
              strikerZ = THREE.MathUtils.lerp(-7.8, 8.0, legT);
              strikerYaw = 0;
              nonStrikerZ = THREE.MathUtils.lerp(8.0, -7.8, legT);
              nonStrikerYaw = Math.PI;
            }
            strikerMode = 'walk';
            strikerSpeed = 4.6;
            nonStrikerMode = 'walk';
            nonStrikerSpeed = 4.6;
          } else if (del === 1 && p >= 0.54 && p < 0.78) {
            // Watching the massive SIX sail over long-on!
            strikerAction = 0.56;
            nonStrikerZ = -6.2;
            nonStrikerMode = 'cricket_field';
          }
          sm.striker.root.position.set(strikerX, 0, strikerZ);
          sm.nonStriker.root.position.set(nonStrikerX, 0, nonStrikerZ);
          updateMatchNpc(sm.striker, sm.strikerSlap, strikerMode, strikerYaw, strikerSpeed, strikerAction);
          updateMatchNpc(sm.nonStriker, sm.nonStrikerSlap, nonStrikerMode, nonStrikerYaw, nonStrikerSpeed, 0.7);

          // ---- 3. ACTIVE FIELDER CHASE & BALL TRAJECTORY ----
          const activeFielderIdx = del === 0 ? 0 : del === 1 ? 1 : del === 2 ? 2 : -1;
          const shotTargets: Array<[number, number]> = [
            [-19.2, -0.8],  // Del 0: Cover drive
            [15.2, -26.5],  // Del 1: Lofted straight SIX toward Long-On rope
            [24.8, 3.7],    // Del 2: Racing Mid-Wicket FOUR
            [0.0, 12.0],    // Del 3: Straight to Wicketkeeper
          ];
          const [tx, tz] = shotTargets[del];

          // Ball spin for realistic seam rotation
          sm.ball.rotation.x += stepDt * 22;
          sm.ball.rotation.z += stepDt * 8;

          if (p < 0.28) {
            // In fast bowler's hand during run-up
            sm.ball.position.set(0.4, 1.05 + Math.sin(p * 26) * 0.14, bowlerZ + 0.18);
          } else if (p < 0.44) {
            // Bowled down the 22-yard pitch with a crisp bounce at 68% length
            const u = (p - 0.28) / 0.16;
            const bx = THREE.MathUtils.lerp(0.45, del === 3 ? -0.25 : 0.0, u);
            const bz = THREE.MathUtils.lerp(-8.8, 8.0, u);
            const by =
              u < 0.68
                ? Math.max(0.11, (1 - (u / 0.68) * (u / 0.68)) * 1.85)
                : 0.11 + Math.sin(((u - 0.68) / 0.32) * Math.PI * 0.8) * 0.75;
            sm.ball.position.set(bx, by, bz);
          } else if (del === 3) {
            // Dot ball: carries cleanly into Wicketkeeper's gloves, then lobbed back to bowler
            if (p < 0.54) {
              const u = (p - 0.44) / 0.1;
              sm.ball.position.set(
                THREE.MathUtils.lerp(-0.25, 0.0, u),
                THREE.MathUtils.lerp(0.75, 1.08, u),
                THREE.MathUtils.lerp(8.0, 12.0, u),
              );
            } else if (p < 0.72) {
              sm.ball.position.set(0.0, 1.12, 11.95);
            } else {
              const u = (p - 0.72) / 0.28;
              sm.ball.position.set(
                THREE.MathUtils.lerp(0.0, 0.65, u),
                1.05 + Math.sin(u * Math.PI) * 3.1,
                THREE.MathUtils.lerp(11.95, bowlerZ, u),
              );
            }
          } else if (p < 0.72) {
            // Struck off the willow bat!
            const u = (p - 0.44) / 0.28;
            const bx = THREE.MathUtils.lerp(0.0, tx, u);
            const bz = THREE.MathUtils.lerp(8.0, tz, u);
            let by = 0.25;
            if (del === 1) {
              // Towering 11.2m soaring SIX arc!
              by = 0.6 + Math.sin(u * Math.PI) * 11.2;
            } else if (del === 2) {
              // Fast skimming turf FOUR with 3 crisp bounces
              by = 0.12 + Math.abs(Math.sin(u * Math.PI * 3)) * (1.25 * (1 - u * 0.65));
            } else {
              // Cover drive with 2 clean bounces along the lush outfield
              by = 0.12 + Math.abs(Math.sin(u * Math.PI * 2)) * (1.4 * (1 - u * 0.55));
            }
            sm.ball.position.set(bx, by, bz);
          } else if (p < 0.90) {
            // Fielder fires a crisp throw back to Wicketkeeper (del 0) or Bowler (del 1/2)
            const u = (p - 0.72) / 0.18;
            const retX = del === 0 ? 0.0 : 0.65;
            const retZ = del === 0 ? 11.9 : bowlerZ;
            sm.ball.position.set(
              THREE.MathUtils.lerp(tx, retX, u),
              0.9 + Math.sin(u * Math.PI) * (del === 1 ? 4.2 : 2.6),
              THREE.MathUtils.lerp(tz, retZ, u),
            );
          } else {
            // Final toss from keeper to bowler / bowler settles at run-up mark
            const u = (p - 0.90) / 0.10;
            if (del === 0) {
              sm.ball.position.set(
                THREE.MathUtils.lerp(0.0, 0.65, u),
                1.05 + Math.sin(u * Math.PI) * 2.2,
                THREE.MathUtils.lerp(11.9, bowlerZ, u),
              );
            } else {
              sm.ball.position.set(0.4, 1.05, bowlerZ + 0.18);
            }
          }

          // ---- 4. WICKETKEEPER & UMPIRES (LIVE FOUR / SIX SIGNALS!) ----
          updateMatchNpc(sm.keeper, sm.keeperSlap, 'cricket_keep', Math.PI, 0, p);

          let mainUmpireMode: VillagerAnimMode = 'cricket_umpire_idle';
          if (del === 1 && p >= 0.58 && p < 0.92) {
            mainUmpireMode = 'cricket_umpire_six';
          } else if (del === 2 && p >= 0.58 && p < 0.90) {
            mainUmpireMode = 'cricket_umpire_four';
          }
          updateMatchNpc(sm.mainUmpire, sm.mainUmpireSlap, mainUmpireMode, 0, 0, p);
          if (QUALITY_RANK['medium'] <= rank) {
            updateMatchNpc(sm.squareUmpire, sm.squareUmpireSlap, 'cricket_umpire_idle', Math.PI / 2, 0, p);
          }

          // ---- 5. 5 ACTIVE FIELDERS (CHASE & RETURN TO FIELDING STATIONS!) ----
          for (let fi = 0; fi < sm.fielders.length; fi++) {
            const f = sm.fielders[fi];
            if (QUALITY_RANK[f.minQuality] > rank) continue;
            let fx = f.homeX;
            let fz = f.homeZ;
            let fYaw = f.baseRotY;
            let fMode: VillagerAnimMode = 'cricket_field';
            let fSpeed = 0;

            if (fi === activeFielderIdx) {
              if (p >= 0.45 && p < 0.72) {
                const u = (p - 0.45) / 0.27;
                fx = THREE.MathUtils.lerp(f.homeX, tx, u);
                fz = THREE.MathUtils.lerp(f.homeZ, tz, u);
                fYaw = Math.atan2(tx - f.homeX, tz - f.homeZ);
                fMode = 'walk';
                fSpeed = 4.8;
              } else if (p >= 0.72 && p < 0.78) {
                fx = tx;
                fz = tz;
                fYaw = Math.atan2(0 - tx, 8 - tz);
                fMode = 'cricket_field';
              } else if (p >= 0.78) {
                const u = (p - 0.78) / 0.22;
                fx = THREE.MathUtils.lerp(tx, f.homeX, u);
                fz = THREE.MathUtils.lerp(tz, f.homeZ, u);
                fYaw = Math.atan2(f.homeX - tx, f.homeZ - tz);
                fMode = 'walk';
                fSpeed = 3.2;
              }
            }
            f.rig.root.position.set(fx, 0, fz);
            updateMatchNpc(f.rig, f.slap, fMode, fYaw, fSpeed, p);
          }
        }
      }
    }

    // 4. Update village animals (cows, buffaloes, goats, dogs, cats, chickens)
    const simStepBucket = Math.floor(this.simTime * 0.5);
    for (let i = 0; i < this.animals.length; i++) {
      const an = this.animals[i];
      if (QUALITY_RANK[an.minQuality] > rank) continue;

      const dCamSq = (an.x - camX) * (an.x - camX) + (an.z - camZ) * (an.z - camZ);
      const inRange = dCamSq < cullSq;
      an.rig.root.visible = inRange;
      if (!inRange) continue;

      const stride = dCamSq < nearSq ? 1 : dCamSq < midSq ? 2 : 4;
      an.accumDt += safeDt;
      if ((this.frameCounter + an.lodOffset) % stride !== 0) continue;
      const stepDt = an.accumDt;
      an.accumDt = 0;

      // Measure gentle player proximity for lifelike ambient curiosity (never interferes with match)
      let pDistSq = 9999;
      let lookYawOffset = 0;
      let excited = false;
      if (hasPlayer) {
        const toPx = px - an.x;
        const toPz = pz - an.z;
        pDistSq = toPx * toPx + toPz * toPz;
        const watchRadius =
          an.species === 'dog' ? 5.8 : an.species === 'cat' ? 5.2 : 5.0;
        if (pDistSq < watchRadius * watchRadius && pDistSq > 0.04) {
          const angleToPlayer = Math.atan2(toPx, toPz);
          lookYawOffset = normalizeAngle(angleToPlayer - an.rotY);
          if (an.species === 'dog' && pDistSq < 4.5 * 4.5) {
            excited = true;
          }
        }
      }

      // Deterministic natural ambient vocalizations when within earshot
      an.soundCooldown -= stepDt;
      const listenerDistSq = hasPlayer ? Math.min(pDistSq, dCamSq) : dCamSq;
      if (onAnimalSound && an.soundCooldown <= 0 && listenerDistSq < 22 * 22) {
        const dist = Math.sqrt(listenerDistSq);
        onAnimalSound(an.species, dist, excited);
        const baseCd =
          an.species === 'chicken'
            ? 8.5
            : an.species === 'goat' || an.species === 'cat'
              ? 12.5
              : 15.0;
        an.soundCooldown = baseCd + detAnimalRoll(an.seed, simStepBucket + i, 9) * 1.4;
      }

      const onGrassOrFarm =
        (an.species === 'cow' ||
          an.species === 'buffalo' ||
          an.species === 'goat' ||
          an.species === 'chicken') &&
        this.isPointInGrazeZone(an.x, an.z);

      an.stateTimer -= stepDt;
      if (an.stateTimer <= 0) {
        // Deterministic species-authentic behavioral cycling (including funny dog tail-chase & goat plant-eating!)
        const roll = detAnimalRoll(an.seed, simStepBucket + i * 3, 7);
        if (an.state === 'walk' || an.state === 'scurry') {
          if (an.species === 'dog') {
            an.state =
              roll === 0
                ? 'rest'
                : roll >= 1 && roll <= 3
                  ? 'chase_tail'
                  : roll <= 5
                    ? 'sniff'
                    : 'idle';
            an.stateTimer =
              an.state === 'rest'
                ? 6.5 + (an.seed % 4)
                : an.state === 'chase_tail'
                  ? 2.8 + (an.seed % 3) * 0.55
                  : 3.4 + ((an.seed * 3) % 4);
            if (an.state === 'chase_tail' && onFunnySound && listenerDistSq < 22 * 22) {
              onFunnySound('dog_tail', Math.sqrt(listenerDistSq));
            }
          } else if (an.species === 'cat') {
            an.state = roll === 0 ? 'rest' : roll <= 3 ? 'groom' : 'idle';
            an.stateTimer = an.state === 'rest' ? 7.0 + (an.seed % 4) : 4.0 + ((an.seed * 2) % 4);
          } else if (an.species === 'chicken') {
            an.state = roll === 0 ? 'rest' : roll === 1 ? 'idle' : roll === 2 ? 'scurry' : 'peck';
            an.stateTimer =
              an.state === 'scurry'
                ? 2.2 + (an.seed % 2) * 0.6
                : an.state === 'peck'
                  ? 3.8 + (an.seed % 4)
                  : 3.2 + (an.seed % 3);
          } else if (an.species === 'goat') {
            an.state =
              roll === 0
                ? 'idle'
                : roll === 1 && !onGrassOrFarm
                  ? 'rest'
                  : roll >= 4
                    ? 'eat_plant'
                    : 'graze';
            an.stateTimer = (onGrassOrFarm ? 5.6 : 4.2) + ((an.seed * 3) % 5);
            if (an.state === 'eat_plant' && onFunnySound && listenerDistSq < 18 * 18) {
              onFunnySound('goat_munch', Math.sqrt(listenerDistSq));
            }
          } else {
            // Cows & buffaloes graze longer when on real grass/farm patches!
            an.state =
              onGrassOrFarm && roll >= 2
                ? 'graze'
                : roll === 0
                  ? 'rest'
                  : roll === 1
                    ? 'idle'
                    : 'graze';
            an.stateTimer =
              an.state === 'rest'
                ? 8.5 + (an.seed % 5)
                : (onGrassOrFarm ? 6.8 : 5.2) + ((an.seed * 5) % 6);
          }
        } else {
          an.state = 'walk';
          an.wpIndex = (an.wpIndex + 1) % an.waypoints.length;
          an.stateTimer = 6.2 + ((an.seed * 4) % 7);
        }
      }

      // Natural per-species reactions when a player approaches (never attacks/harms players)
      if (hasPlayer) {
        if (an.species === 'chicken') {
          if (pDistSq < 2.8 * 2.8) {
            if (an.state !== 'scurry') {
              an.state = 'scurry';
              an.stateTimer = 2.4;
              if (onAnimalSound && an.soundCooldown <= 15.0) {
                onAnimalSound('chicken', Math.sqrt(pDistSq), true);
                an.soundCooldown = 6.5;
              }
            }
            excited = true;
          } else if (pDistSq < 4.2 * 4.2 && (an.state === 'peck' || an.state === 'idle')) {
            an.state = 'alert';
            an.stateTimer = Math.max(an.stateTimer, 1.4);
          } else if (an.state === 'alert' && pDistSq > 4.8 * 4.8) {
            an.state = 'peck';
          }
        } else if (an.species === 'cat') {
          if (pDistSq < 2.35 * 2.35 && an.state !== 'walk') {
            // Cats calmly turn and walk away when approached closely
            an.state = 'walk';
            an.stateTimer = 3.2;
            if (onAnimalSound && an.soundCooldown <= 16.0) {
              onAnimalSound('cat', Math.sqrt(pDistSq), false);
              an.soundCooldown = 9.0;
            }
          } else if (
            pDistSq < 4.4 * 4.4 &&
            pDistSq >= 2.35 * 2.35 &&
            (an.state === 'idle' || an.state === 'groom')
          ) {
            an.state = 'alert';
            an.stateTimer = Math.max(an.stateTimer, 1.8);
          } else if (an.state === 'alert' && pDistSq > 5.0 * 5.0) {
            an.state = 'idle';
          }
        } else if (an.species === 'dog') {
          if (pDistSq < 2.0 * 2.0 && an.state !== 'walk') {
            an.state = 'walk';
            an.stateTimer = 2.6;
          } else if (
            (an.state === 'idle' || an.state === 'sniff') &&
            pDistSq < 4.2 * 4.2 &&
            pDistSq >= 2.0 * 2.0
          ) {
            an.state = 'alert';
            an.stateTimer = Math.max(an.stateTimer, 1.8);
            if (onAnimalSound && an.soundCooldown <= 16.0) {
              onAnimalSound('dog', Math.sqrt(pDistSq), true);
              an.soundCooldown = 10.5;
            }
          } else if (an.state === 'alert' && pDistSq > 5.2 * 5.2) {
            an.state = 'idle';
          }
        } else if (an.species === 'goat') {
          if (pDistSq < 2.65 * 2.65 && an.state !== 'walk') {
            an.state = 'walk';
            an.stateTimer = 3.4;
            if (onAnimalSound && an.soundCooldown <= 16.0) {
              onAnimalSound('goat', Math.sqrt(pDistSq), true);
              an.soundCooldown = 9.5;
            }
          }
        } else {
          // Cow & Buffalo: calm, dignified village giants — if resting and crowded closely, slowly rise & amble away
          if (an.state === 'rest' && pDistSq < 2.1 * 2.1) {
            an.state = 'walk';
            an.stateTimer = 4.2;
          }
        }
      }

      if (an.state === 'walk' || an.state === 'scurry') {
        const wp = an.waypoints[an.wpIndex];
        const toX = wp.x - an.x;
        const toZ = wp.z - an.z;
        const distSq = toX * toX + toZ * toZ;

        const isFleeingPlayer =
          hasPlayer &&
          ((an.species === 'chicken' && pDistSq < 3.2 * 3.2) ||
            (an.species === 'cat' && pDistSq < 2.8 * 2.8) ||
            (an.species === 'goat' && pDistSq < 2.9 * 2.9));

        if (!isFleeingPlayer && distSq < 1.1 * 1.1) {
          an.wpIndex = (an.wpIndex + 1) % an.waypoints.length;
          const arriveRoll = detAnimalRoll(an.seed, simStepBucket + i * 5 + an.wpIndex, 6);
          if (an.species === 'dog') {
            an.state =
              arriveRoll <= 1
                ? 'chase_tail'
                : arriveRoll <= 3
                  ? 'sniff'
                  : 'idle';
            an.stateTimer =
              an.state === 'chase_tail'
                ? 2.8 + (an.seed % 3) * 0.55
                : 3.8 + (an.seed % 4);
            if (an.state === 'chase_tail' && onFunnySound && listenerDistSq < 22 * 22) {
              onFunnySound('dog_tail', Math.sqrt(listenerDistSq));
            }
          } else if (an.species === 'goat') {
            an.state = arriveRoll <= 2 ? 'eat_plant' : 'graze';
            an.stateTimer = 4.2 + (an.seed % 4);
            if (an.state === 'eat_plant' && onFunnySound && listenerDistSq < 18 * 18) {
              onFunnySound('goat_munch', Math.sqrt(listenerDistSq));
            }
          } else if (an.species === 'chicken') {
            an.state = arriveRoll === 0 ? 'scurry' : 'peck';
            an.stateTimer = an.state === 'scurry' ? 2.2 + (an.seed % 2) * 0.6 : 3.6 + (an.seed % 4);
          } else {
            an.state =
              an.species === 'cat'
                ? arriveRoll % 2 === 0
                  ? 'groom'
                  : 'idle'
                : 'graze';
            an.stateTimer = 4.2 + (an.seed % 4);
          }
          an.currentSpeed = 0;
          an.stuckTimer = 0;
        } else {
          const dist = Math.sqrt(distSq) || 1;
          let dirX = toX / dist;
          let dirZ = toZ / dist;

          // Gentle yield / walk-away if player gets close so animals behave naturally
          let speedBoost = an.state === 'scurry' ? 1.85 : 1.0;
          const personalRadius =
            an.species === 'chicken'
              ? 3.2
              : an.species === 'cat' || an.species === 'goat'
                ? 2.85
                : 2.65;
          if (hasPlayer && pDistSq < personalRadius * personalRadius && pDistSq > 0.01) {
            const pDist = Math.sqrt(pDistSq);
            const fromPx = an.x - px;
            const fromPz = an.z - pz;
            const repulseWeight =
              an.species === 'chicken'
                ? 2.6
                : an.species === 'cat'
                  ? 1.9
                  : an.species === 'cow' || an.species === 'buffalo'
                    ? 1.55
                    : 1.4;
            dirX += (fromPx / pDist) * repulseWeight;
            dirZ += (fromPz / pDist) * repulseWeight;
            if (an.species === 'chicken') {
              speedBoost = 1.9;
            } else if (an.species === 'cat') {
              speedBoost = 1.3;
            } else if (an.species === 'goat' || an.species === 'dog') {
              speedBoost = 1.38;
            }
          }

          // Soft leash to keep wandering animals naturally inside their designated village area
          const homeDx = an.homeX - an.x;
          const homeDz = an.homeZ - an.z;
          const homeDistSq = homeDx * homeDx + homeDz * homeDz;
          const maxRoam = an.roamRadius * 1.45;
          if (homeDistSq > maxRoam * maxRoam) {
            const hd = Math.sqrt(homeDistSq) || 1;
            const pull = Math.min(2.4, ((hd - maxRoam) / Math.max(1, an.roamRadius)) * 2.2 + 0.8);
            dirX += (homeDx / hd) * pull;
            dirZ += (homeDz / hd) * pull;
          }

          // Smooth animal-to-animal separation so village animals never overlap each other
          for (let j = 0; j < this.animals.length; j++) {
            if (j === i) continue;
            const other = this.animals[j];
            if (QUALITY_RANK[other.minQuality] > rank) continue;
            const sepDx = an.x - other.x;
            const sepDz = an.z - other.z;
            const minSep = an.radius + other.radius + 0.4;
            const sepSq = sepDx * sepDx + sepDz * sepDz;
            if (sepSq < minSep * minSep && sepSq > 0.0001) {
              const sepD = Math.sqrt(sepSq);
              const push = ((minSep - sepD) / minSep) * 1.9;
              dirX += (sepDx / sepD) * push;
              dirZ += (sepDz / sepD) * push;
            }
          }

          const dLen = Math.hypot(dirX, dirZ) || 1;
          const targetRot = Math.atan2(dirX / dLen, dirZ / dLen);
          const turnRate =
            an.species === 'chicken'
              ? 8.5
              : an.species === 'cat' || an.species === 'dog' || an.species === 'goat'
                ? 5.8
                : 3.8;
          an.rotY = dampAngle(an.rotY, targetRot, turnRate, stepDt);
          an.currentSpeed = THREE.MathUtils.damp(
            an.currentSpeed,
            an.baseSpeed * speedBoost,
            an.species === 'chicken' ? 8.0 : 5.5,
            stepDt,
          );

          let nextX = an.x + Math.sin(an.rotY) * an.currentSpeed * stepDt;
          let nextZ = an.z + Math.cos(an.rotY) * an.currentSpeed * stepDt;

          // Keep walking cows/buffaloes from encroaching directly onto the player's personal space
          if (
            hasPlayer &&
            (an.species === 'cow' || an.species === 'buffalo')
          ) {
            const minPlayerDist = an.species === 'buffalo' ? 1.25 : 1.15;
            const pdx = nextX - px;
            const pdz = nextZ - pz;
            const pdSq = pdx * pdx + pdz * pdz;
            if (pdSq < minPlayerDist * minPlayerDist && pdSq > 0.0001) {
              const pd = Math.sqrt(pdSq);
              nextX = px + (pdx / pd) * minPlayerDist;
              nextZ = pz + (pdz / pd) * minPlayerDist;
              an.currentSpeed *= 0.65;
            }
          }

          this.resolveMovementObstacles(nextX, nextZ, an.radius, _avoidOut);

          // Pairwise non-blocking nudge so two animals never intersect
          for (let j = 0; j < this.animals.length; j++) {
            if (j === i) continue;
            const other = this.animals[j];
            if (QUALITY_RANK[other.minQuality] > rank) continue;
            const odx = _avoidOut.x - other.x;
            const odz = _avoidOut.z - other.z;
            const minSpace = an.radius + other.radius + 0.12;
            const odSq = odx * odx + odz * odz;
            if (odSq < minSpace * minSpace && odSq > 0.0001) {
              const od = Math.sqrt(odSq);
              const overlap = (minSpace - od) * 0.55;
              _avoidOut.x += (odx / od) * overlap;
              _avoidOut.z += (odz / od) * overlap;
            }
          }

          // Re-verify obstacles after pairwise separation so nudging never pushes an animal into a wall!
          this.resolveMovementObstacles(_avoidOut.x, _avoidOut.z, an.radius, _avoidOut);

          const movedSq =
            (_avoidOut.x - an.x) * (_avoidOut.x - an.x) +
            (_avoidOut.z - an.z) * (_avoidOut.z - an.z);
          if (movedSq < 0.0004 && an.currentSpeed > 0.25) {
            an.stuckTimer += stepDt;
            if (an.stuckTimer > 0.7) {
              an.wpIndex = (an.wpIndex + 1) % an.waypoints.length;
              an.stuckTimer = 0;
            }
          } else {
            an.stuckTimer = 0;
          }

          an.x = _avoidOut.x;
          an.z = _avoidOut.z;
          an.rig.root.position.set(an.x, 0, an.z);
          an.rig.root.rotation.y = an.rotY;
        }
      } else {
        an.currentSpeed = THREE.MathUtils.damp(an.currentSpeed, 0, 6, stepDt);
        // Comical playful dog tail-chasing spin on the spot (stays safely inside roam area!)
        if (an.state === 'chase_tail') {
          an.rotY = normalizeAngle(an.rotY + stepDt * 7.2);
          an.rig.root.rotation.y = an.rotY;
          excited = true;
        } else if (an.state === 'alert' && hasPlayer && pDistSq < 4.5 * 4.5) {
          // Subtle body turn toward visible (non-hiding) player when dog, cat, or chicken is curiously alert
          const targetRot = Math.atan2(px - an.x, pz - an.z);
          an.rotY = dampAngle(an.rotY, targetRot, 3.6, stepDt);
          an.rig.root.rotation.y = an.rotY;
          lookYawOffset = normalizeAngle(targetRot - an.rotY);
        }
      }

      an.rig.updatePose(an.state, stepDt, an.currentSpeed, lookYawOffset, excited);
    }

    // 5. Animate floating 3D reaction bubbles over recently slapped or funny human NPCs
    for (let i = 0; i < this.slappableHumans.length; i++) {
      const h = this.slappableHumans[i];
      if (!h.bubbleSprite || h.bubbleTimer <= 0) continue;
      h.bubbleTimer -= safeDt;
      if (h.bubbleTimer <= 0) {
        h.bubbleSprite.visible = false;
      } else {
        const life = h.bubbleTimer / 1.65;
        h.bubbleSprite.position.y = 2.02 + (1 - life) * 0.28;
        const mat = h.bubbleSprite.material as THREE.SpriteMaterial;
        mat.opacity = life < 0.25 ? life / 0.25 : 1;
      }
    }
  }

  /**
   * Read-only snapshot of active human NPC funny states for diagnostics & tests.
   */
  public getFunnyActivitySnapshot(): {
    walkerActivities: Array<FunnyNpcActivity | null>;
    stationaryActivities: Array<FunnyNpcActivity | null>;
    animalStates: Array<{ species: AnimalSpecies; state: AnimalAnimMode }>;
  } {
    return {
      walkerActivities: this.walkers.map((w) => w.funnyActivity),
      stationaryActivities: this.stationary.map((s) => s.funnyActivity),
      animalStates: this.animals.map((a) => ({ species: a.species, state: a.state })),
    };
  }

  /**
   * Read-only snapshot of active village animals for diagnostics & automated tests.
   */
  public getAnimalsSnapshot(): Array<{
    species: AnimalSpecies;
    x: number;
    z: number;
    homeX: number;
    homeZ: number;
    roamRadius: number;
    radius: number;
    state: AnimalAnimMode;
    minQuality: QualityTier;
    rig: AnimalRig;
  }> {
    return this.animals.map((a) => ({
      species: a.species,
      x: a.x,
      z: a.z,
      homeX: a.homeX,
      homeZ: a.homeZ,
      roamRadius: a.roamRadius,
      radius: a.radius,
      state: a.state,
      minQuality: a.minQuality,
      rig: a.rig,
    }));
  }

  /**
   * Resolves accurate 3D oriented-capsule body collisions against all active cows and buffaloes.
   * Prevents players and AI actors from walking through cows/buffaloes while preserving smooth
   * natural sliding along their flanks, chest, and rump (and ignoring upper-floor actors above them).
   */
  public resolveLargeAnimalCollisions(
    pos: THREE.Vector3,
    actorRadius: number,
  ): boolean {
    const rank = QUALITY_RANK[this.quality];
    let collided = false;

    for (let i = 0; i < this.animals.length; i++) {
      const an = this.animals[i];
      if (an.species !== 'cow' && an.species !== 'buffalo') continue;
      if (QUALITY_RANK[an.minQuality] > rank) continue;

      const hit = resolveLargeAnimalCapsuleCollision(pos, actorRadius, {
        species: an.species,
        x: an.x,
        z: an.z,
        rotY: an.rotY,
        isResting: an.state === 'rest',
        scale: an.rig.root.scale.x || 1,
      });
      if (hit) collided = true;
    }

    return collided;
  }

  /**
   * Resolves smooth solid collisions against ALL active NPCs (large animals, medium animals,
   * walking villagers, cyclists, stationary vendors/villagers/tourists, gully & stadium cricket
   * players/umpires) and spawned ambient props (charpais & vendor displays).
   * Respects quality-tier LOD visibility and vertical floor height so upper-floor actors never
   * collide with ground-level NPCs or props.
   */
  public resolveNpcAndPropCollisions(
    pos: THREE.Vector3,
    actorRadius: number,
  ): boolean {
    const rank = QUALITY_RANK[this.quality];
    let collided = this.resolveLargeAnimalCollisions(pos, actorRadius);

    const pushCircle = (cx: number, cz: number, obsRadius: number): void => {
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const minDist = actorRadius + obsRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDist * minDist) return;
      if (distSq < 1e-8) {
        pos.x = cx + minDist;
        collided = true;
        return;
      }
      const dist = Math.sqrt(distSq);
      const push = minDist - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
      collided = true;
    };

    const pushOrientedBox = (
      cx: number,
      cz: number,
      halfW: number,
      halfD: number,
      rotY: number,
    ): void => {
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      // Transform world delta into box local coordinates (Three.js +Y rotation)
      const lx = dx * cosR - dz * sinR;
      const lz = dx * sinR + dz * cosR;
      const clampedX = Math.max(-halfW, Math.min(halfW, lx));
      const clampedZ = Math.max(-halfD, Math.min(halfD, lz));
      const ox = lx - clampedX;
      const oz = lz - clampedZ;
      const distSq = ox * ox + oz * oz;
      if (distSq >= actorRadius * actorRadius) return;

      let pushLx = 0;
      let pushLz = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const pen = actorRadius - dist;
        pushLx = (ox / dist) * pen;
        pushLz = (oz / dist) * pen;
      } else {
        // Actor center is inside the box: push out along nearest edge
        const penX = halfW + actorRadius - Math.abs(lx);
        const penZ = halfD + actorRadius - Math.abs(lz);
        if (penX < penZ) {
          pushLx = lx >= 0 ? penX : -penX;
        } else {
          pushLz = lz >= 0 ? penZ : -penZ;
        }
      }
      // Rotate local push vector back to world XZ
      pos.x += pushLx * cosR + pushLz * sinR;
      pos.z += -pushLx * sinR + pushLz * cosR;
      collided = true;
    };

    // Medium animals (goats & dogs) on ground level; tiny cats/chickens remain non-blocking
    if (pos.y < 0.85) {
      for (let i = 0; i < this.animals.length; i++) {
        const an = this.animals[i];
        if (an.species !== 'goat' && an.species !== 'dog') continue;
        if (QUALITY_RANK[an.minQuality] > rank || !an.rig.root.visible) continue;
        pushCircle(an.x, an.z, 0.34);
      }
    }

    // All standing/walking/cycling/cricket human NPCs on ground level
    if (pos.y < 1.85) {
      for (let i = 0; i < this.walkers.length; i++) {
        const w = this.walkers[i];
        if (QUALITY_RANK[w.minQuality] > rank || !w.rig.root.visible) continue;
        const p = w.rig.root.position;
        if (Math.abs(pos.y - p.y) > 1.75) continue;
        pushCircle(p.x, p.z, w.kind === 'cyclist' ? 0.48 : 0.35);
      }

      for (let i = 0; i < this.stationary.length; i++) {
        const s = this.stationary[i];
        if (QUALITY_RANK[s.minQuality] > rank || !s.rig.root.visible) continue;
        const p = s.rig.root.position;
        if (Math.abs(pos.y - p.y) > 1.75) continue;
        pushCircle(p.x, p.z, 0.35);
      }

      if (
        this.cricket &&
        QUALITY_RANK[this.cricket.minQuality] <= rank &&
        this.cricket.group.visible
      ) {
        const cr = this.cricket;
        pushCircle(cr.batter.root.position.x, cr.batter.root.position.z, 0.35);
        pushCircle(cr.bowler.root.position.x, cr.bowler.root.position.z, 0.35);
        pushCircle(cr.fielder.root.position.x, cr.fielder.root.position.z, 0.35);
      }

      if (this.stadiumMatch && this.stadiumMatch.group.visible) {
        const sm = this.stadiumMatch;
        pushCircle(sm.striker.root.position.x, sm.striker.root.position.z, 0.36);
        pushCircle(sm.nonStriker.root.position.x, sm.nonStriker.root.position.z, 0.36);
        pushCircle(sm.bowler.root.position.x, sm.bowler.root.position.z, 0.36);
        pushCircle(sm.keeper.root.position.x, sm.keeper.root.position.z, 0.36);
        pushCircle(sm.mainUmpire.root.position.x, sm.mainUmpire.root.position.z, 0.36);
        if (sm.squareUmpire.root.visible) {
          pushCircle(sm.squareUmpire.root.position.x, sm.squareUmpire.root.position.z, 0.36);
        }
        for (let i = 0; i < sm.fielders.length; i++) {
          const f = sm.fielders[i];
          if (QUALITY_RANK[f.minQuality] > rank || !f.rig.root.visible) continue;
          pushCircle(f.rig.root.position.x, f.rig.root.position.z, 0.36);
        }
      }
    }

    // Spawned ambient charpais and vendor floor displays
    for (let i = 0; i < this.ambientPropColliders.length; i++) {
      const prop = this.ambientPropColliders[i];
      if (QUALITY_RANK[prop.minQuality] > rank) continue;
      if (pos.y > prop.topY + 0.12) continue;
      pushOrientedBox(prop.x, prop.z, prop.halfW, prop.halfD, prop.rotY);
    }

    return collided;
  }

  /**
   * Checks whether any active cow or buffalo stands physically between two actors.
   */
  public isSegmentBlockedByLargeAnimal(from: Point3Like, to: Point3Like): boolean {
    const rank = QUALITY_RANK[this.quality];
    for (let i = 0; i < this.animals.length; i++) {
      const an = this.animals[i];
      if (an.species !== 'cow' && an.species !== 'buffalo') continue;
      if (QUALITY_RANK[an.minQuality] > rank) continue;
      if (
        segmentIntersectsLargeAnimal(from, to, {
          species: an.species,
          x: an.x,
          z: an.z,
          rotY: an.rotY,
          isResting: an.state === 'rest',
          scale: an.rig.root.scale.x || 1,
        })
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Finds the nearest visible & physically reachable human NPC within slap range.
   * Strictly excludes animals (cows, buffaloes, goats, dogs) and NPCs blocked by walls/trees/objects.
   */
  public findNearestSlappableHuman(
    x: number,
    z: number,
    maxRange = 2.9,
    y = 0,
    maxDy = 1.25,
    canReach?: (tx: number, ty: number, tz: number) => boolean,
  ): SlappableNpcTarget | null {
    const rank = QUALITY_RANK[this.quality];
    let best: SlappableNpcTarget | null = null;
    let bestDistSq = maxRange * maxRange;

    for (let i = 0; i < this.slappableHumans.length; i++) {
      const h = this.slappableHumans[i];
      if (QUALITY_RANK[h.minQuality] > rank) continue;
      if (!h.rig.root.visible) continue;
      if (h.slapTimer > 0.45) continue;

      const hx = h.rig.root.position.x;
      const hy = h.rig.root.position.y;
      const hz = h.rig.root.position.z;
      if (Math.abs(hy - y) > maxDy) continue;
      const dx = hx - x;
      const dz = hz - z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= bestDistSq) {
        if (canReach && !canReach(hx, hy, hz)) continue;
        bestDistSq = dSq;
        best = { id: h.id, label: h.label, x: hx, z: hz };
      }
    }
    return best;
  }

  /**
   * Triggers a comical slap flinch & village exclamation bubble on a human NPC.
   */
  public slapHumanNpc(
    npcId: string,
    slapperX: number,
    slapperZ: number,
  ): { label: string; x: number; z: number } | null {
    const target = this.slappableHumans.find((h) => h.id === npcId);
    if (!target) return null;

    const hx = target.rig.root.position.x;
    const hz = target.rig.root.position.z;
    target.slapTimer = target.slapDuration;

    // Turn standing/walking/cricket human NPC to face the player in surprise
    if (!target.isSeated) {
      target.rig.root.rotation.y = Math.atan2(slapperX - hx, slapperZ - hz);
    }

    const reactions =
      target.rig.archetype === 'child_boy' || target.rig.archetype === 'child_girl'
        ? ['Ouch! 👋', 'Oye! 👋', 'Hey! 👋', 'Arre! 👋']
        : target.rig.archetype === 'elder'
          ? ['Arre Shaitan!', 'Oye Badmash!', 'Ayyo! 👋', 'Arre! 👋']
          : ['Arre! 👋', 'Oye! 👋', 'Kya karta hai!', 'Ayyo! 👋'];
    const msg = reactions[Math.floor(Math.random() * reactions.length)] ?? 'Arre! 👋';

    if (target.bubbleSprite) {
      const oldMat = target.bubbleSprite.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
      target.rig.root.remove(target.bubbleSprite);
    }
    const sprite = createNpcReactionBubbleSprite(msg);
    sprite.position.set(0, 2.02, 0);
    target.rig.root.add(sprite);
    target.bubbleSprite = sprite;
    target.bubbleTimer = 1.65;

    return { label: target.label, x: hx, z: hz };
  }

  /**
   * Returns unoccupied charpai seats spawned by the ambient village system
   * that are currently visible at the active graphics quality level.
   */
  public getAvailableSeats(): SeatSpot[] {
    const qRank = QUALITY_RANK[this.quality];
    const out: SeatSpot[] = [];
    for (let i = 0; i < this.ambientSeats.length; i++) {
      const entry = this.ambientSeats[i];
      if (QUALITY_RANK[entry.minQuality] <= qRank) {
        out.push(entry.seat);
      }
    }
    return out;
  }

  /**
   * Checks whether a seated/stationary NPC already occupies a seat spot.
   */
  public isSpotOccupiedByNpc(x: number, z: number, minDist = 0.55): boolean {
    const minSq = minDist * minDist;
    const qRank = QUALITY_RANK[this.quality];
    for (let i = 0; i < this.stationary.length; i++) {
      const s = this.stationary[i];
      if (QUALITY_RANK[s.minQuality] > qRank) continue;
      const dx = s.x - x;
      const dz = s.z - z;
      if (dx * dx + dz * dz < minSq) return true;
    }
    return false;
  }

  /**
   * Finds the nearest visible human NPC head position for realistic player eye/head glances.
   */
  public getNearestHumanNpcHead(
    x: number,
    z: number,
    maxRange = 4.2,
  ): { x: number; y: number; z: number } | null {
    const qRank = QUALITY_RANK[this.quality];
    let bestDistSq = maxRange * maxRange;
    let best: { x: number; y: number; z: number } | null = null;
    for (let i = 0; i < this.slappableHumans.length; i++) {
      const h = this.slappableHumans[i];
      if (QUALITY_RANK[h.minQuality] > qRank) continue;
      const pos = h.rig.root.position;
      const dx = pos.x - x;
      const dz = pos.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq && dSq > 0.04) {
        bestDistSq = dSq;
        best = {
          x: pos.x,
          y: pos.y + (h.isSeated ? 1.16 : 1.48),
          z: pos.z,
        };
      }
    }
    return best;
  }

  public dispose(): void {
    for (const h of this.slappableHumans) {
      if (h.bubbleSprite) {
        const mat = h.bubbleSprite.material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.dispose();
        h.rig.root.remove(h.bubbleSprite);
        h.bubbleSprite = null;
      }
    }
    this.slappableHumans.length = 0;
    this.walkers.length = 0;
    this.stationary.length = 0;
    this.animals.length = 0;
    this.extraProps.length = 0;
    this.ambientPropColliders.length = 0;
    this.ambientSeats.length = 0;
    this.cricket = null;
    this.stadiumMatch = null;
    this.pool.dispose();
  }
}
