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
  createCopacabanaWaveMaterial,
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
// LEVEL 22: VALUEMART HYPERMARKET (D-MART-INSPIRED INDIAN SUPERMARKET)
// ============================================================================
export function buildHypermarketMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#e9ece8');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const tileMat = createMarbleTileMaterial('#eef1ed', '#d4dcd2', 24);
  const wallMat = createArchitecturalStoneMaterial('#f2f5f1', '#dae0d8', 10);
  const brandGreenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.38, metalness: 0.12, envMapIntensity: 1.0 });
  const brandYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.1 });
  const rackMetalMat = createArchitecturalMetalMaterial('#c9cfd7', 0.68, 0.34);
  const checkoutMat = createArchitecturalMetalMaterial('#1e293b', 0.55, 0.38);

  addGroundPlane(ctx, 120, tileMat);

  // Store perimeter walls (74m x 68m bright hypermarket hall)
  addSolidBox(ctx, 0, 4.2, -34, 76, 8.4, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, 0, 4.2, 34, 76, 8.4, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, -37.5, 4.2, 0, 1.0, 8.4, 68, wallMat, { blocksSight: true });
  addSolidBox(ctx, 37.5, 4.2, 0, 1.0, 8.4, 68, wallMat, { blocksSight: true });

  // High-bay steel retail ceiling trusses & bright linear LED bays (LOD detail)
  const ceilingTrusses = markLodDetail(new THREE.Group(), 86);
  const retailLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef7ff,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  for (let tz = -24; tz <= 24; tz += 12) {
    const beam = new THREE.Mesh(getBoxGeo(74, 0.42, 0.38), rackMetalMat);
    beam.position.set(0, 8.35, tz);
    const ledStrip = new THREE.Mesh(getBoxGeo(62, 0.08, 0.24), retailLedMat);
    ledStrip.position.set(0, 8.08, tz);
    ceilingTrusses.add(beam, ledStrip);
  }
  ctx.group.add(ceilingTrusses);

  // Original Fictional Store Branding Header ("VALUEMART HYPERMARKET")
  const brandTex = makeSignTexture('VALUEMART SUPERSTORE', 'DAILY SAVINGS • GROCERIES • HOME NEEDS', '#14532d', '#ffffff', '#facc15');
  const brandBanner = new THREE.Mesh(
    getBoxGeo(16, 2.2, 0.25),
    new THREE.MeshStandardMaterial({ map: brandTex, roughness: 0.38 }),
  );
  brandBanner.position.set(0, 6.2, -33.2);
  ctx.group.add(brandBanner);

  // Main wide shopping boulevards on minimap
  addRoadSegment(ctx, 0, 0, 9.5, 62, 0, tileMat);
  addRoadSegment(ctx, 0, 15, 68, 9.0, 0, tileMat);
  addRoadSegment(ctx, 0, -18, 68, 8.5, 0, tileMat);

  // ---- GROCERY AISLE RACKS WITH PACKAGED PRODUCTS (InstancedMesh for Android Speed!) ----
  const aisleNames = [
    'AISLE 1 • GRAINS & DAL',
    'AISLE 2 • SNACKS & TEA',
    'AISLE 3 • FRESH PRODUCE',
    'AISLE 4 • SPICES & OIL',
    'AISLE 5 • HOUSEHOLD',
    'AISLE 6 • KITCHENWARE',
  ];
  const aisleXPositions = [-24, -15, -6, 6, 15, 24];
  const productMatrices: Array<{ pos: THREE.Vector3; color: THREE.Color; scale: THREE.Vector3 }> = [];
  const pkgPalette = [
    new THREE.Color(0xef4444),
    new THREE.Color(0xf59e0b),
    new THREE.Color(0x10b981),
    new THREE.Color(0x3b82f6),
    new THREE.Color(0x8b5cf6),
    new THREE.Color(0xf97316),
  ];

  aisleXPositions.forEach((ax, idx) => {
    // Two segmented rack sections per aisle (north -12..-2 and south 2..11) leaving a clean central cross-aisle at z = 0!
    for (const [rz, len] of [[-7.5, 9.0], [6.5, 8.0]]) {
      // Solid shelving spine
      addSolidBox(ctx, ax, 1.35, rz, 1.85, 2.7, len, rackMetalMat, { blocksSight: true });
      // Brand green top valance cap
      const cap = new THREE.Mesh(getBoxGeo(2.05, 0.24, len + 0.1), brandGreenMat);
      cap.position.set(ax, 2.82, rz);
      ctx.group.add(cap);

      // Populate colorful packaged boxes on 3 shelf tiers (both sides of rack)
      for (let tier = 0; tier < 3; tier++) {
        const py = 0.65 + tier * 0.72;
        for (let zOff = -len * 0.42; zOff <= len * 0.42; zOff += 1.05) {
          const colIdx = (idx * 5 + tier * 3 + Math.round(zOff + 10)) % pkgPalette.length;
          for (const side of [-1, 1]) {
            productMatrices.push({
              pos: new THREE.Vector3(ax + side * 0.88, py, rz + zOff),
              color: pkgPalette[(colIdx + (side > 0 ? 1 : 0)) % pkgPalette.length],
              scale: new THREE.Vector3(0.28, 0.44, 0.68),
            });
          }
        }
      }
    }

    // Hanging overhead aisle signage
    const aTex = makeSignTexture(aisleNames[idx], 'GREAT VALUE', '#166534', '#ffffff', '#facc15');
    const aSign = new THREE.Mesh(
      getBoxGeo(3.6, 0.9, 0.14),
      new THREE.MeshStandardMaterial({ map: aTex, roughness: 0.4 }),
    );
    aSign.position.set(ax, 4.35, -7.5);
    ctx.group.add(aSign);

    ctx.hidingSpots.push({ x: ax + 2.3, z: -7.5, label: aisleNames[idx], kind: 'wall' });
    ctx.hidingSpots.push({ x: ax - 2.3, z: 6.5, label: `${aisleNames[idx]} South`, kind: 'wall' });
  });

  // Single InstancedMesh for ALL ~600 packaged shelf goods (1 draw call on Android!)
  const prodGeo = new THREE.BoxGeometry(1, 1, 1);
  const prodMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const prodInst = new THREE.InstancedMesh(prodGeo, prodMat, productMatrices.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < productMatrices.length; i++) {
    const pm = productMatrices[i];
    dummy.position.copy(pm.pos);
    dummy.scale.copy(pm.scale);
    dummy.updateMatrix();
    prodInst.setMatrixAt(i, dummy.matrix);
    prodInst.setColorAt(i, pm.color);
  }
  prodInst.instanceMatrix.needsUpdate = true;
  if (prodInst.instanceColor) prodInst.instanceColor.needsUpdate = true;
  ctx.group.add(prodInst);

  // ---- CHECKOUT COUNTER LANES WITH CONVEYOR BELTS & POS MONITORS (South Entrance Zone, z = 22.5) ----
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.65 });
  const posScreenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  for (let ci = 0; ci < 6; ci++) {
    const cx = -20 + ci * 8;
    addSolidBox(ctx, cx, 0.56, 22.5, 1.5, 1.12, 4.6, checkoutMat, { blocksSight: true });
    // Conveyor belt & POS cashier terminal
    const belt = new THREE.Mesh(getBoxGeo(0.75, 0.04, 3.2), beltMat);
    belt.position.set(cx, 1.14, 22.8);
    const pos = new THREE.Mesh(getBoxGeo(0.42, 0.34, 0.08), posScreenMat);
    pos.position.set(cx + 0.3, 1.38, 21.1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), rackMetalMat);
    pole.position.set(cx, 1.9, 20.6);
    const numBox = new THREE.Mesh(getBoxGeo(0.55, 0.45, 0.2), brandYellowMat);
    numBox.position.set(cx, 3.1, 20.6);
    ctx.group.add(belt, pos, pole, numBox);
    ctx.hidingSpots.push({ x: cx + 1.6, z: 22.5, label: `Checkout Counter ${ci + 1}`, kind: 'wall' });
  }

  // Parked Shopping Cart Bays near Entrance (z = 29.5)
  const cartMat = createArchitecturalMetalMaterial('#aeb6c2', 0.82, 0.25);
  for (const cx of [-26, -18, 18, 26]) {
    addSolidBox(ctx, cx, 0.52, 29.5, 2.2, 1.04, 1.2, cartMat, { blocksSight: false });
    const handle = new THREE.Mesh(getBoxGeo(2.2, 0.1, 0.1), brandGreenMat);
    handle.position.set(cx, 1.08, 29.0);
    ctx.group.add(handle);
  }

  // ---- ENTERABLE BACK STORAGE WAREHOUSE & STAFF ROOM (North Wall, z = -27.5) ----
  const backFloorMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.78 });
  buildEnterableRoom(ctx, {
    id: 'vm-storage-warehouse',
    label: 'Stock Storage Warehouse',
    x: -18,
    z: -27.5,
    w: 16,
    d: 9.5,
    h: 4.4,
    doorSide: 'south',
    wallMat: new THREE.MeshStandardMaterial({ color: 0xdde3e8, roughness: 0.65 }),
    roofMat: rackMetalMat,
    floorMat: backFloorMat,
    minimapKind: 'shed',
  });
  buildEnterableRoom(ctx, {
    id: 'vm-staff-room',
    label: 'Hypermarket Staff Lounge',
    x: 18,
    z: -27.5,
    w: 14,
    d: 9.5,
    h: 4.4,
    doorSide: 'south',
    wallMat: new THREE.MeshStandardMaterial({ color: 0xe6ece4, roughness: 0.6 }),
    roofMat: rackMetalMat,
    floorMat: tileMat,
    minimapKind: 'house',
  });

  // Customer Waiting Benches & Staff Room Chair
  buildInteractiveSeat(ctx, extras, {
    id: 'vm_entrance_bench_w',
    x: -7,
    z: 30.2,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x166534,
    label: 'Customer Waiting Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'vm_entrance_bench_e',
    x: 7,
    z: 30.2,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x166534,
    label: 'Customer Waiting Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'vm_staff_sofa',
    x: 21.5,
    z: -29.5,
    rotY: 0,
    kind: 'sofa',
    color: 0x334155,
    label: 'Staff Break Sofa',
  });

  // Promotional Bulk Pallet Displays in cross-aisle
  for (const [px, pz] of [[-31, -6], [31, -6], [-31, 8], [31, 8]]) {
    addSolidBox(ctx, px, 0.68, pz, 2.6, 1.36, 2.6, brandYellowMat, { blocksSight: true });
    ctx.hidingSpots.push({ x: px + (px < 0 ? 2.1 : -2.1), z: pz, label: 'Behind Bulk Offer Pallet', kind: 'wall' });
  }

  for (const [px, pz] of [
    [0, 0], [0, -16], [0, 15], [-19.5, 0], [-10.5, 0], [10.5, 0], [19.5, 0],
    [-19.5, -16], [19.5, -16], [-19.5, 15], [19.5, 15], [0, 27],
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
      previewPos: [0, 1, 14],
      previewCamPos: [0, 8, 28],
      previewLookAt: [0, 2, -10],
      seeker: [0, 15.5, Math.PI],
      hiders: [
        [-19.5, -16.5, 0.3],
        [19.5, -16.5, -0.3],
        [-10.5, 0.0, 1.5],
        [10.5, 0.0, -1.5],
        [-19.5, 14.5, 2.2],
        [19.5, 14.5, -2.2],
        [0.0, -16.5, 0.0],
        [0.0, 0.0, Math.PI],
        [-29.5, 0.5, 1.2],
        [29.5, 0.5, -1.2],
      ],
    },
  };
}

// ============================================================================
// LEVEL 23: LUXURY MEGA SHOPPING MALL (DISTINCT OCTAGONAL GRAND ATRIUM)
// ============================================================================
export function buildLuxuryMegaMallMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(56, '#f2ede4');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const whiteMarbleMat = createMarbleTileMaterial('#f8f5ef', '#dfd6c5', 22);
  const darkMarbleMat = createMarbleTileMaterial('#2a2d34', '#564d3b', 14);
  const goldMat = createArchitecturalMetalMaterial('#d8ab4c', 0.88, 0.2);
  const creamWallMat = createArchitecturalStoneMaterial('#f7f3ea', '#e0d8c8', 10);
  const rooftopGrassMat = createNaturalLawnMaterial('#458646', '#326a34', 12);

  // Ground floor grand white-and-gold marble plaza
  addGroundPlane(ctx, 124, whiteMarbleMat);

  // Enclosing luxury architectural hall walls (80m x 76m)
  const hallH = 12.0;
  addSolidBox(ctx, 0, hallH * 0.5, -38, 82, hallH, 1.0, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, 0, hallH * 0.5, 38, 82, hallH, 1.0, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, -40.5, hallH * 0.5, 0, 1.0, hallH, 76, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, 40.5, hallH * 0.5, 0, 1.0, hallH, 76, creamWallMat, { blocksSight: true });

  // Champagne-gold ribbed skylight rotunda dome & glowing ring chandelier above central fountain
  const rotundaGroup = markLodDetail(new THREE.Group(), 88);
  const domeGlassMat = createModernGlassMaterial(0xd6efff, 0.22);
  const chandelierMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffd778,
    emissiveIntensity: 1.1,
    roughness: 0.18,
  });
  const skylightDome = new THREE.Mesh(
    new THREE.SphereGeometry(14.5, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    domeGlassMat,
  );
  skylightDome.position.set(0, 11.4, 0);
  const goldRingOuter = new THREE.Mesh(new THREE.TorusGeometry(14.4, 0.35, 8, 28), goldMat);
  goldRingOuter.rotation.x = Math.PI / 2;
  goldRingOuter.position.set(0, 12.1, 0);
  const chandelierRing = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.18, 8, 24), chandelierMat);
  chandelierRing.rotation.x = Math.PI / 2;
  chandelierRing.position.set(0, 9.8, 0);
  rotundaGroup.add(skylightDome, goldRingOuter, chandelierRing);

  for (let az = -26; az <= 26; az += 13) {
    const arch = new THREE.Mesh(getBoxGeo(78, 0.42, 0.48), goldMat);
    arch.position.set(0, 12.1, az);
    rotundaGroup.add(arch);
  }
  ctx.group.add(rotundaGroup);

  // ---- ANIMATED CENTERPIECE GRAND MARBLE FOUNTAIN ----
  buildDecorativeFountain(ctx, animator, 0, 0, 4.4, 0);
  ctx.minimapLayout.landmarks.push({ x: 0, z: 0, radius: 4.8, kind: 'pond' });

  // Dark marble inlaid walkways radiating from the grand fountain
  addRoadSegment(ctx, 0, 0, 10, 72, 0, darkMarbleMat);
  addRoadSegment(ctx, 0, 0, 76, 10, 0, darkMarbleMat);

  // ---- FLOOR 2: LUXURY FASHION & CINEMA MEZZANINE (y = 4.4m) ----
  // Distinct layout from L18: East & West Grand Galleries + South Cinema Deck + North Rooftop Sky-Garden Bridge!
  const F2 = 4.4;
  // West Grand Luxury Balcony
  buildElevatedFloorSlab(ctx, {
    x: -24,
    z: 0,
    w: 22,
    d: 58,
    floorY: F2,
    mat: whiteMarbleMat,
    supportPillars: true,
    pillarMat: goldMat,
  });
  // East Grand Luxury Balcony
  buildElevatedFloorSlab(ctx, {
    x: 24,
    z: 0,
    w: 22,
    d: 58,
    floorY: F2,
    mat: whiteMarbleMat,
    supportPillars: true,
    pillarMat: goldMat,
  });
  // North Rooftop Sky-Garden Terrace (elevated lush garden deck at y = 4.4m!)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -24,
    w: 30,
    d: 20,
    floorY: F2,
    mat: rooftopGrassMat,
    supportPillars: true,
    pillarMat: goldMat,
  });
  // South Grand Cinema Mezzanine Bridge (y = 4.4m)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: 24,
    w: 30,
    d: 18,
    floorY: F2,
    mat: darkMarbleMat,
    supportPillars: true,
    pillarMat: goldMat,
  });

  // Gold-framed Glass Railings around central atrium opening (leaving East & West escalators clear!)
  addGlassRailing(ctx, 0, -14.1, 25.4, 0.14, F2, 0xd4a84f);
  addGlassRailing(ctx, 0, 15.1, 25.4, 0.14, F2, 0xd4a84f);
  // West balcony inner edge (x = -13.1): open at z = -7..7 for East-West escalators!
  addGlassRailing(ctx, -13.1, -10.6, 0.14, 7.0, F2, 0xd4a84f);
  addGlassRailing(ctx, -13.1, 11.1, 0.14, 8.0, F2, 0xd4a84f);
  // East balcony inner edge (x = 13.1): open at z = -7..7 for East-West escalators!
  addGlassRailing(ctx, 13.1, -10.6, 0.14, 7.0, F2, 0xd4a84f);
  addGlassRailing(ctx, 13.1, 11.1, 0.14, 8.0, F2, 0xd4a84f);

  // ---- WORKING EAST-WEST LUXURY ESCALATORS (Distinct X-axis orientation from L18!) ----
  // West Wing UP Escalator: steps on at x = -4.5 (y=0) -> rises cleanly to x = -14.5 (y=4.4)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'lux_esc_w_up',
    startX: -4.5,
    startZ: -2.2,
    startY: 0,
    endY: F2,
    runLength: 10.0,
    width: 2.3,
    axis: '-x',
    direction: 'up',
    speed: 2.65,
    accentColor: 0xeab308,
    label: 'West Atrium Up Escalator',
  });
  // West Wing DOWN Escalator: steps on at x = -14.5 (y=4.4) -> rides smoothly down to x = -4.5 (y=0)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'lux_esc_w_down',
    startX: -4.5,
    startZ: 2.2,
    startY: 0,
    endY: F2,
    runLength: 10.0,
    width: 2.3,
    axis: '-x',
    direction: 'down',
    speed: 2.65,
    accentColor: 0xf59e0b,
    label: 'West Atrium Down Escalator',
  });
  // East Wing UP Escalator: x = 4.5 (y=0) -> rises to x = 14.5 (y=4.4)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'lux_esc_e_up',
    startX: 4.5,
    startZ: 2.2,
    startY: 0,
    endY: F2,
    runLength: 10.0,
    width: 2.3,
    axis: '+x',
    direction: 'up',
    speed: 2.65,
    accentColor: 0xeab308,
    label: 'East Atrium Up Escalator',
  });
  // East Wing DOWN Escalator: x = 14.5 (y=4.4) -> rides down to x = 4.5 (y=0)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'lux_esc_e_down',
    startX: 4.5,
    startZ: -2.2,
    startY: 0,
    endY: F2,
    runLength: 10.0,
    width: 2.3,
    axis: '+x',
    direction: 'down',
    speed: 2.65,
    accentColor: 0xf59e0b,
    label: 'East Atrium Down Escalator',
  });

  // ---- ENTERABLE LUXURY BOUTIQUES, FINE DINING & GRAND CINEMA ----
  buildEnterableRoom(ctx, {
    id: 'lux-couture',
    label: 'Aurelia Couture Boutique',
    x: -31,
    z: -16,
    w: 11,
    d: 10,
    h: 3.9,
    doorSide: 'east',
    wallMat: creamWallMat,
    roofMat: whiteMarbleMat,
    floorMat: darkMarbleMat,
    minimapKind: 'market',
  });
  buildEnterableRoom(ctx, {
    id: 'lux-jewels',
    label: 'Sovereign Fine Jewels',
    x: 31,
    z: -16,
    w: 11,
    d: 10,
    h: 3.9,
    doorSide: 'west',
    wallMat: creamWallMat,
    roofMat: whiteMarbleMat,
    floorMat: darkMarbleMat,
    minimapKind: 'market',
  });
  buildEnterableRoom(ctx, {
    id: 'lux-bistro',
    label: 'Veranda Fine Dining',
    x: -31,
    z: 16,
    w: 11,
    d: 10,
    h: 3.9,
    doorSide: 'east',
    wallMat: creamWallMat,
    roofMat: whiteMarbleMat,
    floorMat: whiteMarbleMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'lux-cinema',
    label: 'Grand Royale Cinema Lobby',
    x: 31,
    z: 16,
    w: 11,
    d: 10,
    h: 3.9,
    doorSide: 'west',
    wallMat: new THREE.MeshStandardMaterial({ color: 0x261c2c, roughness: 0.55 }),
    roofMat: darkMarbleMat,
    floorMat: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 }),
    minimapKind: 'house',
  });

  // Cinema Marquee Banner on South Mezzanine (y = F2)
  const cinTex = makeSignTexture('ROYALE LUXURY CINEMA', 'DOLBY LOUNGE • SCREEN 1–6', '#1e1024', '#fef3c7', '#eab308');
  const cinSign = new THREE.Mesh(
    getBoxGeo(12, 1.8, 0.24),
    new THREE.MeshStandardMaterial({ map: cinTex, roughness: 0.3 }),
  );
  cinSign.position.set(0, F2 + 3.8, 32.5);
  ctx.group.add(cinSign);

  // ---- ROOFTOP SKY-GARDEN DECOR, TREES, BENCHES & SWING (North Deck, y = F2) ----
  addModernTree(ctx, -10, -28, { scale: 0.9, floorY: F2, blossomColor: 0xec4899, withCollider: false });
  addModernTree(ctx, 10, -28, { scale: 0.9, floorY: F2, blossomColor: 0x3b8248, withCollider: false });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_rooftop_swing',
    x: 0,
    z: -28.5,
    floorY: F2,
    rotY: 0,
    kind: 'swing',
    color: 0xd4a84f,
    frameColor: 0x2a2d34,
    label: 'Sky-Garden Swing',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_rooftop_bench_w',
    x: -9.5,
    z: -20,
    floorY: F2,
    rotY: Math.PI / 4,
    kind: 'bench',
    color: 0x7c5334,
    label: 'Sky-Garden Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_rooftop_bench_e',
    x: 9.5,
    z: -20,
    floorY: F2,
    rotY: -Math.PI / 4,
    kind: 'bench',
    color: 0x7c5334,
    label: 'Sky-Garden Bench',
  });

  // Velvet Cinema Lounge Sofas (South Mezzanine) & Ground Atrium Sofas
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_cinema_sofa',
    x: 0,
    z: 27.5,
    floorY: F2,
    rotY: Math.PI,
    kind: 'sofa',
    color: 0x881337,
    frameColor: 0xd4a84f,
    label: 'Velvet Cinema Sofa',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_atrium_sofa_n',
    x: 0,
    z: -9.2,
    rotY: 0,
    kind: 'sofa',
    color: 0x1e3a5f,
    frameColor: 0xd4a84f,
    label: 'Grand Atrium Sofa',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_atrium_sofa_s',
    x: 0,
    z: 9.2,
    rotY: Math.PI,
    kind: 'sofa',
    color: 0x1e3a5f,
    frameColor: 0xd4a84f,
    label: 'Grand Atrium Sofa',
  });

  // Decorative Luxury Planters & Sculpture Plinths (Hiding spots)
  for (const [px, pz, label] of [
    [-16, -24, 'North-West Marble Planter'],
    [16, -24, 'North-East Marble Planter'],
    [-16, 24, 'South-West Display Pedestal'],
    [16, 24, 'South-East Display Pedestal'],
  ] as Array<[number, number, string]>) {
    addSolidBox(ctx, px, 0.72, pz, 3.8, 1.44, 2.2, darkMarbleMat, { blocksSight: true });
    ctx.hidingSpots.push({ x: px, z: pz + 1.8, label, kind: 'wall' });
  }
  ctx.hidingSpots.push(
    { x: -11, z: -27, label: 'Rooftop Sky-Garden Grove', kind: 'tree' },
    { x: 11, z: 27, label: 'Cinema Balcony Corner', kind: 'wall' },
  );

  for (const [px, pz] of [
    [0, -14], [0, 14], [-10, -10], [10, -10], [-10, 10], [10, 10],
    [-20, -24], [20, -24], [-20, 24], [20, 24], [-20, 0], [20, 0],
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
      previewPos: [0, 2, 12],
      previewCamPos: [16, 10, 26],
      previewLookAt: [0, 3, -6],
      seeker: [0, 14.5, Math.PI],
      hiders: [
        [-11.0, -12.0, 0.5],
        [11.0, -12.0, -0.5],
        [-11.0, 12.0, 2.5],
        [11.0, 12.0, -2.5],
        [-22.0, -16.0, 1.2],
        [22.0, -16.0, -1.2],
        [-22.0, 16.0, 2.0],
        [22.0, 16.0, -2.0],
        [0.0, -16.0, 0.0],
        [0.0, 22.0, Math.PI],
      ],
    },
  };
}

// ============================================================================
// LEVEL 24: STATUE OF LIBERTY – NEW YORK (LIBERTY ISLAND INSPIRED)
// ============================================================================
export function buildStatueOfLibertyMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(56, '#4d8752');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const lawnMat = createNaturalLawnMaterial('#48854c', '#356939', 22);
  const stoneMat = createArchitecturalStoneMaterial('#d6d0c4', '#b8b1a3', 16);
  const graniteFortMat = createArchitecturalStoneMaterial('#888075', '#6e675d', 8);
  const copperMat = createArchitecturalMetalMaterial('#5aa190', 0.52, 0.44, '#3d7063');
  const copperLightMat = createArchitecturalMetalMaterial('#72bca9', 0.56, 0.38, '#4e8576');
  const torchGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    metalness: 0.72,
    roughness: 0.2,
  });
  const harborWaterMat = createRealisticWaterMaterial(0x1f678e, 0.92, 18);

  // Shimmering New York Harbor surrounding Liberty Island with animated wave ripples
  const harbor = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), harborWaterMat);
  harbor.rotation.x = -Math.PI / 2;
  harbor.position.y = -0.25;
  ctx.group.add(harbor);

  // Distant Lower Manhattan Skyline Silhouette across New York Harbor (pure scenery)
  const skylineGroup = markLodDetail(new THREE.Group(), 145);
  const skylineMat = new THREE.MeshStandardMaterial({ color: 0x6f849a, roughness: 0.72, metalness: 0.25 });
  const skylineTowerSpecs: Array<[number, number, number, number]> = [
    [-46, -92, 7, 22], [-36, -94, 6, 30], [-25, -90, 8, 24], [-14, -95, 7, 36],
    [-2, -96, 8, 48], [10, -93, 7, 32], [22, -91, 8, 28], [34, -94, 6, 25], [45, -90, 7, 20],
  ];
  for (const [sx, sz, sw, sh] of skylineTowerSpecs) {
    const tower = new THREE.Mesh(getBoxGeo(sw, sh, sw * 0.85), skylineMat);
    tower.position.set(sx, sh * 0.5 - 0.3, sz);
    skylineGroup.add(tower);
  }
  ctx.group.add(skylineGroup);

  // Liberty Island ground & stone seawall rim
  const island = new THREE.Mesh(new THREE.CylinderGeometry(52, 53.5, 0.4, 36), lawnMat);
  island.position.y = -0.18;
  island.receiveShadow = true;
  ctx.group.add(island);

  // Waterfront Promenade Ring & Central Grand Mall Walkway
  const promenade = new THREE.Mesh(new THREE.RingGeometry(41, 51.5, 42), stoneMat);
  promenade.rotation.x = -Math.PI / 2;
  promenade.position.y = 0.04;
  promenade.receiveShadow = true;
  ctx.group.add(promenade);

  addRoadSegment(ctx, 0, 14, 11, 52, 0, stoneMat);
  addRoadSegment(ctx, 0, 4, 72, 7.5, 0, stoneMat);

  // ---- STAR-FORT PEDESTAL & RECOGNIZABLE STATUE OF LIBERTY (North-Center, z = -15) ----
  // Walkable Fort Wood Star Pedestal Terrace (y = 2.8m)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -15,
    w: 20,
    d: 18,
    floorY: 2.8,
    thickness: 2.8,
    mat: graniteFortMat,
  });
  // Wide Stone Stairs ascending to Pedestal Promenade (y: 0 -> 2.8)
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: 0.6,
    startY: 0,
    endY: 2.8,
    width: 6.4,
    runLength: 6.6,
    axis: '-z',
    steps: 10,
    stepMat: stoneMat,
    railMat: graniteFortMat,
  });
  // Pedestal terrace railings (open at south stairs)
  addGlassRailing(ctx, 0, -23.7, 19.4, 0.16, 2.8, 0x6b655e);
  addGlassRailing(ctx, -9.7, -15, 0.16, 17.4, 2.8, 0x6b655e);
  addGlassRailing(ctx, 9.7, -15, 0.16, 17.4, 2.8, 0x6b655e);

  // Upper Granite Pedestal Tower (offset slightly north of slab center)
  addSolidBox(ctx, 0, 6.8, -17.8, 7.4, 8.0, 7.4, stoneMat, {
    minY: 2.8,
    topY: 10.8,
    blocksSight: true,
  });
  // Classical granite columns on pedestal facade
  for (const cx of [-2.8, -0.95, 0.95, 2.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.2, 8), graniteFortMat);
    col.position.set(cx, 7.8, -14.0);
    ctx.group.add(col);
  }

  // ---- RECOGNIZABLE OXIDIZED-COPPER STATUE OF LIBERTY ----
  const lady = new THREE.Group();
  lady.position.set(0, 10.8, -17.8);
  ctx.group.add(lady);

  // Flowing Robed Gown & Draped Torso
  const gownLower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.2, 9.4, 14), copperMat);
  gownLower.position.y = 4.7;
  gownLower.castShadow = true;
  const gownUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 6.4, 14), copperLightMat);
  gownUpper.position.y = 12.2;
  gownUpper.castShadow = true;
  const sash = new THREE.Mesh(getBoxGeo(4.8, 1.3, 3.2), copperMat);
  sash.position.set(0, 12.6, 0.4);
  sash.rotation.z = -0.35;
  lady.add(gownLower, gownUpper, sash);

  // Raised Right Arm Holding Golden Flame Torch
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 7.8, 10), copperLightMat);
  rightArm.position.set(-2.4, 18.2, 0.4);
  rightArm.rotation.z = 0.16;
  rightArm.castShadow = true;
  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 2.4, 8), copperMat);
  torchHandle.position.set(-3.1, 22.8, 0.45);
  const torchBalcony = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.62, 0.45, 10), copperLightMat);
  torchBalcony.position.set(-3.1, 23.8, 0.45);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.85, 10), torchGoldMat);
  flame.position.set(-3.1, 24.9, 0.45);
  lady.add(rightArm, torchHandle, torchBalcony, flame);

  // Left Arm Cradling the Stone Tablet
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 5.2, 10), copperMat);
  leftArm.position.set(2.35, 12.6, 0.6);
  leftArm.rotation.z = -0.22;
  const tablet = new THREE.Mesh(getBoxGeo(1.75, 2.55, 0.42), copperLightMat);
  tablet.position.set(2.45, 12.2, 1.55);
  tablet.rotation.y = -0.25;
  lady.add(leftArm, tablet);

  // Head & Iconic 7-Ray Diadem Crown
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 12), copperLightMat);
  head.scale.set(0.92, 1.12, 0.96);
  head.position.set(0, 16.9, 0.15);
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.2, 8, 16), copperMat);
  crownBand.rotation.x = Math.PI / 2 - 0.15;
  crownBand.position.set(0, 17.65, 0.2);
  lady.add(head, crownBand);
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.44 + (i / 6) * Math.PI * 0.88;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.85, 6), copperLightMat);
    ray.position.set(Math.sin(ang) * 1.95, 17.85 + Math.cos(ang) * 1.45, 0.35);
    ray.rotation.z = -ang;
    lady.add(ray);
  }

  animator.add((elapsed, dt) => {
    torchGoldMat.emissiveIntensity = 0.92 + Math.sin(elapsed * 4.5) * 0.25;
    if (harborWaterMat.map) harborWaterMat.map.offset.x = (harborWaterMat.map.offset.x + dt * 0.02) % 1;
    if (harborWaterMat.bumpMap) {
      harborWaterMat.bumpMap.offset.x = (harborWaterMat.bumpMap.offset.x + dt * 0.03) % 1;
      harborWaterMat.bumpMap.offset.y = (harborWaterMat.bumpMap.offset.y + dt * 0.015) % 1;
    }
  });

  // ---- FERRY TERMINAL SCENERY PIER (South Waterfront, z = 44..55) ----
  const woodPierMat = createArchitecturalWoodMaterial('#7a5b3e', '#563c25', 4);
  const pier = new THREE.Mesh(getBoxGeo(14, 0.5, 12), woodPierMat);
  pier.position.set(0, 0.25, 48);
  ctx.group.add(pier);
  // Multi-deck Scenery Harbor Ferry docked at pier
  const ferryGroup = new THREE.Group();
  ferryGroup.position.set(0, 0, 56);
  const ferryHull = new THREE.Mesh(getBoxGeo(14.6, 2.2, 5.2), new THREE.MeshStandardMaterial({ color: 0x163252, roughness: 0.42, metalness: 0.25 }));
  ferryHull.position.y = 0.8;
  const ferryCabin = new THREE.Mesh(getBoxGeo(11.2, 2.3, 4.3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 }));
  ferryCabin.position.y = 2.8;
  const ferryWindows = new THREE.Mesh(getBoxGeo(11.35, 0.85, 4.42), createModernGlassMaterial(0x1f3a56, 0.82));
  ferryWindows.position.y = 3.0;
  const ferryBridge = new THREE.Mesh(getBoxGeo(4.8, 1.35, 3.2), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 }));
  ferryBridge.position.set(2.2, 4.5, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.7, 10), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }));
  funnel.position.set(-2.4, 4.6, 0);
  ferryGroup.add(ferryHull, ferryCabin, ferryWindows, ferryBridge, funnel);
  ctx.group.add(ferryGroup);
  const ferryTex = makeSignTexture('LIBERTY HARBOR FERRY', 'VISITOR PLAZA & MUSEUM PIER', '#102a43', '#ffffff', '#72bca9');
  const ferrySign = new THREE.Mesh(
    getBoxGeo(8.2, 1.4, 0.2),
    new THREE.MeshStandardMaterial({ map: ferryTex, roughness: 0.4 }),
  );
  ferrySign.position.set(0, 3.6, 39.5);
  ctx.group.add(ferrySign);

  // ---- ENTERABLE VISITOR MUSEUM & HARBOR PAVILION ----
  buildEnterableRoom(ctx, {
    id: 'lib-museum',
    label: 'Liberty Island Museum',
    x: -24,
    z: 16,
    w: 12,
    d: 9.5,
    h: 4.2,
    doorSide: 'east',
    wallMat: stoneMat,
    roofMat: copperMat,
    floorMat: stoneMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'lib-cafe',
    label: 'Harbor View Visitor Pavilion',
    x: 24,
    z: 16,
    w: 12,
    d: 9.5,
    h: 4.2,
    doorSide: 'west',
    wallMat: stoneMat,
    roofMat: copperMat,
    floorMat: stoneMat,
    minimapKind: 'stall',
  });

  // Waterfront Benches & Manicured Island Gardens (hiding spots!)
  for (const [bx, bz, rot, idx] of [
    [-16, 36, 0.35, 1],
    [16, 36, -0.35, 2],
    [-36, 4, Math.PI / 2, 3],
    [36, 4, -Math.PI / 2, 4],
    [-7, -10.5, 0, 5],
    [7, -10.5, 0, 6],
  ] as Array<[number, number, number, number]>) {
    buildInteractiveSeat(ctx, extras, {
      id: `lib_bench_${idx}`,
      x: bx,
      z: bz,
      floorY: idx >= 5 ? 2.8 : 0,
      rotY: rot,
      kind: 'bench',
      color: 0x3b5946,
      label: idx >= 5 ? 'Pedestal Overlook Bench' : 'Harbor Promenade Bench',
    });
  }

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f6838, roughness: 0.88 });
  for (const [hx, hz, label] of [
    [-14, 10, 'West Island Hedge'],
    [14, 10, 'East Island Hedge'],
    [-22, -8, 'North-West Garden Hedge'],
    [22, -8, 'North-East Garden Hedge'],
  ] as Array<[number, number, string]>) {
    addSolidBox(ctx, hx, 0.72, hz, 5.2, 1.44, 1.0, hedgeMat, { blocksSight: true });
    ctx.hidingSpots.push({ x: hx, z: hz - 1.4, label, kind: 'wall' });
  }

  for (const [tx, tz] of [
    [-32, -16], [32, -16], [-36, 18], [36, 18], [-22, 32], [22, 32], [-14, -26], [14, -26],
  ]) {
    addModernTree(ctx, tx, tz, { scale: 1.05 });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.5 : -1.5), z: tz, label: 'Island Park Tree', kind: 'tree' });
  }
  for (const [lx, lz] of [[-7, 14], [7, 14], [-7, 30], [7, 30]]) {
    addModernLamp(ctx, lx, lz, 4.5, true);
  }

  for (const [px, pz] of [
    [0, 14], [0, 30], [-14, 4], [14, 4], [-24, 4], [24, 4],
    [-16, 26], [16, 26], [-26, -18], [26, -18],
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
    pondWater: harbor,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 2, 14],
      previewCamPos: [14, 9, 32],
      previewLookAt: [0, 14, -17],
      seeker: [0, 16.0, Math.PI],
      hiders: [
        [-12.0, 4.0, 0.6],
        [12.0, 4.0, -0.6],
        [-22.0, 4.0, 1.0],
        [22.0, 4.0, -1.0],
        [-14.0, 25.0, 2.2],
        [14.0, 25.0, -2.2],
        [0.0, 30.0, Math.PI],
        [-28.0, -4.0, 0.8],
        [28.0, -4.0, -0.8],
        [-11.0, 18.0, 1.5],
      ],
    },
  };
}

// ============================================================================
// LEVEL 25: RIO DE JANEIRO – BRAZIL (COASTAL CITY & CHRIST THE REDEEMER)
// ============================================================================
export function buildRioDeJaneiroMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(58, '#e8cfa0');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const sandMat = createArchitecturalStoneMaterial('#ebd2a0', '#dcc089', 20);
  const mosaicPromenadeMat = createCopacabanaWaveMaterial(12);
  const mountainMat = createNaturalLawnMaterial('#366b38', '#265028', 10);
  const granitePeakMat = createArchitecturalStoneMaterial('#72777c', '#5a5f64', 8);
  const soapstoneMat = createArchitecturalStoneMaterial('#e8e7e1', '#d0cfc8', 6);
  const oceanMat = createRealisticWaterMaterial(0x0ca1c4, 0.9, 14);
  const streetMat = createArchitecturalStoneMaterial('#565c66', '#454b54', 12);

  // Sunlit Copacabana Golden Beach base
  addGroundPlane(ctx, 136, sandMat);

  // Shimmering Atlantic Ocean along South Waterfront (z = 36..68) + Shore Foam Strip
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(176, 40), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, 0.05, 53);
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xf2fbff,
    roughness: 0.42,
    transparent: true,
    opacity: 0.72,
  });
  const shoreFoam = new THREE.Mesh(new THREE.PlaneGeometry(164, 2.2), foamMat);
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, 0.075, 34.0);
  ctx.group.add(ocean, shoreFoam);
  ctx.minimapLayout.waterRects = [{ x: 0, z: 52, width: 140, length: 30, rotY: 0 }];

  // Iconic Copacabana Black-and-White Wave Mosaic Coastal Promenade (z = 16..27)
  addRoadSegment(ctx, 0, 21.5, 96, 10, 0, mosaicPromenadeMat);
  // Coastal Avenue & Hillside Streets
  addRoadSegment(ctx, 0, 8, 86, 8, 0, streetMat);
  addRoadSegment(ctx, 0, -4, 10, 44, 0, streetMat);

  // ---- CORCOVADO MOUNTAIN RIDGE & RECOGNIZABLE CHRIST THE REDEEMER (North, z = -34) ----
  const peak = new THREE.Mesh(new THREE.ConeGeometry(22, 18.5, 14), mountainMat);
  peak.position.set(0, 8.8, -36);
  const peakShoulderW = new THREE.Mesh(new THREE.ConeGeometry(16, 13.5, 10), mountainMat);
  peakShoulderW.position.set(-22, 6.2, -41);
  const peakShoulderE = new THREE.Mesh(new THREE.ConeGeometry(16, 14.2, 10), mountainMat);
  peakShoulderE.position.set(22, 6.6, -41);
  const rockCrown = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 10.8, 4.4, 14), granitePeakMat);
  rockCrown.position.set(0, 17.5, -36);
  ctx.group.add(peak, peakShoulderW, peakShoulderE, rockCrown);

  // Art Deco Stepped Chapel Pedestal & Sculpted Christ the Redeemer Statue
  const redeemer = new THREE.Group();
  redeemer.position.set(0, 19.6, -36);
  ctx.group.add(redeemer);

  const pedBase = new THREE.Mesh(getBoxGeo(6.4, 1.3, 6.4), granitePeakMat);
  pedBase.position.y = 0.65;
  const ped = new THREE.Mesh(getBoxGeo(5.0, 2.8, 5.0), soapstoneMat);
  ped.position.y = 2.6;
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 2.32, 10.8, 16), soapstoneMat);
  robe.position.y = 9.2;
  robe.castShadow = true;
  const mantle = new THREE.Mesh(getBoxGeo(4.0, 4.6, 2.4), soapstoneMat);
  mantle.position.set(0, 12.2, 0.25);
  mantle.rotation.z = 0.14;
  const arms = new THREE.Mesh(getBoxGeo(14.2, 1.48, 1.38), soapstoneMat);
  arms.position.set(0, 13.35, 0);
  arms.castShadow = true;
  const sleeves = new THREE.Mesh(getBoxGeo(11.4, 1.65, 1.15), soapstoneMat);
  sleeves.position.set(0, 12.6, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 12), soapstoneMat);
  head.scale.set(0.92, 1.12, 0.96);
  head.position.set(0, 15.65, 0.22);
  head.rotation.x = 0.18;
  redeemer.add(pedBase, ped, robe, mantle, arms, sleeves, head);

  // ---- SCENIC HILLTOP VIEWPOINT DECK (Walkable Terrace at y = 3.2m overlooking Beach & Ocean) ----
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -16,
    w: 18,
    d: 10,
    floorY: 3.2,
    thickness: 3.2,
    mat: granitePeakMat,
  });
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -4.2,
    startY: 0,
    endY: 3.2,
    width: 5.4,
    runLength: 6.8,
    axis: '-z',
    steps: 10,
    stepMat: mosaicPromenadeMat,
    railMat: soapstoneMat,
  });
  addGlassRailing(ctx, -6.2, -11.2, 5.2, 0.16, 3.2);
  addGlassRailing(ctx, 6.2, -11.2, 5.2, 0.16, 3.2);
  addGlassRailing(ctx, -8.8, -16, 0.16, 9.6, 3.2);
  addGlassRailing(ctx, 8.8, -16, 0.16, 9.6, 3.2);
  buildInteractiveSeat(ctx, extras, {
    id: 'rio_viewpoint_bench_w',
    x: -5.5,
    z: -15.5,
    floorY: 3.2,
    rotY: 0,
    kind: 'bench',
    color: 0xd97706,
    label: 'Corcovado Viewpoint Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'rio_viewpoint_bench_e',
    x: 5.5,
    z: -15.5,
    floorY: 3.2,
    rotY: 0,
    kind: 'bench',
    color: 0x0284c7,
    label: 'Corcovado Viewpoint Bench',
  });

  // ---- COLORFUL HILLSIDE RIO HOUSES (Enterable Vibrant Coastal Architecture!) ----
  const houseColors = [0xf59e0b, 0x0ea5e9, 0xec4899, 0x10b981, 0xf97316, 0x8b5cf6];
  const rioRoofMat = new THREE.MeshStandardMaterial({ color: 0xb85232, roughness: 0.72 });
  const rioHouses: Array<{ id: string; label: string; x: number; z: number; door: 'south' | 'east' | 'west'; colorIdx: number }> = [
    { id: 'rio-house-nw', label: 'Santa Teresa Saffron Villa', x: -24, z: -14, door: 'south', colorIdx: 0 },
    { id: 'rio-house-ne', label: 'Copacabana Azure Casa', x: 24, z: -14, door: 'south', colorIdx: 1 },
    { id: 'rio-house-w', label: 'Ipanema Coral Café', x: -28, z: -1, door: 'east', colorIdx: 2 },
    { id: 'rio-house-e', label: 'Lapa Emerald Music House', x: 28, z: -1, door: 'west', colorIdx: 3 },
  ];
  for (const h of rioHouses) {
    buildEnterableRoom(ctx, {
      id: h.id,
      label: h.label,
      x: h.x,
      z: h.z,
      w: 10.5,
      d: 8.5,
      h: 4.0,
      doorSide: h.door,
      wallMat: new THREE.MeshStandardMaterial({ color: houseColors[h.colorIdx], roughness: 0.65 }),
      roofMat: rioRoofMat,
      floorMat: mosaicPromenadeMat,
      minimapKind: 'house',
    });
  }

  // Stacked colorful hillside backdrop houses up the northern slope (scenery)
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bx = side * (16 + (i % 4) * 6.5);
    const bz = -27 - Math.floor(i / 2) * 3.8;
    const bh = 3.8 + (i % 3) * 1.4;
    const box = new THREE.Mesh(
      getBoxGeo(5.6, bh, 4.8),
      new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.68 }),
    );
    box.position.set(bx, bh * 0.5 + 1.4, bz);
    box.castShadow = true;
    ctx.group.add(box);
  }

  // ---- SUGARLOAF-INSPIRED CABLE-CAR STATION SCENERY & ANIMATED CABLE CAR ----
  const stationMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5 });
  addSolidBox(ctx, 36, 3.2, -24, 7.5, 6.4, 7.5, stationMat, { blocksSight: true });
  const wireStart = new THREE.Vector3(36, 8.2, -24);
  const wireEnd = new THREE.Vector3(6, 20.5, -35);
  const wireLen = wireStart.distanceTo(wireEnd);
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, wireLen, 6),
    new THREE.MeshStandardMaterial({ color: 0x262626 }),
  );
  wire.position.copy(wireStart).add(wireEnd).multiplyScalar(0.5);
  wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wireEnd.clone().sub(wireStart).normalize());
  ctx.group.add(wire);

  const cableCar = new THREE.Group();
  const carCabin = new THREE.Mesh(
    getBoxGeo(2.6, 2.0, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
  );
  const carGlass = new THREE.Mesh(getBoxGeo(2.7, 0.9, 2.3), createModernGlassMaterial(0xa7ddf5, 0.5));
  carGlass.position.y = 0.25;
  cableCar.add(carCabin, carGlass);
  ctx.group.add(cableCar);
  animator.add((elapsed, dt) => {
    const t = 0.5 + 0.5 * Math.sin(elapsed * 0.35);
    cableCar.position.lerpVectors(wireStart, wireEnd, t);
    cableCar.position.y -= 1.6;
    ocean.position.y = 0.05 + Math.sin(elapsed * 1.9) * 0.03;
    shoreFoam.position.z = 34.0 + Math.sin(elapsed * 1.7) * 0.55;
    foamMat.opacity = 0.58 + Math.sin(elapsed * 1.7) * 0.18;
    if (oceanMat.map) oceanMat.map.offset.y = (oceanMat.map.offset.y - dt * 0.04) % 1;
    if (oceanMat.bumpMap) {
      oceanMat.bumpMap.offset.x = (oceanMat.bumpMap.offset.x + dt * 0.022) % 1;
      oceanMat.bumpMap.offset.y = (oceanMat.bumpMap.offset.y - dt * 0.038) % 1;
    }
  });

  // ---- BEACH UMBRELLAS, PROMENADE BENCHES, BEACH CHAIRS & COASTAL SWING ----
  const umbrellaColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xec4899];
  for (let i = 0; i < 6; i++) {
    const ux = -25 + i * 10;
    const uz = 31.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), soapstoneMat);
    pole.position.set(ux, 1.25, uz);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.65 }),
    );
    canopy.position.set(ux, 2.55, uz);
    canopy.castShadow = true;
    ctx.group.add(pole, canopy);
    ctx.circles.push({ x: ux, z: uz, radius: 0.24, blocksSight: false });
    ctx.hidingSpots.push({ x: ux, z: uz - 1.2, label: 'Under Beach Umbrella', kind: 'tree' });

    if (i % 2 === 0) {
      buildInteractiveSeat(ctx, extras, {
        id: `rio_beach_chair_${i}`,
        x: ux + 1.4,
        z: uz,
        rotY: 0,
        kind: 'chair',
        color: umbrellaColors[i % umbrellaColors.length],
        label: 'Beach Lounge Chair',
      });
    }
  }

  // Coastal Promenade Benches & Tropical Park Swing
  buildInteractiveSeat(ctx, extras, {
    id: 'rio_promenade_bench_w',
    x: -14,
    z: 19,
    rotY: 0,
    kind: 'bench',
    color: 0x7c5334,
    label: 'Copacabana Promenade Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'rio_promenade_bench_e',
    x: 14,
    z: 19,
    rotY: 0,
    kind: 'bench',
    color: 0x7c5334,
    label: 'Copacabana Promenade Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'rio_coastal_swing',
    x: -18,
    z: 13.5,
    rotY: 0,
    kind: 'swing',
    color: 0x10b981,
    frameColor: 0xd97706,
    label: 'Tropical Beach Swing',
  });

  // Tropical Palms & Coastal Kiosks
  for (const [tx, tz] of [
    [-34, 18], [-22, 24], [-8, 25], [8, 25], [22, 24], [34, 18],
    [-34, -8], [34, -8], [-15, -4], [15, -4],
  ]) {
    addModernTree(ctx, tx, tz, { scale: 1.05, tropical: true });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.4 : -1.4), z: tz, label: 'Tropical Palm Grove', kind: 'tree' });
  }
  // Beach Coconut Kiosks
  for (const [kx, kz, label] of [[-26, 22, 'West Coconut Kiosk'], [26, 22, 'East Acai Beach Kiosk']] as Array<[number, number, string]>) {
    addSolidBox(ctx, kx, 1.15, kz, 3.6, 2.3, 2.4, new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 }), { blocksSight: true });
    ctx.hidingSpots.push({ x: kx, z: kz - 2.0, label, kind: 'wall' });
  }
  for (const [lx, lz] of [[-10, 17], [10, 17], [-28, 17], [28, 17]]) {
    addModernLamp(ctx, lx, lz, 4.5, true);
  }

  for (const [px, pz] of [
    [0, 8], [0, 21], [-18, 8], [18, 8], [-18, 22], [18, 22],
    [-16, -6], [16, -6], [0, 30], [-24, 30], [24, 30],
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
    pondWater: ocean,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 2, 16],
      previewCamPos: [18, 11, 34],
      previewLookAt: [0, 12, -24],
      seeker: [0, 10.0, Math.PI],
      hiders: [
        [-14.0, 8.0, 0.5],
        [14.0, 8.0, -0.5],
        [-22.0, 19.0, 1.8],
        [22.0, 19.0, -1.8],
        [-12.0, -5.0, 0.8],
        [12.0, -5.0, -0.8],
        [0.0, 22.0, Math.PI],
        [-16.0, 28.0, 2.4],
        [16.0, 28.0, -2.4],
        [0.0, 0.0, 0.0],
      ],
    },
  };
}
