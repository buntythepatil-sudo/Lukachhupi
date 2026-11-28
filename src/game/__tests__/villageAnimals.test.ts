import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildLevelMap } from '../levelBuilder';
import { TOTAL_LEVELS } from '../levels';
import { createVillageTextures, type VillageTextureSet } from '../textures';
import {
  createNpcAssetPool,
  createVillageAnimal,
  type AnimalAnimMode,
  type AnimalRig,
  type AnimalSpecies,
} from '../villageNpcModels';
import { VillageNpcSystem } from '../villageNpcSystem';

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
      width: w,
      height: h,
    }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
      width: w,
      height: h,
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
          toDataURL: () => '',
        };
      }
      return {};
    },
  };
}

function measureLowestAnimalY(rig: AnimalRig): number {
  rig.root.updateMatrixWorld(true);
  const bbox = new THREE.Box3();
  let minY = Infinity;
  rig.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Exclude flat ground contact shadow plane
    if (obj.geometry instanceof THREE.PlaneGeometry) return;
    bbox.setFromObject(obj);
    if (bbox.min.y < minY) minY = bbox.min.y;
  });
  return minY;
}

describe('Gully Chhupan Chhupai 1995 — Village Animals Realism, Behavior & Performance', () => {
  let textures: VillageTextureSet;

  beforeAll(() => {
    installMinimalCanvasMock();
    const fakeRenderer = {
      capabilities: { getMaxAnisotropy: () => 4 },
    } as unknown as THREE.WebGLRenderer;
    textures = createVillageTextures(fakeRenderer);
  });

  it('builds all 6 species with grounded feet/paws, blinking eyelids, and finite animations across all modes', () => {
    const pool = createNpcAssetPool(textures);
    const speciesList: AnimalSpecies[] = ['cow', 'buffalo', 'goat', 'dog', 'cat', 'chicken'];
    const modes: AnimalAnimMode[] = [
      'idle',
      'walk',
      'graze',
      'rest',
      'sniff',
      'alert',
      'peck',
      'groom',
      'scurry',
    ];

    for (let sIdx = 0; sIdx < speciesList.length; sIdx++) {
      const species = speciesList[sIdx];
      const rig = createVillageAnimal(pool, species, 17 + sIdx * 13);

      expect(rig.species).toBe(species);
      expect(rig.eyelids).toBeDefined();
      expect(rig.eyelids!.length).toBe(2);
      if (species === 'chicken') {
        expect(rig.wings).toBeDefined();
        expect(rig.wings!.length).toBe(2);
      }

      // Ground contact in settled idle pose (flush at y = 0, no floating or sinking)
      for (let f = 0; f < 30; f++) {
        rig.updatePose('idle', 1 / 60, 0, 0, false);
      }
      const idleMinY = measureLowestAnimalY(rig);
      expect(idleMinY, `${species} idle minY`).toBeGreaterThan(-0.08);
      expect(idleMinY, `${species} idle minY`).toBeLessThan(0.08);

      // Ground contact in settled resting pose (belly/legs resting cleanly on earth)
      for (let f = 0; f < 45; f++) {
        rig.updatePose('rest', 1 / 60, 0, 0, false);
      }
      const restMinY = measureLowestAnimalY(rig);
      expect(restMinY, `${species} rest minY`).toBeGreaterThan(-0.12);
      expect(restMinY, `${species} rest minY`).toBeLessThan(0.08);

      // Verify eyelid blinking occurs naturally over a 7-second cycle
      let minEyelidScaleY = Infinity;
      let maxEyelidScaleY = -Infinity;
      const lidTarget = rig.eyelids![0].children[0] ?? rig.eyelids![0];
      for (let f = 0; f < 420; f++) {
        rig.updatePose('idle', 1 / 60, 0, 0, false);
        const sy = lidTarget.scale.y;
        if (sy < minEyelidScaleY) minEyelidScaleY = sy;
        if (sy > maxEyelidScaleY) maxEyelidScaleY = sy;
      }
      expect(maxEyelidScaleY, `${species} eyelid blinks closed`).toBeGreaterThan(
        minEyelidScaleY + 0.3,
      );

      // All animation modes produce finite transforms without NaN/Infinity
      for (const mode of modes) {
        const speed = mode === 'scurry' ? 2.4 : mode === 'walk' ? 1.1 : 0;
        for (let f = 0; f < 10; f++) {
          rig.updatePose(mode, 1 / 60, speed, 0.35, mode === 'alert' || mode === 'scurry');
        }
        expect(Number.isFinite(rig.bodyGroup.position.y), `${species} ${mode} bodyY`).toBe(true);
        expect(Number.isFinite(rig.neckHead.rotation.x), `${species} ${mode} neckX`).toBe(true);
        expect(Number.isFinite(rig.tail.rotation.y), `${species} ${mode} tailY`).toBe(true);
      }
    }

    pool.dispose();
  });

  it('spawns and simulates all 6 village animal species across all 15 maps cleanly', () => {
    const seenSpecies = new Set<AnimalSpecies>();
    const camPos = new THREE.Vector3(0, 4, 0);

    for (let levelId = 1; levelId <= TOTAL_LEVELS; levelId++) {
      const map = buildLevelMap(levelId, textures);
      const npcSystem = new VillageNpcSystem(
        levelId,
        textures,
        map.colliders,
        map.minimapLayout,
        'high',
      );
      const snapshot = npcSystem.getAnimalsSnapshot();
      expect(snapshot.length, `Level ${levelId} animal count`).toBeGreaterThanOrEqual(4);

      for (const an of snapshot) {
        seenSpecies.add(an.species);
        expect(Number.isFinite(an.x)).toBe(true);
        expect(Number.isFinite(an.z)).toBe(true);
      }

      // Tick 15 frames on every map to ensure zero runtime errors
      for (let t = 0; t < 15; t++) {
        npcSystem.update(1 / 30, camPos, null);
      }
      npcSystem.dispose();
    }

    expect(seenSpecies.has('cow')).toBe(true);
    expect(seenSpecies.has('buffalo')).toBe(true);
    expect(seenSpecies.has('goat')).toBe(true);
    expect(seenSpecies.has('dog')).toBe(true);
    expect(seenSpecies.has('cat')).toBe(true);
    expect(seenSpecies.has('chicken')).toBe(true);
  });

  it('keeps wandering animals outside solid obstacles, water, and inside roam areas & world bounds', () => {
    const camPos = new THREE.Vector3(0, 4, 0);

    for (const levelId of [1, 3, 7]) {
      const map = buildLevelMap(levelId, textures);
      const npcSystem = new VillageNpcSystem(
        levelId,
        textures,
        map.colliders,
        map.minimapLayout,
        'high',
      );

      for (let tick = 0; tick < 240; tick++) {
        npcSystem.update(1 / 30, camPos, null);
      }

      const animals = npcSystem.getAnimalsSnapshot();
      const groundBoxes = map.colliders.boxes.filter(
        (b) => (b.minY ?? 0) < 1.8 && (b.topY ?? 3) > 0.08,
      );
      const worldLimit = map.colliders.worldRadius - 0.5;

      for (const an of animals) {
        // Inside world boundary
        expect(Math.hypot(an.x, an.z), `L${levelId} ${an.species} world radius`).toBeLessThanOrEqual(
          worldLimit,
        );

        // Stays reasonably within designated village roam area
        const homeDist = Math.hypot(an.x - an.homeX, an.z - an.homeZ);
        expect(homeDist, `L${levelId} ${an.species} home roam distance`).toBeLessThanOrEqual(
          an.roamRadius * 2.1 + 3.0,
        );

        // Does not sink deep inside any ground-level solid wall/building box
        for (const box of groundBoxes) {
          const insetX = Math.min(an.x - box.minX, box.maxX - an.x);
          const insetZ = Math.min(an.z - box.minZ, box.maxZ - an.z);
          const deepInside = insetX > 0.22 && insetZ > 0.22;
          expect(
            deepInside,
            `L${levelId} ${an.species} at (${an.x.toFixed(2)}, ${an.z.toFixed(2)}) penetrated box`,
          ).toBe(false);
        }

        // Does not wander into deep water rects (excluding Level 7 wooden bridges)
        for (const w of map.minimapLayout.waterRects ?? []) {
          if (
            levelId === 7 &&
            (Math.abs(an.z + 18) < 2.2 || Math.abs(an.z) < 2.2 || Math.abs(an.z - 18) < 2.2)
          ) {
            continue;
          }
          const inWater =
            an.x > w.x - w.width * 0.5 + 0.25 &&
            an.x < w.x + w.width * 0.5 - 0.25 &&
            an.z > w.z - w.length * 0.5 + 0.25 &&
            an.z < w.z + w.length * 0.5 - 0.25;
          expect(inWater, `L${levelId} ${an.species} entered water`).toBe(false);
        }
      }

      npcSystem.dispose();
    }
  });

  it('reacts naturally when a player approaches (chickens scurry & cluck, cats/goats step away, cows/buffaloes stay solid)', () => {
    const map = buildLevelMap(1, textures);
    const npcSystem = new VillageNpcSystem(
      1,
      textures,
      map.colliders,
      map.minimapLayout,
      'high',
    );
    const camPos = new THREE.Vector3(0, 4, 0);

    // Warm up a few frames so initial cooldowns settle
    for (let i = 0; i < 6; i++) {
      npcSystem.update(1 / 30, camPos, null);
    }

    const initial = npcSystem.getAnimalsSnapshot();
    const chicken = initial.find((a) => a.species === 'chicken')!;
    const cow = initial.find((a) => a.species === 'cow')!;
    const goat = initial.find((a) => a.species === 'goat')!;
    const cat = initial.find((a) => a.species === 'cat')!;
    expect(chicken).toBeDefined();
    expect(cow).toBeDefined();
    expect(goat).toBeDefined();
    expect(cat).toBeDefined();

    // 1. Approach the chicken closely -> enters 'scurry', moves away, and emits startled 'chicken' sound
    const chickenSounds: Array<{ species: AnimalSpecies; excited: boolean }> = [];
    const nearChickenPlayer = new THREE.Vector3(chicken.x + 1.1, 0, chicken.z);
    const startDist = Math.hypot(chicken.x - nearChickenPlayer.x, chicken.z - nearChickenPlayer.z);
    let sawChickenScurry = false;

    for (let i = 0; i < 45; i++) {
      npcSystem.update(1 / 30, nearChickenPlayer, nearChickenPlayer, (species, _dist, excited) => {
        chickenSounds.push({ species, excited });
      });
      const currentChicken = npcSystem
        .getAnimalsSnapshot()
        .find((a) => a.homeX === chicken.homeX && a.homeZ === chicken.homeZ)!;
      if (currentChicken.state === 'scurry') sawChickenScurry = true;
    }

    const afterChicken = npcSystem
      .getAnimalsSnapshot()
      .find((a) => a.homeX === chicken.homeX && a.homeZ === chicken.homeZ)!;
    const endDist = Math.hypot(
      afterChicken.x - nearChickenPlayer.x,
      afterChicken.z - nearChickenPlayer.z,
    );
    expect(sawChickenScurry).toBe(true);
    expect(endDist).toBeGreaterThan(startDist + 0.5);
    expect(chickenSounds.some((s) => s.species === 'chicken' && s.excited)).toBe(true);

    // 2. Approach the cat closely -> calmly steps away from the player
    const nearCatPlayer = new THREE.Vector3(cat.x + 1.0, 0, cat.z);
    const catStartDist = Math.hypot(cat.x - nearCatPlayer.x, cat.z - nearCatPlayer.z);
    for (let i = 0; i < 45; i++) {
      npcSystem.update(1 / 30, nearCatPlayer, nearCatPlayer);
    }
    const afterCat = npcSystem
      .getAnimalsSnapshot()
      .find((a) => a.homeX === cat.homeX && a.homeZ === cat.homeZ)!;
    const catEndDist = Math.hypot(afterCat.x - nearCatPlayer.x, afterCat.z - nearCatPlayer.z);
    expect(catEndDist).toBeGreaterThan(catStartDist + 0.4);

    // 3. Cows & buffaloes remain 100% solid to players trying to walk into them
    const liveCow = npcSystem
      .getAnimalsSnapshot()
      .find((a) => a.species === 'cow')!;
    const playerInsideCow = new THREE.Vector3(liveCow.x + 0.12, 0, liveCow.z + 0.08);
    const hitCow = npcSystem.resolveLargeAnimalCollisions(playerInsideCow, 0.42);
    expect(hitCow).toBe(true);
    const pushedDist = Math.hypot(playerInsideCow.x - liveCow.x, playerInsideCow.z - liveCow.z);
    expect(pushedDist).toBeGreaterThanOrEqual(0.8);

    npcSystem.dispose();
  });

  it('produces deterministic multiplayer animal positions & states with zero extra network traffic', () => {
    const map = buildLevelMap(1, textures);
    const clientA = new VillageNpcSystem(1, textures, map.colliders, map.minimapLayout, 'high');
    const clientB = new VillageNpcSystem(1, textures, map.colliders, map.minimapLayout, 'high');

    const camPos = new THREE.Vector3(0, 4, 0);
    for (let t = 0; t < 90; t++) {
      clientA.update(1 / 30, camPos, null);
      clientB.update(1 / 30, camPos, null);
    }

    const snapA = clientA.getAnimalsSnapshot();
    const snapB = clientB.getAnimalsSnapshot();
    expect(snapA.length).toBe(snapB.length);

    for (let i = 0; i < snapA.length; i++) {
      expect(snapA[i].species).toBe(snapB[i].species);
      expect(snapA[i].x).toBeCloseTo(snapB[i].x, 5);
      expect(snapA[i].z).toBeCloseTo(snapB[i].z, 5);
      expect(snapA[i].state).toBe(snapB[i].state);
    }

    clientA.dispose();
    clientB.dispose();
  });

  it('updates all village animals and NPCs well within Android frame CPU budget', () => {
    const map = buildLevelMap(1, textures);
    const camPos = new THREE.Vector3(0, 4, 0);
    const playerPos = new THREE.Vector3(2, 0, 2);

    for (const quality of ['low', 'high'] as const) {
      const npcSystem = new VillageNpcSystem(
        1,
        textures,
        map.colliders,
        map.minimapLayout,
        quality,
      );
      const ticks = 150;
      const startMs = performance.now();
      for (let t = 0; t < ticks; t++) {
        npcSystem.update(1 / 60, camPos, playerPos);
      }
      const avgMs = (performance.now() - startMs) / ticks;
      expect(avgMs, `Level 1 (${quality}) NPC+Animal avg ${avgMs.toFixed(3)}ms/frame`).toBeLessThan(
        2.5,
      );
      npcSystem.dispose();
    }
  });
});
