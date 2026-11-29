import { beforeAll, describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildLevelMap } from '../levelBuilder';
import { LEVEL_CONFIGS, TOTAL_LEVELS, isLevelUnlocked } from '../levels';
import {
  computeEscalatorTransport,
  updateInteractiveDoors,
  stepSwingSeatMotion,
} from '../interactivePhysics';
import { VillageNpcSystem } from '../villageNpcSystem';
import { detectFootstepEnvironment } from '../footstepSurface';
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

describe('10 New Modern 3D Maps (Levels 16–25)', () => {
  it('registers all 25 maps with Levels 1–8 sequential unlock and Levels 9–25 immediately unlocked', () => {
    expect(TOTAL_LEVELS).toBe(25);
    expect(LEVEL_CONFIGS.length).toBe(25);

    // Existing Levels 1–8 preserve sequential unlock rules
    expect(isLevelUnlocked(1, 1)).toBe(true);
    expect(isLevelUnlocked(2, 1)).toBe(false);
    expect(isLevelUnlocked(8, 7)).toBe(false);
    expect(isLevelUnlocked(8, 8)).toBe(true);

    // Levels 16–25 remain immediately unlocked, with mapPreview metadata on all 10 new maps
    for (let id = 16; id <= 25; id++) {
      const cfg = LEVEL_CONFIGS.find((l) => l.id === id);
      expect(cfg, `Missing LevelConfig for L${id}`).toBeDefined();
      expect(cfg!.alwaysUnlocked).toBe(true);
      expect(isLevelUnlocked(id, 1)).toBe(true);
      expect(cfg!.mapPreview).toBeDefined();
      expect(cfg!.mapPreview!.landmark.length).toBeGreaterThan(2);
      expect(cfg!.mapPreview!.badge.length).toBeGreaterThan(2);
    }
  });

  it('builds every new map (L16–L25) cleanly with hiding spots, patrol points, seats, 10 hider spawns, and Android-safe geometry budgets', () => {
    for (let levelId = 16; levelId <= 25; levelId++) {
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

  it('provides working upward and downward escalators in both Shopping Malls (L18 & L23)', () => {
    for (const mallLevelId of [18, 23]) {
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
    for (const swingMapId of [16, 20, 21, 23, 25]) {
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
    for (let levelId = 16; levelId <= 25; levelId++) {
      const world = buildLevelMap(levelId, textures);

      let lodCount = 0;
      world.group.traverse((obj: THREE.Object3D) => {
        if (obj.userData.lodDetail === true) {
          lodCount += 1;
        }
      });
      expect(lodCount, `L${levelId} should tag decorative detail with LOD metadata`).toBeGreaterThanOrEqual(1);

      // Verify indoor architectural echo in large enclosed modern buildings
      if (levelId === 18 || levelId === 19 || levelId === 22 || levelId === 23) {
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
  });
});

