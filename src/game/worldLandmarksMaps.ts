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
// LEVEL 27: SYDNEY OPERA HOUSE – AUSTRALIA (BENNELONG POINT & SYDNEY HARBOUR)
// ============================================================================
export function buildSydneyOperaHouseMap(_textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#8f9ba8');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Sunlit Sydney Harbour 60-30-10 Palette: cool coastal slate & Pacific cerulean vs rose Bennelong granite & pearl-white sails
  const sandstoneGroundMat = createArchitecturalStoneMaterial('#8f9ba8', '#727f8e', 18);
  const podiumGraniteMat = createArchitecturalStoneMaterial('#b88874', '#966b59', 10);
  const forecourtTileMat = createMarbleTileMaterial('#cfd9e3', '#b2c0ce', 12);
  const boardWalkWoodMat = createArchitecturalWoodMaterial('#854c2c', '#5c321b', 6);
  const lawnMat = createNaturalLawnMaterial('#2f7e47', '#1e5c32', 14);
  const hedgeMat = createNaturalLawnMaterial('#1f5e34', '#144224', 6);
  const ceramicSailMat = new THREE.MeshPhysicalMaterial({
    color: 0xfcfdff,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  ceramicSailMat.userData.pubgSkip = true;
  const sailRibMat = createArchitecturalStoneMaterial('#e5e2db', '#c8c3ba', 4);
  const bronzeGlassMat = createModernGlassMaterial(0xd9822b, 0.56);
  const warmFoyerGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xffb340,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  warmFoyerGlowMat.userData.pubgSkip = true;
  const harborWaterMat = createRealisticWaterMaterial(0x0a6ea8, 0.92, 14);
  harborWaterMat.userData.pubgSkip = true;
  const steelBridgeMat = createArchitecturalMetalMaterial('#4d6175', 0.74, 0.34);
  const modernWallMat = createArchitecturalWallMaterial('#eef3f8', '#d5e0eb', 6);
  const slateRoofMat = createArchitecturalMetalMaterial('#263b54', 0.48, 0.46);
  const ferryGreenMat = new THREE.MeshStandardMaterial({ color: 0x116b3a, roughness: 0.4 });
  const ferryGoldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.36 });
  const whiteHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });

  // Cool Bennelong Point coastal slate ground
  addGroundPlane(ctx, 136, sandstoneGroundMat);

  // ---- SYDNEY HARBOUR WATERFRONT (North, z = -35..-74) ----
  const harbourWater = new THREE.Mesh(new THREE.PlaneGeometry(180, 42), harborWaterMat);
  harbourWater.rotation.x = -Math.PI / 2;
  harbourWater.position.set(0, 0.06, -56);
  ctx.group.add(harbourWater);
  ctx.minimapLayout.waterRects = [{ x: 0, z: -50, width: 156, length: 30, rotY: 0 }];

  // Full-width solid Bennelong Point granite seawall (zero walkable gaps into harbour!)
  addSolidBox(ctx, 0, 0.58, -35.2, 112, 1.16, 1.0, podiumGraniteMat, {
    minY: 0,
    topY: 1.16,
    blocksSight: false,
  });
  ctx.boxes.push({
    minX: -56,
    maxX: 56,
    minZ: -58,
    maxZ: -35.5,
    minY: 0,
    topY: 4.0,
    blocksSight: false,
  });

  // Distant Panorama: Iconic Sydney Harbour Bridge Arch spanning Northern Horizon (z = -56)
  const bridgeGroup = markLodDetail(new THREE.Group(), 120);
  bridgeGroup.position.set(0, 0, -56);
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(getBoxGeo(4.2, 16.5, 4.4), podiumGraniteMat);
    pylon.position.set(side * 28, 8.25, 0);
    bridgeGroup.add(pylon);
  }
  const bridgeDeck = new THREE.Mesh(getBoxGeo(72, 1.2, 3.2), steelBridgeMat);
  bridgeDeck.position.set(0, 5.4, 0);
  const lowerArch = new THREE.Mesh(
    new THREE.TorusGeometry(27.5, 0.62, 8, 28, Math.PI),
    steelBridgeMat,
  );
  lowerArch.position.set(0, 3.0, 0);
  lowerArch.scale.set(1, 0.52, 1);
  const upperArch = new THREE.Mesh(
    new THREE.TorusGeometry(28.5, 0.55, 8, 28, Math.PI),
    steelBridgeMat,
  );
  upperArch.position.set(0, 4.6, 0);
  upperArch.scale.set(1, 0.58, 1);
  bridgeGroup.add(bridgeDeck, lowerArch, upperArch);
  ctx.group.add(bridgeGroup);

  // Animated Iconic Emerald-and-Gold Sydney Harbour Ferry gliding offshore (z = -43)
  const ferry = new THREE.Group();
  ferry.position.set(-14, 0.15, -43);
  const hull = new THREE.Mesh(getBoxGeo(8.8, 1.1, 2.7), ferryGreenMat);
  hull.position.y = 0.55;
  const upperCabin = new THREE.Mesh(getBoxGeo(6.4, 1.15, 2.2), whiteHullMat);
  upperCabin.position.y = 1.65;
  const stripe = new THREE.Mesh(getBoxGeo(6.5, 0.28, 2.26), ferryGoldMat);
  stripe.position.y = 1.18;
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.1, 8), ferryGoldMat);
  funnel.position.set(0, 2.65, 0);
  ferry.add(hull, upperCabin, stripe, funnel);
  ctx.group.add(ferry);

  animator.add((elapsed, dt) => {
    if (harborWaterMat.map) {
      harborWaterMat.map.offset.x = (harborWaterMat.map.offset.x + dt * 0.04) % 1;
    }
    if (harborWaterMat.bumpMap) {
      harborWaterMat.bumpMap.offset.y = (harborWaterMat.bumpMap.offset.y + dt * 0.05) % 1;
    }
    ferry.position.x = Math.sin(elapsed * 0.18) * 18;
    ferry.position.y = 0.16 + Math.sin(elapsed * 2.1) * 0.08;
    ferry.rotation.z = Math.sin(elapsed * 1.6) * 0.025;
    ferry.rotation.y = Math.cos(elapsed * 0.18) >= 0 ? 0 : Math.PI;
  });

  // ---- PROMENADE & CIRCULAR QUAY WALKWAYS ----
  addRoadSegment(ctx, 0, 4, 34, 24, 0, forecourtTileMat, 0.028);
  addRoadSegment(ctx, 0, 20, 12, 44, 0, forecourtTileMat, 0.025);
  addRoadSegment(ctx, 0, 10, 74, 8, 0, forecourtTileMat, 0.026);
  addRoadSegment(ctx, 0, -29, 86, 9, 0, boardWalkWoodMat, 0.028);
  addRoadSegment(ctx, 0, 35, 76, 7, 0, forecourtTileMat, 0.025);

  // ---- HERO MONUMENT: SYDNEY OPERA HOUSE (x = 0, z = -14) ----
  const podiumX = 0;
  const podiumZ = -14;
  const podiumY = 3.2;

  // Solid Monumental Granite Base underneath the Podium (zero hollow undersides!)
  addSolidBox(ctx, podiumX, (podiumY - 0.34) * 0.5, podiumZ, 23.6, podiumY - 0.34, 13.6, podiumGraniteMat, {
    minY: 0,
    topY: podiumY - 0.34,
    blocksSight: true,
  });

  // Walkable Monumental Opera Podium Terrace (y = 3.2m, 24m x 14m)
  buildElevatedFloorSlab(ctx, {
    x: podiumX,
    z: podiumZ,
    w: 24,
    d: 14,
    floorY: podiumY,
    thickness: 0.36,
    mat: forecourtTileMat,
  });

  // Safety Railings around the Opera Podium Terrace (leaving 5.8m central south entry for Grand Steps!)
  addGlassRailing(ctx, podiumX, podiumZ - 6.85, 23.6, 0.14, podiumY, 0x475569); // North
  addGlassRailing(ctx, podiumX - 11.85, podiumZ, 0.14, 13.6, podiumY, 0x475569); // West
  addGlassRailing(ctx, podiumX + 11.85, podiumZ, 0.14, 13.6, podiumY, 0x475569); // East
  addGlassRailing(ctx, podiumX - 7.4, podiumZ + 6.85, 9.0, 0.14, podiumY, 0x475569); // South-West
  addGlassRailing(ctx, podiumX + 7.4, podiumZ + 6.85, 9.0, 0.14, podiumY, 0x475569); // South-East

  // Grand Monumental Opera House Forecourt Steps (z = -1.6 -> -7.0, y = 0 -> 3.2m)
  buildWalkableStairs(ctx, {
    startX: podiumX,
    startZ: -1.6,
    startY: 0,
    endY: podiumY,
    width: 5.4,
    runLength: 5.4,
    axis: '-z',
    steps: 15,
    stepMat: podiumGraniteMat,
    railMat: podiumGraniteMat,
  });

  // Sculptural Iconic White Ceramic Sail-Shell Clusters atop the Opera Podium (rear half z = -16.8)
  const addSailShellCluster = (
    cx: number,
    cz: number,
    scale: number,
    flipX: number,
  ) => {
    const cluster = new THREE.Group();
    cluster.position.set(cx, podiumY, cz);
    ctx.group.add(cluster);

    // 3 Nested Billowing Ceramic Sails (Concert Hall / Theatre signature overlapping shells!)
    const shellSpecs: Array<{
      ox: number;
      oz: number;
      sx: number;
      sy: number;
      sz: number;
      tiltZ: number;
      tiltX: number;
    }> = [
      { ox: 0, oz: -0.4, sx: 3.3, sy: 8.8, sz: 3.1, tiltZ: 0.14 * flipX, tiltX: -0.16 },
      { ox: 0.35 * flipX, oz: 1.55, sx: 2.75, sy: 6.9, sz: 2.6, tiltZ: 0.18 * flipX, tiltX: -0.22 },
      { ox: -0.25 * flipX, oz: -2.15, sx: 2.35, sy: 5.4, sz: 2.2, tiltZ: -0.1 * flipX, tiltX: 0.24 },
    ];

    for (const spec of shellSpecs) {
      // Sculpted quarter-sphere billowing sail geometry
      const shellGeo = new THREE.SphereGeometry(
        1.0,
        16,
        12,
        0,
        Math.PI,
        0,
        Math.PI * 0.56,
      );
      const shell = new THREE.Mesh(shellGeo, ceramicSailMat);
      shell.scale.set(spec.sx * scale, spec.sy * scale, spec.sz * scale);
      shell.position.set(spec.ox * scale, 0.2, spec.oz * scale);
      shell.rotation.z = spec.tiltZ;
      shell.rotation.x = spec.tiltX;
      shell.castShadow = true;
      shell.receiveShadow = true;
      cluster.add(shell);

      // Ribbed concrete arch rim outlining the sail opening
      const archRim = new THREE.Mesh(
        new THREE.TorusGeometry(spec.sx * scale * 0.94, 0.14, 6, 16, Math.PI),
        sailRibMat,
      );
      archRim.position.set(spec.ox * scale, 0.45, (spec.oz + spec.sz * 0.48) * scale);
      archRim.scale.set(1, (spec.sy / spec.sx) * 0.72, 1);
      cluster.add(archRim);
    }

    // Warm Golden Glass Concert Foyer Mouth underneath the front sail
    const glassCurtain = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1 * scale, 2.4 * scale, 3.6 * scale, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      bronzeGlassMat,
    );
    glassCurtain.position.set(0.2 * flipX * scale, 1.8 * scale, 1.65 * scale);
    const foyerGlow = new THREE.Mesh(getBoxGeo(3.6 * scale, 2.8 * scale, 1.8 * scale), warmFoyerGlowMat);
    foyerGlow.position.set(0.1 * flipX * scale, 1.45 * scale, 0.85 * scale);
    cluster.add(glassCurtain, foyerGlow);

    // Solid podium collider for the shell cluster so players walk cleanly around the sails on the deck
    ctx.boxes.push({
      minX: cx - 3.6 * scale,
      maxX: cx + 3.6 * scale,
      minZ: cz - 3.6 * scale,
      maxZ: cz + 3.2 * scale,
      minY: podiumY,
      topY: podiumY + 8.5 * scale,
      blocksSight: true,
    });
  };

  addSailShellCluster(-5.4, -16.8, 1.05, 1); // Concert Hall Sails (West)
  addSailShellCluster(5.4, -16.8, 0.94, -1); // Joan Sutherland Theatre Sails (East)

  // Interactive Benches on the Walkable Opera Podium Harbour Terrace
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_podium_bench_w',
    x: -8.6,
    z: -9.8,
    floorY: podiumY,
    rotY: 0,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Opera Podium Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_podium_bench_e',
    x: 8.6,
    z: -9.8,
    floorY: podiumY,
    rotY: 0,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Opera Podium Bench',
  });

  // ---- FORECOURT FOUNTAIN & COASTAL GARDENS ----
  buildDecorativeFountain(ctx, animator, 0, 10, 2.8, 0);

  for (const side of [-1, 1]) {
    const gx = side * 19;
    const gz = 24;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), lawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.032, gz);
    lawn.receiveShadow = true;
    ctx.group.add(lawn);

    addSolidBox(ctx, gx - 4.2, 0.8, gz - 5.4, 5.2, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 4.2, 0.8, gz - 5.4, 5.2, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx - 4.2, 0.8, gz + 5.4, 5.2, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 4.2, 0.8, gz + 5.4, 5.2, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + side * 7.8, 0.8, gz, 0.9, 1.6, 6.0, hedgeMat, { blocksSight: true });

    buildInteractiveSeat(ctx, extras, {
      id: side < 0 ? 'sydney_swing_west' : 'sydney_swing_east',
      x: gx,
      z: gz,
      rotY: side < 0 ? Math.PI * 0.14 : -Math.PI * 0.14,
      kind: 'swing',
      color: 0x9a6d45,
      frameColor: 0x1e40af,
      label: 'Harbour Park Swing',
    });

    ctx.hidingSpots.push(
      { x: gx - side * 5.0, z: gz - 3.5, label: side < 0 ? 'West Botanic Hedge' : 'East Botanic Hedge', kind: 'tree' },
      { x: gx + side * 5.0, z: gz + 3.5, label: side < 0 ? 'West Lawn Corner' : 'East Lawn Corner', kind: 'tree' },
    );
  }

  // ---- 4 ENTERABLE HARBOURSIDE BUILDINGS (ZERO TEMPLES!) ----
  // 1. Opera Box Office & Visitor Foyer (West)
  const boxOffice = buildEnterableRoom(ctx, {
    id: 'sydney_box_office',
    label: 'Opera Box Office',
    x: -26,
    z: 10,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'east',
    doorWidth: 2.8,
    wallMat: modernWallMat,
    roofMat: slateRoofMat,
    floorMat: forecourtTileMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const counter = new THREE.Mesh(getBoxGeo(1.1, 1.05, 5.4), boardWalkWoodMat);
      counter.position.set(-4.1, 0.525, 0);
      room.add(counter);
    },
  });
  ctx.boxes.push({
    minX: -30.7,
    maxX: -29.5,
    minZ: 7.3,
    maxZ: 12.7,
    minY: 0,
    topY: 1.2,
    blocksSight: true,
  });
  const boxSign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('OPERA BOX OFFICE', 'CONCERT HALL & TOURS', '#0f2744', '#f8fafc', '#fbbf24'),
    }),
  );
  boxSign.position.set(5.62, 4.2, 0);
  boxOffice.add(boxSign);

  // 2. Harbourside Café & Gelato Bar (East)
  const harbourCafe = buildEnterableRoom(ctx, {
    id: 'sydney_harbour_cafe',
    label: 'Harbourside Café',
    x: 26,
    z: 10,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'west',
    doorWidth: 2.8,
    wallMat: modernWallMat,
    roofMat: slateRoofMat,
    floorMat: boardWalkWoodMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const bar = new THREE.Mesh(getBoxGeo(1.1, 1.05, 5.4), boardWalkWoodMat);
      bar.position.set(4.1, 0.525, 0);
      room.add(bar);
    },
  });
  ctx.boxes.push({
    minX: 29.5,
    maxX: 30.7,
    minZ: 7.3,
    maxZ: 12.7,
    minY: 0,
    topY: 1.2,
    blocksSight: true,
  });
  const cafeSign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('HARBOURSIDE CAFÉ', 'COFFEE • GELATO • VIEWS', '#14532d', '#fefce8', '#facc15'),
    }),
  );
  cafeSign.position.set(-5.62, 4.2, 0);
  harbourCafe.add(cafeSign);

  // Outdoor Harbourside Umbrella Tables & Interactive Chairs flanking Café doorway!
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
  for (const cz of [6.0, 14.0]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), forecourtTileMat);
    tbl.position.set(18.5, 0.78, cz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 8), steelBridgeMat);
    pole.position.set(18.5, 1.3, cz);
    const canopy = markLodDetail(new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.48, 10), umbrellaMat), 50);
    canopy.position.set(18.5, 2.65, cz);
    ctx.group.add(tbl, pole, canopy);
    ctx.circles.push({ x: 18.5, z: cz, radius: 0.65, blocksSight: false });

    buildInteractiveSeat(ctx, extras, {
      id: cz < 10 ? 'sydney_cafe_chair_n' : 'sydney_cafe_chair_s',
      x: 18.5,
      z: cz < 10 ? cz - 1.15 : cz + 1.15,
      rotY: cz < 10 ? 0 : Math.PI,
      kind: 'chair',
      color: 0x0369a1,
      frameColor: 0x334155,
      label: 'Harbour Café Chair',
    });
  }

  // 3. Bennelong Art Gallery (North-West, door facing South)
  const artGallery = buildEnterableRoom(ctx, {
    id: 'sydney_art_gallery',
    label: 'Bennelong Gallery',
    x: -27,
    z: -18,
    w: 10,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: modernWallMat,
    roofMat: slateRoofMat,
    floorMat: forecourtTileMat,
    minimapKind: 'house',
  });
  const artSign = new THREE.Mesh(
    getBoxGeo(5.8, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('BENNELONG GALLERY', 'AUSTRALIAN ART & GIFTS', '#1e293b', '#f8fafc', '#38bdf8'),
    }),
  );
  artSign.position.set(0, 4.0, 4.6);
  artGallery.add(artSign);
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_gallery_spin_chair',
    x: -27,
    z: -20.5,
    rotY: 0,
    kind: 'spin_chair',
    color: 0x0284c7,
    frameColor: 0x1e293b,
    label: 'Gallery Swivel Chair',
  });

  // 4. Circular Quay Ferry Terminal (North-East, door facing South)
  const ferryTerminal = buildEnterableRoom(ctx, {
    id: 'sydney_ferry_terminal',
    label: 'Circular Quay Wharf',
    x: 27,
    z: -18,
    w: 10,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: modernWallMat,
    roofMat: ferryGreenMat,
    floorMat: boardWalkWoodMat,
    minimapKind: 'house',
  });
  const wharfSign = new THREE.Mesh(
    getBoxGeo(5.8, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('CIRCULAR QUAY', 'SYDNEY FERRIES WHARF 3', '#14532d', '#fef9c3', '#f5b82e'),
    }),
  );
  wharfSign.position.set(0, 4.0, 4.6);
  ferryTerminal.add(wharfSign);
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_wharf_sofa',
    x: 27,
    z: -20.8,
    rotY: 0,
    kind: 'sofa',
    color: 0x166534,
    frameColor: 0x334155,
    label: 'Wharf Waiting Sofa',
  });

  // ---- HARBOURFRONT BENCHES, LAMPS, PALMS & COASTAL PERIMETER ----
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_boardwalk_bench_w',
    x: -18,
    z: -32.2,
    rotY: 0,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Harbourfront Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_boardwalk_bench_e',
    x: 18,
    z: -32.2,
    rotY: 0,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Harbourfront Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_forecourt_bench_w',
    x: -7.5,
    z: 17.5,
    rotY: Math.PI / 2,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Forecourt Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'sydney_forecourt_bench_e',
    x: 7.5,
    z: 17.5,
    rotY: -Math.PI / 2,
    kind: 'bench',
    color: 0x9a6d45,
    frameColor: 0x334155,
    label: 'Forecourt Bench',
  });

  // Sculpted Harbourside Granite Planter Cover Blocks on Forecourt Flanks
  for (const [px, pz] of [
    [-14.5, -2.5],
    [14.5, -2.5],
    [-14.5, 17.5],
    [14.5, 17.5],
  ] as Array<[number, number]>) {
    addSolidBox(ctx, px, 0.72, pz, 2.4, 1.44, 2.4, podiumGraniteMat, { blocksSight: true });
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), hedgeMat);
    bush.position.set(px, 1.82, pz);
    ctx.group.add(bush);
  }

  for (const [lx, lz] of [
    [-7.5, 4.0],
    [7.5, 4.0],
    [-7.5, 25.0],
    [7.5, 25.0],
    [-22.0, -25.0],
    [22.0, -25.0],
    [-36.0, 2.0],
    [36.0, 2.0],
  ] as Array<[number, number]>) {
    addModernLamp(ctx, lx, lz, 4.8, true);
  }

  for (const [tx, tz, sc, tropical] of [
    [-35, 23, 1.12, true],
    [35, 23, 1.12, true],
    [-35, -3, 1.08, false],
    [35, -3, 1.08, false],
    [-36, -25, 1.1, true],
    [36, -25, 1.1, true],
    [-33, 35, 1.08, false],
    [33, 35, 1.08, false],
    [-20, -29, 1.05, true],
    [20, -29, 1.05, true],
  ] as Array<[number, number, number, boolean]>) {
    addModernTree(ctx, tx, tz, { scale: sc, tropical });
  }

  // Clean Sandstone Promenade Perimeter Walls (East, West, South)
  addSolidBox(ctx, -43.5, 0.85, 4, 0.8, 1.7, 76, podiumGraniteMat, { blocksSight: false });
  addSolidBox(ctx, 43.5, 0.85, 4, 0.8, 1.7, 76, podiumGraniteMat, { blocksSight: false });
  addSolidBox(ctx, 0, 0.85, 41.5, 88, 1.7, 0.8, podiumGraniteMat, { blocksSight: false });

  ctx.landmarks.push(
    { x: podiumX, z: podiumZ, radius: 10.5, kind: 'courtyard' },
    { x: 0, z: 10, radius: 2.9, kind: 'well' },
    { x: -19, z: 24, radius: 7.0, kind: 'garden' },
    { x: 19, z: 24, radius: 7.0, kind: 'garden' },
  );

  ctx.hidingSpots.push(
    { x: -14.5, z: -5.2, label: 'West Opera Podium Flank', kind: 'wall' },
    { x: 14.5, z: -5.2, label: 'East Opera Podium Flank', kind: 'wall' },
    { x: -14.5, z: 0.2, label: 'West Forecourt Planter', kind: 'tree' },
    { x: 14.5, z: 0.2, label: 'East Forecourt Planter', kind: 'tree' },
    { x: -8.0, z: -26.5, label: 'North Opera Harbour Walk', kind: 'gully' },
    { x: 8.0, z: -26.5, label: 'East Opera Harbour Walk', kind: 'gully' },
    { x: -24.0, z: -31.5, label: 'Bennelong Seawall West', kind: 'wall' },
    { x: 24.0, z: -31.5, label: 'Circular Quay Seawall East', kind: 'wall' },
  );

  ctx.patrolPoints.push(
    new THREE.Vector3(0, 0, 20),
    new THREE.Vector3(0, 0, 3),
    new THREE.Vector3(-12, 0, 2),
    new THREE.Vector3(12, 0, 2),
    new THREE.Vector3(-16, 0, 10),
    new THREE.Vector3(16, 0, 10),
    new THREE.Vector3(-27, 0, -5),
    new THREE.Vector3(27, 0, -5),
    new THREE.Vector3(-14, 0, -26),
    new THREE.Vector3(14, 0, -26),
    new THREE.Vector3(-12, 0, 34),
    new THREE.Vector3(12, 0, 34),
  );

  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: harbourWater,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 0, 16],
      previewCamPos: [15, 10, 27],
      previewLookAt: [0, 9.5, -14],
      seeker: [0, 20.0, Math.PI],
      hiders: [
        [-10.0, 2.0, 0.5],
        [10.0, 2.0, -0.5],
        [-14.0, -26.0, 2.2],
        [14.0, -26.0, -2.2],
        [-16.0, 10.0, 1.57],
        [15.5, 10.0, -1.57],
        [-14.0, 34.0, 0.4],
        [14.0, 34.0, -0.4],
        [-27.0, -5.0, 0.0],
        [27.0, -5.0, 0.0],
      ],
    },
  };
}

// ============================================================================
// LEVEL 28: BURJ KHALIFA & DUBAI FOUNTAIN – UAE (DOWNTOWN DUBAI PROMENADE)
// ============================================================================
export function buildBurjKhalifaDubaiMap(_textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#4e5968');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Sleek Downtown Dubai 60-30-10 Luxury Palette: charcoal basalt & ivory marble vs mirror ice-blue Burj glass, turquoise lagoons & champagne gold
  const travertineMat = createArchitecturalStoneMaterial('#4e5968', '#39424f', 18);
  const marblePromenadeMat = createMarbleTileMaterial('#eceff4', '#cfd6e0', 14);
  const podiumMarbleMat = createArchitecturalStoneMaterial('#323c4a', '#242c38', 8);
  const lawnMat = createNaturalLawnMaterial('#2e7a48', '#1f5934', 12);
  const hedgeMat = createNaturalLawnMaterial('#1f5d36', '#144125', 6);
  const burjGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x5ea9d6,
    metalness: 0.78,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.75,
  });
  burjGlassMat.userData.pubgSkip = true;
  const burjSilverFinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6eff8,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.7,
    envMapIntensity: 1.8,
  });
  burjSilverFinMat.userData.pubgSkip = true;
  const burjGoldTrimMat = createArchitecturalMetalMaterial('#e8be5a', 0.9, 0.2);
  burjGoldTrimMat.userData.pubgSkip = true;
  const dubaiWallMat = createArchitecturalWallMaterial('#273447', '#1b2535', 6);
  const soukSandstoneWallMat = createArchitecturalWallMaterial('#dec399', '#bfa072', 6);
  const darkMetalMat = createArchitecturalMetalMaterial('#1a2230', 0.78, 0.28);
  const warmWoodMat = createArchitecturalWoodMaterial('#8a5a32', '#5e3b1e', 5);
  const lagoonWaterMat = createRealisticWaterMaterial(0x06b6d4, 0.92, 10);
  lagoonWaterMat.userData.pubgSkip = true;

  // Sleek Downtown Dubai Charcoal-Basalt Ground
  addGroundPlane(ctx, 136, travertineMat);

  // ---- DOWNTOWN DUBAI MARBLE BOULEVARDS ----
  addRoadSegment(ctx, 0, 14, 11, 56, 0, marblePromenadeMat, 0.028); // Grand Central Bridge Promenade
  addRoadSegment(ctx, 0, 2, 76, 8, 0, marblePromenadeMat, 0.026);
  addRoadSegment(ctx, 0, -28, 76, 8, 0, marblePromenadeMat, 0.026);
  addRoadSegment(ctx, 0, 36, 76, 7, 0, marblePromenadeMat, 0.025);
  addRoadSegment(ctx, -21, 14, 6, 36, 0, marblePromenadeMat, 0.026);
  addRoadSegment(ctx, 21, 14, 6, 36, 0, marblePromenadeMat, 0.026);

  // ---- HERO MONUMENT: BURJ KHALIFA & WALKABLE OBSERVATION PODIUM (x = 0, z = -14) ----
  const burjX = 0;
  const burjZ = -14;
  const podiumY = 4.0;

  // Solid Marble Podium Base underneath the Sky-View Terrace (zero hollow spaces!)
  addSolidBox(ctx, burjX, (podiumY - 0.34) * 0.5, burjZ, 17.6, podiumY - 0.34, 15.6, podiumMarbleMat, {
    minY: 0,
    topY: podiumY - 0.34,
    blocksSight: true,
  });

  // Walkable Sky-View Marble Observation Podium (y = 4.0m, 18m x 16m)
  buildElevatedFloorSlab(ctx, {
    x: burjX,
    z: burjZ,
    w: 18,
    d: 16,
    floorY: podiumY,
    thickness: 0.36,
    mat: marblePromenadeMat,
  });

  // Safety Glass Railings around Observation Podium (leaving 4.6m south entrance for Grand Marble Stairs!)
  addGlassRailing(ctx, burjX, burjZ - 7.85, 17.6, 0.14, podiumY, 0xcbd5e1); // North
  addGlassRailing(ctx, burjX - 8.85, burjZ, 0.14, 15.6, podiumY, 0xcbd5e1); // West
  addGlassRailing(ctx, burjX + 8.85, burjZ, 0.14, 15.6, podiumY, 0xcbd5e1); // East
  addGlassRailing(ctx, burjX - 5.6, burjZ + 7.85, 6.4, 0.14, podiumY, 0xcbd5e1); // South-West
  addGlassRailing(ctx, burjX + 5.6, burjZ + 7.85, 6.4, 0.14, podiumY, 0xcbd5e1); // South-East

  // Smooth Grand Marble Staircase climbing to Burj Observation Podium (z = -0.6 -> -6.0, y = 0 -> 4.0m)
  buildWalkableStairs(ctx, {
    startX: burjX,
    startZ: -0.6,
    startY: 0,
    endY: podiumY,
    width: 4.4,
    runLength: 5.4,
    axis: '-z',
    steps: 18,
    stepMat: marblePromenadeMat,
    railMat: burjSilverFinMat,
  });

  // Interactive Benches on Burj Khalifa Sky-View Podium
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_podium_bench_w',
    x: -6.8,
    z: -11.0,
    floorY: podiumY,
    rotY: Math.PI / 2,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xcbd5e1,
    label: 'Sky-View Podium Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_podium_bench_e',
    x: 6.8,
    z: -11.0,
    floorY: podiumY,
    rotY: -Math.PI / 2,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xcbd5e1,
    label: 'Sky-View Podium Bench',
  });

  // Solid Core Base Collider of Burj Khalifa on the Podium Deck so players walk cleanly around it
  addSolidBox(ctx, burjX, podiumY + 4.0, burjZ - 1.5, 5.2, 8.0, 5.2, burjGlassMat, {
    minY: podiumY,
    topY: podiumY + 8.0,
    blocksSight: true,
  });

  // Iconic Stepped Y-Shaped Burj Khalifa Silver-Glass Megatower (rises from podiumY = 4m to 54m!)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(burjX, podiumY, burjZ - 1.5);
  ctx.group.add(towerGroup);

  const wingAngles = [Math.PI / 2, Math.PI / 2 + (Math.PI * 2) / 3, Math.PI / 2 + (Math.PI * 4) / 3];
  // Central hexagonal core spire
  const centralCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 2.15, 36.0, 6),
    burjGlassMat,
  );
  centralCore.position.y = 18.0;
  centralCore.castShadow = true;
  towerGroup.add(centralCore);

  // 7 Stepped Spiraling Y-Plan Buttress Wings (classic Burj Khalifa setback geometry!)
  const tierHeights = [7.5, 12.0, 16.8, 21.5, 26.2, 30.8, 35.0];
  for (let tier = 0; tier < tierHeights.length; tier++) {
    const wingAngle = wingAngles[tier % 3];
    const h = tierHeights[tier];
    const reach = 2.65 - tier * 0.25;
    const rad = Math.max(0.55, 1.38 - tier * 0.11);

    const wing = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.88, rad, h, 10),
      tier % 2 === 0 ? burjGlassMat : burjSilverFinMat,
    );
    wing.position.set(Math.cos(wingAngle) * reach, h * 0.5, Math.sin(wingAngle) * reach);
    wing.castShadow = true;
    towerGroup.add(wing);

    // Sleek silver horizontal setback crown cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.94, rad * 0.94, 0.26, 10),
      burjSilverFinMat,
    );
    cap.position.set(Math.cos(wingAngle) * reach, h + 0.12, Math.sin(wingAngle) * reach);
    towerGroup.add(cap);
  }

  // Telescopic Upper Silver Spire Needle reaching skyward (local y = 35..50 -> 54m world!)
  const spire1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 5.2, 10), burjSilverFinMat);
  spire1.position.y = 37.6;
  const spire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 4.8, 8), burjSilverFinMat);
  spire2.position.y = 42.4;
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 5.4, 8), burjSilverFinMat);
  needle.position.y = 47.4;
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), beaconMat);
  beacon.position.y = 50.2;
  towerGroup.add(spire1, spire2, needle, beacon);

  // InstancedMesh Cascading Burj Khalifa LED Facade Show (1 draw call, 72 luminous turquoise/gold nodes!)
  const ledNodes: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    const a = wingAngles[wIdx];
    for (let row = 0; row < 24; row++) {
      const t = row / 23;
      const ly = 1.6 + t * 33.5;
      const radOut = 3.55 * (1 - t * 0.68);
      ledNodes.push({
        x: Math.cos(a) * radOut,
        y: ly,
        z: Math.sin(a) * radOut,
        phase: row * 0.42 + wIdx * 1.1,
      });
    }
  }
  const ledGeo = new THREE.BoxGeometry(0.24, 0.55, 0.24);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe0f7ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });
  const ledInstanced = new THREE.InstancedMesh(ledGeo, ledMat, ledNodes.length);
  const ledDummy = new THREE.Object3D();
  for (let i = 0; i < ledNodes.length; i++) {
    const n = ledNodes[i];
    ledDummy.position.set(n.x, n.y, n.z);
    ledDummy.updateMatrix();
    ledInstanced.setMatrixAt(i, ledDummy.matrix);
  }
  ledInstanced.instanceMatrix.needsUpdate = true;
  towerGroup.add(ledInstanced);

  // ---- ANIMATED DUBAI FOUNTAIN REFLECTING LAGOONS (Flanking Central Promenade at z = 14) ----
  const fountainJets: Array<{ mesh: THREE.Mesh; baseH: number; phase: number }> = [];
  const jetGeo = new THREE.CylinderGeometry(0.08, 0.18, 1.0, 8);
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xdff8ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.82,
    roughness: 0.1,
  });

  let primaryLagoonWater!: THREE.Mesh;
  for (const side of [-1, 1]) {
    const lx = side * 12;
    const lz = 14;
    // Shimmering turquoise lagoon sheet
    const water = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 9.2), lagoonWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(lx, 0.22, lz);
    ctx.group.add(water);
    if (side < 0) primaryLagoonWater = water;

    // Solid travertine marble basin curb walls (prevents players from walking inside lagoon!)
    addSolidBox(ctx, lx, 0.36, lz - 4.8, 13.0, 0.72, 0.5, marblePromenadeMat, { blocksSight: false });
    addSolidBox(ctx, lx, 0.36, lz + 4.8, 13.0, 0.72, 0.5, marblePromenadeMat, { blocksSight: false });
    addSolidBox(ctx, lx - 6.25, 0.36, lz, 0.5, 0.72, 10.0, marblePromenadeMat, { blocksSight: false });
    addSolidBox(ctx, lx + 6.25, 0.36, lz, 0.5, 0.72, 10.0, marblePromenadeMat, { blocksSight: false });
    // Interior solid water blocker so players can't jump in and get trapped
    ctx.boxes.push({
      minX: lx - 6.3,
      maxX: lx + 6.3,
      minZ: lz - 4.8,
      maxZ: lz + 4.8,
      minY: 0,
      topY: 1.5,
      blocksSight: false,
    });

    // 8 Choreographed Dancing Dubai Fountain Water Jets per lagoon!
    for (let j = 0; j < 8; j++) {
      const col = j % 4;
      const row = Math.floor(j / 4);
      const jx = lx - 3.9 + col * 2.6;
      const jz = lz - 1.8 + row * 3.6;
      const jet = new THREE.Mesh(jetGeo, jetMat);
      jet.position.set(jx, 1.4, jz);
      ctx.group.add(jet);
      fountainJets.push({
        mesh: jet,
        baseH: 2.8 + (col === 1 || col === 2 ? 1.8 : 0.4),
        phase: col * 0.65 + row * 1.1 + (side > 0 ? 0.4 : 0),
      });
    }
  }
  ctx.minimapLayout.waterRects = [
    { x: -12, z: 14, width: 13, length: 10, rotY: 0 },
    { x: 12, z: 14, width: 13, length: 10, rotY: 0 },
  ];

  animator.add((elapsed, dt) => {
    if (lagoonWaterMat.map) {
      lagoonWaterMat.map.offset.x = (lagoonWaterMat.map.offset.x + dt * 0.05) % 1;
    }
    if (lagoonWaterMat.bumpMap) {
      lagoonWaterMat.bumpMap.offset.y = (lagoonWaterMat.bumpMap.offset.y + dt * 0.07) % 1;
    }
    beaconMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 3.8) * 0.65;
    // Dancing Dubai Fountain wave choreography
    for (let i = 0; i < fountainJets.length; i++) {
      const fj = fountainJets[i];
      const wave = 0.42 + Math.pow(0.5 + 0.5 * Math.sin(elapsed * 2.6 + fj.phase), 2) * 0.95;
      const h = fj.baseH * wave;
      fj.mesh.scale.set(1, h, 1);
      fj.mesh.position.y = 0.22 + h * 0.5;
    }
    // Cascading LED light ribbon up Burj Khalifa
    for (let i = 0; i < ledNodes.length; i++) {
      const n = ledNodes[i];
      const pulse = 0.5 + Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.2 - n.phase), 3) * 1.1;
      ledDummy.position.set(n.x, n.y, n.z);
      ledDummy.scale.set(pulse, 1, pulse);
      ledDummy.updateMatrix();
      ledInstanced.setMatrixAt(i, ledDummy.matrix);
    }
    ledInstanced.instanceMatrix.needsUpdate = true;
  });

  // Secondary Boulevard Fountain in South Plaza
  buildDecorativeFountain(ctx, animator, 0, 29, 2.5, 0);

  // ---- DATE-PALM BOULEVARD GARDENS & PLAYABLE SWINGS (South-West & South-East) ----
  for (const side of [-1, 1]) {
    const gx = side * 19;
    const gz = 28;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), lawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.032, gz);
    lawn.receiveShadow = true;
    ctx.group.add(lawn);

    addSolidBox(ctx, gx - 3.6, 0.8, gz - 4.9, 4.6, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 3.6, 0.8, gz - 4.9, 4.6, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx - 3.6, 0.8, gz + 4.9, 4.6, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 3.6, 0.8, gz + 4.9, 4.6, 1.6, 0.9, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + side * 6.8, 0.8, gz, 0.9, 1.6, 5.4, hedgeMat, { blocksSight: true });

    buildInteractiveSeat(ctx, extras, {
      id: side < 0 ? 'dubai_swing_west' : 'dubai_swing_east',
      x: gx,
      z: gz,
      rotY: side < 0 ? Math.PI * 0.14 : -Math.PI * 0.14,
      kind: 'swing',
      color: 0x8c613d,
      frameColor: 0xd4aa4f,
      label: 'Palm Boulevard Swing',
    });

    ctx.hidingSpots.push(
      { x: gx - side * 4.5, z: gz - 3.2, label: side < 0 ? 'West Palm Garden Hedge' : 'East Palm Garden Hedge', kind: 'tree' },
      { x: gx + side * 4.5, z: gz + 3.2, label: side < 0 ? 'West Boulevard Corner' : 'East Boulevard Corner', kind: 'tree' },
    );
  }

  // ---- 4 ENTERABLE DOWNTOWN DUBAI PAVILIONS (ZERO TEMPLES!) ----
  // 1. Dubai Mall Fashion Atrium (West)
  const mallAtrium = buildEnterableRoom(ctx, {
    id: 'dubai_mall_atrium',
    label: 'Dubai Mall Atrium',
    x: -29,
    z: 12,
    w: 11,
    d: 10,
    h: 5.4,
    doorSide: 'east',
    doorWidth: 2.8,
    wallMat: dubaiWallMat,
    roofMat: darkMetalMat,
    floorMat: marblePromenadeMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const counter = new THREE.Mesh(getBoxGeo(1.1, 1.05, 5.2), burjGoldTrimMat);
      counter.position.set(-4.1, 0.525, 0);
      room.add(counter);
    },
  });
  ctx.boxes.push({
    minX: -33.7,
    maxX: -32.5,
    minZ: 9.4,
    maxZ: 14.6,
    minY: 0,
    topY: 1.2,
    blocksSight: true,
  });
  const mallSign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('THE DUBAI MALL', 'FASHION ATRIUM & GRAND FOYER', '#18181b', '#fef9e7', '#e2ba62'),
    }),
  );
  mallSign.position.set(5.62, 4.45, 0);
  mallAtrium.add(mallSign);

  // 2. At The Top Observation Lounge (East)
  const topLounge = buildEnterableRoom(ctx, {
    id: 'dubai_at_the_top',
    label: 'At The Top Lounge',
    x: 29,
    z: 12,
    w: 11,
    d: 10,
    h: 5.4,
    doorSide: 'west',
    doorWidth: 2.8,
    wallMat: dubaiWallMat,
    roofMat: darkMetalMat,
    floorMat: marblePromenadeMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const desk = new THREE.Mesh(getBoxGeo(1.0, 0.95, 3.4), darkMetalMat);
      desk.position.set(3.8, 0.475, 0);
      room.add(desk);
    },
  });
  ctx.boxes.push({
    minX: 32.3,
    maxX: 33.3,
    minZ: 10.3,
    maxZ: 13.7,
    minY: 0,
    topY: 1.1,
    blocksSight: false,
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_concierge_spin_chair',
    x: 31.3,
    z: 12,
    rotY: -Math.PI / 2,
    kind: 'spin_chair',
    color: 0x0e7490,
    frameColor: 0xcbd5e1,
    label: 'Concierge Swivel Chair',
  });
  const topSign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('AT THE TOP', 'SKY OBSERVATION LOUNGE', '#0c2338', '#f8fafc', '#38bdf8'),
    }),
  );
  topSign.position.set(-5.62, 4.45, 0);
  topLounge.add(topSign);

  // 3. Souk Al Bahar Arabian Coffee Terrace (North-West, door facing South)
  const soukCafe = buildEnterableRoom(ctx, {
    id: 'dubai_souk_cafe',
    label: 'Souk Al Bahar Café',
    x: -27,
    z: -16,
    w: 10,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: soukSandstoneWallMat,
    roofMat: burjGoldTrimMat,
    floorMat: warmWoodMat,
    minimapKind: 'house',
  });
  const soukSign = new THREE.Mesh(
    getBoxGeo(5.8, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('SOUK AL BAHAR', 'ARABIAN COFFEE & DATES', '#3b2416', '#fef3c7', '#e2ba62'),
    }),
  );
  soukSign.position.set(0, 4.0, 4.6);
  soukCafe.add(soukSign);

  // Sidewalk Coffee Tables & Chairs outside Souk Al Bahar (flanking south doorway at x = -27)
  for (const cx of [-30.4, -23.6]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 12), marblePromenadeMat);
    tbl.position.set(cx, 0.78, -9.6);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.78, 8), burjGoldTrimMat);
    leg.position.set(cx, 0.39, -9.6);
    ctx.group.add(tbl, leg);
    ctx.circles.push({ x: cx, z: -9.6, radius: 0.62, blocksSight: false });

    buildInteractiveSeat(ctx, extras, {
      id: cx < -27 ? 'dubai_souk_chair_w' : 'dubai_souk_chair_e',
      x: cx,
      z: -8.4,
      rotY: Math.PI,
      kind: 'chair',
      color: 0x92400e,
      frameColor: 0xd4aa4f,
      label: 'Souk Terrace Chair',
    });
  }

  // 4. Downtown Boulevard Luxury Boutique (North-East, door facing South)
  const boulevardBoutique = buildEnterableRoom(ctx, {
    id: 'dubai_boulevard_boutique',
    label: 'Boulevard Boutique',
    x: 27,
    z: -16,
    w: 10,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: dubaiWallMat,
    roofMat: darkMetalMat,
    floorMat: marblePromenadeMat,
    minimapKind: 'house',
  });
  const boutSign = new THREE.Mesh(
    getBoxGeo(5.8, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('DOWNTOWN GALLERY', 'WATCHES & SOUVENIRS', '#172554', '#f8fafc', '#e2ba62'),
    }),
  );
  boutSign.position.set(0, 4.0, 4.6);
  boulevardBoutique.add(boutSign);
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_vip_sofa',
    x: 27,
    z: -18.8,
    rotY: 0,
    kind: 'sofa',
    color: 0x1e3a5f,
    frameColor: 0xd4aa4f,
    label: 'VIP Lounge Sofa',
  });

  // ---- BOULEVARD BENCHES, SCULPTED GOLD PLANTERS, DATE PALMS & LAMPS ----
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_bridge_bench_w',
    x: -4.2,
    z: 14.0,
    rotY: Math.PI / 2,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xd4aa4f,
    label: 'Fountain View Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_bridge_bench_e',
    x: 4.2,
    z: 14.0,
    rotY: -Math.PI / 2,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xd4aa4f,
    label: 'Fountain View Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_north_bench_w',
    x: -16.0,
    z: -31.8,
    rotY: 0,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xd4aa4f,
    label: 'Boulevard Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'dubai_north_bench_e',
    x: 16.0,
    z: -31.8,
    rotY: 0,
    kind: 'bench',
    color: 0x8c613d,
    frameColor: 0xd4aa4f,
    label: 'Boulevard Bench',
  });

  // Sculpted Modern Gold-Trimmed Marble Planters for Cover
  for (const [px, pz] of [
    [-16.0, -3.5],
    [16.0, -3.5],
    [-6.0, 23.0],
    [6.0, 23.0],
  ] as Array<[number, number]>) {
    addSolidBox(ctx, px, 0.72, pz, 2.3, 1.44, 2.3, marblePromenadeMat, { blocksSight: true });
    const trim = markLodDetail(new THREE.Mesh(getBoxGeo(2.42, 0.14, 2.42), burjGoldTrimMat), 48);
    trim.position.set(px, 1.4, pz);
    ctx.group.add(trim);
  }

  for (const [lx, lz] of [
    [-4.8, 5.5],
    [4.8, 5.5],
    [-4.8, 22.0],
    [4.8, 22.0],
    [-20.0, -24.5],
    [20.0, -24.5],
    [-36.0, 0.0],
    [36.0, 0.0],
  ] as Array<[number, number]>) {
    addModernLamp(ctx, lx, lz, 5.0, false);
  }

  // Tall Arabian Date Palms lining Downtown Dubai Boulevard
  for (const [tx, tz, sc] of [
    [-35, 25, 1.18],
    [35, 25, 1.18],
    [-36, -3, 1.14],
    [36, -3, 1.14],
    [-35, -26, 1.15],
    [35, -26, 1.15],
    [-32, 35, 1.12],
    [32, 35, 1.12],
    [-10, -31, 1.1],
    [10, -31, 1.1],
  ] as Array<[number, number, number]>) {
    addModernTree(ctx, tx, tz, { scale: sc, tropical: true });
  }

  // Sleek Downtown Dubai Boulevard Perimeter Parapet Walls
  addSolidBox(ctx, -43.5, 0.9, 3, 0.8, 1.8, 78, podiumMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 43.5, 0.9, 3, 0.8, 1.8, 78, podiumMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 0, 0.9, -35.8, 88, 1.8, 0.8, podiumMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 0, 0.9, 41.5, 88, 1.8, 0.8, podiumMarbleMat, { blocksSight: false });

  ctx.landmarks.push(
    { x: burjX, z: burjZ, radius: 9.0, kind: 'courtyard' },
    { x: 0, z: 29, radius: 2.6, kind: 'well' },
    { x: -19, z: 28, radius: 6.5, kind: 'garden' },
    { x: 19, z: 28, radius: 6.5, kind: 'garden' },
  );

  ctx.hidingSpots.push(
    { x: -12.0, z: -14.0, label: 'Burj West Podium Flank', kind: 'wall' },
    { x: 12.0, z: -14.0, label: 'Burj East Podium Flank', kind: 'wall' },
    { x: -16.0, z: -0.8, label: 'West Boulevard Planter', kind: 'tree' },
    { x: 16.0, z: -0.8, label: 'East Boulevard Planter', kind: 'tree' },
    { x: -10.0, z: -26.0, label: 'Burj North Promenade', kind: 'gully' },
    { x: 10.0, z: -26.0, label: 'Burj North-East Walk', kind: 'gully' },
    { x: -6.0, z: 25.5, label: 'West Fountain Overlook', kind: 'wall' },
    { x: 6.0, z: 25.5, label: 'East Fountain Overlook', kind: 'wall' },
  );

  ctx.patrolPoints.push(
    new THREE.Vector3(0, 0, 14),
    new THREE.Vector3(0, 0, 2),
    new THREE.Vector3(-12, 0, 2),
    new THREE.Vector3(12, 0, 2),
    new THREE.Vector3(-21, 0, 12),
    new THREE.Vector3(21, 0, 12),
    new THREE.Vector3(-27, 0, -4),
    new THREE.Vector3(27, 0, -4),
    new THREE.Vector3(-14, 0, -28),
    new THREE.Vector3(14, 0, -28),
    new THREE.Vector3(-10, 0, 36),
    new THREE.Vector3(10, 0, 36),
  );

  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: primaryLagoonWater,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 0, 20],
      previewCamPos: [16, 12, 30],
      previewLookAt: [0, 16, -15],
      seeker: [0, 14.0, Math.PI],
      hiders: [
        [-12.0, 2.0, 0.5],
        [12.0, 2.0, -0.5],
        [-14.0, -28.0, 2.2],
        [14.0, -28.0, -2.2],
        [-21.0, 12.0, 1.57],
        [21.0, 12.0, -1.57],
        [-10.0, 36.0, 0.4],
        [10.0, 36.0, -0.4],
        [-27.0, -4.0, 0.0],
        [27.0, -4.0, 0.0],
      ],
    },
  };
}
