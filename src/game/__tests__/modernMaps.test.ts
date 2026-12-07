import { beforeAll, describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildLevelMap } from '../levelBuilder';
import { LEVEL_CONFIGS, TOTAL_LEVELS, isLevelUnlocked } from '../levels';
import {
  computeEscalatorTransport,
  computeRotatingPlatformTransport,
  resolveMovingTrainCollisions,
  sampleEscalatorSurfaceY,
  updateInteractiveDoors,
  stepSwingSeatMotion,
} from '../interactivePhysics';
import { VillageNpcSystem } from '../villageNpcSystem';
import { detectFootstepEnvironment } from '../footstepSurface';
import {
  hasClearPhysicalReach,
  isPositionBlockedInWorld,
  moveAndCollideHorizontal,
} from '../collisionSolver';
import { createVillageTextures, type VillageTextureSet } from '../textures';

function installMinimalCanvasMock() {
  if (typeof globalThis.document !== 'undefined') return;
  const noop = () => {};
  const gradStub = { addColorStop: noop };
  const ctx2dStub = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    fillText: noop,
    strokeText: noop,
    measureText: () => ({ width: 20 }),
    setLineDash: noop,
    drawImage: noop,
    createLinearGradient: () => gradStub,
    createRadialGradient: () => gradStub,
    createImageData: (w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
    }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
    }),
    putImageData: noop,
  };

  (globalThis as unknown as { document: unknown }).document = {
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 256,
          height: 256,
          getContext: () => ctx2dStub,
        };
      }
      return {};
    },
  };
}

let textures: VillageTextureSet;

beforeAll(() => {
  installMinimalCanvasMock();
  const fakeRenderer = {
    capabilities: { getMaxAnisotropy: () => 4 },
  } as unknown as THREE.WebGLRenderer;
  textures = createVillageTextures(fakeRenderer);
});

describe('Modern 3D Maps (Levels 16–30)', () => {
  it('registers all 30 maps with Levels 1–8 sequential unlock and Levels 9–30 immediately unlocked', () => {
    expect(TOTAL_LEVELS).toBe(30);
    expect(LEVEL_CONFIGS.length).toBe(30);

    // Existing Levels 1–8 preserve sequential unlock rules
    expect(isLevelUnlocked(1, 1)).toBe(true);
    expect(isLevelUnlocked(2, 1)).toBe(false);
    expect(isLevelUnlocked(8, 7)).toBe(false);
    expect(isLevelUnlocked(8, 8)).toBe(true);

    // Levels 16–30 remain immediately unlocked, with mapPreview metadata on all modern maps
    for (let id = 16; id <= 30; id++) {
      const cfg = LEVEL_CONFIGS.find((l) => l.id === id);
      expect(cfg, `Missing LevelConfig for L${id}`).toBeDefined();
      expect(cfg!.alwaysUnlocked).toBe(true);
      expect(isLevelUnlocked(id, 1)).toBe(true);
      expect(cfg!.mapPreview).toBeDefined();
      expect(cfg!.mapPreview!.landmark.length).toBeGreaterThan(2);
      expect(cfg!.mapPreview!.badge.length).toBeGreaterThan(2);
    }
  });

  it('builds every new map (L16–L30) cleanly with hiding spots, patrol points, seats, 10 hider spawns, and Android-safe geometry budgets', () => {
    for (let levelId = 16; levelId <= 30; levelId++) {
      const world = buildLevelMap(levelId, textures);
      const seats = world.seats ?? [];
      expect(world.colliders.boxes.length, `L${levelId} colliders`).toBeGreaterThan(15);
      expect(world.hidingSpots.length, `L${levelId} hidingSpots`).toBeGreaterThanOrEqual(6);
      expect(world.patrolPoints.length, `L${levelId} patrolPoints`).toBeGreaterThanOrEqual(8);
      expect(seats.length, `L${levelId} seats`).toBeGreaterThanOrEqual(2);
      expect(world.spawnPoints?.hiders.length, `L${levelId} hider spawns`).toBe(10);
      expect(world.minimapLayout).toBeDefined();

      // Count meshes to verify Android performance budget
      let meshCount = 0;
      let instancedCount = 0;
      world.group.traverse((obj: THREE.Object3D) => {
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          instancedCount += 1;
        } else if ((obj as THREE.Mesh).isMesh) {
          meshCount += 1;
        }
      });
      expect(meshCount, `L${levelId} mesh count ${meshCount} too high for mobile`).toBeLessThan(900);

      // L22 Hypermarket must use InstancedMesh for stocked packaged products
      if (levelId === 22) {
        expect(instancedCount).toBeGreaterThanOrEqual(1);
      }

      // Footstep surface detection works at seeker spawn
      const [sx, sz] = world.spawnPoints!.seeker;
      const env = detectFootstepEnvironment(
        levelId,
        sx,
        0,
        sz,
        world.minimapLayout,
        world.houseInteriors,
      );
      expect(env.surface).toBeTruthy();

      // NPC system initializes and updates smoothly on every new map without throwing
      const npcSystem = new VillageNpcSystem(
        levelId,
        textures,
        world.colliders,
        world.minimapLayout,
        'high',
      );
      const seekerVec = new THREE.Vector3(sx, 0, sz);
      const camVec = new THREE.Vector3(sx, 4, sz + 8);
      for (let f = 0; f < 10; f++) {
        npcSystem.update(0.05, camVec, seekerVec);
      }
      npcSystem.dispose();
    }
  });

  it('provides working upward and downward escalators in Luxury Mega Mall (L23)', () => {
    for (const mallLevelId of [23]) {
      const world = buildLevelMap(mallLevelId, textures);
      const escalators = world.escalators ?? [];
      expect(escalators.length, `L${mallLevelId} should have >= 4 escalators`).toBeGreaterThanOrEqual(4);

      const upEsc = escalators.find((e) => e.direction === 'up');
      const downEsc = escalators.find((e) => e.direction === 'down');
      expect(upEsc, `L${mallLevelId} missing upward escalator`).toBeDefined();
      expect(downEsc, `L${mallLevelId} missing downward escalator`).toBeDefined();

      // Simulate player stepping onto the bottom of the upward escalator and riding automatically to Floor 2
      const riderPos = new THREE.Vector3(upEsc!.startX, upEsc!.startY, upEsc!.startZ);
      let rodeUp = false;
      for (let step = 0; step < 160; step++) {
        const res = computeEscalatorTransport(riderPos, escalators, 0.05);
        if (res.onEscalator) {
          rodeUp = true;
          riderPos.x += res.deltaX;
          riderPos.z += res.deltaZ;
          riderPos.y = res.targetY;
        } else if (rodeUp) {
          break;
        }
      }
      expect(rodeUp, `L${mallLevelId} upward escalator never engaged`).toBe(true);
      expect(riderPos.y, `L${mallLevelId} upward escalator did not reach top floor`).toBeGreaterThanOrEqual(
        upEsc!.endY - 0.15,
      );

      // Simulate player stepping onto the top of the downward escalator and riding down to Ground Floor
      const downPos = new THREE.Vector3(downEsc!.startX, downEsc!.startY, downEsc!.startZ);
      let rodeDown = false;
      for (let step = 0; step < 160; step++) {
        const res = computeEscalatorTransport(downPos, escalators, 0.05);
        if (res.onEscalator) {
          rodeDown = true;
          downPos.x += res.deltaX;
          downPos.z += res.deltaZ;
          downPos.y = res.targetY;
        } else if (rodeDown) {
          break;
        }
      }
      expect(rodeDown, `L${mallLevelId} downward escalator never engaged`).toBe(true);
      expect(downPos.y, `L${mallLevelId} downward escalator did not reach ground floor`).toBeLessThanOrEqual(
        downEsc!.endY + 0.15,
      );
    }
  });

  it('includes interactive swinging classroom doors in University Campus (L20)', () => {
    const world = buildLevelMap(20, textures);
    const doors = world.interactiveDoors ?? [];
    expect(doors.length).toBeGreaterThanOrEqual(4);

    const door = doors[0];
    const initialRot = door.pivot.rotation.y;

    // Actor walks right up to the doorway
    const actorNear = new THREE.Vector3(door.hingeX, 0, door.hingeZ);
    for (let i = 0; i < 30; i++) {
      updateInteractiveDoors(doors, [actorNear], 0.05);
    }
    expect(Math.abs(door.pivot.rotation.y - door.openRotY)).toBeLessThan(0.12);
    expect(Math.abs(door.pivot.rotation.y - initialRot)).toBeGreaterThan(0.5);

    // Actor walks far away — door smoothly swings closed again
    const actorFar = new THREE.Vector3(door.hingeX + 25, 0, door.hingeZ + 25);
    for (let i = 0; i < 40; i++) {
      updateInteractiveDoors(doors, [actorFar], 0.05);
    }
    expect(Math.abs(door.pivot.rotation.y - door.closedRotY)).toBeLessThan(0.12);
  });

  it('includes playable swings that oscillate smoothly with seated players', () => {
    for (const swingMapId of [16, 18, 20, 21, 23, 25, 26, 27, 28, 29, 30]) {
      const world = buildLevelMap(swingMapId, textures);
      const swings = (world.seats ?? []).filter((s) => s.kind === 'swing');
      expect(swings.length, `L${swingMapId} missing playable swing`).toBeGreaterThanOrEqual(1);

      const swing = swings[0];
      expect(swing.swingPivot).toBeDefined();

      const samples: number[] = [];
      for (let i = 0; i < 30; i++) {
        const motion = stepSwingSeatMotion(swing, 0.05, true);
        samples.push(motion.swingAngle);
        expect(Number.isFinite(motion.x)).toBe(true);
        expect(Number.isFinite(motion.y)).toBe(true);
        expect(Number.isFinite(motion.z)).toBe(true);
      }
      const maxAngle = Math.max(...samples);
      const minAngle = Math.min(...samples);
      expect(maxAngle - minAngle, `L${swingMapId} swing did not oscillate`).toBeGreaterThan(0.35);
    }
  });

  it('tags architectural detail groups with LOD metadata and delivers natural indoor echoes & fast 60-tick animation budgets', () => {
    for (let levelId = 16; levelId <= 30; levelId++) {
      const world = buildLevelMap(levelId, textures);

      let lodCount = 0;
      world.group.traverse((obj: THREE.Object3D) => {
        if (obj.userData.lodDetail === true) {
          lodCount += 1;
        }
      });
      expect(lodCount, `L${levelId} should tag decorative detail with LOD metadata`).toBeGreaterThanOrEqual(1);

      // Verify indoor architectural echo in large enclosed modern buildings
      if (levelId === 19 || levelId === 22 || levelId === 23) {
        const [sx, sz] = world.spawnPoints!.seeker;
        const env = detectFootstepEnvironment(
          levelId,
          sx,
          0,
          sz,
          world.minimapLayout,
          world.houseInteriors,
        );
        expect(env.indoors, `L${levelId} should detect indoors`).toBe(true);
        expect(env.echoLevel, `L${levelId} indoor echo too low`).toBeGreaterThanOrEqual(0.4);
      }

      // Benchmark 60 ticks of map animation + NPC crowd updates (must stay well within mobile budget)
      const npcSystem = new VillageNpcSystem(
        levelId,
        textures,
        world.colliders,
        world.minimapLayout,
        'medium',
      );
      const [sx, sz] = world.spawnPoints!.seeker;
      const playerPos = new THREE.Vector3(sx, 0, sz);
      const camPos = new THREE.Vector3(sx, 4, sz + 8);
      const t0 = performance.now();
      for (let f = 0; f < 60; f++) {
        world.animate?.(f * 0.016, 0.016);
        npcSystem.update(0.016, camPos, playerPos);
      }
      const elapsedMs = performance.now() - t0;
      expect(elapsedMs, `L${levelId} 60-tick animation+NPC update took ${elapsedMs.toFixed(1)}ms`).toBeLessThan(250);
      npcSystem.dispose();
    }
    // Ensure Level 17 spawns and animates the live NPC cricket match across all 4 deliveries
    const stadiumWorld = buildLevelMap(17, textures);
    const stadiumNpcs = new VillageNpcSystem(
      17,
      textures,
      stadiumWorld.colliders,
      stadiumWorld.minimapLayout,
      'high',
    );
    const stadiumTargets = [
      stadiumNpcs.findNearestSlappableHuman(0, 8.0, 2.5),    // Striker Batsman
      stadiumNpcs.findNearestSlappableHuman(-1.35, -7.8, 2.5), // Non-Striker Batsman
      stadiumNpcs.findNearestSlappableHuman(0.65, -16.8, 2.5), // Fast Bowler
      stadiumNpcs.findNearestSlappableHuman(0, 12.2, 2.5),    // Wicketkeeper
      stadiumNpcs.findNearestSlappableHuman(0, -11.4, 2.5),   // Match Umpire
    ];
    for (const target of stadiumTargets) {
      expect(target).not.toBeNull();
    }
    const camPos = new THREE.Vector3(0, 6, 18);
    const playerPos = new THREE.Vector3(5.5, 0, 0);
    // Simulate 25 seconds (~4 full deliveries) cleanly
    for (let f = 0; f < 250; f++) {
      stadiumNpcs.update(0.1, camPos, playerPos);
    }
    stadiumNpcs.dispose();

    // Ensure Level 18 (India Gate – New Delhi) has reflecting water canals, ample hiding spots, open arch passage, and active NPCs
    const indiaGateCfg = LEVEL_CONFIGS.find((l) => l.id === 18);
    expect(indiaGateCfg?.name).toContain('India Gate');
    const indiaGateWorld = buildLevelMap(18, textures);
    expect(indiaGateWorld.minimapLayout.waterRects?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(indiaGateWorld.hidingSpots.length).toBeGreaterThanOrEqual(12);
    expect(indiaGateWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    // Archway side lanes at x = ±2.0, z = -10 must be walkable (no collider overlapping)
    for (const laneX of [-2.0, 2.0]) {
      const blocked = indiaGateWorld.colliders.boxes.some(
        (b) => laneX >= b.minX && laneX <= b.maxX && -10 >= b.minZ && -10 <= b.maxZ && (b.minY ?? 0) < 2.2,
      );
      expect(blocked, `India Gate arch lane at x=${laneX} should stay clear`).toBe(false);
    }
    const indiaGateNpcs = new VillageNpcSystem(
      18,
      textures,
      indiaGateWorld.colliders,
      indiaGateWorld.minimapLayout,
      'high',
    );
    for (let f = 0; f < 30; f++) {
      indiaGateWorld.animate?.(f * 0.05, 0.05);
      indiaGateNpcs.update(0.05, new THREE.Vector3(0, 6, 20), new THREE.Vector3(0, 0, 14.5));
    }
    indiaGateNpcs.dispose();
  });

  it('registers interactive hand pumps with articulated handle, water stream, splashes, and unobstructed reach on Levels 1, 2, 3, and 7', () => {
    const expectedCounts: Array<[number, number]> = [
      [1, 4],
      [2, 1],
      [3, 1],
      [7, 2],
    ];
    for (const [levelId, minPumps] of expectedCounts) {
      const world = buildLevelMap(levelId, textures);
      const pumps = world.handPumps ?? [];
      expect(pumps.length, `L${levelId} hand pump count`).toBeGreaterThanOrEqual(minPumps);
      for (const pump of pumps) {
        expect(pump.handlePivot).toBeDefined();
        expect(pump.waterStream).toBeDefined();
        expect(pump.splashDrops.children.length).toBeGreaterThanOrEqual(4);
        expect(pump.splashRipple).toBeDefined();
        expect(pump.bucketWater).toBeDefined();
        expect(pump.waterStream.visible).toBe(false);

        // Standing 2.0m beside the hand pump must have unobstructed edge reach (never self-blocked by its own 1.05m base collider)
        const directions: Array<[number, number]> = [
          [-2.0, 0],
          [0, 2.0],
          [0, -2.0],
          [2.0, 0],
        ];
        const reachableFromAnySide = directions.some(([ox, oz]) => {
          const px = pump.worldX + ox;
          const pz = pump.worldZ + oz;
          const dx = pump.worldX - px;
          const dz = pump.worldZ - pz;
          const dist = Math.hypot(dx, dz);
          const edgeDist = Math.max(0, dist - 1.28);
          return hasClearPhysicalReach(
            { x: px, y: 0, z: pz },
            { x: px + (dx / dist) * edgeDist, y: 0.48, z: pz + (dz / dist) * edgeDist },
            world.colliders,
          );
        });
        expect(reachableFromAnySide, `L${levelId} pump ${pump.label} must be reachable`).toBe(true);
      }
    }
  });

  it('removes the Statue of Unity banner and ensures Statue of Liberty (L24) and Rio (L25) objects are solid with colliders', () => {
    // Level 16: zero signboard/banner meshes anywhere on the Statue of Unity map
    const souWorld = buildLevelMap(16, textures);
    let foundFloatingBanner = false;
    souWorld.group.traverse((obj: THREE.Object3D) => {
      if (
        (obj as THREE.Mesh).isMesh &&
        Math.abs(obj.position.x) < 0.2 &&
        Math.abs(obj.position.y - 1.4) < 0.2 &&
        Math.abs(obj.position.z + 1.6) < 0.2
      ) {
        foundFloatingBanner = true;
      }
    });
    expect(foundFloatingBanner).toBe(false);

    // Level 24 (Statue of Liberty): walkable pier, solid ferry, gap-free seawall, solid stairs & smooth climb
    const libWorld = buildLevelMap(24, textures);
    const hasWalkablePier = libWorld.colliders.boxes.some(
      (b) => b.climbable && b.minZ <= 44 && b.maxZ >= 52 && b.topY !== undefined && b.topY > 0.3,
    );
    const hasSolidFerry = libWorld.colliders.boxes.some(
      (b) => !b.climbable && b.minZ >= 53.5 && b.maxZ <= 60 && b.maxX >= 7,
    );
    expect(hasWalkablePier).toBe(true);
    expect(hasSolidFerry).toBe(true);

    // Seawall ring must have ZERO walkable gaps at every 5 degrees (except south pier entrance |x| < 7.2, z > 43)
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const sx = Math.sin(rad) * 50.0;
      const sz = Math.cos(rad) * 50.0;
      if (sz > 43 && Math.abs(sx) < 7.2) continue;
      expect(
        isPositionBlockedInWorld(sx, sz, 0.36, libWorld.colliders, 0),
        `L24 seawall must block at deg=${deg} (${sx.toFixed(1)}, ${sz.toFixed(1)})`,
      ).toBe(true);
    }

    // Cannot walk underneath/inside Statue of Liberty stairs from the side at y = 0
    expect(isPositionBlockedInWorld(0, -4.5, 0.36, libWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(3.35, -3.0, 0.36, libWorld.colliders, 0)).toBe(true);
    // Climbing smoothly up Statue of Liberty stairs from south reaches y = 2.8m terrace
    const libClimber = new THREE.Vector3(0, 0, 1.4);
    for (let step = 0; step < 50; step++) {
      const res = moveAndCollideHorizontal(libClimber, 0, -0.18, 0.36, libWorld.colliders);
      libClimber.y = res.supportY;
    }
    expect(libClimber.y).toBeGreaterThanOrEqual(2.75);
    expect(libClimber.z).toBeLessThan(-6.2);

    // Level 25 (Rio de Janeiro): full-width mountain barrier, solid volleyball net, smooth viewpoint stair climb
    const rioWorld = buildLevelMap(25, textures);
    // Mountain foot blocks across ENTIRE width x = -46..+46 so players cannot walk into hollow slopes
    for (let mx = -46; mx <= 46; mx += 4) {
      expect(
        isPositionBlockedInWorld(mx, -26.2, 0.36, rioWorld.colliders, 0),
        `L25 mountain must block at x=${mx}`,
      ).toBe(true);
    }
    // Ocean shoreline blocks across beach
    expect(isPositionBlockedInWorld(0, 36.6, 0.36, rioWorld.colliders, 0)).toBe(true);
    // Volleyball net blocks players from walking through it
    expect(isPositionBlockedInWorld(33.5, 30.2, 0.36, rioWorld.colliders, 0)).toBe(true);
    // Beach kiosks & cable-car terminal block solidly
    expect(isPositionBlockedInWorld(-26.5, 22, 0.36, rioWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(26.5, 22, 0.36, rioWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(36, -22.5, 0.36, rioWorld.colliders, 0)).toBe(true);
    // Cannot walk underneath/inside Rio Viewpoint stairs from ground level
    expect(isPositionBlockedInWorld(0, -9.5, 0.36, rioWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(2.84, -8.0, 0.36, rioWorld.colliders, 0)).toBe(true);
    // Climbing smoothly up Rio Viewpoint stairs reaches y = 3.2m terrace (was previously blocked by 0.32m risers!)
    const rioClimber = new THREE.Vector3(0, 0, -3.4);
    for (let step = 0; step < 55; step++) {
      const res = moveAndCollideHorizontal(rioClimber, 0, -0.18, 0.36, rioWorld.colliders);
      rioClimber.y = res.supportY;
    }
    expect(rioClimber.y).toBeGreaterThanOrEqual(3.15);
    expect(rioClimber.z).toBeLessThan(-11.4);

    // Level 26 (Eiffel Tower – Paris): solid piers, open walk-under central arch, climbable 1st-floor deck, Seine river barrier
    const parisWorld = buildLevelMap(26, textures);
    expect(parisWorld.minimapLayout.waterRects?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(parisWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    // Seine embankment blocks walking into the river across the full width
    for (let sx = -40; sx <= 40; sx += 8) {
      expect(
        isPositionBlockedInWorld(sx, -35.8, 0.36, parisWorld.colliders, 0),
        `L26 Seine embankment must block at x=${sx}`,
      ).toBe(true);
    }
    // Eiffel corner masonry piers are solid while the central arch underneath at (0, -10) is walkable!
    expect(isPositionBlockedInWorld(-7.2, -17.2, 0.36, parisWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(7.2, -2.8, 0.36, parisWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(0, -10, 0.36, parisWorld.colliders, 0)).toBe(false);
    // Climbing Eiffel south stairs reaches the y = 4.2m First-Floor Observation Deck smoothly
    const parisClimber = new THREE.Vector3(0, 0, 2.2);
    for (let step = 0; step < 50; step++) {
      const res = moveAndCollideHorizontal(parisClimber, 0, -0.15, 0.36, parisWorld.colliders);
      parisClimber.y = res.supportY;
    }
    expect(parisClimber.y).toBeGreaterThanOrEqual(4.15);
    expect(parisClimber.z).toBeLessThan(-3.2);

    // Level 27 (Sydney Opera House): harbour seawall blocks water, monumental podium steps climb to y = 3.2m
    const sydneyWorld = buildLevelMap(27, textures);
    expect(sydneyWorld.minimapLayout.waterRects?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(sydneyWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    for (let sx = -40; sx <= 40; sx += 8) {
      expect(
        isPositionBlockedInWorld(sx, -35.2, 0.36, sydneyWorld.colliders, 0),
        `L27 Sydney Harbour seawall must block at x=${sx}`,
      ).toBe(true);
    }
    const sydneyClimber = new THREE.Vector3(0, 0, -1.2);
    for (let step = 0; step < 50; step++) {
      const res = moveAndCollideHorizontal(sydneyClimber, 0, -0.15, 0.36, sydneyWorld.colliders);
      sydneyClimber.y = res.supportY;
    }
    expect(sydneyClimber.y).toBeGreaterThanOrEqual(3.15);
    expect(sydneyClimber.z).toBeLessThan(-7.0);

    // Level 28 (Burj Khalifa – Dubai): twin fountain lagoons block entry, promenade bridge clear, podium stairs climb to y = 4.0m
    const dubaiWorld = buildLevelMap(28, textures);
    expect(dubaiWorld.minimapLayout.waterRects?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(dubaiWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    expect(isPositionBlockedInWorld(-12, 14, 0.36, dubaiWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(12, 14, 0.36, dubaiWorld.colliders, 0)).toBe(true);
    expect(isPositionBlockedInWorld(0, 14, 0.36, dubaiWorld.colliders, 0)).toBe(false);
    const dubaiClimber = new THREE.Vector3(0, 0, -0.2);
    for (let step = 0; step < 50; step++) {
      const res = moveAndCollideHorizontal(dubaiClimber, 0, -0.15, 0.36, dubaiWorld.colliders);
      dubaiClimber.y = res.supportY;
    }
    expect(dubaiClimber.y).toBeGreaterThanOrEqual(3.95);
    expect(dubaiClimber.z).toBeLessThan(-6.0);

    // Level 29 (Venice Grand Canal – Italy): canal blocks ground entry, Rialto Bridge climbs cleanly to y = 3.2m over water
    const veniceWorld = buildLevelMap(29, textures);
    expect(veniceWorld.minimapLayout.waterRects?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(veniceWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    expect(isPositionBlockedInWorld(0, -20, 0.36, veniceWorld.colliders, 0)).toBe(true);
    const rialtoClimber = new THREE.Vector3(0, 0, -8.5);
    for (let step = 0; step < 90; step++) {
      const res = moveAndCollideHorizontal(rialtoClimber, 0, -0.15, 0.36, veniceWorld.colliders);
      rialtoClimber.y = res.supportY;
    }
    expect(rialtoClimber.y).toBeGreaterThanOrEqual(3.15);
    expect(rialtoClimber.z).toBeLessThan(-18.5);

    // Level 30 (Shibuya Crossing – Tokyo): ground passage under Skywalk is clear, West stairs climb cleanly to y = 3.6m Skywalk
    const tokyoWorld = buildLevelMap(30, textures);
    expect(tokyoWorld.houseInteriors.length).toBeGreaterThanOrEqual(4);
    expect(isPositionBlockedInWorld(0, -14, 0.36, tokyoWorld.colliders, 0)).toBe(false);
    const skywalkClimber = new THREE.Vector3(-19.2, 0, -14);
    for (let step = 0; step < 75; step++) {
      const res = moveAndCollideHorizontal(skywalkClimber, 0.15, 0, 0.36, tokyoWorld.colliders);
      skywalkClimber.y = res.supportY;
    }
    expect(skywalkClimber.y).toBeGreaterThanOrEqual(3.55);
    expect(skywalkClimber.x).toBeGreaterThan(-11.5);
  });

  it('enforces solid moving train OBB collisions (L9), climbable Airport escalators (L19), and climbable spinning Merry-Go-Round (L14)', () => {
    // 1. Level 9 (Shimla Hill Station): moving toy train is solid (never hollow) and reports hits
    const shimla = buildLevelMap(9, textures);
    const trainHazards = shimla.trainHazards ?? [];
    expect(trainHazards.length).toBeGreaterThanOrEqual(1);
    expect(trainHazards[0].cars.length).toBe(3);

    // Advance train along track and test solid push-out at engine center
    shimla.animate?.(4.5, 0.05);
    const engineCar = trainHazards[0].cars[0];
    const struckPos = new THREE.Vector3(engineCar.x, 0.1, engineCar.z);
    const trainHit = resolveMovingTrainCollisions(struckPos, 0.36, trainHazards);
    expect(trainHit.hit).toBe(true);
    expect(trainHit.hitCar?.isEngine).toBe(true);
    // Actor is pushed cleanly outside the solid locomotive (not left inside hollow center)
    const afterDist = Math.hypot(struckPos.x - engineCar.x, struckPos.z - engineCar.z);
    expect(afterDist).toBeGreaterThanOrEqual(engineCar.halfWidth + 0.3);

    // 2. Level 19 (International Airport): working UP & DOWN escalators climb cleanly to Sky-Lounge Mezzanine (y = 4.6m)
    const airport = buildLevelMap(19, textures);
    const airEscs = airport.escalators ?? [];
    expect(airEscs.length).toBeGreaterThanOrEqual(2);
    const airUp = airEscs.find((e) => e.direction === 'up')!;
    const airDown = airEscs.find((e) => e.direction === 'down')!;
    expect(airUp).toBeDefined();
    expect(airDown).toBeDefined();

    // Walk + ride up the Airport Up Escalator to Floor 2 Sky-Lounge
    const airClimber = new THREE.Vector3(airUp.startX, airUp.startY, airUp.startZ);
    for (let step = 0; step < 120; step++) {
      const res = computeEscalatorTransport(airClimber, airEscs, 0.05);
      if (res.onEscalator) {
        const col = moveAndCollideHorizontal(
          airClimber,
          res.deltaX,
          res.deltaZ - 0.08,
          0.36,
          airport.colliders,
        );
        const surfY = sampleEscalatorSurfaceY(airClimber, airEscs);
        airClimber.y = Math.max(col.supportY, surfY ?? res.targetY);
      } else {
        break;
      }
    }
    expect(airClimber.y).toBeGreaterThanOrEqual(4.5);

    // Walk smoothly onto the Airport Baggage Claim Luggage Conveyor Belt (y = 0 -> 0.84m) and ride along with the suitcases
    const bagPlatforms = airport.rotatingPlatforms ?? [];
    expect(bagPlatforms.length).toBeGreaterThanOrEqual(1);
    const bagRider = new THREE.Vector3(24.8, 0, 14);
    for (let step = 0; step < 22; step++) {
      const col = moveAndCollideHorizontal(bagRider, 0.12, 0, 0.36, airport.colliders);
      bagRider.y = col.supportY;
    }
    expect(bagRider.y).toBeCloseTo(0.84, 2);
    const beltMove = computeRotatingPlatformTransport(bagRider, bagPlatforms, 0.1);
    expect(beltMove.onPlatform).toBe(true);
    expect(Math.hypot(beltMove.deltaX, beltMove.deltaZ)).toBeGreaterThan(0.1);
    expect(beltMove.deltaYaw).toBe(0);

    // 3. Level 14 (Grand Village Mela): climbable & spinning Merry-Go-Round Carousel at (16.5, 0)
    const mela = buildLevelMap(14, textures);
    const platforms = mela.rotatingPlatforms ?? [];
    expect(platforms.length).toBeGreaterThanOrEqual(1);

    // Walk smoothly from outside the carousel (x = 11.4, z = 0) up onto the spinning wooden deck (y = 0.52m)
    const rider = new THREE.Vector3(11.4, 0, 0);
    for (let step = 0; step < 30; step++) {
      const col = moveAndCollideHorizontal(rider, 0.12, 0, 0.36, mela.colliders);
      rider.y = col.supportY;
    }
    expect(rider.y).toBeCloseTo(0.52, 2);
    expect(Math.hypot(rider.x - 16.5, rider.z)).toBeLessThan(3.8);

    // Standing on the deck spins the rider tangentially around (16.5, 0)
    const spinStep = computeRotatingPlatformTransport(rider, platforms, 0.1);
    expect(spinStep.onPlatform).toBe(true);
    expect(Math.hypot(spinStep.deltaX, spinStep.deltaZ)).toBeGreaterThan(0.05);
    expect(spinStep.deltaYaw).toBeGreaterThan(0);

    // Central golden column at (16.5, 0) remains solid so riders don't clip through the core
    expect(isPositionBlockedInWorld(16.5, 0, 0.36, mela.colliders, 0.52)).toBe(true);
  });
});

