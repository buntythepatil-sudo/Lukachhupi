import * as THREE from 'three';
import { VillageTextureSet } from './textures';
import { VillageBuildResult } from './village';
import { PixarAnimator } from './pixarAnimator';
import {
  addGlassRailing,
  addGroundPlane,
  addModernLamp,
  addModernTree,
  addRoadSegment,
  addSolidBox,
  buildDecorativeFountain,
  buildElevatedFloorSlab,
  buildEnterableRoom,
  buildInteractiveSeat,
  buildWalkableStairs,
  buildWorkingEscalator,
  createArchitecturalMetalMaterial,
  createArchitecturalStoneMaterial,
  createArchitecturalWoodMaterial,
  createCricketTurfMaterial,
  createMapContext,
  createMarbleTileMaterial,
  createModernExtras,
  createModernGlassMaterial,
  createNaturalLawnMaterial,
  createRealisticWaterMaterial,
  getBoxGeo,
  makeSignTexture,
  markLodDetail,
} from './modernMapHelpers';

// ============================================================================
// LEVEL 16: STATUE OF UNITY – GUJARAT, INDIA
// ============================================================================
export function buildStatueOfUnityMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(58, '#4a8548');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const lawnMat = createNaturalLawnMaterial('#498a42', '#356c30', 24);
  const graniteMat = createMarbleTileMaterial('#dcd4c6', '#beb5a5', 18);
  const darkGraniteMat = createArchitecturalStoneMaterial('#5e5a53', '#48453f', 8);
  const bronzeMat = createArchitecturalMetalMaterial('#6c4529', 0.76, 0.34, '#4e6755');
  const bronzeHighlightMat = createArchitecturalMetalMaterial('#8d5f39', 0.8, 0.28, '#5c7361');
  const warmStoneMat = createArchitecturalStoneMaterial('#e4d7c1', '#c7b9a0', 6);
  const glassMat = createModernGlassMaterial(0x84c9e6, 0.44);
  const waterMat = createRealisticWaterMaterial(0x1f7da8, 0.9, 14);

  // Base landscaped park & Narmada riverfront along the north/far perimeter
  addGroundPlane(ctx, 136, lawnMat);

  // Shimmering Narmada River backdrop on the north side (z = -46..-64) with live ripple motion
  const river = new THREE.Mesh(new THREE.PlaneGeometry(156, 28), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.04, -52);
  ctx.group.add(river);
  ctx.minimapLayout.waterRects = [{ x: 0, z: -51, width: 130, length: 22, rotY: 0 }];

  animator.add((elapsed, dt) => {
    if (waterMat.map) waterMat.map.offset.x = (waterMat.map.offset.x + dt * 0.025) % 1;
    if (waterMat.bumpMap) {
      waterMat.bumpMap.offset.x = (waterMat.bumpMap.offset.x + dt * 0.035) % 1;
      waterMat.bumpMap.offset.y = (waterMat.bumpMap.offset.y + dt * 0.015) % 1;
    }
    river.position.y = 0.04 + Math.sin(elapsed * 1.4) * 0.012;
  });

  // Distant Satpura & Vindhya River Valley Hills framing the monument horizon (pure scenery)
  const hillsGroup = markLodDetail(new THREE.Group(), 120);
  const hillMatFar = new THREE.MeshStandardMaterial({ color: 0x4b7454, roughness: 0.92, metalness: 0.02 });
  const hillMatMid = new THREE.MeshStandardMaterial({ color: 0x3d6844, roughness: 0.9, metalness: 0.02 });
  const hillSpecs: Array<[number, number, number, number, boolean]> = [
    [-58, -74, 28, 17, false],
    [-26, -78, 32, 22, true],
    [12, -80, 36, 24, false],
    [48, -75, 30, 19, true],
    [-72, -52, 22, 13, true],
    [72, -52, 24, 14, false],
  ];
  for (const [hx, hz, rad, hh, mid] of hillSpecs) {
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(rad, hh, 11),
      mid ? hillMatMid : hillMatFar,
    );
    hill.scale.set(1.45, 1, 0.88);
    hill.position.set(hx, hh * 0.42, hz);
    hillsGroup.add(hill);
  }
  ctx.group.add(hillsGroup);

  // Riverfront stone promenade wall
  addSolidBox(ctx, 0, 0.55, -39.5, 92, 1.1, 0.7, darkGraniteMat, { blocksSight: false });

  // Grand ceremonial granite promenade & radial visitor plaza pathways
  addRoadSegment(ctx, 0, 12, 12, 52, 0, graniteMat);
  addRoadSegment(ctx, 0, -4, 56, 8, 0, graniteMat);
  addRoadSegment(ctx, -22, 14, 7, 36, 0, graniteMat);
  addRoadSegment(ctx, 22, 14, 7, 36, 0, graniteMat);
  addRoadSegment(ctx, 0, 32, 50, 7, 0, graniteMat);

  // Central Circular Visitor Plaza
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.08, 32), graniteMat);
  plazaDisc.position.set(0, 0.04, 10);
  plazaDisc.receiveShadow = true;
  ctx.group.add(plazaDisc);
  ctx.minimapLayout.landmarks.push({ x: 0, z: 10, radius: 16, kind: 'courtyard' });

  // ---- ICONIC STATUE OF UNITY MONUMENT & WALKABLE VIEWING GALLERY ----
  const statueGroup = new THREE.Group();
  statueGroup.position.set(0, 0, -21);
  ctx.group.add(statueGroup);

  // Lower Star-Stepped Granite Plinth (walkable viewing gallery terrace at y = 3.2m)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -21,
    w: 22,
    d: 18,
    floorY: 3.2,
    thickness: 3.2,
    mat: darkGraniteMat,
  });

  // Grand South Ceremonial Stairs climbing smoothly up to the Viewing Gallery (y: 0 -> 3.2)
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -4.2,
    startY: 0,
    endY: 3.2,
    width: 7.4,
    runLength: 7.8,
    axis: '-z',
    steps: 11,
    stepMat: warmStoneMat,
    railMat: bronzeMat,
  });

  // Viewing Gallery Glass Railings around the terrace perimeter (leaving south stair entry open)
  addGlassRailing(ctx, 0, -29.6, 21.4, 0.16, 3.2, 0x8a5b36);
  addGlassRailing(ctx, -10.7, -21, 0.16, 17.4, 3.2, 0x8a5b36);
  addGlassRailing(ctx, 10.7, -21, 0.16, 17.4, 3.2, 0x8a5b36);
  addGlassRailing(ctx, -7.2, -12.3, 6.8, 0.16, 3.2, 0x8a5b36);
  addGlassRailing(ctx, 7.2, -12.3, 6.8, 0.16, 3.2, 0x8a5b36);

  // Monumental Pedestal Core (offset slightly north of center so center of slab stays clear)
  addSolidBox(ctx, 0, 6.2, -23.6, 7.8, 6.0, 6.4, warmStoneMat, {
    minY: 3.2,
    topY: 9.2,
    blocksSight: true,
  });

  // Viewing Gallery Glass Observatory Band on the Pedestal
  const obsGlass = new THREE.Mesh(getBoxGeo(8.1, 1.5, 6.7), glassMat);
  obsGlass.position.set(0, 7.6, -2.6);
  statueGroup.add(obsGlass);

  // Iconic Bronze Sculpture of Sardar Vallabhbhai Patel (towering, recognizable silhouette)
  const fig = new THREE.Group();
  fig.position.set(0, 9.2, -2.6);
  statueGroup.add(fig);

  // Bronze Lotus Base
  const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 1.1, 16), bronzeMat);
  lotusBase.position.y = 0.55;
  lotusBase.castShadow = true;
  fig.add(lotusBase);

  // Striding Dhoti & Legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 9.2, 12), bronzeMat);
  leftLeg.position.set(-1.35, 5.4, 0.45);
  leftLeg.rotation.x = 0.08;
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 9.2, 12), bronzeMat);
  rightLeg.position.set(1.35, 5.4, -0.35);
  rightLeg.rotation.x = -0.06;
  rightLeg.castShadow = true;
  const dhotiDrape = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 3.15, 6.4, 14), bronzeHighlightMat);
  dhotiDrape.position.set(0, 8.6, 0.05);
  dhotiDrape.castShadow = true;
  fig.add(leftLeg, rightLeg, dhotiDrape);

  // Kurta Torso & Iconic Draped Shawl
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.55, 8.8, 14), bronzeMat);
  torso.position.set(0, 15.2, 0);
  torso.castShadow = true;
  const shawl = new THREE.Mesh(getBoxGeo(6.4, 4.2, 3.4), bronzeHighlightMat);
  shawl.position.set(0, 18.2, 0.25);
  shawl.rotation.z = -0.06;
  shawl.castShadow = true;
  const shawlFold = new THREE.Mesh(getBoxGeo(1.7, 9.2, 0.9), bronzeHighlightMat);
  shawlFold.position.set(-2.3, 14.0, 1.5);
  shawlFold.rotation.z = 0.08;
  fig.add(torso, shawl, shawlFold);

  // Arms hanging calmly at sides
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.68, 7.6, 10), bronzeMat);
    arm.position.set(side * 3.35, 14.8, 0.1);
    arm.rotation.z = side * 0.07;
    arm.castShadow = true;
    fig.add(arm);
  }

  // Dignified Head & Sculpted Facial Relief facing South (+Z) toward Visitor Plaza
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 1.45, 12), bronzeMat);
  neck.position.set(0, 20.3, 0);
  const collarBand = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.26, 8, 16), bronzeHighlightMat);
  collarBand.rotation.x = Math.PI / 2;
  collarBand.position.set(0, 19.65, 0.06);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.78, 18, 14), bronzeHighlightMat);
  head.scale.set(0.91, 1.14, 0.96);
  head.position.set(0, 22.35, 0.08);
  head.castShadow = true;
  const brow = new THREE.Mesh(getBoxGeo(1.95, 0.32, 0.52), bronzeMat);
  brow.position.set(0, 22.72, 1.54);
  const nose = new THREE.Mesh(getBoxGeo(0.34, 0.68, 0.48), bronzeHighlightMat);
  nose.position.set(0, 22.18, 1.72);
  const jaw = new THREE.Mesh(getBoxGeo(1.42, 0.45, 0.6), bronzeMat);
  jaw.position.set(0, 21.38, 1.15);
  // Sculpted bronze sandals / feet anchored to the lotus pedestal
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(getBoxGeo(1.35, 0.55, 2.35), bronzeHighlightMat);
    foot.position.set(side * 1.4, 1.25, side < 0 ? 0.9 : -0.1);
    fig.add(foot);
  }
  fig.add(neck, collarBand, head, brow, nose, jaw);

  // Monument Welcome Signboard
  const signTex = makeSignTexture('STATUE OF UNITY', 'EKTA NAGAR • GUJARAT', '#2e241b', '#f8e6c2', '#e8a849');
  const signMesh = new THREE.Mesh(
    getBoxGeo(6.4, 1.85, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
  );
  signMesh.position.set(0, 1.4, -1.6);
  ctx.group.add(signMesh);

  // Central Reflecting Pool Fountain in Plaza
  buildDecorativeFountain(ctx, animator, 0, 10, 3.6, 0);

  // ---- ENTERABLE VISITOR BUILDINGS & PAVILIONS ----
  const hallWallMat = createArchitecturalStoneMaterial('#ebe2d1', '#cfc4b0', 6);
  const hallRoofMat = createArchitecturalMetalMaterial('#594a3e', 0.45, 0.42);
  buildEnterableRoom(ctx, {
    id: 'sou-visitor-center',
    label: 'Unity Visitor Center',
    x: -24,
    z: -14,
    w: 11,
    d: 8.5,
    h: 4.2,
    doorSide: 'east',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: graniteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-museum-gallery',
    label: 'Heritage Exhibition Hall',
    x: 24,
    z: -14,
    w: 11,
    d: 8.5,
    h: 4.2,
    doorSide: 'west',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: graniteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-souvenir-pavilion',
    label: 'Gujarat Handicrafts Pavilion',
    x: -25,
    z: 22,
    w: 9.5,
    d: 7.5,
    h: 3.8,
    doorSide: 'north',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: graniteMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-cafe-lounge',
    label: 'Narmada Garden Café',
    x: 25,
    z: 22,
    w: 9.5,
    d: 7.5,
    h: 3.8,
    doorSide: 'north',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: graniteMat,
    minimapKind: 'stall',
  });

  // Valley of Flowers Garden Hedges & Instanced Blooming Beds (single draw call for 144 flower clusters!)
  const hedgeMat = createNaturalLawnMaterial('#2e6c32', '#204f24', 6);
  const flowerPalette = [0xf26430, 0xf7b801, 0xe83f6f, 0x9b5de5, 0xff9f1c, 0xf15bb5];
  const gardenZones: Array<[number, number, string]> = [
    [-14, 2, 'West Flower Maze'],
    [14, 2, 'East Flower Maze'],
    [-14, 19, 'South-West Garden'],
    [14, 19, 'South-East Garden'],
    [-33, 4, 'Narmada Lawn Hedgerow'],
    [33, 4, 'Lotus Lawn Hedgerow'],
  ];
  const bloomGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, gardenZones.length * 24);
  const bloomDummy = new THREE.Object3D();
  const bloomColor = new THREE.Color();
  let bloomIdx = 0;

  gardenZones.forEach(([gx, gz, label], idx) => {
    addSolidBox(ctx, gx, 0.72, gz - 2.2, 5.4, 1.44, 1.0, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx, 0.72, gz + 2.2, 5.4, 1.44, 1.0, hedgeMat, { blocksSight: true });
    for (let side = 0; side < 2; side++) {
      const hz = side === 0 ? gz - 2.2 : gz + 2.2;
      for (let b = 0; b < 12; b++) {
        const bx = gx - 2.3 + (b % 6) * 0.92 + ((b + idx) % 2) * 0.14;
        const bz = hz + (b < 6 ? -0.22 : 0.22);
        bloomDummy.position.set(bx, 1.48 + ((b * 7) % 3) * 0.04, bz);
        bloomDummy.scale.setScalar(0.85 + ((b * 5 + idx) % 4) * 0.12);
        bloomDummy.rotation.set(0, b * 0.7, 0);
        bloomDummy.updateMatrix();
        bloomInst.setMatrixAt(bloomIdx, bloomDummy.matrix);
        bloomColor.setHex(flowerPalette[(idx + b) % flowerPalette.length]);
        bloomInst.setColorAt(bloomIdx, bloomColor);
        bloomIdx++;
      }
    }
    ctx.hidingSpots.push({ x: gx, z: gz, label, kind: 'wall' });
    ctx.minimapLayout.landmarks.push({ x: gx, z: gz, radius: 3.6, kind: 'garden' });
  });
  bloomInst.instanceMatrix.needsUpdate = true;
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  markLodDetail(bloomInst, 56);
  ctx.group.add(bloomInst);

  // Playable Ekta Nagar Garden Swing
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_garden_swing',
    x: -14,
    z: 30,
    rotY: 0,
    kind: 'swing',
    label: 'Valley of Flowers Swing',
  });

  // Viewing Gallery Benches + Plaza Benches + Garden Swings
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_bench_gallery_w',
    x: -6.8,
    z: -16.2,
    floorY: 3.2,
    rotY: 0,
    kind: 'bench',
    label: 'Viewing Gallery Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_bench_gallery_e',
    x: 6.8,
    z: -16.2,
    floorY: 3.2,
    rotY: 0,
    kind: 'bench',
    label: 'Viewing Gallery Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_bench_plaza_w',
    x: -8.5,
    z: 10,
    rotY: Math.PI / 2,
    kind: 'bench',
    label: 'Plaza Granite Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_bench_plaza_e',
    x: 8.5,
    z: 10,
    rotY: -Math.PI / 2,
    kind: 'bench',
    label: 'Plaza Granite Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sou_bench_south',
    x: 0,
    z: 27.5,
    rotY: Math.PI,
    kind: 'bench',
    label: 'Garden Overlook Bench',
  });

  // Trees & Modern Park Lamps
  const treePositions: Array<[number, number, number?]> = [
    [-34, -22, 1.1], [34, -22, 1.1], [-36, -6, 1.0], [36, -6, 1.0],
    [-36, 16, 1.15], [36, 16, 1.15], [-16, 35, 1.05], [16, 35, 1.05],
    [-8, 37, 0.95], [8, 37, 0.95], [-29, 32, 1.0], [29, 32, 1.0],
  ];
  treePositions.forEach(([tx, tz, sc], idx) => {
    addModernTree(ctx, tx, tz, {
      scale: sc ?? 1,
      blossomColor: idx % 3 === 0 ? 0xe07a3d : 0x3b7d3b,
    });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.5 : -1.5), z: tz, label: 'Shaded Garden Grove', kind: 'tree' });
  });
  for (const [lx, lz] of [[-7.2, 2], [7.2, 2], [-7.2, 20], [7.2, 20], [-20, -2], [20, -2]]) {
    addModernLamp(ctx, lx, lz, 4.8, true);
  }

  // Additional hiding spots & patrol points
  ctx.hidingSpots.push(
    { x: -8.5, z: -26.5, label: 'Viewing Gallery Rear Alcove', kind: 'wall' },
    { x: 8.5, z: -26.5, label: 'Statue Pedestal East Corner', kind: 'wall' },
  );
  const patrolCoords: Array<[number, number]> = [
    [0, 18], [-10, 10], [10, 10], [0, -2], [-18, -5], [18, -5],
    [-22, 12], [22, 12], [0, 32], [-15, 28], [15, 28], [-24, -14], [24, -14],
  ];
  patrolCoords.forEach(([px, pz]) => ctx.patrolPoints.push(new THREE.Vector3(px, 0, pz)));

  void textures;
  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: river,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 22, 0],
      previewCamPos: [0, 8.5, 31],
      previewLookAt: [0, 14.5, -21],
      seeker: [0, 18.5, Math.PI],
      hiders: [
        [-11.5, 11.5, 0.6],
        [11.5, 11.5, -0.6],
        [-21.5, 4.5, 0.2],
        [21.5, 4.5, -0.2],
        [-17.5, -4.5, 0.9],
        [17.5, -4.5, -0.9],
        [-12.0, 32.0, 1.2],
        [12.0, 32.0, -1.2],
        [-28.0, 12.5, 0.4],
        [28.0, 12.5, -0.4],
      ],
    },
  };
}

// ============================================================================
// LEVEL 17: INTERNATIONAL CRICKET STADIUM
// ============================================================================
export function buildCricketStadiumMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(58, '#3f8a36');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const turfMat = createCricketTurfMaterial(14);
  const pitchMat = createArchitecturalStoneMaterial('#d5be91', '#c4aa79', 3);
  const creaseMat = new THREE.MeshStandardMaterial({ color: 0xfafaf5, roughness: 0.55 });
  const concreteMat = createArchitecturalStoneMaterial('#c7ccd2', '#adb4bc', 12);
  const standBlueMat = new THREE.MeshStandardMaterial({ color: 0x1a4682, roughness: 0.58, envMapIntensity: 0.9 });
  const standOrangeMat = new THREE.MeshStandardMaterial({ color: 0xd46222, roughness: 0.58, envMapIntensity: 0.9 });
  const canopyMat = createArchitecturalMetalMaterial('#e9eef4', 0.45, 0.36);
  const steelMat = createArchitecturalMetalMaterial('#495260', 0.78, 0.3);
  const sponsorMat = new THREE.MeshStandardMaterial({ color: 0x132645, roughness: 0.45, metalness: 0.15 });

  // Lush striped cricket outfield
  addGroundPlane(ctx, 134, turfMat);

  // 30-yard inner circle white marking & outer boundary rope
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(17.8, 18.1, 48), creaseMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.03;
  ctx.group.add(innerRing);

  const boundaryRope = new THREE.Mesh(
    new THREE.TorusGeometry(33.5, 0.14, 8, 56),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.55 }),
  );
  boundaryRope.rotation.x = Math.PI / 2;
  boundaryRope.position.y = 0.12;
  ctx.group.add(boundaryRope);

  // Outer perimeter concourse ring (asphalt/concrete apron around the boundary)
  const concourse = new THREE.Mesh(new THREE.RingGeometry(33.8, 49.5, 48), concreteMat);
  concourse.rotation.x = -Math.PI / 2;
  concourse.position.y = 0.02;
  concourse.receiveShadow = true;
  ctx.group.add(concourse);
  ctx.minimapLayout.landmarks.push({ x: 0, z: 0, radius: 33.5, kind: 'grass' });

  // ---- REALISTIC CENTRAL 22-YARD CRICKET PITCH ----
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 20.4), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.04;
  pitch.receiveShadow = true;
  ctx.group.add(pitch);

  // Popping creases, bowling creases, return creases & wooden stumps at both ends (decorative, passable)
  const stumpMat = createArchitecturalWoodMaterial('#e7cb8f', '#c7a461', 1);
  for (const sz of [-9.4, 9.4]) {
    const dir = sz < 0 ? 1 : -1;
    // Bowling crease & popping crease
    const bowlingCrease = new THREE.Mesh(new THREE.PlaneGeometry(2.64, 0.09), creaseMat);
    bowlingCrease.rotation.x = -Math.PI / 2;
    bowlingCrease.position.set(0, 0.05, sz);
    const poppingCrease = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.11), creaseMat);
    poppingCrease.rotation.x = -Math.PI / 2;
    poppingCrease.position.set(0, 0.05, sz + dir * 1.18);
    ctx.group.add(bowlingCrease, poppingCrease);

    // Return crease sidelines
    for (const rx of [-1.32, 1.32]) {
      const ret = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 2.2), creaseMat);
      ret.rotation.x = -Math.PI / 2;
      ret.position.set(rx, 0.05, sz + dir * 0.2);
      ctx.group.add(ret);
    }

    for (const sx of [-0.14, 0, 0.14]) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.74, 8), stumpMat);
      stump.position.set(sx, 0.37, sz);
      stump.castShadow = true;
      ctx.group.add(stump);
    }
    const bail = new THREE.Mesh(getBoxGeo(0.32, 0.032, 0.032), stumpMat);
    bail.position.set(0, 0.75, sz);
    ctx.group.add(bail);
  }

  // Advertising Cushion Boards around boundary (low cover hiding spots with wide gaps)
  const adSignTex = makeSignTexture('INDIA INTERNATIONAL STADIUM', 'HIDE & SEEK CHAMPIONSHIP ARENA', '#142a4f', '#ffffff', '#f59e0b');
  const adFaceMat = new THREE.MeshStandardMaterial({ map: adSignTex, roughness: 0.45 });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + 0.12;
    // Leave wide North/South/East/West access openings
    if (i % 3 === 0) continue;
    const rx = Math.sin(angle) * 35.2;
    const rz = Math.cos(angle) * 35.2;
    const board = new THREE.Mesh(getBoxGeo(6.4, 1.08, 0.55), [
      sponsorMat, sponsorMat, sponsorMat, sponsorMat, adFaceMat, adFaceMat,
    ]);
    board.position.set(rx, 0.54, rz);
    board.rotation.y = angle;
    board.castShadow = true;
    ctx.group.add(board);

    const hw = Math.abs(Math.cos(angle)) * 3.1 + Math.abs(Math.sin(angle)) * 0.3;
    const hd = Math.abs(Math.sin(angle)) * 3.1 + Math.abs(Math.cos(angle)) * 0.3;
    ctx.boxes.push({
      minX: rx - hw,
      maxX: rx + hw,
      minZ: rz - hd,
      maxZ: rz + hd,
      minY: 0,
      topY: 1.08,
      blocksSight: true,
    });
    ctx.hidingSpots.push({
      x: Math.sin(angle) * 37.2,
      z: Math.cos(angle) * 37.2,
      label: 'Behind Boundary Hoarding',
      kind: 'wall',
    });
  }

  // ---- TIERED STADIUM SEATING BOWL, INSTANCED BUCKET SEATS & CANTILEVERED CANOPY ----
  const standSegments = 16;
  const activeStandCount = standSegments - 2;
  const seatsPerStand = 27; // 3 tiers x 9 seats
  const seatBucketGeo = getBoxGeo(1.15, 0.55, 0.52);
  const seatBucketMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  const seatInst = new THREE.InstancedMesh(seatBucketGeo, seatBucketMat, activeStandCount * seatsPerStand);
  const seatDummy = new THREE.Object3D();
  const seatColor = new THREE.Color();
  const seatColors = [0x1e56a0, 0xe06d24, 0x2563eb, 0xf59e0b, 0x16a34a];
  let seatIdx = 0;

  for (let i = 0; i < standSegments; i++) {
    const a = (i / standSegments) * Math.PI * 2;
    // Skip North Pavilion gap & South Sightscreen gap
    if (i === 0 || i === 8) continue;
    const sx = Math.sin(a) * 48.5;
    const sz = Math.cos(a) * 48.5;

    const standG = new THREE.Group();
    standG.position.set(sx, 0, sz);
    standG.rotation.y = a + Math.PI;
    ctx.group.add(standG);

    const tierMat = i % 2 === 0 ? standBlueMat : standOrangeMat;
    // 3 ascending concrete & colored fascia seating tiers
    for (let t = 0; t < 3; t++) {
      const tierH = 2.2 + t * 1.4;
      const tierY = tierH * 0.5 + t * 1.6;
      const tier = new THREE.Mesh(getBoxGeo(16.5, tierH, 3.2), tierMat);
      tier.position.set(0, tierY, -t * 2.8);
      tier.receiveShadow = true;
      standG.add(tier);

      // Populate crisp stadium bucket seats via single InstancedMesh
      const cosA = Math.cos(a + Math.PI);
      const sinA = Math.sin(a + Math.PI);
      for (let s = 0; s < 9; s++) {
        const lx = -6.8 + s * 1.7;
        const lz = -t * 2.8 + 0.85;
        const ly = tierY + tierH * 0.5 + 0.28;
        const wx = sx + lx * cosA + lz * sinA;
        const wz = sz - lx * sinA + lz * cosA;
        seatDummy.position.set(wx, ly, wz);
        seatDummy.rotation.set(0, a + Math.PI, 0);
        seatDummy.updateMatrix();
        seatInst.setMatrixAt(seatIdx, seatDummy.matrix);
        seatColor.setHex(seatColors[(i + t + s) % seatColors.length]);
        seatInst.setColorAt(seatIdx, seatColor);
        seatIdx++;
      }
    }
    // Modern cantilevered stadium canopy with steel support spine
    const roof = new THREE.Mesh(getBoxGeo(17.5, 0.35, 11.5), canopyMat);
    roof.position.set(0, 12.2, -2.5);
    roof.rotation.x = 0.12;
    const trussSpine = new THREE.Mesh(getBoxGeo(0.55, 0.72, 11.8), steelMat);
    trussSpine.position.set(0, 12.6, -2.5);
    trussSpine.rotation.x = 0.12;
    standG.add(roof, trussSpine);
  }
  seatInst.instanceMatrix.needsUpdate = true;
  if (seatInst.instanceColor) seatInst.instanceColor.needsUpdate = true;
  markLodDetail(seatInst, 78);
  ctx.group.add(seatInst);

  // ---- 4 TOWERING STADIUM FLOODLIGHT TOWERS ----
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff4d6,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const [fx, fz] of [[-38, -36], [38, -36], [-38, 36], [38, 36]]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 26, 8), steelMat);
    tower.position.set(fx, 13, fz);
    ctx.group.add(tower);
    const head = new THREE.Mesh(getBoxGeo(5.2, 2.8, 0.6), steelMat);
    head.position.set(fx, 26.2, fz);
    head.lookAt(0, 2, 0);
    const panel = new THREE.Mesh(getBoxGeo(4.6, 2.2, 0.15), lampGlowMat);
    panel.position.set(0, 0, 0.32);
    head.add(panel);
    ctx.group.add(head);
    ctx.circles.push({ x: fx, z: fz, radius: 1.2, blocksSight: true });
  }

  // ---- GIANT DIGITAL SCOREBOARD (South-East & North-West) ----
  const scoreTex = makeSignTexture('LIVE • STADIUM ARENA', 'OVERS 19.4  •  CROWD 48,000', '#0a1628', '#52ff9b', '#facc15');
  const scoreMat = new THREE.MeshStandardMaterial({
    map: scoreTex,
    emissive: 0x16422d,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  for (const [sx, sz, rot] of [[0, -45.5, 0], [0, 45.5, Math.PI]]) {
    const frame = new THREE.Mesh(getBoxGeo(13.5, 5.2, 0.8), steelMat);
    frame.position.set(sx, 11.2, sz);
    frame.rotation.y = rot;
    const screen = new THREE.Mesh(getBoxGeo(12.6, 4.4, 0.15), scoreMat);
    screen.position.set(0, 0, 0.44);
    frame.add(screen);
    ctx.group.add(frame);
  }

  // Sightscreens at North & South ends (great cover!)
  const sightMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.55 });
  addSolidBox(ctx, 0, 2.2, -31.8, 7.6, 4.4, 0.8, sightMat, { blocksSight: true });
  addSolidBox(ctx, 0, 2.2, 31.8, 7.6, 4.4, 0.8, sightMat, { blocksSight: true });
  ctx.hidingSpots.push(
    { x: 0, z: -33.4, label: 'Behind North Sightscreen', kind: 'wall' },
    { x: 0, z: 33.4, label: 'Behind South Sightscreen', kind: 'wall' },
  );

  // ---- ENTERABLE PAVILION & DRESSING-ROOM BUILDINGS ----
  const pavWallMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.55 });
  const pavRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45 });
  buildEnterableRoom(ctx, {
    id: 'stad-pavilion-home',
    label: 'Home Team Dressing Room',
    x: -14,
    z: -40.5,
    w: 11,
    d: 7.5,
    h: 4.2,
    doorSide: 'south',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: concreteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-pavilion-away',
    label: 'Visiting Dressing Room',
    x: 14,
    z: -40.5,
    w: 11,
    d: 7.5,
    h: 4.2,
    doorSide: 'south',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: concreteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-media-box',
    label: 'Commentary & Media Pavilion',
    x: -14,
    z: 40.5,
    w: 10.5,
    d: 7.2,
    h: 4.0,
    doorSide: 'north',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: concreteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-equipment-shed',
    label: 'Ground Staff Equipment Room',
    x: 14,
    z: 40.5,
    w: 10.5,
    d: 7.2,
    h: 4.0,
    doorSide: 'north',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: concreteMat,
    minimapKind: 'shed',
  });

  // Covered Team Dugouts on West & East wings (sit-able team benches!)
  for (const side of [-1, 1]) {
    const dx = side * 37.5;
    const canopy = new THREE.Mesh(getBoxGeo(3.2, 0.2, 9.2), canopyMat);
    canopy.position.set(dx, 2.75, 0);
    ctx.group.add(canopy);
    addSolidBox(ctx, dx + side * 1.4, 1.35, 0, 0.3, 2.7, 9.0, sponsorMat, { blocksSight: true });

    buildInteractiveSeat(ctx, extras, {
      id: side < 0 ? 'stad_dugout_west_1' : 'stad_dugout_east_1',
      x: dx,
      z: -2.2,
      rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
      kind: 'bench',
      color: side < 0 ? 0x1e4d8c : 0xd96b27,
      label: side < 0 ? 'Home Dugout Bench' : 'Away Dugout Bench',
    });
    buildInteractiveSeat(ctx, extras, {
      id: side < 0 ? 'stad_dugout_west_2' : 'stad_dugout_east_2',
      x: dx,
      z: 2.2,
      rotY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
      kind: 'bench',
      color: side < 0 ? 0x1e4d8c : 0xd96b27,
      label: side < 0 ? 'Home Dugout Bench' : 'Away Dugout Bench',
    });
    ctx.hidingSpots.push({ x: dx + side * 2.4, z: 0, label: 'Behind Team Dugout', kind: 'wall' });
  }

  // Pitch roller & sightscreen cover props on concourse (extra hiding spots)
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0x2f6a3b, roughness: 0.55 });
  addSolidBox(ctx, 27, 0.9, -24, 3.2, 1.8, 2.0, rollerMat, { blocksSight: true });
  ctx.hidingSpots.push({ x: 29.2, z: -24, label: 'Behind Pitch Roller', kind: 'vehicle' });

  addSolidBox(ctx, -27, 0.9, 24, 3.2, 1.8, 2.0, sponsorMat, { blocksSight: true });
  ctx.hidingSpots.push({ x: -29.2, z: 24, label: 'Behind Broadcast Trolley', kind: 'vehicle' });

  // Subtle floodlight pulse animation
  animator.add((elapsed) => {
    lampGlowMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 2.2) * 0.15;
  });

  // Patrol waypoints across outfield & concourse
  for (const [px, pz] of [
    [0, -18], [0, 18], [-18, 0], [18, 0], [-24, -22], [24, -22],
    [-24, 22], [24, 22], [-34, -12], [34, 12], [0, -36], [0, 36],
  ]) {
    ctx.patrolPoints.push(new THREE.Vector3(px, 0, pz));
  }

  void textures;
  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: null,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 14, 0],
      previewCamPos: [26, 15, 34],
      previewLookAt: [0, 2, 0],
      seeker: [5.5, 0, -Math.PI / 2],
      hiders: [
        [-14.0, -14.0, 0.7],
        [14.0, -14.0, -0.7],
        [-14.0, 14.0, 2.3],
        [14.0, 14.0, -2.3],
        [-24.0, 0.0, 1.5],
        [24.0, 0.0, -1.5],
        [0.0, -24.0, 0.0],
        [0.0, 24.0, Math.PI],
        [-22.0, -26.0, 0.5],
        [22.0, 26.0, -2.5],
      ],
    },
  };
}

// ============================================================================
// LEVEL 18: MODERN SHOPPING MALL WITH WORKING ESCALATORS
// ============================================================================
export function buildModernShoppingMallMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#e6e0d4');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const floorTileMat = createMarbleTileMaterial('#eee9df', '#cfc6b8', 22);
  const upperFloorMat = createMarbleTileMaterial('#f5f1e8', '#d7cfc2', 16);
  const wallMat = createArchitecturalStoneMaterial('#f2eee7', '#dcd5c8', 10);
  const accentWoodMat = createArchitecturalWoodMaterial('#9a6d45', '#6e492a', 4);
  const pillarMat = createArchitecturalMetalMaterial('#cfd6df', 0.65, 0.3);
  const darkTrimMat = createArchitecturalMetalMaterial('#2d3540', 0.72, 0.3);
  const glassMat = createModernGlassMaterial(0x9bd7f2, 0.36);

  // Polished mall ground floor
  addGroundPlane(ctx, 120, floorTileMat);

  // Perimeter enclosing modern mall facade walls (forming a clean 76m x 72m bright atrium mall)
  const mallH = 10.5;
  addSolidBox(ctx, 0, mallH * 0.5, -36, 78, mallH, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, 0, mallH * 0.5, 36, 78, mallH, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, -38.5, mallH * 0.5, 0, 1.0, mallH, 72, wallMat, { blocksSight: true });
  addSolidBox(ctx, 38.5, mallH * 0.5, 0, 1.0, mallH, 72, wallMat, { blocksSight: true });

  // Architectural glass-and-steel skylight atrium canopy + transverse trusses overhead
  const skylightGroup = markLodDetail(new THREE.Group(), 85);
  const skylightGlassMat = createModernGlassMaterial(0xc8ecff, 0.24);
  const atriumGlass = new THREE.Mesh(getBoxGeo(40, 0.14, 56), skylightGlassMat);
  atriumGlass.position.set(0, 11.15, 0);
  skylightGroup.add(atriumGlass);
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff9ec,
    emissive: 0xffe4b0,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  for (let bz = -28; bz <= 28; bz += 14) {
    const beam = new THREE.Mesh(getBoxGeo(76, 0.48, 0.58), darkTrimMat);
    beam.position.set(0, 10.8, bz);
    const ledBar = new THREE.Mesh(getBoxGeo(36, 0.08, 0.22), warmLedMat);
    ledBar.position.set(0, 10.52, bz);
    skylightGroup.add(beam, ledBar);
  }
  ctx.group.add(skylightGroup);

  // Main wide corridors on minimap
  addRoadSegment(ctx, 0, 0, 12, 68, 0, floorTileMat);
  addRoadSegment(ctx, 0, 0, 72, 12, 0, floorTileMat);

  // ---- CENTRAL INDOOR GARDEN COURTYARD ----
  const planterMat = new THREE.MeshStandardMaterial({ color: 0xcfc7ba, roughness: 0.6 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.9 });
  const gardenBase = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 0.48, 20), planterMat);
  gardenBase.position.set(0, 0.24, 0);
  const gardenGrass = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.12, 20), soilMat);
  gardenGrass.position.set(0, 0.5, 0);
  ctx.group.add(gardenBase, gardenGrass);
  ctx.circles.push({ x: 0, z: 0, radius: 4.8, blocksSight: false });
  addModernTree(ctx, 0, 0, { scale: 1.15, floorY: 0.48, withCollider: false });
  ctx.minimapLayout.landmarks.push({ x: 0, z: 0, radius: 5.0, kind: 'garden' });

  // ---- SECOND FLOOR MEZZANINE WALKWAYS (y = 4.2m) ----
  const FLOOR2_Y = 4.2;
  // North Mezzanine Wing (Food Court Balcony)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -23.5,
    w: 68,
    d: 18,
    floorY: FLOOR2_Y,
    mat: upperFloorMat,
    supportPillars: true,
    pillarMat,
  });
  // South Mezzanine Wing (Lifestyle & Arcade Balcony)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: 23.5,
    w: 68,
    d: 18,
    floorY: FLOOR2_Y,
    mat: upperFloorMat,
    supportPillars: true,
    pillarMat,
  });
  // West Upper Gallery Connector
  buildElevatedFloorSlab(ctx, {
    x: -27,
    z: 0,
    w: 14,
    d: 29,
    floorY: FLOOR2_Y,
    mat: upperFloorMat,
    supportPillars: true,
    pillarMat,
  });
  // East Upper Gallery Connector
  buildElevatedFloorSlab(ctx, {
    x: 27,
    z: 0,
    w: 14,
    d: 29,
    floorY: FLOOR2_Y,
    mat: upperFloorMat,
    supportPillars: true,
    pillarMat,
  });

  // Glass safety railings along the inner atrium openings (leaving escalator landings wide open!)
  // North balcony edge (z = -14.6): open around x = -11..-4 (escalators) and x = 4..11 (escalators)
  addGlassRailing(ctx, 0, -14.6, 7.6, 0.14, FLOOR2_Y);
  addGlassRailing(ctx, -15.8, -14.6, 8.6, 0.14, FLOOR2_Y);
  addGlassRailing(ctx, 15.8, -14.6, 8.6, 0.14, FLOOR2_Y);
  // South balcony edge (z = 14.6): open around x = -11..-4 and x = 4..11
  addGlassRailing(ctx, 0, 14.6, 7.6, 0.14, FLOOR2_Y);
  addGlassRailing(ctx, -15.8, 14.6, 8.6, 0.14, FLOOR2_Y);
  addGlassRailing(ctx, 15.8, 14.6, 8.6, 0.14, FLOOR2_Y);
  // West & East balcony inner edges
  addGlassRailing(ctx, -20.1, 0, 0.14, 28.8, FLOOR2_Y);
  addGlassRailing(ctx, 20.1, 0, 0.14, 28.8, FLOOR2_Y);

  // ---- FULLY WORKING UPWARD & DOWNWARD ESCALATORS (4 total: 2 North, 2 South) ----
  // North-West UP Escalator: steps on at z = -4.5 (y=0) -> rises smoothly to z = -14.5 (y=4.2)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'mall1_esc_nw_up',
    startX: -9.0,
    startZ: -4.5,
    startY: 0,
    endY: FLOOR2_Y,
    runLength: 10.0,
    width: 2.3,
    axis: '-z',
    direction: 'up',
    speed: 2.6,
    accentColor: 0x38bdf8,
    label: 'North Up Escalator',
  });
  // North-West DOWN Escalator: steps on at z = -14.5 (y=4.2) -> rides smoothly down to z = -4.5 (y=0)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'mall1_esc_nw_down',
    startX: -6.0,
    startZ: -4.5,
    startY: 0,
    endY: FLOOR2_Y,
    runLength: 10.0,
    width: 2.3,
    axis: '-z',
    direction: 'down',
    speed: 2.6,
    accentColor: 0xf59e0b,
    label: 'North Down Escalator',
  });
  // South-East UP Escalator: z = 4.5 (y=0) -> rises to z = 14.5 (y=4.2)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'mall1_esc_se_up',
    startX: 9.0,
    startZ: 4.5,
    startY: 0,
    endY: FLOOR2_Y,
    runLength: 10.0,
    width: 2.3,
    axis: '+z',
    direction: 'up',
    speed: 2.6,
    accentColor: 0x38bdf8,
    label: 'South Up Escalator',
  });
  // South-East DOWN Escalator: z = 14.5 (y=4.2) -> descends to z = 4.5 (y=0)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'mall1_esc_se_down',
    startX: 6.0,
    startZ: 4.5,
    startY: 0,
    endY: FLOOR2_Y,
    runLength: 10.0,
    width: 2.3,
    axis: '+z',
    direction: 'down',
    speed: 2.6,
    accentColor: 0xf59e0b,
    label: 'South Down Escalator',
  });

  // ---- SCENIC ANIMATED GLASS ELEVATORS (Atrium East & West Shafts) ----
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.25,
    metalness: 0.4,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.18,
  });
  for (const [ex, ez, phase] of [[16.5, -12.5, 0], [-16.5, 12.5, Math.PI]]) {
    const shaft = new THREE.Mesh(getBoxGeo(2.8, 9.8, 2.8), glassMat);
    shaft.position.set(ex, 4.9, ez);
    ctx.group.add(shaft);
    const frame = new THREE.Mesh(getBoxGeo(3.0, 0.25, 3.0), darkTrimMat);
    frame.position.set(ex, 9.8, ez);
    ctx.group.add(frame);

    const cabin = new THREE.Mesh(getBoxGeo(2.3, 2.5, 2.3), cabinMat);
    cabin.position.set(ex, 1.4, ez);
    ctx.group.add(cabin);

    animator.add((elapsed) => {
      const t = 0.5 + 0.5 * Math.sin(elapsed * 0.55 + phase);
      cabin.position.y = 1.4 + t * 4.4;
    });

    ctx.boxes.push({
      minX: ex - 1.5,
      maxX: ex + 1.5,
      minZ: ez - 1.5,
      maxZ: ez + 1.5,
      minY: 0,
      topY: 9.8,
      blocksSight: false,
    });
  }

  // ---- GROUND FLOOR ENTERABLE SHOPS WITH ORIGINAL FICTIONAL SIGNAGE ----
  const shopDefs: Array<{
    id: string;
    label: string;
    sub: string;
    x: number;
    z: number;
    door: 'north' | 'south' | 'east' | 'west';
    bg: string;
    accent: string;
    wallHex: number;
  }> = [
    { id: 'mall1-fashion', label: 'TRENDZ FASHION', sub: 'APPAREL & STYLE', x: -30, z: -6.5, door: 'east', bg: '#2b1e36', accent: '#f472b6', wallHex: 0xf6edf2 },
    { id: 'mall1-tech', label: 'NOVA TECH', sub: 'GADGETS & AUDIO', x: -30, z: 6.5, door: 'east', bg: '#0f2744', accent: '#38bdf8', wallHex: 0xe6eff7 },
    { id: 'mall1-books', label: 'PAGE & COFFEE', sub: 'BOOKS & STATIONERY', x: 30, z: -6.5, door: 'west', bg: '#2c3a29', accent: '#fbbf24', wallHex: 0xf4efe4 },
    { id: 'mall1-toys', label: 'WONDER TOYS', sub: 'GAMES & COLLECTIBLES', x: 30, z: 6.5, door: 'west', bg: '#471d29', accent: '#facc15', wallHex: 0xfbf1e6 },
  ];
  for (const sh of shopDefs) {
    buildEnterableRoom(ctx, {
      id: sh.id,
      label: sh.label,
      x: sh.x,
      z: sh.z,
      w: 11.5,
      d: 9.6,
      h: 3.7,
      doorSide: sh.door,
      wallMat: new THREE.MeshStandardMaterial({ color: sh.wallHex, roughness: 0.58 }),
      roofMat: upperFloorMat,
      floorMat: floorTileMat,
      minimapKind: 'market',
    });
    const signTex = makeSignTexture(sh.label, sh.sub, sh.bg, '#ffffff', sh.accent);
    const sign = new THREE.Mesh(
      getBoxGeo(0.18, 1.15, 5.2),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }),
    );
    sign.position.set(sh.door === 'east' ? sh.x + 5.86 : sh.x - 5.86, 3.2, sh.z);
    ctx.group.add(sign);
  }

  // ---- SECOND FLOOR FOOD COURT (North Mezzanine, y = 4.2m) ----
  const fcSignTex = makeSignTexture('SKYLINE FOOD COURT', 'MASALA BITES • DOSA BAR • ICE CREAM', '#3b1c12', '#fff7ed', '#fb923c');
  const fcSign = new THREE.Mesh(
    getBoxGeo(11, 1.6, 0.2),
    new THREE.MeshStandardMaterial({ map: fcSignTex, roughness: 0.35 }),
  );
  fcSign.position.set(0, FLOOR2_Y + 3.6, -32.2);
  ctx.group.add(fcSign);

  // Food court serving counter along north back wall (z = -31.0, away from center of slab)
  addSolidBox(ctx, 0, FLOOR2_Y + 0.65, -31.2, 24, 1.3, 1.4, accentWoodMat, {
    minY: FLOOR2_Y,
    topY: FLOOR2_Y + 1.3,
    blocksSight: false,
  });

  // Food court tables & sit-able chairs on Floor 2
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.45 });
  for (const [tx, tz, idx] of [[-12, -21, 1], [-4, -21, 2], [4, -21, 3], [12, -21, 4]]) {
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 14), tableMat);
    tableTop.position.set(tx, FLOOR2_Y + 0.78, tz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.76, 8), darkTrimMat);
    leg.position.set(tx, FLOOR2_Y + 0.38, tz);
    ctx.group.add(tableTop, leg);

    buildInteractiveSeat(ctx, extras, {
      id: `mall1_fc_chair_${idx}a`,
      x: tx - 1.1,
      z: tz,
      floorY: FLOOR2_Y,
      rotY: Math.PI / 2,
      kind: 'chair',
      color: 0xd97706,
      label: 'Food Court Chair',
    });
    buildInteractiveSeat(ctx, extras, {
      id: `mall1_fc_chair_${idx}b`,
      x: tx + 1.1,
      z: tz,
      floorY: FLOOR2_Y,
      rotY: -Math.PI / 2,
      kind: 'chair',
      color: 0x0284c7,
      label: 'Food Court Chair',
    });
  }

  // ---- CORRIDOR LOUNGE SOFAS & BENCHES (Ground + 2nd Floor) ----
  buildInteractiveSeat(ctx, extras, {
    id: 'mall1_sofa_w',
    x: -13.5,
    z: 0,
    rotY: Math.PI / 2,
    kind: 'sofa',
    color: 0x2a6f97,
    label: 'Atrium Lounge Sofa',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'mall1_sofa_e',
    x: 13.5,
    z: 0,
    rotY: -Math.PI / 2,
    kind: 'sofa',
    color: 0x9b4d6a,
    label: 'Atrium Lounge Sofa',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'mall1_sofa_f2_south',
    x: 0,
    z: 27.5,
    floorY: FLOOR2_Y,
    rotY: Math.PI,
    kind: 'sofa',
    color: 0x3b7a57,
    label: 'Upper Gallery Sofa',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'mall1_bench_f2_west',
    x: -28,
    z: 0,
    floorY: FLOOR2_Y,
    rotY: Math.PI / 2,
    kind: 'bench',
    label: 'Mezzanine Bench',
  });

  // Ground-floor mall kiosks & decorative display islands (hiding spots!)
  const kioskCoords: Array<[number, number, string]> = [
    [-16, -24, 'North-West Gift Kiosk'],
    [16, -24, 'North-East Ice Cream Kiosk'],
    [-16, 24, 'South-West Mobile Kiosk'],
    [16, 24, 'South-East Coffee Kiosk'],
  ];
  for (const [kx, kz, label] of kioskCoords) {
    addSolidBox(ctx, kx, 0.72, kz, 4.4, 1.44, 2.4, accentWoodMat, { blocksSight: true });
    ctx.hidingSpots.push({ x: kx, z: kz + 1.85, label, kind: 'wall' });
  }
  ctx.hidingSpots.push(
    { x: -27, z: -23, label: 'Upper West Corner Lounge', kind: 'wall' },
    { x: 27, z: 23, label: 'Upper East Balcony', kind: 'wall' },
  );

  // Patrol waypoints
  for (const [px, pz] of [
    [0, -10], [0, 10], [-14, -10], [14, -10], [-14, 10], [14, 10],
    [-20, -24], [20, -24], [-20, 24], [20, 24], [-22, 0], [22, 0],
  ]) {
    ctx.patrolPoints.push(new THREE.Vector3(px, 0, pz));
  }

  void textures;
  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: null,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 2, 10],
      previewCamPos: [14, 10, 26],
      previewLookAt: [0, 2.5, -8],
      seeker: [0, 10.5, Math.PI],
      hiders: [
        [-17.5, -16.5, 0.4],
        [17.5, -16.5, -0.4],
        [-17.5, 16.5, 2.6],
        [17.5, 16.5, -2.6],
        [-21.0, -5.0, 1.4],
        [21.0, 5.0, -1.4],
        [0.0, -24.5, 0.0],
        [0.0, 24.5, Math.PI],
        [-10.5, 18.0, 2.2],
        [10.5, -18.0, -0.8],
      ],
    },
  };
}
