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
  createArchitecturalMetalMaterial,
  createArchitecturalStoneMaterial,
  createArchitecturalWallMaterial,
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

  // Central Reflecting Pool Fountain in Plaza
  buildDecorativeFountain(ctx, animator, 0, 10, 3.6, 0);

  // Warm bronze monument uplight illuminating Statue of Unity & terrace
  const statueUplight = new THREE.PointLight(0xffcf88, 2.2, 36, 1.4);
  statueUplight.position.set(0, 11.5, -14.5);
  ctx.group.add(statueUplight);

  // ---- ENTERABLE VISITOR BUILDINGS & PAVILIONS (CONTRASTING WALLS, INTERIOR FLOORS & ROOFS) ----
  const hallWallMat = createArchitecturalWallMaterial('#d5b18c', '#b48d67', 6);
  const hallPavilionWallMat = createArchitecturalWallMaterial('#c89368', '#a37048', 6);
  const hallRoofMat = createArchitecturalMetalMaterial('#3d322a', 0.52, 0.38);
  const pavilionRoofMat = createArchitecturalMetalMaterial('#2a4957', 0.54, 0.36);
  const hallTimberFloorMat = createArchitecturalWoodMaterial('#855b38', '#5e3c22', 6);
  const hallTerracottaFloorMat = createMarbleTileMaterial('#a66348', '#804832', 8);
  buildEnterableRoom(ctx, {
    id: 'sou-visitor-center',
    label: 'Unity Visitor Center',
    x: -24,
    z: -14,
    w: 11,
    d: 8.5,
    h: 5.4,
    doorSide: 'east',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: hallTimberFloorMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-museum-gallery',
    label: 'Heritage Exhibition Hall',
    x: 24,
    z: -14,
    w: 11,
    d: 8.5,
    h: 5.4,
    doorSide: 'west',
    wallMat: hallWallMat,
    roofMat: hallRoofMat,
    floorMat: hallTimberFloorMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-souvenir-pavilion',
    label: 'Gujarat Handicrafts Pavilion',
    x: -25,
    z: 22,
    w: 9.5,
    d: 7.5,
    h: 4.8,
    doorSide: 'north',
    wallMat: hallPavilionWallMat,
    roofMat: pavilionRoofMat,
    floorMat: hallTerracottaFloorMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'sou-cafe-lounge',
    label: 'Narmada Garden Café',
    x: 25,
    z: 22,
    w: 9.5,
    d: 7.5,
    h: 4.8,
    doorSide: 'north',
    wallMat: hallPavilionWallMat,
    roofMat: pavilionRoofMat,
    floorMat: hallTerracottaFloorMat,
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

  // ---- SOLID TIERED STADIUM SEATING BOWL, 2-PART BUCKET SEATS & CANTILEVERED CANOPY ----
  const standSegments = 16;
  const activeStandCount = standSegments - 2;
  const rowsPerStand = 6; // 3 concrete tiers x 2 stepped seat rows each
  const seatsPerRow = 10;
  const pavilionTerraceSeats = 3 * 2 * 6; // 3 pavilion buildings x 2 rows x 6 VIP seats
  const totalSeats = activeStandCount * rowsPerStand * seatsPerRow + pavilionTerraceSeats;
  const seatPanGeo = getBoxGeo(1.02, 0.28, 0.58);
  const seatBackGeo = getBoxGeo(0.98, 0.58, 0.16);
  const seatShellMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.08,
    envMapIntensity: 0.9,
  });
  const seatBackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.1,
    envMapIntensity: 1.0,
  });
  const seatPanInst = new THREE.InstancedMesh(seatPanGeo, seatShellMat, totalSeats);
  const seatBackInst = new THREE.InstancedMesh(seatBackGeo, seatBackMat, totalSeats);
  const seatDummy = new THREE.Object3D();
  const seatColor = new THREE.Color();
  const seatColors = [0x1c4f96, 0xd8621c, 0x2563eb, 0xe88b1a, 0x15803d];
  const standBackWallMat = createArchitecturalStoneMaterial('#343f50', '#252e3c', 6);
  const standRailGlassMat = createModernGlassMaterial(0x9bd7f2, 0.45);
  let seatIdx = 0;

  for (let i = 0; i < standSegments; i++) {
    const a = (i / standSegments) * Math.PI * 2;
    // Skip North Pavilion gap & South Sightscreen gap
    if (i === 0 || i === 8) continue;
    const standRadius = 50.2;
    const sx = Math.sin(a) * standRadius;
    const sz = Math.cos(a) * standRadius;

    const standG = new THREE.Group();
    standG.position.set(sx, 0, sz);
    standG.rotation.y = a + Math.PI;
    ctx.group.add(standG);

    const tierAccentMat = i % 2 === 0 ? standBlueMat : standOrangeMat;
    const cosA = Math.cos(a + Math.PI);
    const sinA = Math.sin(a + Math.PI);

    // 3 SOLID stepped concrete seating tiers matched to full chord width (ZERO hollow gaps underneath or between bays!)
    const tierTops = [2.2, 4.8, 7.6];
    const tierWidths = [20.0, 21.2, 22.4];
    for (let t = 0; t < 3; t++) {
      const topY = tierTops[t];
      const tierW = tierWidths[t];
      const zCenter = -t * 3.1;
      const tierSolid = new THREE.Mesh(getBoxGeo(tierW, topY, 3.4), concreteMat);
      tierSolid.position.set(0, topY * 0.5, zCenter);
      tierSolid.castShadow = true;
      tierSolid.receiveShadow = true;
      standG.add(tierSolid);

      // Colored stadium fascia strip along front lip of each concrete tier
      const fascia = new THREE.Mesh(getBoxGeo(tierW + 0.1, 0.62, 0.22), tierAccentMat);
      fascia.position.set(0, topY - 0.31, zCenter + 1.72);
      standG.add(fascia);

      // 2 stepped rows of solid 2-part contoured stadium seats (seat pan + backrest) per tier
      for (let subRow = 0; subRow < 2; subRow++) {
        const rowY = topY + subRow * 0.58;
        const rowZ = zCenter + 0.85 - subRow * 1.38;
        if (subRow === 1) {
          // Solid concrete sub-riser step under the rear row so seats NEVER float!
          const subRiser = new THREE.Mesh(getBoxGeo(tierW - 0.2, 0.58, 1.6), concreteMat);
          subRiser.position.set(0, topY + 0.29, rowZ - 0.08);
          subRiser.receiveShadow = true;
          standG.add(subRiser);
        }

        for (let s = 0; s < seatsPerRow; s++) {
          // Leave clean center concrete aisle walkway between left 5 and right 5 seats
          const lx = s < 5 ? -7.6 + s * 1.48 : 1.7 + (s - 5) * 1.48;
          const panWx = sx + lx * cosA + rowZ * sinA;
          const panWz = sz - lx * sinA + rowZ * cosA;
          seatDummy.position.set(panWx, rowY + 0.14, panWz);
          seatDummy.rotation.set(0, a + Math.PI, 0);
          seatDummy.updateMatrix();
          seatPanInst.setMatrixAt(seatIdx, seatDummy.matrix);

          const backLz = rowZ - 0.24;
          const backWx = sx + lx * cosA + backLz * sinA;
          const backWz = sz - lx * sinA + backLz * cosA;
          seatDummy.position.set(backWx, rowY + 0.45, backWz);
          seatDummy.rotation.set(0, a + Math.PI, 0);
          seatDummy.updateMatrix();
          seatBackInst.setMatrixAt(seatIdx, seatDummy.matrix);

          const colIdx = (i + t + (s < 5 ? 0 : 1)) % seatColors.length;
          seatColor.setHex(seatColors[colIdx]);
          seatPanInst.setColorAt(seatIdx, seatColor);
          seatBackInst.setColorAt(seatIdx, seatColor);
          seatIdx++;
        }
      }
    }

    // Solid rear stadium structural enclosure wall (seals back seamlessly from ground to roof canopy!)
    const rearWall = new THREE.Mesh(getBoxGeo(23.6, 14.4, 0.95), standBackWallMat);
    rearWall.position.set(0, 7.2, -8.35);
    rearWall.castShadow = true;
    rearWall.receiveShadow = true;
    standG.add(rearWall);

    // Solid side-cheek end-walls on the bays bordering the North & South Pavilion openings
    if (i === 1 || i === 9) {
      const cheekL = new THREE.Mesh(getBoxGeo(0.65, 8.6, 10.6), standBackWallMat);
      cheekL.position.set(10.4, 4.3, -3.2);
      standG.add(cheekL);
    } else if (i === 7 || i === 15) {
      const cheekR = new THREE.Mesh(getBoxGeo(0.65, 8.6, 10.6), standBackWallMat);
      cheekR.position.set(-10.4, 4.3, -3.2);
      standG.add(cheekR);
    }

    // Front safety glass & steel balustrade along Tier 0 edge
    const frontGlass = new THREE.Mesh(getBoxGeo(19.8, 0.85, 0.12), standRailGlassMat);
    frontGlass.position.set(0, 2.62, 1.62);
    const frontRail = new THREE.Mesh(getBoxGeo(19.9, 0.08, 0.16), steelMat);
    frontRail.position.set(0, 3.08, 1.62);
    standG.add(frontGlass, frontRail);

    // High cantilevered stadium canopy (14.8m) with steel truss spine
    const roof = new THREE.Mesh(getBoxGeo(22.8, 0.42, 12.6), canopyMat);
    roof.position.set(0, 14.8, -2.8);
    roof.rotation.x = 0.13;
    const trussSpine = new THREE.Mesh(getBoxGeo(0.62, 0.85, 12.8), steelMat);
    trussSpine.position.set(0, 15.25, -2.8);
    trussSpine.rotation.x = 0.13;
    standG.add(roof, trussSpine);

    // Tightly spaced solid perimeter colliders along front concrete wall of each stand (zero clipping!)
    const colR = standRadius - 1.0;
    const colX = Math.sin(a) * colR;
    const colZ = Math.cos(a) * colR;
    for (const sideOff of [-7.6, -3.8, 0, 3.8, 7.6]) {
      const cx2 = colX + sideOff * cosA;
      const cz2 = colZ - sideOff * sinA;
      ctx.circles.push({ x: cx2, z: cz2, radius: 2.6, blocksSight: true });
    }
  }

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
  const scoreTex = makeSignTexture('LIVE NPC MATCH  •  IND 184/3', 'OVERS 18.4  •  TARGET 196  •  CROWD 48,000', '#0a1628', '#52ff9b', '#facc15');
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

  // Stadium floodlight pitch pools illuminating the live NPC match
  for (const fx of [-14, 14]) {
    const pitchLight = new THREE.PointLight(0xfff5dc, 1.9, 54, 1.3);
    pitchLight.position.set(fx, 15, 0);
    ctx.group.add(pitchLight);
  }

  // ---- ENTERABLE PAVILION & DRESSING-ROOM BUILDINGS (RICH CLADDING + CONTRASTING FLOORS & ROOFS) ----
  const pavWallMat = createArchitecturalWallMaterial('#c7d2de', '#9aa8b8', 6);
  const pavMediaWallMat = createArchitecturalWallMaterial('#d4b996', '#b0916d', 6);
  const pavRoofMat = createArchitecturalMetalMaterial('#1a3357', 0.55, 0.34);
  const pavTimberFloorMat = createArchitecturalWoodMaterial('#7c5234', '#58371f', 6);
  const pavSlateFloorMat = createArchitecturalStoneMaterial('#4b5d70', '#364554', 6);
  buildEnterableRoom(ctx, {
    id: 'stad-pavilion-home',
    label: 'Home Team Dressing Room',
    x: -14,
    z: -40.5,
    w: 11,
    d: 7.5,
    h: 5.4,
    doorSide: 'south',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: pavTimberFloorMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-pavilion-away',
    label: 'Visiting Dressing Room',
    x: 14,
    z: -40.5,
    w: 11,
    d: 7.5,
    h: 5.4,
    doorSide: 'south',
    wallMat: pavWallMat,
    roofMat: pavRoofMat,
    floorMat: pavTimberFloorMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-media-box',
    label: 'Commentary & Media Pavilion',
    x: -14,
    z: 40.5,
    w: 10.5,
    d: 7.2,
    h: 5.2,
    doorSide: 'north',
    wallMat: pavMediaWallMat,
    roofMat: pavRoofMat,
    floorMat: pavSlateFloorMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'stad-equipment-shed',
    label: 'Ground Staff Equipment Room',
    x: 14,
    z: 40.5,
    w: 10.5,
    d: 7.2,
    h: 5.0,
    doorSide: 'north',
    wallMat: pavMediaWallMat,
    roofMat: pavRoofMat,
    floorMat: pavSlateFloorMat,
    minimapKind: 'shed',
  });

  // Solid Upper Pavilion Viewing Galleries with tiered risers, bucket seats, glass rail & overhanging roof
  const pavTerraces: Array<{ x: number; z: number; baseY: number; facingSouth: boolean; seatHex: number }> = [
    { x: -14, z: -40.5, baseY: 5.52, facingSouth: true, seatHex: 0x1c4f96 },
    { x: 14, z: -40.5, baseY: 5.52, facingSouth: true, seatHex: 0xd8621c },
    { x: -14, z: 40.5, baseY: 5.32, facingSouth: false, seatHex: 0x15803d },
  ];
  for (const pt of pavTerraces) {
    const dir = pt.facingSouth ? 1 : -1; // +1 faces +Z (south toward pitch), -1 faces -Z (north toward pitch)
    const rotY = pt.facingSouth ? 0 : Math.PI;
    // Solid stepped concrete risers anchored directly onto the pavilion roof slab (zero hollowness)
    const riserFront = new THREE.Mesh(getBoxGeo(9.8, 0.45, 2.2), concreteMat);
    riserFront.position.set(pt.x, pt.baseY + 0.225, pt.z + dir * 1.4);
    const riserBack = new THREE.Mesh(getBoxGeo(9.8, 1.05, 2.3), concreteMat);
    riserBack.position.set(pt.x, pt.baseY + 0.525, pt.z - dir * 1.0);
    const pavGlass = new THREE.Mesh(getBoxGeo(10.0, 0.9, 0.12), standRailGlassMat);
    pavGlass.position.set(pt.x, pt.baseY + 0.9, pt.z + dir * 3.1);
    const pavCanopy = new THREE.Mesh(getBoxGeo(11.4, 0.28, 7.6), canopyMat);
    pavCanopy.position.set(pt.x, pt.baseY + 3.4, pt.z);
    const pavBackWall = new THREE.Mesh(getBoxGeo(10.6, 3.4, 0.36), standBackWallMat);
    pavBackWall.position.set(pt.x, pt.baseY + 1.7, pt.z - dir * 3.3);
    ctx.group.add(riserFront, riserBack, pavGlass, pavCanopy, pavBackWall);

    for (let r = 0; r < 2; r++) {
      const sy = pt.baseY + (r === 0 ? 0.45 : 1.05);
      const sz = pt.z + dir * (r === 0 ? 1.45 : -0.95);
      for (let s = 0; s < 6; s++) {
        const sx = pt.x - 3.6 + s * 1.44;
        seatDummy.position.set(sx, sy + 0.14, sz);
        seatDummy.rotation.set(0, rotY, 0);
        seatDummy.updateMatrix();
        seatPanInst.setMatrixAt(seatIdx, seatDummy.matrix);

        seatDummy.position.set(sx, sy + 0.45, sz - dir * 0.24);
        seatDummy.rotation.set(0, rotY, 0);
        seatDummy.updateMatrix();
        seatBackInst.setMatrixAt(seatIdx, seatDummy.matrix);

        seatColor.setHex(pt.seatHex);
        seatPanInst.setColorAt(seatIdx, seatColor);
        seatBackInst.setColorAt(seatIdx, seatColor);
        seatIdx++;
      }
    }
  }
  seatPanInst.instanceMatrix.needsUpdate = true;
  seatBackInst.instanceMatrix.needsUpdate = true;
  if (seatPanInst.instanceColor) seatPanInst.instanceColor.needsUpdate = true;
  if (seatBackInst.instanceColor) seatBackInst.instanceColor.needsUpdate = true;
  seatPanInst.computeBoundingSphere();
  seatBackInst.computeBoundingSphere();
  ctx.group.add(seatPanInst, seatBackInst);

  // Solid VIP Pavilion Spectator Benches flanking the North Pavilion entrances (clear of doorways)
  for (const [bx, bz, col, id] of [
    [-18.2, -35.6, 0x1c4f96, 'stad_vip_bench_nw'],
    [-9.8, -35.6, 0x1c4f96, 'stad_vip_bench_ncw'],
    [9.8, -35.6, 0xd8621c, 'stad_vip_bench_nce'],
    [18.2, -35.6, 0xd8621c, 'stad_vip_bench_ne'],
  ] as Array<[number, number, number, string]>) {
    buildInteractiveSeat(ctx, extras, {
      id,
      x: bx,
      z: bz,
      rotY: 0,
      kind: 'bench',
      color: col,
      label: 'VIP Pavilion Seat',
    });
  }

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
      previewCamPos: [20, 10.5, 22],
      previewLookAt: [0, 1.5, 1],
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
// LEVEL 18: INDIA GATE – NEW DELHI (KARTAVYA PATH & MEMORIAL LAWNS)
// ============================================================================
export function buildIndiaGateMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(58, '#458240');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Distinct high-contrast New Delhi architectural palette (grass vs red sandstone vs buff sandstone vs granite)
  const lawnMat = createNaturalLawnMaterial('#458240', '#31652c', 26);
  const redSandstoneMat = createArchitecturalStoneMaterial('#b55c40', '#8d4129', 16);
  const darkRedStoneMat = createArchitecturalStoneMaterial('#823925', '#5e2617', 10);
  const buffSandstoneMat = createArchitecturalStoneMaterial('#dfc08a', '#ba9962', 8);
  const creamGraniteMat = createMarbleTileMaterial('#e6dfd0', '#c8beaa', 18);
  const whiteMarbleMat = createMarbleTileMaterial('#f5f1e8', '#d8d0c0', 10);
  const blackGraniteMat = createArchitecturalStoneMaterial('#22262e', '#14171d', 4);
  const bronzeMat = createArchitecturalMetalMaterial('#7a522a', 0.78, 0.32);
  const goldMat = createArchitecturalMetalMaterial('#e5b84b', 0.86, 0.22);
  const waterMat = createRealisticWaterMaterial(0x1e81a8, 0.9, 12);

  // Lush manicured Kartavya Path ceremonial lawns
  addGroundPlane(ctx, 138, lawnMat);

  // Grand Agra Red-Sandstone Kartavya Path Ceremonial Boulevards
  addRoadSegment(ctx, 0, 6, 13.0, 84, 0, redSandstoneMat);
  addRoadSegment(ctx, 0, -10, 78, 11.0, 0, redSandstoneMat);
  addRoadSegment(ctx, 0, 26, 72, 7.6, 0, redSandstoneMat);

  // Central Ceremonial Cream-Granite Ring around India Gate (contrasts sharply against terracotta paths & lawn)
  const plazaBorder = new THREE.Mesh(new THREE.CylinderGeometry(17.6, 18.0, 0.05, 36), darkRedStoneMat);
  plazaBorder.position.set(0, 0.025, -10);
  plazaBorder.receiveShadow = true;
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(16.6, 16.8, 0.07, 36), creamGraniteMat);
  plazaDisc.position.set(0, 0.035, -10);
  plazaDisc.receiveShadow = true;
  ctx.group.add(plazaBorder, plazaDisc);
  ctx.minimapLayout.landmarks.push({ x: 0, z: -10, radius: 16.6, kind: 'courtyard' });

  // ---- ICONIC INDIA GATE TRIUMPHAL ARCH (Centered at x = 0, z = -10, facing South +Z) ----
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -10);
  ctx.group.add(archGroup);

  // Flush ceremonial red-sandstone octagonal base pad (walkable straight under the arch!)
  const archPad = new THREE.Mesh(getBoxGeo(17.4, 0.12, 10.4), darkRedStoneMat);
  archPad.position.set(0, 0.06, 0);
  archPad.receiveShadow = true;
  archGroup.add(archPad);

  // Twin massive buff-sandstone piers (leaving wide 6.6m clear walkable central archway between x = -3.3 and +3.3!)
  const pierH = 15.2;
  for (const side of [-1, 1]) {
    const px = side * 5.6;
    // Main solid pier body (registered in colliders & blocks sight so players can hide behind each pier!)
    addSolidBox(ctx, px, pierH * 0.5, -10, 4.6, pierH, 7.4, buffSandstoneMat, { blocksSight: true });

    // Contrasting deep red-sandstone stepped base plinth around each pier
    const plinth = new THREE.Mesh(getBoxGeo(5.1, 1.45, 7.9), darkRedStoneMat);
    plinth.position.set(px, 0.725, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    archGroup.add(plinth);

    // Mid-height carved red-sandstone cornice band & recessed architectural pilasters
    const midBand = new THREE.Mesh(getBoxGeo(4.95, 0.45, 7.75), redSandstoneMat);
    midBand.position.set(px, 8.6, 0);
    archGroup.add(midBand);

    // Decorative side-portal arch relief + golden sunburst medallions on South & North pier faces
    for (const faceZ of [3.74, -3.74]) {
      const relief = new THREE.Mesh(getBoxGeo(2.3, 4.4, 0.16), redSandstoneMat);
      relief.position.set(px, 4.1, faceZ);
      const sunburst = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 16), goldMat);
      sunburst.rotation.x = Math.PI / 2;
      sunburst.position.set(px, 11.4, faceZ);
      archGroup.add(relief, sunburst);
    }

    // Inner arch haunch corbels sculpting the iconic rounded triumphal vault overhead (y = 9.4..12.2, clear of players!)
    const haunch = new THREE.Mesh(getBoxGeo(1.1, 2.2, 7.1), buffSandstoneMat);
    haunch.position.set(side * 2.95, 10.6, 0);
    haunch.rotation.z = side * 0.42;
    archGroup.add(haunch);
  }

  // Upper Arch Spandrel Bridge, Luminous Coffered Vault Soffit & Iconic Stepped Crown Attic
  const spandrel = new THREE.Mesh(getBoxGeo(7.2, 3.6, 7.4), buffSandstoneMat);
  spandrel.position.set(0, 13.4, 0);
  spandrel.castShadow = true;
  const vaultGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b0,
    emissive: 0xffb84d,
    emissiveIntensity: 0.75,
    roughness: 0.28,
  });
  const vaultSoffit = new THREE.Mesh(getBoxGeo(6.4, 0.14, 6.8), vaultGlowMat);
  vaultSoffit.position.set(0, 11.55, 0);

  // Iconic overhanging red-sandstone cornice ledge (y = 15.6)
  const cornice = new THREE.Mesh(getBoxGeo(17.8, 0.9, 8.8), redSandstoneMat);
  cornice.position.set(0, 15.65, 0);
  cornice.castShadow = true;

  // Monumental Attic Block bearing the iconic "INDIA" inscription on South & North faces
  const attic = new THREE.Mesh(getBoxGeo(15.8, 2.9, 7.2), buffSandstoneMat);
  attic.position.set(0, 17.55, 0);
  attic.castShadow = true;
  const indiaPlaqueTex = makeSignTexture('INDIA', '1914  •  MCMXIV  •  NEW DELHI', '#d8b77e', '#3a2010', '#8c3b22');
  const indiaPlaqueMat = new THREE.MeshStandardMaterial({ map: indiaPlaqueTex, roughness: 0.48 });
  const plaqueSouth = new THREE.Mesh(getBoxGeo(9.6, 2.1, 0.16), indiaPlaqueMat);
  plaqueSouth.position.set(0, 17.55, 3.65);
  const plaqueNorth = new THREE.Mesh(getBoxGeo(9.6, 2.1, 0.16), indiaPlaqueMat);
  plaqueNorth.position.set(0, 17.55, -3.65);
  plaqueNorth.rotation.y = Math.PI;

  // Stepped Crown Cap & Top Ceremonial Bowl Dome (y = 19.0..21.2)
  const crownStep1 = new THREE.Mesh(getBoxGeo(13.6, 0.95, 6.0), redSandstoneMat);
  crownStep1.position.set(0, 19.45, 0);
  const crownStep2 = new THREE.Mesh(getBoxGeo(10.8, 0.75, 4.8), buffSandstoneMat);
  crownStep2.position.set(0, 20.25, 0);
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.6, 0.9, 16), bronzeMat);
  topBowl.position.set(0, 21.05, 0);
  archGroup.add(spandrel, vaultSoffit, cornice, attic, plaqueSouth, plaqueNorth, crownStep1, crownStep2, topBowl);

  // Warm Golden Architectural Floodlights illuminating India Gate piers & vault
  for (const lx of [-3.4, 3.4]) {
    const gateGlow = new THREE.PointLight(0xffca7a, 2.3, 36, 1.4);
    gateGlow.position.set(lx, 4.6, -5.2);
    ctx.group.add(gateGlow);
  }

  // ---- AMAR JAWAN JYOTI ETERNAL FLAME MEMORIAL (Centered cleanly under the arch, wide walkways on left & right) ----
  addSolidBox(ctx, 0, 0.52, -10, 2.0, 1.04, 2.0, blackGraniteMat, { blocksSight: false });
  const memorialBrassTrim = new THREE.Mesh(getBoxGeo(2.14, 0.14, 2.14), goldMat);
  memorialBrassTrim.position.set(0, 1.06, -10);
  const rifleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 8), bronzeMat);
  rifleShaft.position.set(0, 1.62, -10);
  const helmetCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    bronzeMat,
  );
  helmetCap.position.set(0, 2.18, -10);
  const eternalFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffb703,
    emissive: 0xff6b00,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });
  const eternalFlame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 8), eternalFlameMat);
  eternalFlame.position.set(0, 1.42, -9.2);
  const flameLight = new THREE.PointLight(0xff8c2a, 1.8, 16, 1.5);
  flameLight.position.set(0, 2.2, -9.2);
  ctx.group.add(memorialBrassTrim, rifleShaft, helmetCap, eternalFlame, flameLight);

  // 4 Ceremonial corner brass flame urns on the Amar Jawan Jyoti plinth
  for (const [ux, uz] of [[-0.82, -10.82], [0.82, -10.82], [-0.82, -9.18], [0.82, -9.18]]) {
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.34, 8), goldMat);
    urn.position.set(ux, 1.24, uz);
    ctx.group.add(urn);
  }

  // ---- ICONIC SANDSTONE CHHATRI CANOPY PAVILION (North Ceremonial Axis, z = -30) ----
  const chhatriBase = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.16, 8), darkRedStoneMat);
  chhatriBase.position.set(0, 0.08, -30);
  chhatriBase.receiveShadow = true;
  ctx.group.add(chhatriBase);
  for (const [cx, cz] of [[-2.6, -32.6], [2.6, -32.6], [-2.6, -27.4], [2.6, -27.4]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.8, 10), buffSandstoneMat);
    col.position.set(cx, 2.98, cz);
    col.castShadow = true;
    ctx.group.add(col);
    ctx.circles.push({ x: cx, z: cz, radius: 0.36, blocksSight: false });
  }
  const chhatriEaves = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 0.55, 8), redSandstoneMat);
  chhatriEaves.position.set(0, 6.0, -30);
  const chhatriDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    buffSandstoneMat,
  );
  chhatriDome.position.set(0, 6.25, -30);
  const chhatriFinial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 8), goldMat);
  chhatriFinial.position.set(0, 9.95, -30);
  ctx.group.add(chhatriEaves, chhatriDome, chhatriFinial);
  ctx.minimapLayout.landmarks.push({ x: 0, z: -30, radius: 4.8, kind: 'stage' });

  // ---- TWIN ILLUMINATED REFLECTING WATER CANALS & WALKABLE STONE FOOTBRIDGES (South Lawns) ----
  let primaryWaterMesh: THREE.Mesh | null = null;
  ctx.minimapLayout.waterRects = [];
  for (const side of [-1, 1]) {
    const cx = side * 14.5;
    const cz = 11.5;
    const canalWater = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 20.6), waterMat);
    canalWater.rotation.x = -Math.PI / 2;
    canalWater.position.set(cx, 0.06, cz);
    ctx.group.add(canalWater);
    if (!primaryWaterMesh) primaryWaterMesh = canalWater;
    ctx.minimapLayout.waterRects.push({ x: cx, z: cz, width: 5.4, length: 21.0, rotY: 0 });

    // Crisp white-marble coping rims framing the reflecting canal (north & south end walls + split outer/inner curbs)
    addSolidBox(ctx, cx, 0.22, 1.1, 5.8, 0.44, 0.45, whiteMarbleMat, { blocksSight: false });
    addSolidBox(ctx, cx, 0.22, 21.9, 5.8, 0.44, 0.45, whiteMarbleMat, { blocksSight: false });
    for (const rimX of [cx - 2.75, cx + 2.75]) {
      // Leave central footbridge opening at z = 9.3..13.7 completely unobstructed!
      addSolidBox(ctx, rimX, 0.22, 5.2, 0.38, 0.44, 8.2, whiteMarbleMat, { blocksSight: false });
      addSolidBox(ctx, rimX, 0.22, 17.8, 0.38, 0.44, 8.2, whiteMarbleMat, { blocksSight: false });
    }

    // Walkable Red-Sandstone Ornamental Footbridge spanning across the canal at z = 11.5
    const bridgeDeck = new THREE.Mesh(getBoxGeo(6.4, 0.16, 4.2), creamGraniteMat);
    bridgeDeck.position.set(cx, 0.12, cz);
    bridgeDeck.receiveShadow = true;
    const bridgeRailN = new THREE.Mesh(getBoxGeo(6.2, 0.72, 0.18), redSandstoneMat);
    bridgeRailN.position.set(cx, 0.54, cz - 2.0);
    const bridgeRailS = new THREE.Mesh(getBoxGeo(6.2, 0.72, 0.18), redSandstoneMat);
    bridgeRailS.position.set(cx, 0.54, cz + 2.0);
    ctx.group.add(bridgeDeck, bridgeRailN, bridgeRailS);
  }

  // ---- 4 ENTERABLE HERITAGE PAVILIONS & KIOSKS (STRONGLY CONTRASTING WALLS, FLOORS & ROOFS) ----
  buildEnterableRoom(ctx, {
    id: 'ig-heritage-gallery',
    label: 'Kartavya Path Heritage Gallery',
    x: -31,
    z: -10,
    w: 11,
    d: 9.0,
    h: 5.2,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#c9885b', '#a3673e', 6),
    roofMat: createArchitecturalMetalMaterial('#294761', 0.54, 0.36),
    floorMat: creamGraniteMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'ig-visitor-center',
    label: 'New Delhi Memorial Visitor Center',
    x: 31,
    z: -10,
    w: 11,
    d: 9.0,
    h: 5.2,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial('#d9b98b', '#b39162', 6),
    roofMat: createArchitecturalMetalMaterial('#2a4d3c', 0.52, 0.36),
    floorMat: createArchitecturalWoodMaterial('#7c5232', '#57361e', 6),
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'ig-chaat-kiosk',
    label: 'Delhi Chaat & Kulfi Pavilion',
    x: -30,
    z: 22,
    w: 10.0,
    d: 8.0,
    h: 4.8,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#c76e68', '#9e4f4a', 6),
    roofMat: createArchitecturalMetalMaterial('#6b3b26', 0.58, 0.34),
    floorMat: createArchitecturalStoneMaterial('#56616e', '#3e4752', 6),
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'ig-boating-house',
    label: 'Canal Boat Club House',
    x: 30,
    z: 22,
    w: 10.0,
    d: 8.0,
    h: 4.8,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial('#4c7f82', '#355f62', 6),
    roofMat: createArchitecturalStoneMaterial('#343c47', '#232931', 6),
    floorMat: createMarbleTileMaterial('#e2d2b5', '#c4b18f', 6),
    minimapKind: 'stall',
  });

  // Monument Welcome Signboard on South Kartavya Path
  const igSignTex = makeSignTexture('INDIA GATE  •  NEW DELHI', 'KARTAVYA PATH & AMAR JAWAN JYOTI', '#5c2416', '#fff6e0', '#f59e0b');
  const igSign = new THREE.Mesh(
    getBoxGeo(7.0, 1.7, 0.24),
    new THREE.MeshStandardMaterial({ map: igSignTex, roughness: 0.42 }),
  );
  igSign.position.set(0, 3.6, 36.5);
  ctx.group.add(igSign);
  addSolidBox(ctx, -3.4, 1.8, 36.5, 0.45, 3.6, 0.45, redSandstoneMat, { blocksSight: false });
  addSolidBox(ctx, 3.4, 1.8, 36.5, 0.45, 3.6, 0.45, redSandstoneMat, { blocksSight: false });

  // ---- DELHI STREET CHAAT & KULFI CARTS (Great Cover & Hiding Spots!) ----
  const cartWoodMat = createArchitecturalWoodMaterial('#8f542d', '#66381a', 3);
  const cartCanopyRed = new THREE.MeshStandardMaterial({ color: 0xc83e2b, roughness: 0.65 });
  const cartCanopyGold = new THREE.MeshStandardMaterial({ color: 0xd98218, roughness: 0.65 });
  for (const [cx, cz, label, mat] of [
    [-8.8, 21.5, 'Behind Chaat Street Cart', cartCanopyRed],
    [8.8, 21.5, 'Behind Kulfi Ice-Cream Cart', cartCanopyGold],
  ] as Array<[number, number, string, THREE.Material]>) {
    addSolidBox(ctx, cx, 0.68, cz, 2.5, 1.36, 1.5, cartWoodMat, { blocksSight: true });
    const canopy = new THREE.Mesh(getBoxGeo(2.8, 0.28, 1.9), mat);
    canopy.position.set(cx, 2.35, cz);
    ctx.group.add(canopy);
    for (const dx of [-1.15, 1.15]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), bronzeMat);
      pole.position.set(cx + dx, 1.8, cz);
      ctx.group.add(pole);
    }
    ctx.hidingSpots.push({ x: cx, z: cz + 1.5, label, kind: 'wall' });
  }

  // ---- MANICURED MUGHAL GARDEN HEDGE ENCLOSURES & INSTANCED MARIGOLD BEDS (Hiding Spots + LOD) ----
  const hedgeMat = createNaturalLawnMaterial('#2a662f', '#1c4a20', 6);
  const hedgeZones: Array<[number, number, string]> = [
    [-22, -26, 'North-West Mughal Hedge'],
    [22, -26, 'North-East Mughal Hedge'],
    [-24, 6, 'West Reflecting Lawn Hedge'],
    [24, 6, 'East Reflecting Lawn Hedge'],
    [-11, -30, 'Chhatri West Garden Hedge'],
    [11, -30, 'Chhatri East Garden Hedge'],
  ];
  const bloomGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, hedgeZones.length * 16);
  const bloomDummy = new THREE.Object3D();
  const bloomColor = new THREE.Color();
  const flowerPalette = [0xf59e0b, 0xef4444, 0xfacc15, 0xec4899, 0xf97316];
  let bIdx = 0;

  hedgeZones.forEach(([hx, hz, label], idx) => {
    addSolidBox(ctx, hx, 0.76, hz - 1.9, 5.2, 1.52, 0.95, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, hx, 0.76, hz + 1.9, 5.2, 1.52, 0.95, hedgeMat, { blocksSight: true });
    for (let side = 0; side < 2; side++) {
      const bz = side === 0 ? hz - 1.9 : hz + 1.9;
      for (let k = 0; k < 8; k++) {
        bloomDummy.position.set(hx - 2.1 + k * 0.6, 1.56 + (k % 2) * 0.04, bz);
        bloomDummy.scale.setScalar(0.85 + ((k + idx) % 3) * 0.12);
        bloomDummy.rotation.set(0, k * 0.8, 0);
        bloomDummy.updateMatrix();
        bloomInst.setMatrixAt(bIdx, bloomDummy.matrix);
        bloomColor.setHex(flowerPalette[(idx + k) % flowerPalette.length]);
        bloomInst.setColorAt(bIdx, bloomColor);
        bIdx++;
      }
    }
    ctx.hidingSpots.push({ x: hx, z: hz, label, kind: 'wall' });
    ctx.minimapLayout.landmarks.push({ x: hx, z: hz, radius: 3.4, kind: 'garden' });
  });
  bloomInst.instanceMatrix.needsUpdate = true;
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  markLodDetail(bloomInst, 64);
  ctx.group.add(bloomInst);

  // ---- INTERACTIVE HERITAGE PARK BENCHES & CHILDREN'S PARK SWING ----
  buildInteractiveSeat(ctx, extras, {
    id: 'ig_park_swing',
    x: -14.5,
    z: 31.8,
    rotY: 0,
    kind: 'swing',
    color: 0xd97706,
    frameColor: 0x166534,
    label: 'India Gate Children\'s Park Swing',
  });
  for (const [bx, bz, rot, id] of [
    [-9.2, 4.5, Math.PI / 2, 'ig_bench_nw'],
    [9.2, 4.5, -Math.PI / 2, 'ig_bench_ne'],
    [-9.2, 16.5, Math.PI / 2, 'ig_bench_sw'],
    [9.2, 16.5, -Math.PI / 2, 'ig_bench_se'],
    [-12.5, -18.5, Math.PI * 0.25, 'ig_bench_plaza_w'],
    [12.5, -18.5, -Math.PI * 0.25, 'ig_bench_plaza_e'],
  ] as Array<[number, number, number, string]>) {
    buildInteractiveSeat(ctx, extras, {
      id,
      x: bx,
      z: bz,
      rotY: rot,
      kind: 'bench',
      color: 0x5c3a21,
      label: 'Kartavya Path Heritage Bench',
    });
  }

  // ---- SHADY JAMUN & NEEM AVENUE TREES + HERITAGE STREET LAMPS ----
  const treeCoords: Array<[number, number, number?]> = [
    [-34, -22, 1.15], [34, -22, 1.15], [-36, 4, 1.1], [36, 4, 1.1],
    [-36, 32, 1.05], [36, 32, 1.05], [-21, 35, 1.0], [21, 35, 1.0],
    [-20, -34, 1.1], [20, -34, 1.1], [-10, 35, 0.95], [10, 35, 0.95],
  ];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    addModernTree(ctx, tx, tz, {
      scale: sc ?? 1,
      blossomColor: idx % 4 === 0 ? 0xe07a3d : 0x327335,
    });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.5 : -1.5), z: tz, label: 'Shaded Jamun Tree', kind: 'tree' });
  });

  for (const [lx, lz] of [
    [-7.4, 2], [7.4, 2], [-7.4, 12], [7.4, 12], [-7.4, 22], [7.4, 22],
    [-14, -22], [14, -22], [-22, -4], [22, -4],
  ]) {
    addModernLamp(ctx, lx, lz, 4.8, true);
  }

  // Extra iconic hiding spots around India Gate piers & Chhatri canopy
  ctx.hidingSpots.push(
    { x: -9.0, z: -10.0, label: 'Behind India Gate West Pier', kind: 'wall' },
    { x: 9.0, z: -10.0, label: 'Behind India Gate East Pier', kind: 'wall' },
    { x: 0.0, z: -30.0, label: 'Inside Sandstone Chhatri Canopy', kind: 'wall' },
    { x: 0.0, z: -34.2, label: 'Behind Chhatri Memorial', kind: 'wall' },
  );

  // Live animations: Amar Jawan Jyoti eternal flame flicker + reflecting canal water ripples
  animator.add((elapsed, dt) => {
    eternalFlame.scale.y = 0.84 + Math.sin(elapsed * 9.2) * 0.22;
    eternalFlame.scale.x = 0.9 + Math.cos(elapsed * 7.6) * 0.12;
    eternalFlameMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 8.4) * 0.35;
    flameLight.intensity = 1.65 + Math.sin(elapsed * 9.0) * 0.35;
    if (waterMat.map) waterMat.map.offset.y = (waterMat.map.offset.y + dt * 0.024) % 1;
    if (waterMat.bumpMap) {
      waterMat.bumpMap.offset.x = (waterMat.bumpMap.offset.x + dt * 0.02) % 1;
      waterMat.bumpMap.offset.y = (waterMat.bumpMap.offset.y + dt * 0.03) % 1;
    }
  });

  // Patrol waypoints along Kartavya Path, monument plaza, Chhatri & outer lawns
  for (const [px, pz] of [
    [0, 14], [0, 2], [0, -21], [-11, -10], [11, -10], [-21, -10], [21, -10],
    [-21, 12], [21, 12], [-10, 26], [10, 26], [0, 26], [-12, -22], [12, -22],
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
    pondWater: primaryWaterMesh,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 2, 16],
      previewCamPos: [0, 9.5, 25],
      previewLookAt: [0, 9.5, -10],
      seeker: [0, 14.5, Math.PI],
      hiders: [
        [-10.5, -2.5, 0.4],
        [10.5, -2.5, -0.4],
        [-10.5, -18.5, 0.9],
        [10.5, -18.5, -0.9],
        [-21.5, -10.0, 1.5],
        [21.5, -10.0, -1.5],
        [-21.5, 15.0, 0.5],
        [21.5, 15.0, -0.5],
        [-8.0, 29.0, 2.5],
        [8.0, 29.0, -2.5],
      ],
    },
  };
}
