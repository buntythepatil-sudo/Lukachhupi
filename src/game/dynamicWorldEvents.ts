import * as THREE from 'three';
import { GraphicsQuality, VillageColliders } from './types';

export type DynamicWorldSoundKind =
  | 'pigeon_flutter'
  | 'selfie_flash'
  | 'crowd_wave'
  | 'trolley_rattle'
  | 'beach_bounce'
  | 'laugh';

export type DynamicWorldSoundCallback = (
  kind: DynamicWorldSoundKind,
  distance: number,
) => void;

type QualityTier = GraphicsQuality;
const QUALITY_RANK: Record<QualityTier, number> = { low: 0, medium: 1, high: 2 };

interface PigeonAgent {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  head: THREE.Group;
  homeX: number;
  homeZ: number;
  altX: number;
  altZ: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  state: 'peck' | 'walk' | 'fly_away' | 'return';
  timer: number;
  flightT: number;
  flightDur: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  peakY: number;
  seed: number;
  minQuality: QualityTier;
}

interface RollingHatProp {
  root: THREE.Group;
  centerX: number;
  centerZ: number;
  dirX: number;
  dirZ: number;
  travelDist: number;
  phase: number;
  speed: number;
  active: boolean;
  cooldown: number;
  minQuality: QualityTier;
}

interface FlyingPaperProp {
  mesh: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  baseY: number;
  phase: number;
  speed: number;
  seed: number;
  minQuality: QualityTier;
}

interface MovingTrolleyProp {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  waypoints: Array<{ x: number; z: number }>;
  wpIndex: number;
  x: number;
  z: number;
  rotY: number;
  speed: number;
  wobblePhase: number;
  radius: number;
  isLuggage: boolean;
  soundCooldown: number;
  minQuality: QualityTier;
}

interface MallPhotoBooth {
  id: string;
  root: THREE.Group;
  x: number;
  z: number;
  floorY: number;
  rotY: number;
  halfW: number;
  halfD: number;
  flashMesh: THREE.Mesh;
  flashTimer: number;
  cooldown: number;
  triggerCount: number;
}

interface StadiumWaveBand {
  mesh: THREE.Mesh;
  angle: number;
  baseY: number;
}

interface BeachBallProp {
  mesh: THREE.Mesh;
  aX: number;
  aZ: number;
  bX: number;
  bZ: number;
  phase: number;
  speed: number;
  peakY: number;
  bouncedLastHalf: number;
  minQuality: QualityTier;
}

interface AmbientConfettiPiece {
  mesh: THREE.Mesh;
  centerX: number;
  centerZ: number;
  angle: number;
  radius: number;
  y: number;
  vy: number;
  spin: number;
  minQuality: QualityTier;
}

interface FlashSparkleProp {
  mesh: THREE.Mesh;
  timer: number;
  cooldown: number;
  seed: number;
}

export interface DynamicWorldDebugSummary {
  levelId: number;
  pigeonCount: number;
  flyingPigeonCount: number;
  rollingHatCount: number;
  flyingPaperCount: number;
  movingTrolleyCount: number;
  photoBoothCount: number;
  photoBoothTriggers: number;
  stadiumWaveCount: number;
  stadiumWaveActive: boolean;
  beachBallCount: number;
  confettiCount: number;
  ambientEventsTriggered: number;
  locationActivityTag: string;
}

function hashDet(seed: number, step: number): number {
  const h = Math.imul(seed * 73 + step * 37 + 19, 2654435761) >>> 0;
  return (h & 0xffff) / 0xffff;
}

/**
 * Harmless, zero-GC, Android-optimized Funny Dynamic World Interaction System.
 * Adds scattering pigeons, rolling hats, flying papers, moving shopping/luggage
 * trolleys (with solid collision push-out), mall photo booths, stadium crowd waves,
 * beach ball volleys, wedding celebrations, and randomized ambient comedy across
 * all 25 maps without ever interfering with hide-and-seek rules or revealing hiders.
 */
export class DynamicWorldEventSystem {
  public readonly group = new THREE.Group();
  private readonly levelId: number;
  private readonly colliders: VillageColliders;
  private quality: QualityTier;

  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  private pigeons: PigeonAgent[] = [];
  private rollingHats: RollingHatProp[] = [];
  private flyingPapers: FlyingPaperProp[] = [];
  private trolleys: MovingTrolleyProp[] = [];
  private photoBooths: MallPhotoBooth[] = [];
  private stadiumWaveBands: StadiumWaveBand[] = [];
  private stadiumWaveProgress = -1;
  private stadiumWaveCooldown = 7.5;
  private beachBalls: BeachBallProp[] = [];
  private confetti: AmbientConfettiPiece[] = [];
  private confettiBurstTimer = 0;
  private flashSparkles: FlashSparkleProp[] = [];

  private simTime = 0;
  private frameCounter = 0;
  private ambientEventTimer = 6.5;
  private ambientEventsTriggered = 0;
  private locationActivityTag = 'village_comedy';
  private disposed = false;

  constructor(
    levelId: number,
    colliders: VillageColliders,
    quality: GraphicsQuality = 'high',
  ) {
    this.levelId = levelId;
    this.colliders = colliders;
    this.quality = quality;
    this.group.name = `DynamicWorldEvents_L${levelId}`;

    this.buildLevelEvents();
    this.applyQualityVisibility();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private isClearGroundPoint(x: number, z: number, pad = 0.65): boolean {
    const maxR = Math.max(12, this.colliders.worldRadius - 3);
    if (x * x + z * z > maxR * maxR) return false;
    for (let i = 0; i < this.colliders.boxes.length; i++) {
      const b = this.colliders.boxes[i];
      if ((b.minY ?? 0) > 1.4) continue;
      if (
        x >= b.minX - pad &&
        x <= b.maxX + pad &&
        z >= b.minZ - pad &&
        z <= b.maxZ + pad
      ) {
        return false;
      }
    }
    for (let i = 0; i < this.colliders.circles.length; i++) {
      const c = this.colliders.circles[i];
      const r = c.radius + pad;
      const dx = x - c.x;
      const dz = z - c.z;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  }

  private findClearSpot(cx: number, cz: number, pad = 0.65): { x: number; z: number } {
    if (this.isClearGroundPoint(cx, cz, pad)) return { x: cx, z: cz };
    for (let ring = 1; ring <= 8; ring++) {
      const r = ring * 1.4;
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2 + ring * 0.4;
        const tx = cx + Math.cos(ang) * r;
        const tz = cz + Math.sin(ang) * r;
        if (this.isClearGroundPoint(tx, tz, pad)) {
          return { x: tx, z: tz };
        }
      }
    }
    return { x: cx, z: cz };
  }

  private buildLevelEvents(): void {
    const id = this.levelId;

    // Shared geometries/materials for pigeons, hats, papers
    const pigeonBodyGeo = this.trackGeo(new THREE.SphereGeometry(0.13, 8, 6));
    const pigeonHeadGeo = this.trackGeo(new THREE.SphereGeometry(0.075, 7, 6));
    const pigeonBeakGeo = this.trackGeo(new THREE.ConeGeometry(0.025, 0.075, 5));
    const pigeonWingGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.022, 0.14));
    const pigeonTailGeo = this.trackGeo(new THREE.BoxGeometry(0.09, 0.018, 0.13));

    const pigeonGreyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8b95a3, roughness: 0.78 }),
    );
    const pigeonNeckMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b6e5c, roughness: 0.52, metalness: 0.25 }),
    );
    const pigeonWingMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c6675, roughness: 0.8 }),
    );
    const pigeonBeakMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6a13a, roughness: 0.65 }),
    );

    const spawnPigeonFlock = (
      cx: number,
      cz: number,
      altX: number,
      altZ: number,
      count: number,
      seedBase: number,
    ) => {
      const home = this.findClearSpot(cx, cz, 0.55);
      const alt = this.findClearSpot(altX, altZ, 0.55);
      for (let i = 0; i < count; i++) {
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + seedBase;
        const rad = 0.55 + (i % 3) * 0.42;
        const px = home.x + Math.cos(angle) * rad;
        const pz = home.z + Math.sin(angle) * rad;
        const root = new THREE.Group();
        root.position.set(px, 0, pz);
        root.rotation.y = angle;

        const body = new THREE.Mesh(pigeonBodyGeo, pigeonGreyMat);
        body.scale.set(0.85, 0.82, 1.32);
        body.position.set(0, 0.14, 0);
        const head = new THREE.Group();
        head.position.set(0, 0.22, 0.12);
        const headMesh = new THREE.Mesh(pigeonHeadGeo, pigeonNeckMat);
        const beak = new THREE.Mesh(pigeonBeakGeo, pigeonBeakMat);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, -0.01, 0.085);
        head.add(headMesh, beak);

        const leftWing = new THREE.Mesh(pigeonWingGeo, pigeonWingMat);
        leftWing.position.set(-0.1, 0.16, -0.01);
        const rightWing = new THREE.Mesh(pigeonWingGeo, pigeonWingMat);
        rightWing.position.set(0.1, 0.16, -0.01);

        const tail = new THREE.Mesh(pigeonTailGeo, pigeonWingMat);
        tail.position.set(0, 0.13, -0.17);
        tail.rotation.x = -0.22;

        root.add(body, head, leftWing, rightWing, tail);
        this.group.add(root);

        this.pigeons.push({
          root,
          leftWing,
          rightWing,
          head,
          homeX: px,
          homeZ: pz,
          altX: alt.x + Math.cos(angle + 1.2) * rad,
          altZ: alt.z + Math.sin(angle + 1.2) * rad,
          x: px,
          y: 0,
          z: pz,
          rotY: angle,
          state: i % 2 === 0 ? 'peck' : 'walk',
          timer: 1.8 + (i % 4) * 0.85,
          flightT: 0,
          flightDur: 2.2 + (i % 3) * 0.35,
          startX: px,
          startZ: pz,
          targetX: alt.x,
          targetZ: alt.z,
          peakY: 4.5 + (i % 3) * 1.15,
          seed: seedBase + i * 17,
          minQuality: i < 2 ? 'low' : i < 4 ? 'medium' : 'high',
        });
      }
    };

    // 1. Pigeons: scatter naturally on classic outdoor maps & outdoor modern plazas
    const isIndoorOnly = id === 6 || id === 22 || id === 23;
    if (!isIndoorOnly) {
      if (id <= 15) {
        spawnPigeonFlock(4.5, 5.5, -10, -7, 4, id * 31);
        spawnPigeonFlock(-11, 8, 9, -11, 3, id * 31 + 50);
      } else if (id === 16) {
        spawnPigeonFlock(0, 14, -14, 22, 5, 161);
        spawnPigeonFlock(12, 20, -10, 10, 4, 169);
      } else if (id === 18) {
        spawnPigeonFlock(0, 13, -15, 18, 6, 181);
        spawnPigeonFlock(14, -10, -14, -12, 4, 189);
      } else if (id === 19) {
        spawnPigeonFlock(0, 22, -16, 20, 4, 191);
      } else if (id === 20) {
        spawnPigeonFlock(0, 4, -10, -6, 5, 201);
      } else if (id === 21) {
        spawnPigeonFlock(-12, 14, 12, 14, 4, 211);
      } else if (id === 24) {
        spawnPigeonFlock(0, 15, -14, 14, 5, 241);
      } else if (id === 25) {
        spawnPigeonFlock(-6, 12, 12, 16, 4, 251);
      } else if (id === 26) {
        spawnPigeonFlock(-8, 14, 10, -24, 5, 261);
      } else if (id === 27) {
        spawnPigeonFlock(-10, 12, 12, -26, 5, 271);
      } else if (id === 28) {
        spawnPigeonFlock(-10, 2, 10, -28, 5, 281);
      } else if (id === 17) {
        spawnPigeonFlock(16, 16, -16, -16, 3, 171);
      }
    }

    // 2. Rolling Wind-Blown Hats (hilarious tumbling straw hats / caps across lanes!)
    const hatBrimGeo = this.trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.032, 12));
    const hatCrownGeo = this.trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.13, 10));
    const hatColors = [0xe8c37a, 0xd94848, 0x2563eb, 0xf59e0b, 0x0f766e];

    const spawnRollingHat = (
      cx: number,
      cz: number,
      dirX: number,
      dirZ: number,
      travelDist: number,
      colorIdx: number,
      minQuality: QualityTier,
    ) => {
      const spot = this.findClearSpot(cx, cz, 0.5);
      const hatMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: hatColors[colorIdx % hatColors.length],
          roughness: 0.72,
        }),
      );
      const bandMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x2a1f1b, roughness: 0.65 }),
      );
      const root = new THREE.Group();
      const brim = new THREE.Mesh(hatBrimGeo, hatMat);
      const crown = new THREE.Mesh(hatCrownGeo, hatMat);
      crown.position.y = 0.075;
      const band = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.168, 0.174, 0.032, 10)),
        bandMat,
      );
      band.position.y = 0.03;
      root.add(brim, crown, band);
      root.position.set(spot.x, 0.28, spot.z);
      root.rotation.z = Math.PI / 2;
      root.visible = false;
      this.group.add(root);

      const len = Math.hypot(dirX, dirZ) || 1;
      this.rollingHats.push({
        root,
        centerX: spot.x,
        centerZ: spot.z,
        dirX: dirX / len,
        dirZ: dirZ / len,
        travelDist,
        phase: 0,
        speed: 3.1 + (colorIdx % 3) * 0.55,
        active: colorIdx === 0, // Start one active soon so players spot comedy naturally
        cooldown: 2.5 + colorIdx * 4.5,
        minQuality,
      });
    };

    if (id === 25) {
      spawnRollingHat(-8, 10, 1, 0.25, 16, 0, 'low');
      spawnRollingHat(6, 16, -1, 0.2, 14, 3, 'medium');
    } else if (id === 16 || id === 18 || id === 24 || id === 26 || id === 27 || id === 28) {
      spawnRollingHat(-7, 11, 1, 0.15, 15, 0, 'low');
      spawnRollingHat(8, 18, -0.9, 0.35, 13, 1, 'medium');
    } else if (id === 20) {
      spawnRollingHat(-5, 3, 1, 0.1, 12, 2, 'low');
    } else if (id === 21) {
      spawnRollingHat(-9, 10, 1, 0.2, 14, 3, 'low');
    } else {
      spawnRollingHat(-6, 4, 1, 0.3, 12, id % hatColors.length, 'low');
    }

    // 3. Fluttering Flying Papers (exam sheets, scorecards, flyers, newspapers!)
    const paperGeo = this.trackGeo(new THREE.PlaneGeometry(0.28, 0.38));
    const paperColors =
      id === 20
        ? [0xfefce8, 0xffffff, 0xe0f2fe]
        : id === 22
          ? [0xfef08a, 0xfecaca, 0xffffff]
          : [0xfafaf9, 0xfef3c7, 0xe2e8f0];
    const paperCount = id === 20 ? 8 : id === 17 || id === 22 ? 6 : 4;
    for (let i = 0; i < paperCount; i++) {
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: paperColors[i % paperColors.length],
          roughness: 0.85,
          side: THREE.DoubleSide,
        }),
      );
      const mesh = new THREE.Mesh(paperGeo, mat);
      const cx = (hashDet(id * 11 + i, 1) - 0.5) * 26;
      const cz = (hashDet(id * 11 + i, 2) - 0.5) * 26;
      const baseY = 0.75 + hashDet(id * 11 + i, 3) * 2.4;
      mesh.position.set(cx, baseY, cz);
      this.group.add(mesh);
      this.flyingPapers.push({
        mesh,
        centerX: cx,
        centerZ: cz,
        radius: 3.0 + (i % 4) * 1.45,
        baseY,
        phase: i * 1.37,
        speed: 0.55 + (i % 3) * 0.24,
        seed: id * 17 + i * 29,
        minQuality: i < 2 ? 'low' : i < 5 ? 'medium' : 'high',
      });
    }

    // 4. Location-specific spectacles for all 10 Modern Maps (L16–L25)
    switch (id) {
      case 16:
        this.locationActivityTag = 'statue_of_unity_tourists';
        this.buildFlashSparkles([
          { x: -6, y: 1.5, z: 12 },
          { x: 6, y: 1.5, z: 14 },
          { x: 0, y: 1.6, z: 20 },
        ]);
        break;

      case 17:
        this.locationActivityTag = 'cricket_stadium_crowd_wave';
        this.buildStadiumCrowdWave();
        break;

      case 18:
        this.locationActivityTag = 'india_gate_parade_plaza';
        this.buildFlashSparkles([
          { x: -8, y: 1.5, z: 10 },
          { x: 8, y: 1.5, z: 12 },
        ]);
        this.buildCelebrationConfetti(0, 14, [0xff9933, 0xffffff, 0x138808], 10);
        break;

      case 19:
        this.locationActivityTag = 'airport_luggage_activities';
        this.buildMovingTrolleys(
          [
            [
              { x: -16, z: 12 },
              { x: 14, z: 12 },
              { x: 14, z: 4 },
              { x: -16, z: 4 },
            ],
            [
              { x: 18, z: -2 },
              { x: 26, z: -2 },
              { x: 26, z: 12 },
              { x: 18, z: 12 },
            ],
          ],
          true,
        );
        break;

      case 20:
        this.locationActivityTag = 'university_exam_papers_campus';
        break;

      case 21:
        this.locationActivityTag = 'indian_wedding_dancing_celebration';
        this.buildCelebrationConfetti(0, 6, [0xf59e0b, 0xef4444, 0xfbbf24, 0xec4899], 16);
        this.buildFlashSparkles([
          { x: -5, y: 1.6, z: 4 },
          { x: 5, y: 1.6, z: 4 },
        ]);
        break;

      case 22:
        this.locationActivityTag = 'hypermarket_moving_trolleys';
        this.buildMovingTrolleys(
          [
            [
              { x: -19, z: 0 },
              { x: 19, z: 0 },
              { x: 19, z: 15 },
              { x: -19, z: 15 },
            ],
            [
              { x: 19, z: -16 },
              { x: -19, z: -16 },
              { x: -19, z: 0 },
              { x: 19, z: 0 },
            ],
            [
              { x: -10, z: 15 },
              { x: 10, z: 15 },
              { x: 10, z: 25 },
              { x: -10, z: 25 },
            ],
          ],
          false,
        );
        break;

      case 23:
        this.locationActivityTag = 'mall_photo_booths_and_trolley';
        this.buildMallPhotoBooth('mall_photobooth_w', -11.5, 14.5, 0, Math.PI / 2);
        this.buildMallPhotoBooth('mall_photobooth_e', 11.5, -14.5, 0, -Math.PI / 2);
        this.buildMovingTrolleys(
          [
            [
              { x: -10, z: 0 },
              { x: 10, z: 0 },
              { x: 10, z: 14 },
              { x: -10, z: 14 },
            ],
          ],
          false,
        );
        break;

      case 24:
        this.locationActivityTag = 'statue_of_liberty_harbor_tourists';
        this.buildFlashSparkles([
          { x: -7, y: 1.5, z: 13 },
          { x: 7, y: 1.5, z: 13 },
          { x: 0, y: 1.5, z: 20 },
        ]);
        break;

      case 25:
        this.locationActivityTag = 'rio_beach_activities';
        this.buildBeachBalls();
        this.buildCelebrationConfetti(0, 14, [0x22c55e, 0xfacc15, 0x3b82f6, 0xf97316], 12);
        break;

      case 26:
        this.locationActivityTag = 'paris_eiffel_tourists';
        this.buildFlashSparkles([
          { x: -8, y: 1.5, z: 4 },
          { x: 8, y: 1.5, z: 4 },
          { x: 0, y: 1.6, z: 18 },
        ]);
        break;

      case 27:
        this.locationActivityTag = 'sydney_harbour_tourists';
        this.buildFlashSparkles([
          { x: -9, y: 1.5, z: 2 },
          { x: 9, y: 1.5, z: 2 },
          { x: 0, y: 1.6, z: 18 },
        ]);
        break;

      case 28:
        this.locationActivityTag = 'dubai_fountain_spectators';
        this.buildFlashSparkles([
          { x: -3.2, y: 1.6, z: 14 },
          { x: 3.2, y: 1.6, z: 14 },
          { x: 0, y: 1.6, z: 3 },
        ]);
        break;

      case 29:
        this.locationActivityTag = 'venice_gondola_carnival';
        this.buildFlashSparkles([
          { x: -8, y: 1.5, z: -11 },
          { x: 8, y: 1.5, z: -11 },
          { x: 0, y: 1.6, z: 18 },
        ]);
        this.buildCelebrationConfetti(0, 12, [0xfbbf24, 0xdc2626, 0x0ea5e9, 0xfef3c7], 10);
        break;

      case 30:
        this.locationActivityTag = 'shibuya_neon_scramble';
        this.buildFlashSparkles([
          { x: -8, y: 1.5, z: 4 },
          { x: 8, y: 1.5, z: 4 },
          { x: 0, y: 1.6, z: 21 },
        ]);
        this.buildCelebrationConfetti(0, 24, [0xf472b6, 0x22d3ee, 0xfde047, 0xfbcfe8], 10);
        break;

      default:
        this.locationActivityTag = 'classic_village_comedy';
        break;
    }
  }

  private buildMovingTrolleys(
    routes: Array<Array<{ x: number; z: number }>>,
    isLuggage: boolean,
  ): void {
    const metalMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: isLuggage ? 0xcbd5e1 : 0xb8c4d0,
        roughness: 0.34,
        metalness: 0.78,
      }),
    );
    const handleMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: isLuggage ? 0x0284c7 : 0xdc2626,
        roughness: 0.45,
      }),
    );
    const wheelMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }),
    );
    const itemColors = [0xf59e0b, 0x2563eb, 0x16a34a, 0xef4444, 0x9333ea];

    const baseGeo = this.trackGeo(new THREE.BoxGeometry(0.68, 0.08, 1.02));
    const railSideGeo = this.trackGeo(new THREE.BoxGeometry(0.04, 0.44, 1.0));
    const railEndGeo = this.trackGeo(new THREE.BoxGeometry(0.68, 0.44, 0.04));
    const handleGeo = this.trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8));
    const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8));
    const cargoGeo = this.trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.56));

    for (let rIdx = 0; rIdx < routes.length; rIdx++) {
      const cleanRoute = routes[rIdx].map((pt) => this.findClearSpot(pt.x, pt.z, 0.72));
      const start = cleanRoute[0];
      const next = cleanRoute[1] ?? start;
      const rotY = Math.atan2(next.x - start.x, next.z - start.z);

      const root = new THREE.Group();
      root.position.set(start.x, 0, start.z);
      root.rotation.y = rotY;

      const base = new THREE.Mesh(baseGeo, metalMat);
      base.position.y = isLuggage ? 0.2 : 0.44;
      base.castShadow = true;
      root.add(base);

      if (isLuggage) {
        // Airport flatbed luggage cart with stacked colorful suitcases!
        const uprightL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.045, 0.96, 0.045)), metalMat);
        uprightL.position.set(-0.3, 0.66, -0.46);
        const uprightR = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.045, 0.96, 0.045)), metalMat);
        uprightR.position.set(0.3, 0.66, -0.46);
        const suitMat1 = this.trackMat(
          new THREE.MeshStandardMaterial({ color: itemColors[rIdx % itemColors.length], roughness: 0.48 }),
        );
        const suitMat2 = this.trackMat(
          new THREE.MeshStandardMaterial({ color: itemColors[(rIdx + 2) % itemColors.length], roughness: 0.52 }),
        );
        const suit1 = new THREE.Mesh(cargoGeo, suitMat1);
        suit1.position.set(0, 0.42, 0.06);
        suit1.castShadow = true;
        const suit2 = new THREE.Mesh(cargoGeo, suitMat2);
        suit2.scale.set(0.84, 0.76, 0.78);
        suit2.position.set(0.02, 0.72, 0.04);
        suit2.rotation.y = 0.14;
        root.add(uprightL, uprightR, suit1, suit2);
      } else {
        // Supermarket/Mall basket trolley with colorful groceries inside
        const leftWall = new THREE.Mesh(railSideGeo, metalMat);
        leftWall.position.set(-0.33, 0.68, 0);
        const rightWall = new THREE.Mesh(railSideGeo, metalMat);
        rightWall.position.set(0.33, 0.68, 0);
        const frontWall = new THREE.Mesh(railEndGeo, metalMat);
        frontWall.position.set(0, 0.68, 0.49);
        const backWall = new THREE.Mesh(railEndGeo, metalMat);
        backWall.position.set(0, 0.68, -0.49);

        const boxMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: itemColors[(rIdx + 1) % itemColors.length], roughness: 0.65 }),
        );
        const cargo = new THREE.Mesh(cargoGeo, boxMat);
        cargo.scale.set(0.75, 0.75, 0.72);
        cargo.position.set(0, 0.64, 0.05);
        root.add(leftWall, rightWall, frontWall, backWall, cargo);
      }

      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, isLuggage ? 1.08 : 0.96, -0.54);
      root.add(handle);

      const wheels: THREE.Mesh[] = [];
      for (const [wx, wz] of [
        [-0.28, 0.38],
        [0.28, 0.38],
        [-0.28, -0.38],
        [0.28, -0.38],
      ]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.09, wz);
        root.add(w);
        wheels.push(w);
      }

      this.group.add(root);
      this.trolleys.push({
        root,
        wheels,
        waypoints: cleanRoute,
        wpIndex: 1 % cleanRoute.length,
        x: start.x,
        z: start.z,
        rotY,
        speed: isLuggage ? 1.85 : 1.7 + rIdx * 0.25,
        wobblePhase: rIdx * 1.9,
        radius: 0.62,
        isLuggage,
        soundCooldown: 2 + rIdx * 2,
        minQuality: rIdx === 0 ? 'low' : rIdx === 1 ? 'medium' : 'high',
      });
    }
  }

  private buildMallPhotoBooth(
    id: string,
    x: number,
    z: number,
    floorY: number,
    rotY: number,
  ): void {
    const spot = this.findClearSpot(x, z, 1.05);
    const root = new THREE.Group();
    root.position.set(spot.x, floorY, spot.z);
    root.rotation.y = rotY;

    const frameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.38, metalness: 0.2 }),
    );
    const trimMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.45 }),
    );
    const curtainMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
    );
    const flashMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfffce8,
        transparent: true,
        opacity: 0.92,
      }),
    );

    const wallBack = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 2.35, 0.14)), frameMat);
    wallBack.position.set(0, 1.18, -0.78);
    wallBack.castShadow = true;
    const wallL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 2.35, 1.65)), frameMat);
    wallL.position.set(-0.82, 1.18, 0);
    wallL.castShadow = true;
    const wallR = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 2.35, 1.65)), frameMat);
    wallR.position.set(0.82, 1.18, 0);
    wallR.castShadow = true;
    const roof = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.88, 0.22, 1.78)), frameMat);
    roof.position.set(0, 2.42, 0);
    const signBar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.65, 0.28, 0.14)), trimMat);
    signBar.position.set(0, 2.62, 0.78);
    const curtain = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.62, 2.05, 0.06)), curtainMat);
    curtain.position.set(-0.46, 1.12, 0.76);

    const flashMesh = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(1.3, 1.4)), flashMat);
    flashMesh.position.set(0, 1.42, -0.68);
    flashMesh.visible = false;

    root.add(wallBack, wallL, wallR, roof, signBar, curtain, flashMesh);
    this.group.add(root);

    this.photoBooths.push({
      id,
      root,
      x: spot.x,
      z: spot.z,
      floorY,
      rotY,
      halfW: 0.92,
      halfD: 0.88,
      flashMesh,
      flashTimer: 0,
      cooldown: 0,
      triggerCount: 0,
    });
  }

  private buildStadiumCrowdWave(): void {
    // 24 lively spectator Mexican-wave clusters ringing the Cricket Stadium tiers!
    const bandGeo = this.trackGeo(new THREE.BoxGeometry(4.2, 1.15, 1.6));
    const palette = [0x2563eb, 0xf59e0b, 0xef4444, 0x22c55e, 0x38bdf8, 0xfbbf24];
    const bandCount = 24;
    const standRadius = 40.5;
    const baseY = 5.4;

    for (let i = 0; i < bandCount; i++) {
      const angle = (i / bandCount) * Math.PI * 2;
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: palette[i % palette.length],
          roughness: 0.7,
        }),
      );
      const mesh = new THREE.Mesh(bandGeo, mat);
      mesh.position.set(
        Math.sin(angle) * standRadius,
        baseY,
        Math.cos(angle) * standRadius,
      );
      mesh.rotation.y = angle + Math.PI;
      this.group.add(mesh);
      this.stadiumWaveBands.push({ mesh, angle, baseY });
    }
  }

  private buildBeachBalls(): void {
    const ballGeo = this.trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
    const stripeGeo = this.trackGeo(new THREE.TorusGeometry(0.415, 0.045, 6, 14));
    const ballPairs: Array<{ ax: number; az: number; bx: number; bz: number; c1: number; c2: number; q: QualityTier }> = [
      { ax: -11, az: 16, bx: -3, bz: 20, c1: 0xef4444, c2: 0xfef08a, q: 'low' },
      { ax: 4, az: 17, bx: 13, bz: 14, c1: 0x3b82f6, c2: 0xffffff, q: 'medium' },
      { ax: -14, az: 24, bx: 2, bz: 26, c1: 0x22c55e, c2: 0xf97316, q: 'high' },
    ];

    for (let i = 0; i < ballPairs.length; i++) {
      const bp = ballPairs[i];
      const a = this.findClearSpot(bp.ax, bp.az, 0.6);
      const b = this.findClearSpot(bp.bx, bp.bz, 0.6);
      const mat1 = this.trackMat(new THREE.MeshStandardMaterial({ color: bp.c1, roughness: 0.32 }));
      const mat2 = this.trackMat(new THREE.MeshStandardMaterial({ color: bp.c2, roughness: 0.32 }));
      const mesh = new THREE.Mesh(ballGeo, mat1);
      const stripe1 = new THREE.Mesh(stripeGeo, mat2);
      const stripe2 = new THREE.Mesh(stripeGeo, mat2);
      stripe2.rotation.y = Math.PI / 2;
      mesh.add(stripe1, stripe2);
      mesh.position.set(a.x, 0.45, a.z);
      mesh.castShadow = true;
      this.group.add(mesh);

      this.beachBalls.push({
        mesh,
        aX: a.x,
        aZ: a.z,
        bX: b.x,
        bZ: b.z,
        phase: i * 0.42,
        speed: 0.48 + i * 0.08,
        peakY: 2.8 + i * 0.4,
        bouncedLastHalf: -1,
        minQuality: bp.q,
      });
    }
  }

  private buildCelebrationConfetti(
    cx: number,
    cz: number,
    colors: number[],
    count: number,
  ): void {
    const geo = this.trackGeo(new THREE.PlaneGeometry(0.18, 0.18));
    for (let i = 0; i < count; i++) {
      const mat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: colors[i % colors.length],
          side: THREE.DoubleSide,
        }),
      );
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / count) * Math.PI * 2;
      const radius = 1.5 + (i % 5) * 1.4;
      const y = 1.8 + (i % 4) * 0.9;
      mesh.position.set(cx + Math.cos(angle) * radius, y, cz + Math.sin(angle) * radius);
      this.group.add(mesh);
      this.confetti.push({
        mesh,
        centerX: cx,
        centerZ: cz,
        angle,
        radius,
        y,
        vy: 0.55 + (i % 3) * 0.22,
        spin: 2.2 + (i % 4) * 0.7,
        minQuality: i < 4 ? 'low' : i < 10 ? 'medium' : 'high',
      });
    }
  }

  private buildFlashSparkles(spots: Array<{ x: number; y: number; z: number }>): void {
    const geo = this.trackGeo(new THREE.OctahedronGeometry(0.19, 0));
    const mat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfffde7,
        transparent: true,
        opacity: 0.9,
      }),
    );
    for (let i = 0; i < spots.length; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(spots[i].x, spots[i].y, spots[i].z);
      mesh.visible = false;
      this.group.add(mesh);
      this.flashSparkles.push({
        mesh,
        timer: 0,
        cooldown: 3.5 + i * 3.8,
        seed: this.levelId * 13 + i * 19,
      });
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    this.applyQualityVisibility();
  }

  private applyQualityVisibility(): void {
    const rank = QUALITY_RANK[this.quality];
    for (let i = 0; i < this.pigeons.length; i++) {
      this.pigeons[i].root.visible = QUALITY_RANK[this.pigeons[i].minQuality] <= rank;
    }
    for (let i = 0; i < this.rollingHats.length; i++) {
      if (QUALITY_RANK[this.rollingHats[i].minQuality] > rank) {
        this.rollingHats[i].root.visible = false;
      }
    }
    for (let i = 0; i < this.flyingPapers.length; i++) {
      this.flyingPapers[i].mesh.visible = QUALITY_RANK[this.flyingPapers[i].minQuality] <= rank;
    }
    for (let i = 0; i < this.trolleys.length; i++) {
      this.trolleys[i].root.visible = QUALITY_RANK[this.trolleys[i].minQuality] <= rank;
    }
    for (let i = 0; i < this.beachBalls.length; i++) {
      this.beachBalls[i].mesh.visible = QUALITY_RANK[this.beachBalls[i].minQuality] <= rank;
    }
    for (let i = 0; i < this.confetti.length; i++) {
      this.confetti[i].mesh.visible = QUALITY_RANK[this.confetti[i].minQuality] <= rank;
    }
  }

  /**
   * Solid collision resolution against dynamic moving trolleys and photo booth walls
   * so players never clip through interactive world objects and never get trapped.
   */
  public resolveDynamicPropCollisions(pos: THREE.Vector3, radius: number): boolean {
    let hit = false;
    const rank = QUALITY_RANK[this.quality];

    // 1. Moving shopping / luggage trolleys (circle push-out at ground floor)
    if (pos.y < 1.25) {
      for (let i = 0; i < this.trolleys.length; i++) {
        const tr = this.trolleys[i];
        if (QUALITY_RANK[tr.minQuality] > rank) continue;
        const dx = pos.x - tr.x;
        const dz = pos.z - tr.z;
        const minDist = radius + tr.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          if (d > 0.001) {
            const push = minDist - d + 0.01;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          } else {
            pos.x += minDist;
          }
          hit = true;
        }
      }
    }

    // 2. Mall photo booth back & side walls (front entrance remains open so players can step inside!)
    for (let i = 0; i < this.photoBooths.length; i++) {
      const b = this.photoBooths[i];
      if (pos.y > b.floorY + 2.4 || pos.y + 1.5 < b.floorY) continue;
      const relX = pos.x - b.x;
      const relZ = pos.z - b.z;
      if (relX * relX + relZ * relZ > 4.5 * 4.5) continue;

      const sinY = Math.sin(b.rotY);
      const cosY = Math.cos(b.rotY);
      let lx = relX * cosY - relZ * sinY;
      let lz = relX * sinY + relZ * cosY;
      let boothHit = false;

      // Solid back wall at local z = -0.78 (thickness 0.18)
      if (Math.abs(lx) < b.halfW + radius && lz < -0.62 + radius && lz > -0.96 - radius) {
        lz = lz >= -0.78 ? -0.62 + radius : -0.96 - radius;
        boothHit = true;
      }
      // Solid left wall at local x = -0.82
      if (Math.abs(lz) < b.halfD + radius && lx < -0.72 + radius && lx > -0.94 - radius) {
        lx = lx >= -0.82 ? -0.72 + radius : -0.94 - radius;
        boothHit = true;
      }
      // Solid right wall at local x = +0.82
      if (Math.abs(lz) < b.halfD + radius && lx > 0.72 - radius && lx < 0.94 + radius) {
        lx = lx <= 0.82 ? 0.72 - radius : 0.94 + radius;
        boothHit = true;
      }

      if (boothHit) {
        pos.x = b.x + lx * cosY + lz * sinY;
        pos.z = b.z - lx * sinY + lz * cosY;
        hit = true;
      }
    }

    return hit;
  }

  /**
   * Advances all dynamic world comedy events smoothly with zero per-frame allocations.
   * Strictly respects `playerIsHiding`: hiding players NEVER spook pigeons or trigger
   * photo booths, guaranteeing hidden players are NEVER revealed to seekers!
   */
  public update(
    dt: number,
    cameraPos: THREE.Vector3,
    playerPos?: THREE.Vector3 | null,
    playerIsHiding = false,
    onSound?: DynamicWorldSoundCallback,
  ): void {
    if (this.disposed) return;
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.simTime += safeDt;
    this.frameCounter++;

    const rank = QUALITY_RANK[this.quality];
    const visiblePlayer = Boolean(playerPos) && !playerIsHiding;
    const px = visiblePlayer && playerPos ? playerPos.x : 9999;
    const pz = visiblePlayer && playerPos ? playerPos.z : 9999;
    const camX = cameraPos.x;
    const camZ = cameraPos.z;

    // 0. Random ambient event scheduler (harmless, optional bursts every 10–18s)
    this.ambientEventTimer -= safeDt;
    if (this.ambientEventTimer <= 0) {
      this.ambientEventsTriggered++;
      this.ambientEventTimer =
        10.5 + hashDet(this.levelId * 41, this.ambientEventsTriggered) * 8.5;
      // Trigger a breeze gust for a rolling hat, a wedding/carnival confetti swirl, or stadium wave!
      for (let i = 0; i < this.rollingHats.length; i++) {
        const h = this.rollingHats[i];
        if (!h.active && QUALITY_RANK[h.minQuality] <= rank) {
          h.active = true;
          h.phase = 0;
          break;
        }
      }
      if (this.confetti.length > 0) {
        this.confettiBurstTimer = 4.2;
      }
    }

    // 1. Update scattering pigeons (ignore hiding players!)
    const pigeonSpookSq = 4.2 * 4.2;
    for (let i = 0; i < this.pigeons.length; i++) {
      const p = this.pigeons[i];
      if (QUALITY_RANK[p.minQuality] > rank) continue;

      if (p.state === 'peck' || p.state === 'walk') {
        if (visiblePlayer) {
          const dx = p.x - px;
          const dz = p.z - pz;
          const dSq = dx * dx + dz * dz;
          if (dSq < pigeonSpookSq) {
            p.state = 'fly_away';
            p.flightT = 0;
            p.startX = p.x;
            p.startZ = p.z;
            const goingAlt =
              Math.hypot(p.x - p.homeX, p.z - p.homeZ) <
              Math.hypot(p.x - p.altX, p.z - p.altZ);
            p.targetX = goingAlt ? p.altX : p.homeX;
            p.targetZ = goingAlt ? p.altZ : p.homeZ;
            p.rotY = Math.atan2(p.targetX - p.startX, p.targetZ - p.startZ);
            if (onSound) {
              const dist = Math.hypot(p.x - camX, p.z - camZ);
              onSound('pigeon_flutter', dist);
            }
            continue;
          }
        }

        p.timer -= safeDt;
        if (p.timer <= 0) {
          p.state = p.state === 'peck' ? 'walk' : 'peck';
          p.timer = 1.6 + hashDet(p.seed, Math.floor(this.simTime)) * 2.4;
          p.rotY += (hashDet(p.seed + 3, Math.floor(this.simTime * 2)) - 0.5) * 2.2;
        }

        if (p.state === 'peck') {
          const peck = Math.max(0, Math.sin(this.simTime * 9.5 + p.seed));
          p.head.rotation.x = 0.25 + peck * 0.72;
          p.leftWing.rotation.z = 0.1;
          p.rightWing.rotation.z = -0.1;
        } else {
          const stepX = p.x + Math.sin(p.rotY) * 0.55 * safeDt;
          const stepZ = p.z + Math.cos(p.rotY) * 0.55 * safeDt;
          const anchorX =
            Math.hypot(p.x - p.homeX, p.z - p.homeZ) < 4.5 ? p.homeX : p.altX;
          const anchorZ =
            Math.hypot(p.x - p.homeX, p.z - p.homeZ) < 4.5 ? p.homeZ : p.altZ;
          if (Math.hypot(stepX - anchorX, stepZ - anchorZ) < 2.2) {
            p.x = stepX;
            p.z = stepZ;
          } else {
            p.rotY = Math.atan2(anchorX - p.x, anchorZ - p.z);
          }
          p.head.rotation.x = Math.sin(this.simTime * 11 + p.seed) * 0.28;
          p.leftWing.rotation.z = 0.08;
          p.rightWing.rotation.z = -0.08;
        }
        p.y = 0;
        p.root.position.set(p.x, 0, p.z);
        p.root.rotation.set(0, p.rotY, 0);
      } else {
        // Flying high in a smooth comical arc with rapid flapping wings!
        p.flightT += safeDt / p.flightDur;
        if (p.flightT >= 1) {
          p.x = p.targetX;
          p.z = p.targetZ;
          p.y = 0;
          p.state = 'peck';
          p.timer = 2.2 + (p.seed % 3);
          p.root.position.set(p.x, 0, p.z);
          p.root.rotation.set(0, p.rotY, 0);
          p.leftWing.rotation.z = 0.08;
          p.rightWing.rotation.z = -0.08;
        } else {
          const u = p.flightT;
          const arcSwirl = Math.sin(u * Math.PI) * 2.1 * (p.seed % 2 === 0 ? 1 : -1);
          const perpX = -Math.cos(p.rotY);
          const perpZ = Math.sin(p.rotY);
          p.x = THREE.MathUtils.lerp(p.startX, p.targetX, u) + perpX * arcSwirl;
          p.z = THREE.MathUtils.lerp(p.startZ, p.targetZ, u) + perpZ * arcSwirl;
          p.y = Math.sin(u * Math.PI) * p.peakY;
          p.root.position.set(p.x, p.y, p.z);
          p.root.rotation.set(-Math.cos(u * Math.PI) * 0.35, p.rotY, arcSwirl * 0.08);
          const flap = Math.sin(this.simTime * 28 + p.seed) * 0.92;
          p.leftWing.rotation.z = flap;
          p.rightWing.rotation.z = -flap;
          p.head.rotation.x = -0.15;
        }
      }
    }

    // 2. Update wind-blown rolling hats
    for (let i = 0; i < this.rollingHats.length; i++) {
      const h = this.rollingHats[i];
      if (QUALITY_RANK[h.minQuality] > rank) continue;
      if (!h.active) {
        h.cooldown -= safeDt;
        if (h.cooldown <= 0) {
          h.active = true;
          h.phase = 0;
        }
        h.root.visible = false;
        continue;
      }
      h.root.visible = true;
      h.phase += safeDt * h.speed;
      if (h.phase >= h.travelDist) {
        h.active = false;
        h.cooldown = 8.5 + hashDet(this.levelId + i * 7, this.frameCounter) * 9.0;
        h.root.visible = false;
        continue;
      }
      const distAlong = h.phase - h.travelDist * 0.5;
      const wobble = Math.sin(h.phase * 1.4) * 0.65;
      const perpX = -h.dirZ;
      const perpZ = h.dirX;
      const hx = h.centerX + h.dirX * distAlong + perpX * wobble;
      const hz = h.centerZ + h.dirZ * distAlong + perpZ * wobble;
      const hop = Math.abs(Math.sin(h.phase * 2.8)) * 0.14;
      h.root.position.set(hx, 0.28 + hop, hz);
      h.root.rotation.y = Math.atan2(h.dirX, h.dirZ);
      h.root.rotation.x += safeDt * 7.8;
    }

    // 3. Update fluttering flying papers (throttled every 2nd frame on low quality)
    const runPapers = this.quality !== 'low' || this.frameCounter % 2 === 0;
    if (runPapers) {
      const paperDt = this.quality === 'low' ? safeDt * 2 : safeDt;
      for (let i = 0; i < this.flyingPapers.length; i++) {
        const fp = this.flyingPapers[i];
        if (QUALITY_RANK[fp.minQuality] > rank) continue;
        fp.phase += paperDt * fp.speed;
        const a = fp.phase;
        const x = fp.centerX + Math.cos(a) * fp.radius;
        const z = fp.centerZ + Math.sin(a * 1.3 + fp.seed) * fp.radius;
        const y = fp.baseY + Math.sin(a * 2.1 + fp.seed) * 0.72;
        fp.mesh.position.set(x, Math.max(0.35, y), z);
        fp.mesh.rotation.set(
          Math.sin(a * 3.4) * 0.85,
          a * 1.9,
          Math.cos(a * 2.7) * 0.72,
        );
      }
    }

    // 4. Update moving shopping & luggage trolleys
    for (let i = 0; i < this.trolleys.length; i++) {
      const tr = this.trolleys[i];
      if (QUALITY_RANK[tr.minQuality] > rank) continue;

      const wp = tr.waypoints[tr.wpIndex];
      const toX = wp.x - tr.x;
      const toZ = wp.z - tr.z;
      const dist = Math.hypot(toX, toZ);
      if (dist < 0.7) {
        tr.wpIndex = (tr.wpIndex + 1) % tr.waypoints.length;
      } else {
        const dirX = toX / dist;
        const dirZ = toZ / dist;
        const targetRot = Math.atan2(dirX, dirZ);
        let diff = targetRot - tr.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        tr.rotY += diff * (1 - Math.exp(-5.5 * safeDt));

        tr.wobblePhase += safeDt * 6.4;
        const step = tr.speed * safeDt;
        tr.x += Math.sin(tr.rotY) * step;
        tr.z += Math.cos(tr.rotY) * step;
        tr.root.position.set(tr.x, 0, tr.z);
        tr.root.rotation.y = tr.rotY + Math.sin(tr.wobblePhase) * 0.06;
        tr.root.rotation.z = Math.sin(tr.wobblePhase * 1.3) * 0.025;

        for (let w = 0; w < tr.wheels.length; w++) {
          tr.wheels[w].rotation.x += step * 8.5;
        }
      }

      tr.soundCooldown -= safeDt;
      if (tr.soundCooldown <= 0 && onSound) {
        const dCam = Math.hypot(tr.x - camX, tr.z - camZ);
        if (dCam < 16) {
          onSound('trolley_rattle', dCam);
        }
        tr.soundCooldown = 6.5 + i * 2.2;
      }
    }

    // 5. Update Mall Photo Booths (harmless flash when a visible player steps in!)
    for (let i = 0; i < this.photoBooths.length; i++) {
      const b = this.photoBooths[i];
      if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - safeDt);
      if (b.flashTimer > 0) {
        b.flashTimer = Math.max(0, b.flashTimer - safeDt);
        b.flashMesh.visible = b.flashTimer > 0;
        const scale = 0.85 + (b.flashTimer / 0.35) * 0.35;
        b.flashMesh.scale.set(scale, scale, 1);
      } else if (b.flashMesh.visible) {
        b.flashMesh.visible = false;
      }

      if (visiblePlayer && b.cooldown <= 0) {
        const d = Math.hypot(px - b.x, pz - b.z);
        if (d < 1.35) {
          b.flashTimer = 0.35;
          b.cooldown = 4.2;
          b.triggerCount++;
          b.flashMesh.visible = true;
          if (onSound) {
            onSound('selfie_flash', Math.hypot(b.x - camX, b.z - camZ));
          }
        }
      }
    }

    // 6. Update Cricket Stadium Crowd Mexican Wave (Level 17)
    if (this.stadiumWaveBands.length > 0) {
      if (this.stadiumWaveProgress < 0) {
        this.stadiumWaveCooldown -= safeDt;
        if (this.stadiumWaveCooldown <= 0) {
          this.stadiumWaveProgress = 0;
          if (onSound) {
            onSound('crowd_wave', Math.hypot(camX, camZ) * 0.4);
          }
        }
      } else {
        this.stadiumWaveProgress += safeDt * 0.32;
        if (this.stadiumWaveProgress >= 1.35) {
          this.stadiumWaveProgress = -1;
          this.stadiumWaveCooldown = 12.0 + hashDet(17, this.frameCounter) * 7.5;
          for (let i = 0; i < this.stadiumWaveBands.length; i++) {
            const band = this.stadiumWaveBands[i];
            band.mesh.position.y = band.baseY;
            band.mesh.scale.y = 1;
          }
        } else {
          const waveAngle = this.stadiumWaveProgress * Math.PI * 2;
          for (let i = 0; i < this.stadiumWaveBands.length; i++) {
            const band = this.stadiumWaveBands[i];
            let delta = band.angle - waveAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            const lift = Math.max(0, Math.cos(Math.min(Math.PI * 0.5, Math.abs(delta) * 2.1)));
            band.mesh.position.y = band.baseY + lift * 2.25;
            band.mesh.scale.y = 1 + lift * 0.72;
          }
        }
      }
    }

    // 7. Update Rio Beach Balls (Level 25)
    for (let i = 0; i < this.beachBalls.length; i++) {
      const bb = this.beachBalls[i];
      if (QUALITY_RANK[bb.minQuality] > rank) continue;
      bb.phase = (bb.phase + safeDt * bb.speed) % 2;
      const forward = bb.phase < 1;
      const u = forward ? bb.phase : bb.phase - 1;
      const x = forward
        ? THREE.MathUtils.lerp(bb.aX, bb.bX, u)
        : THREE.MathUtils.lerp(bb.bX, bb.aX, u);
      const z = forward
        ? THREE.MathUtils.lerp(bb.aZ, bb.bZ, u)
        : THREE.MathUtils.lerp(bb.bZ, bb.aZ, u);
      const y = 0.42 + Math.sin(u * Math.PI) * bb.peakY;
      bb.mesh.position.set(x, y, z);
      bb.mesh.rotation.x += safeDt * 3.8;
      bb.mesh.rotation.z += safeDt * 2.4;

      const halfBucket = forward ? 0 : 1;
      if (halfBucket !== bb.bouncedLastHalf) {
        bb.bouncedLastHalf = halfBucket;
        if (onSound) {
          const d = Math.hypot(x - camX, z - camZ);
          if (d < 20) onSound('beach_bounce', d);
        }
      }
    }

    // 8. Update Wedding Marigold / Parade / Carnival Confetti
    if (this.confetti.length > 0) {
      if (this.confettiBurstTimer > 0) {
        this.confettiBurstTimer = Math.max(0, this.confettiBurstTimer - safeDt);
      }
      const speedMul = this.confettiBurstTimer > 0 ? 1.85 : 0.9;
      for (let i = 0; i < this.confetti.length; i++) {
        const cf = this.confetti[i];
        if (QUALITY_RANK[cf.minQuality] > rank) continue;
        cf.y -= cf.vy * speedMul * safeDt;
        cf.angle += safeDt * 0.65 * speedMul;
        if (cf.y < 0.25) {
          cf.y = 4.2 + (i % 4) * 0.55;
        }
        cf.mesh.position.set(
          cf.centerX + Math.cos(cf.angle) * cf.radius,
          cf.y,
          cf.centerZ + Math.sin(cf.angle) * cf.radius,
        );
        cf.mesh.rotation.x += safeDt * cf.spin;
        cf.mesh.rotation.y += safeDt * (cf.spin * 0.8);
      }
    }

    // 9. Update Landmark Tourist Camera Flash Sparkles (L16, L18, L21, L24)
    for (let i = 0; i < this.flashSparkles.length; i++) {
      const sp = this.flashSparkles[i];
      if (sp.timer > 0) {
        sp.timer = Math.max(0, sp.timer - safeDt);
        sp.mesh.visible = sp.timer > 0;
        const s = 0.6 + (sp.timer / 0.22) * 1.1;
        sp.mesh.scale.setScalar(s);
        sp.mesh.rotation.y += safeDt * 12;
      } else {
        sp.cooldown -= safeDt;
        if (sp.cooldown <= 0) {
          sp.timer = 0.22;
          sp.cooldown = 5.5 + hashDet(sp.seed, this.frameCounter) * 7.5;
          sp.mesh.visible = true;
          if (onSound) {
            const d = Math.hypot(
              sp.mesh.position.x - camX,
              sp.mesh.position.z - camZ,
            );
            if (d < 18) onSound('selfie_flash', d);
          }
        }
      }
    }
  }

  public getDebugSummary(): DynamicWorldDebugSummary {
    let flyingPigeons = 0;
    for (let i = 0; i < this.pigeons.length; i++) {
      if (this.pigeons[i].state === 'fly_away' || this.pigeons[i].state === 'return') {
        flyingPigeons++;
      }
    }
    let photoTriggers = 0;
    for (let i = 0; i < this.photoBooths.length; i++) {
      photoTriggers += this.photoBooths[i].triggerCount;
    }
    return {
      levelId: this.levelId,
      pigeonCount: this.pigeons.length,
      flyingPigeonCount: flyingPigeons,
      rollingHatCount: this.rollingHats.length,
      flyingPaperCount: this.flyingPapers.length,
      movingTrolleyCount: this.trolleys.length,
      photoBoothCount: this.photoBooths.length,
      photoBoothTriggers: photoTriggers,
      stadiumWaveCount: this.stadiumWaveBands.length,
      stadiumWaveActive: this.stadiumWaveProgress >= 0,
      beachBallCount: this.beachBalls.length,
      confettiCount: this.confetti.length,
      ambientEventsTriggered: this.ambientEventsTriggered,
      locationActivityTag: this.locationActivityTag,
    };
  }

  public getTrolleyPositions(): Array<{ x: number; z: number; radius: number }> {
    return this.trolleys.map((t) => ({ x: t.x, z: t.z, radius: t.radius }));
  }

  public getPhotoBoothPositions(): Array<{ id: string; x: number; z: number }> {
    return this.photoBooths.map((b) => ({ id: b.id, x: b.x, z: b.z }));
  }

  public dispose(): void {
    this.disposed = true;
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.group.clear();
  }
}
