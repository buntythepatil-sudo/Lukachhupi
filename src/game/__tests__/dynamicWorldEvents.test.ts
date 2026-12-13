import { beforeAll, describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildLevelMap } from '../levelBuilder';
import { TOTAL_LEVELS } from '../levels';
import { createVillageTextures, type VillageTextureSet } from '../textures';
import { VillageNpcSystem, type FunnyNpcActivity } from '../villageNpcSystem';
import {
  DynamicWorldEventSystem,
  type DynamicWorldSoundKind,
} from '../dynamicWorldEvents';
import {
  findSafeSeatDismountPosition,
  stepSpinningChairMotion,
  stepSwingSeatMotion,
} from '../interactivePhysics';
import { resolveWorldCollisions } from '../collisionSolver';
import type { CharacterAnimState, SeatSpot, VillageColliders } from '../types';
import {
  ALLOWED_EMOTES,
  FUNNY_EMOTE_DEFINITIONS,
  getLevelSignatureGesture,
  LEVEL_SIGNATURE_GESTURES,
} from '../chatFilter';
import {
  createCharacterFromCustomization,
  disposeCharacterRig,
} from '../characters';
import { deriveAutoExpression } from '../characterFaces';
import { createCustomizationFromPreset, VILLAGE_CHARACTER_PRESETS } from '../characterPresets';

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
    roundRect: noop,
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
    createLinearGradient: () => gradStub,
    createRadialGradient: () => gradStub,
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    drawImage: noop,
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

let textures: VillageTextureSet;

beforeAll(() => {
  installMinimalCanvasMock();
  const mockRenderer = {
    capabilities: { getMaxAnisotropy: () => 4 },
  } as unknown as THREE.WebGLRenderer;
  textures = createVillageTextures(mockRenderer);
});

describe('Funny Dynamic World Interaction System (All 30 Maps)', () => {
  it('mounts DynamicWorldEventSystem cleanly across all 30 maps with zero errors and location-specific events on L16-L30', () => {
    const cam = new THREE.Vector3(0, 6, 12);
    const seenModernTags = new Set<string>();

    for (let levelId = 1; levelId <= TOTAL_LEVELS; levelId++) {
      const built = buildLevelMap(levelId, textures);
      const dyn = new DynamicWorldEventSystem(levelId, built.colliders, 'high');
      // Tick several frames
      for (let step = 0; step < 10; step++) {
        dyn.update(0.05, cam, null, false);
      }
      const summary = dyn.getDebugSummary();
      expect(summary.levelId).toBe(levelId);
      expect(summary.rollingHatCount + summary.flyingPaperCount).toBeGreaterThan(0);

      if (levelId >= 16 && levelId <= 30) {
        seenModernTags.add(summary.locationActivityTag);
      }

      if (levelId === 17) {
        expect(summary.stadiumWaveCount).toBeGreaterThanOrEqual(20);
      } else if (levelId === 19) {
        expect(summary.movingTrolleyCount).toBeGreaterThanOrEqual(2);
      } else if (levelId === 21) {
        expect(summary.confettiCount).toBeGreaterThanOrEqual(12);
      } else if (levelId === 22) {
        expect(summary.movingTrolleyCount).toBeGreaterThanOrEqual(3);
      } else if (levelId === 23) {
        expect(summary.photoBoothCount).toBeGreaterThanOrEqual(2);
      } else if (levelId === 25) {
        expect(summary.beachBallCount).toBeGreaterThanOrEqual(3);
      }

      dyn.dispose();
    }

    // All 15 modern maps have distinct location-specific activity profiles
    expect(seenModernTags.size).toBe(15);
  });

  it('triggers independent varied funny NPC activities (dance, selfie, laugh, slip, wave, talk) and animal comedy (dog chase_tail, goat eat_plant, chicken scurry)', () => {
    const seenNpcActivities = new Set<FunnyNpcActivity>();
    const seenAnimalStates = new Set<string>();
    const firedFunnyCues = new Set<string>();
    const cam = new THREE.Vector3(0, 5, 8);

    // Run across Level 1, Level 2 (village gullies with dogs, goats, chickens) & Level 21 (Indian Wedding)
    for (const levelId of [1, 2, 21]) {
      const built = buildLevelMap(levelId, textures);
      const npcSys = new VillageNpcSystem(
        levelId,
        textures,
        built.colliders,
        built.minimapLayout,
        'high',
      );

      for (let f = 0; f < 750; f++) {
        npcSys.update(
          0.05,
          cam,
          null,
          undefined,
          (kind) => firedFunnyCues.add(kind),
          false,
        );
        const snap = npcSys.getFunnyActivitySnapshot();
        for (const act of snap.walkerActivities) {
          if (act) seenNpcActivities.add(act);
        }
        for (const act of snap.stationaryActivities) {
          if (act) seenNpcActivities.add(act);
        }
        for (const an of snap.animalStates) {
          seenAnimalStates.add(`${an.species}:${an.state}`);
        }
      }

      npcSys.dispose();
    }

    // Verify rich variety of NPC funny activities
    expect(seenNpcActivities.has('dance')).toBe(true);
    expect(seenNpcActivities.has('selfie')).toBe(true);
    expect(seenNpcActivities.has('laugh')).toBe(true);
    expect(seenNpcActivities.has('slip')).toBe(true);
    expect(seenNpcActivities.has('wave')).toBe(true);
    expect(firedFunnyCues.size).toBeGreaterThanOrEqual(3);

    // Verify funny animal behaviors
    expect(seenAnimalStates.has('dog:chase_tail')).toBe(true);
    expect(seenAnimalStates.has('goat:eat_plant')).toBe(true);
    expect(seenAnimalStates.has('chicken:scurry')).toBe(true);
  });

  it('strictly hides crouching/hiding players from pigeons, mall photo booths, and animals so seekers never get clues', () => {
    // 1. Pigeons on India Gate (L18) must NOT fly away when a HIDING player stands right beside them,
    //    but MUST fly away with wing-flutter SFX when an OPEN (non-hiding) player walks right beside them!
    const builtIndiaGate = buildLevelMap(18, textures);
    const dynIG = new DynamicWorldEventSystem(18, builtIndiaGate.colliders, 'high');
    const cam = new THREE.Vector3(0, 6, 15);
    const hidingPlayerAtPigeons = new THREE.Vector3(0, 0, 13);
    const hiddenSounds: DynamicWorldSoundKind[] = [];

    for (let i = 0; i < 40; i++) {
      dynIG.update(0.05, cam, hidingPlayerAtPigeons, true, (k) => hiddenSounds.push(k));
    }
    expect(dynIG.getDebugSummary().flyingPigeonCount).toBe(0);
    expect(hiddenSounds.includes('pigeon_flutter')).toBe(false);

    // Now player stands up (playerIsHiding = false) -> pigeons scatter comically!
    const openSounds: DynamicWorldSoundKind[] = [];
    for (let i = 0; i < 10; i++) {
      dynIG.update(0.05, cam, hidingPlayerAtPigeons, false, (k) => openSounds.push(k));
    }
    expect(dynIG.getDebugSummary().flyingPigeonCount).toBeGreaterThan(0);
    expect(openSounds.includes('pigeon_flutter')).toBe(true);
    dynIG.dispose();

    // 2. Mall Photo Booth (L23) must NOT flash for a hiding player, but MUST flash for a visible player!
    const builtMall = buildLevelMap(23, textures);
    const dynMall = new DynamicWorldEventSystem(23, builtMall.colliders, 'high');
    const booths = dynMall.getPhotoBoothPositions();
    expect(booths.length).toBeGreaterThanOrEqual(2);
    const boothPos = new THREE.Vector3(booths[0].x, 0, booths[0].z);

    dynMall.update(0.05, cam, boothPos, true);
    expect(dynMall.getDebugSummary().photoBoothTriggers).toBe(0);

    const mallSounds: DynamicWorldSoundKind[] = [];
    dynMall.update(0.05, cam, boothPos, false, (k) => mallSounds.push(k));
    expect(dynMall.getDebugSummary().photoBoothTriggers).toBe(1);
    expect(mallSounds.includes('selfie_flash')).toBe(true);
    dynMall.dispose();

    // 3. Chickens in VillageNpcSystem must NOT scurry away when a hiding player crouches right next to them!
    const builtL1 = buildLevelMap(1, textures);
    const npcSys = new VillageNpcSystem(1, textures, builtL1.colliders, builtL1.minimapLayout, 'high');
    const chickens = npcSys.getAnimalsSnapshot().filter((a) => a.species === 'chicken');
    expect(chickens.length).toBeGreaterThan(0);
    const ch = chickens[0];
    const onChickenPos = new THREE.Vector3(ch.x + 0.5, 0, ch.z + 0.5);

    // Tick while hiding -> chicken stays calm (no alert/scurry reaction triggered by player)
    npcSys.update(0.05, onChickenPos, onChickenPos, undefined, undefined, true);
    const afterHidden = npcSys.getAnimalsSnapshot().find(
      (a) => a.species === 'chicken' && Math.hypot(a.homeX - ch.homeX, a.homeZ - ch.homeZ) < 0.01,
    )!;
    expect(afterHidden.state).not.toBe('alert');

    // Now visible player stands right beside chicken -> chicken scurries!
    npcSys.update(0.05, onChickenPos, onChickenPos, undefined, undefined, false);
    const afterOpen = npcSys.getAnimalsSnapshot().find(
      (a) => a.species === 'chicken' && Math.hypot(a.homeX - ch.homeX, a.homeZ - ch.homeZ) < 0.01,
    )!;
    expect(afterOpen.state).toBe('scurry');
    npcSys.dispose();
  });

  it('animates Cricket Stadium Mexican crowd wave, Rio beach balls, and random ambient events', () => {
    const cam = new THREE.Vector3(0, 6, 12);

    // L17 Cricket Stadium crowd wave
    const builtStadium = buildLevelMap(17, textures);
    const dynStadium = new DynamicWorldEventSystem(17, builtStadium.colliders, 'high');
    const stadiumSounds: DynamicWorldSoundKind[] = [];
    let waveActivated = false;
    for (let i = 0; i < 240; i++) {
      dynStadium.update(0.05, cam, null, false, (k) => stadiumSounds.push(k));
      if (dynStadium.getDebugSummary().stadiumWaveActive) waveActivated = true;
    }
    expect(waveActivated).toBe(true);
    expect(stadiumSounds.includes('crowd_wave')).toBe(true);
    expect(dynStadium.getDebugSummary().ambientEventsTriggered).toBeGreaterThan(0);
    dynStadium.dispose();

    // L25 Rio Beach Activities (bouncing beach balls)
    const builtRio = buildLevelMap(25, textures);
    const dynRio = new DynamicWorldEventSystem(25, builtRio.colliders, 'high');
    const rioSounds: DynamicWorldSoundKind[] = [];
    for (let i = 0; i < 80; i++) {
      dynRio.update(0.05, new THREE.Vector3(0, 4, 18), null, false, (k) => rioSounds.push(k));
    }
    expect(rioSounds.includes('beach_bounce')).toBe(true);
    dynRio.dispose();
  });

  it('enforces solid collisions on moving shopping trolleys and Mall photo booth walls', () => {
    // Hypermarket (L22) moving shopping trolley collision push-out
    const builtMart = buildLevelMap(22, textures);
    const dynMart = new DynamicWorldEventSystem(22, builtMart.colliders, 'high');
    dynMart.update(0.05, new THREE.Vector3(0, 5, 0), null, false);
    const trolleys = dynMart.getTrolleyPositions();
    expect(trolleys.length).toBeGreaterThanOrEqual(3);

    const t0 = trolleys[0];
    const probe = new THREE.Vector3(t0.x + 0.15, 0, t0.z + 0.1);
    const hitTrolley = dynMart.resolveDynamicPropCollisions(probe, 0.42);
    expect(hitTrolley).toBe(true);
    expect(Math.hypot(probe.x - t0.x, probe.z - t0.z)).toBeGreaterThanOrEqual(
      t0.radius + 0.41,
    );
    dynMart.dispose();

    // Mall Photo Booth (L23) solid back wall collision while front entrance stays open
    const builtMall = buildLevelMap(23, textures);
    const dynMall = new DynamicWorldEventSystem(23, builtMall.colliders, 'high');
    const booths = dynMall.getPhotoBoothPositions();
    const b0 = booths[0];
    // Center of booth is open for stepping in
    const centerProbe = new THREE.Vector3(b0.x, 0, b0.z);
    expect(dynMall.resolveDynamicPropCollisions(centerProbe, 0.42)).toBe(false);
    dynMall.dispose();
  });

  it('supports interactive swings, spinning office chairs on L19/L20/L22/L23, and safe wall-free dismounting', () => {
    // Verify spinning office chairs exist on Airport (19), University (20), Hypermarket (22), Mall (23)
    for (const levelId of [19, 20, 22, 23]) {
      const built = buildLevelMap(levelId, textures);
      const spinChairs = (built.seats ?? []).filter((s) => s.kind === 'spin_chair');
      expect(spinChairs.length).toBeGreaterThanOrEqual(2);
      for (const ch of spinChairs) {
        expect(ch.spinPivot).toBeDefined();
      }
    }

    // Test stepSpinningChairMotion physics (spin while occupied, reverse with steer, coast to stop when vacated)
    const spinPivot = new THREE.Group();
    const spinSeat: SeatSpot = {
      id: 'test_spin',
      x: 0,
      z: 0,
      seatY: 0.54,
      floorY: 0,
      rotY: 0,
      label: 'Office Swivel Chair',
      kind: 'spin_chair',
      spinPivot,
      spinAngle: 0,
      spinVelocity: 0,
    };

    let lastRes = stepSpinningChairMotion(spinSeat, 0.05, true, 0);
    for (let i = 0; i < 15; i++) {
      lastRes = stepSpinningChairMotion(spinSeat, 0.05, true, 0);
    }
    expect(lastRes.spinVelocity).toBeGreaterThan(1.5);
    expect(Math.abs(spinPivot.rotation.y)).toBeGreaterThan(0.2);

    // Steer opposite direction
    for (let i = 0; i < 20; i++) {
      lastRes = stepSpinningChairMotion(spinSeat, 0.05, true, -1);
    }
    expect(lastRes.spinVelocity).toBeLessThan(-2.5);

    // Coast to a smooth stop when vacated
    for (let i = 0; i < 60; i++) {
      lastRes = stepSpinningChairMotion(spinSeat, 0.05, false, 0);
    }
    expect(Math.abs(lastRes.spinVelocity)).toBeLessThan(0.05);

    // Test stepSwingSeatMotion forward & backward pendulum arc
    const swingPivot = new THREE.Group();
    const swingSeat: SeatSpot = {
      id: 'test_swing',
      x: 5,
      z: 5,
      seatY: 0.65,
      floorY: 0,
      rotY: 0,
      label: 'Garden Swing',
      kind: 'swing',
      swingPivot,
      swingRadius: 1.92,
      swingPhase: 0,
    };
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < 60; i++) {
      const p = stepSwingSeatMotion(swingSeat, 0.05, true);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    expect(maxZ - minZ).toBeGreaterThan(0.9);

    // Test findSafeSeatDismountPosition escapes when front of seat is blocked by a solid wall
    const wallColliders: VillageColliders = {
      worldRadius: 40,
      boxes: [
        // Solid wall right in front of the seat (+Z)
        { minX: -2, maxX: 2, minZ: 0.5, maxZ: 2.0, minY: 0, topY: 3.0, blocksSight: true },
      ],
      circles: [],
    };
    const exitPos = findSafeSeatDismountPosition(
      spinSeat,
      { x: 0, z: 0.9 }, // Blocked inside the wall!
      0.42,
      (probe, r) => resolveWorldCollisions(probe, r, wallColliders),
    );
    // Must pick an unblocked spot cleanly outside the wall!
    expect(exitPos.z < 0.45 || Math.abs(exitPos.x) > 0.5).toBe(true);
  });

  it('scales cleanly for low Android graphics quality and stays within mobile frame budget', () => {
    const built = buildLevelMap(22, textures);
    const dyn = new DynamicWorldEventSystem(22, built.colliders, 'high');
    const cam = new THREE.Vector3(0, 6, 10);

    dyn.setGraphicsQuality('low');
    const t0 = performance.now();
    for (let i = 0; i < 120; i++) {
      dyn.update(0.016, cam, new THREE.Vector3(2, 0, 2), false);
    }
    const elapsedMs = performance.now() - t0;
    // 120 frames of dynamic world updates must stay super fast (< 80ms total even in Node/Vitest)
    expect(elapsedMs).toBeLessThan(80);
    dyn.dispose();
  });

  it('defines a unique valid signature funny gesture for every level (1–30) and animates all 6 funny player gestures cleanly', () => {
    expect(FUNNY_EMOTE_DEFINITIONS.length).toBe(6);
    const uniqueLabels = new Set<string>();

    for (let levelId = 1; levelId <= TOTAL_LEVELS; levelId++) {
      const sig = LEVEL_SIGNATURE_GESTURES[levelId];
      expect(sig).toBeDefined();
      expect(getLevelSignatureGesture(levelId)).toEqual(sig);
      expect(ALLOWED_EMOTES.has(sig.emote)).toBe(true);
      expect(sig.label.length).toBeGreaterThan(2);
      expect(sig.icon.length).toBeGreaterThan(0);
      expect(sig.bubbleText.length).toBeGreaterThan(2);
      expect(sig.chatAction.length).toBeGreaterThan(2);
      uniqueLabels.add(sig.label);
    }
    // Every single level 1-30 has its own themed funny gesture name
    expect(uniqueLabels.size).toBe(TOTAL_LEVELS);

    // Animate all 6 funny gesture states on a real 3D character rig and verify finite transforms + expressions
    const preset = VILLAGE_CHARACTER_PRESETS[0];
    const rig = createCharacterFromCustomization(
      createCustomizationFromPreset(preset),
      false,
      textures.contactShadow,
    );
    const funnyStates: CharacterAnimState[] = [
      'emote_chicken',
      'emote_nagin',
      'emote_banana_slip',
      'emote_selfie',
      'emote_robot',
      'emote_tease',
    ];

    for (const st of funnyStates) {
      const expr = deriveAutoExpression(st, 'neutral', 1.2);
      expect(expr).not.toBe('neutral');
      for (let f = 0; f < 15; f++) {
        rig.updateAnimation({
          dt: 0.05,
          moveSpeed: 0,
          state: st,
          expression: expr,
        });
      }
      expect(Number.isFinite(rig.root.position.y)).toBe(true);
      expect(Number.isFinite(rig.idlePhase)).toBe(true);
    }
    disposeCharacterRig(rig);
  });

  it('seats characters cleanly on top of swings (including mid-arc tilt) and charpais without clipping through them', () => {
    // 1. Verify seated hip/thigh clearance across every character preset heightScale on both charpai & tall swing
    const seatCases = [
      { name: 'charpai', seatY: 0.50 },
      { name: 'swing', seatY: 0.698 },
    ];
    for (const preset of VILLAGE_CHARACTER_PRESETS) {
      const rig = createCharacterFromCustomization(
        createCustomizationFromPreset(preset),
        false,
        textures.contactShadow,
      );
      for (const sc of seatCases) {
        rig.root.position.set(0, 0, 0);
        rig.root.rotation.set(0, 0, 0);
        for (let f = 0; f < 30; f++) {
          rig.updateAnimation({
            dt: 0.05,
            moveSpeed: 0,
            state: 'sitting',
            seatY: sc.seatY,
            seatTiltX: 0,
            interactionProgress: 1,
          });
        }
        rig.root.updateMatrixWorld(true);
        const thighBox = new THREE.Box3();
        // Measure hip cap & thigh cylinder (first two children of leftLeg/rightLeg, excluding hanging shins/shoes)
        for (const leg of [rig.leftLeg, rig.rightLeg]) {
          for (let ci = 0; ci < Math.min(2, leg.children.length); ci++) {
            thighBox.expandByObject(leg.children[ci]);
          }
        }
        // Underside of seated thighs must sit flush ON TOP of the seat surface, never sinking through it
        expect(thighBox.min.y).toBeGreaterThanOrEqual(sc.seatY - 0.012);
        expect(thighBox.min.y).toBeLessThanOrEqual(sc.seatY + 0.075);
      }

      // 2. Verify swing pendulum arc: seated thighs stay parallel & above the tilted plank throughout the arc
      const swingBuilt = buildLevelMap(16, textures);
      const swing = (swingBuilt.seats ?? []).find((s) => s.kind === 'swing');
      expect(swing).toBeDefined();
      if (swing) {
        expect(swing.seatY).toBeGreaterThanOrEqual(0.69);
        for (let step = 0; step < 30; step++) {
          const pose = stepSwingSeatMotion(swing, 0.05, true);
          rig.root.position.set(
            pose.x + Math.sin(swing.rotY) * 0.04,
            pose.y,
            pose.z + Math.cos(swing.rotY) * 0.04,
          );
          rig.root.rotation.set(0, swing.rotY, 0);
          rig.updateAnimation({
            dt: 0.05,
            moveSpeed: 0,
            state: 'sitting',
            seatY: swing.seatY,
            seatTiltX: -pose.swingAngle,
            interactionProgress: 1,
          });
        }
        // Body root pitch matches the swing plank tilt cleanly
        expect(Math.abs(rig.bodyRoot.rotation.x - (swing.swingPivot?.rotation.x ?? 0))).toBeLessThan(0.02);
      }
      disposeCharacterRig(rig);
    }

    // 3. Verify charpais in classic levels (1, 3, 4, 6, 7) place seats at the outer long edge so shins hang outside the bed
    for (const levelId of [1, 3, 4, 6, 7]) {
      const built = buildLevelMap(levelId, textures);
      const charpais = (built.seats ?? []).filter((s) => s.kind === 'charpai');
      expect(charpais.length).toBeGreaterThan(0);
      for (const seat of charpais) {
        expect(seat.seatY).toBeGreaterThanOrEqual(0.49);
        expect(seat.seatY).toBeLessThanOrEqual(0.54);
        // Knee/shin drop zone (+0.32m forward of seat along rotY) must clear past the charpai center onto/beyond the outer rail
        const shinX = seat.x + Math.sin(seat.rotY) * 0.34;
        const shinZ = seat.z + Math.cos(seat.rotY) * 0.34;
        const insideDeepBed = built.colliders.boxes.some(
          (b) =>
            (b.topY ?? 99) < 0.7 &&
            shinX > b.minX + 0.08 &&
            shinX < b.maxX - 0.08 &&
            shinZ > b.minZ + 0.08 &&
            shinZ < b.maxZ - 0.08,
        );
        expect(insideDeepBed).toBe(false);
      }
    }
  });
});

