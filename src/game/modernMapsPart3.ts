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
  createArchitecturalWallMaterial,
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

  const tileMat = createMarbleTileMaterial('#f5f0e6', '#d8cebe', 24);
  const wallMat = createArchitecturalWallMaterial('#7fa38e', '#5e806c', 10);
  const ceilingDeckMat = createArchitecturalWallMaterial('#e7eff5', '#ccd8e2', 12);
  const wallDadoMat = createArchitecturalStoneMaterial('#36414f', '#26303b', 12);
  const brandGreenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.38, metalness: 0.12, envMapIntensity: 1.0 });
  const brandYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.1 });
  const rackMetalMat = createArchitecturalMetalMaterial('#b8c2ce', 0.68, 0.34);
  const checkoutMat = createArchitecturalMetalMaterial('#1e293b', 0.55, 0.38);

  addGroundPlane(ctx, 120, tileMat);

  // Store perimeter walls (74m x 68m soaring 13.4m high-bay hypermarket hall)
  const storeH = 13.4;
  addSolidBox(ctx, 0, storeH * 0.5, -34, 76, storeH, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, 0, storeH * 0.5, 34, 76, storeH, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, -37.5, storeH * 0.5, 0, 1.0, storeH, 68, wallMat, { blocksSight: true });
  addSolidBox(ctx, 37.5, storeH * 0.5, 0, 1.0, storeH, 68, wallMat, { blocksSight: true });

  // High-bay steel retail ceiling trusses, brand-green wall fascia & bright linear LED bays (LOD detail)
  const ceilingTrusses = markLodDetail(new THREE.Group(), 90);
  const retailLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeef7ff,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  // Enclosed bright ribbed retail ceiling deck & overhead LED light pools
  const retailCeilingDeck = new THREE.Mesh(getBoxGeo(76, 0.36, 68), ceilingDeckMat);
  retailCeilingDeck.position.set(0, storeH + 0.44, 0);
  ceilingTrusses.add(retailCeilingDeck);
  for (let tz = -24; tz <= 24; tz += 12) {
    const beam = new THREE.Mesh(getBoxGeo(74, 0.52, 0.44), rackMetalMat);
    beam.position.set(0, storeH + 0.05, tz);
    const ledStrip = new THREE.Mesh(getBoxGeo(62, 0.1, 0.28), retailLedMat);
    ledStrip.position.set(0, storeH - 0.3, tz);
    ceilingTrusses.add(beam, ledStrip);
  }
  for (const lx of [-15, 15]) {
    const aisleLight = new THREE.PointLight(0xf6fbff, 1.9, 50, 1.3);
    aisleLight.position.set(lx, 11.5, 0);
    ctx.group.add(aisleLight);
  }
  for (const [bx, bz, bw, bd] of [
    [0, -33.42, 74, 0.16],
    [0, 33.42, 74, 0.16],
    [-36.92, 0, 0.16, 66.6],
    [36.92, 0, 0.16, 66.6],
  ] as Array<[number, number, number, number]>) {
    const dado = new THREE.Mesh(getBoxGeo(bw, 1.35, bd), wallDadoMat);
    dado.position.set(bx, 0.68, bz);
    const greenBand = new THREE.Mesh(getBoxGeo(bw, 2.0, bd), brandGreenMat);
    greenBand.position.set(bx, storeH - 1.2, bz);
    const yellowStripe = new THREE.Mesh(getBoxGeo(bw, 0.28, bd), brandYellowMat);
    yellowStripe.position.set(bx, storeH - 2.34, bz);
    ceilingTrusses.add(dado, greenBand, yellowStripe);
  }
  ctx.group.add(ceilingTrusses);

  // Original Fictional Store Branding Header ("VALUEMART HYPERMARKET")
  const brandTex = makeSignTexture('VALUEMART SUPERSTORE', 'DAILY SAVINGS • GROCERIES • HOME NEEDS', '#14532d', '#ffffff', '#facc15');
  const brandBanner = new THREE.Mesh(
    getBoxGeo(17, 2.4, 0.25),
    new THREE.MeshStandardMaterial({ map: brandTex, roughness: 0.38 }),
  );
  brandBanner.position.set(0, 8.8, -33.2);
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

  // ---- ENTERABLE BACK STORAGE WAREHOUSE & STAFF ROOM (CONTRASTING FLOORS, WALLS & ROOFS) ----
  const backConcreteFloorMat = createArchitecturalStoneMaterial('#606c78', '#47525e', 6);
  const staffOakFloorMat = createArchitecturalWoodMaterial('#8a613c', '#634326', 6);
  const warehouseRoofMat = createArchitecturalMetalMaterial('#38485c', 0.55, 0.36);
  const staffRoofMat = createArchitecturalMetalMaterial('#1f573d', 0.52, 0.38);
  buildEnterableRoom(ctx, {
    id: 'vm-storage-warehouse',
    label: 'Stock Storage Warehouse',
    x: -18,
    z: -27.5,
    w: 16,
    d: 9.5,
    h: 5.4,
    doorSide: 'south',
    wallMat: createArchitecturalWallMaterial('#9eb2c4', '#7a8fa3', 6),
    roofMat: warehouseRoofMat,
    floorMat: backConcreteFloorMat,
    minimapKind: 'shed',
  });
  buildEnterableRoom(ctx, {
    id: 'vm-staff-room',
    label: 'Hypermarket Staff Lounge',
    x: 18,
    z: -27.5,
    w: 14,
    d: 9.5,
    h: 5.4,
    doorSide: 'south',
    wallMat: createArchitecturalWallMaterial('#d9c29c', '#b59c74', 6),
    roofMat: staffRoofMat,
    floorMat: staffOakFloorMat,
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
  buildInteractiveSeat(ctx, extras, {
    id: 'vm_staff_spin_chair',
    x: 25.4,
    z: -29.8,
    rotY: -Math.PI / 2,
    kind: 'spin_chair',
    color: 0x15803d,
    label: 'Manager Spinning Chair',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'vm_helpdesk_spin_chair',
    x: 0,
    z: 29.8,
    rotY: Math.PI,
    kind: 'spin_chair',
    color: 0x0284c7,
    label: 'Help Desk Swivel Chair',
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

  const whiteMarbleMat = createMarbleTileMaterial('#faf6ef', '#dfd6c5', 22);
  const darkMarbleMat = createMarbleTileMaterial('#2a2d34', '#564d3b', 14);
  const goldMat = createArchitecturalMetalMaterial('#d8ab4c', 0.88, 0.2);
  const creamWallMat = createArchitecturalWallMaterial('#b39572', '#8f7352', 10);
  const rooftopGrassMat = createNaturalLawnMaterial('#458646', '#326a34', 12);

  // Ground floor grand white-and-gold marble plaza
  addGroundPlane(ctx, 124, whiteMarbleMat);

  // Enclosing soaring luxury architectural hall walls (80m x 76m, 16.8m cathedral atrium!)
  const hallH = 16.8;
  addSolidBox(ctx, 0, hallH * 0.5, -38, 82, hallH, 1.0, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, 0, hallH * 0.5, 38, 82, hallH, 1.0, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, -40.5, hallH * 0.5, 0, 1.0, hallH, 76, creamWallMat, { blocksSight: true });
  addSolidBox(ctx, 40.5, hallH * 0.5, 0, 1.0, hallH, 76, creamWallMat, { blocksSight: true });

  // Champagne-gold ribbed skylight rotunda dome, grand chandelier & obsidian-marble wall dado
  const rotundaGroup = markLodDetail(new THREE.Group(), 92);
  const domeGlassMat = createModernGlassMaterial(0xd6efff, 0.22);
  const chandelierMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffd778,
    emissiveIntensity: 1.1,
    roughness: 0.18,
  });
  const skylightDome = new THREE.Mesh(
    new THREE.SphereGeometry(15.2, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    domeGlassMat,
  );
  skylightDome.position.set(0, 16.2, 0);
  const goldRingOuter = new THREE.Mesh(new THREE.TorusGeometry(15.0, 0.38, 8, 28), goldMat);
  goldRingOuter.rotation.x = Math.PI / 2;
  goldRingOuter.position.set(0, 16.9, 0);
  const chandelierRing = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.2, 8, 24), chandelierMat);
  chandelierRing.rotation.x = Math.PI / 2;
  chandelierRing.position.set(0, 13.2, 0);
  // Coffered champagne-ivory perimeter ceiling soffits framing the rotunda dome & north sky-garden
  const luxCeilingMat = createArchitecturalWallMaterial('#efe7da', '#d4c6b0', 10);
  const luxSoffitS = new THREE.Mesh(getBoxGeo(82, 0.46, 24), luxCeilingMat);
  luxSoffitS.position.set(0, 17.05, 26);
  const luxSoffitW = new THREE.Mesh(getBoxGeo(26, 0.46, 76), luxCeilingMat);
  luxSoffitW.position.set(-28, 17.05, 0);
  const luxSoffitE = new THREE.Mesh(getBoxGeo(26, 0.46, 76), luxCeilingMat);
  luxSoffitE.position.set(28, 17.05, 0);
  const luxGlassNorth = new THREE.Mesh(getBoxGeo(30, 0.16, 24), domeGlassMat);
  luxGlassNorth.position.set(0, 17.12, -26);
  rotundaGroup.add(skylightDome, goldRingOuter, chandelierRing, luxSoffitS, luxSoffitW, luxSoffitE, luxGlassNorth);

  for (let az = -26; az <= 26; az += 13) {
    const arch = new THREE.Mesh(getBoxGeo(78, 0.48, 0.52), goldMat);
    arch.position.set(0, 16.9, az);
    rotundaGroup.add(arch);
  }
  // Obsidian-marble lower dado & champagne-gold frieze molding around luxury hall walls
  for (const [bx, bz, bw, bd] of [
    [0, -37.42, 80, 0.16],
    [0, 37.42, 80, 0.16],
    [-39.92, 0, 0.16, 74.6],
    [39.92, 0, 0.16, 74.6],
  ] as Array<[number, number, number, number]>) {
    const dado = new THREE.Mesh(getBoxGeo(bw, 1.5, bd), darkMarbleMat);
    dado.position.set(bx, 0.75, bz);
    const goldBand = new THREE.Mesh(getBoxGeo(bw, 0.32, bd), goldMat);
    goldBand.position.set(bx, 5.0, bz);
    const topFrieze = new THREE.Mesh(getBoxGeo(bw, 2.2, bd), darkMarbleMat);
    topFrieze.position.set(bx, hallH - 1.1, bz);
    rotundaGroup.add(dado, goldBand, topFrieze);
  }
  ctx.group.add(rotundaGroup);

  // Warm golden grand chandelier & sky-garden PointLight pools
  const rotundaLight = new THREE.PointLight(0xffdc96, 2.2, 46, 1.3);
  rotundaLight.position.set(0, 12.2, 0);
  const skyGardenLight = new THREE.PointLight(0xffe7b8, 1.75, 36, 1.35);
  skyGardenLight.position.set(0, 10.5, -22);
  ctx.group.add(rotundaLight, skyGardenLight);

  // ---- ANIMATED CENTERPIECE GRAND MARBLE FOUNTAIN ----
  buildDecorativeFountain(ctx, animator, 0, 0, 4.4, 0);
  ctx.minimapLayout.landmarks.push({ x: 0, z: 0, radius: 4.8, kind: 'pond' });

  // Dark marble inlaid walkways radiating from the grand fountain
  addRoadSegment(ctx, 0, 0, 10, 72, 0, darkMarbleMat);
  addRoadSegment(ctx, 0, 0, 76, 10, 0, darkMarbleMat);

  // ---- FLOOR 2: LUXURY FASHION & CINEMA MEZZANINE (y = 4.8m for lofty boutique ceilings) ----
  // Distinct layout from L18: East & West Grand Galleries + South Cinema Deck + North Rooftop Sky-Garden Bridge!
  const F2 = 4.8;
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

  // ---- ENTERABLE LUXURY BOUTIQUES, FINE DINING & GRAND CINEMA (DISTINCT FLOORS, WALLS & ROOFS) ----
  const bistroWalnutFloorMat = createArchitecturalWoodMaterial('#784d2c', '#54331b', 6);
  const coutureRoofMat = createArchitecturalMetalMaterial('#223247', 0.56, 0.34);
  const jewelsRoofMat = createArchitecturalMetalMaterial('#6e4e2a', 0.64, 0.3);
  const bistroRoofMat = createArchitecturalMetalMaterial('#5c3728', 0.54, 0.36);
  buildEnterableRoom(ctx, {
    id: 'lux-couture',
    label: 'Aurelia Couture Boutique',
    x: -31,
    z: -16,
    w: 11,
    d: 10,
    h: 4.25,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#c7ad91', '#a3896e', 5),
    roofMat: coutureRoofMat,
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
    h: 4.25,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial('#365e53', '#24423a', 5),
    roofMat: jewelsRoofMat,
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
    h: 4.25,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#cfa072', '#a87c50', 5),
    roofMat: bistroRoofMat,
    floorMat: bistroWalnutFloorMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'lux-cinema',
    label: 'Grand Royale Cinema Lobby',
    x: 31,
    z: 16,
    w: 11,
    d: 10,
    h: 4.25,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial('#5c2c47', '#3f1c30', 5),
    roofMat: darkMarbleMat,
    floorMat: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 }),
    minimapKind: 'house',
  });

  // Cinema Marquee Banner on South Mezzanine (y = F2)
  const cinTex = makeSignTexture('ROYALE LUXURY CINEMA', 'DOLBY LOUNGE • SCREEN 1–6', '#1e1024', '#fef3c7', '#eab308');
  const cinSign = new THREE.Mesh(
    getBoxGeo(13, 2.0, 0.24),
    new THREE.MeshStandardMaterial({ map: cinTex, roughness: 0.3 }),
  );
  cinSign.position.set(0, F2 + 4.4, 32.5);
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
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_concierge_spin_chair',
    x: 6.2,
    z: 9.2,
    rotY: -Math.PI / 2,
    kind: 'spin_chair',
    color: 0x9f1239,
    frameColor: 0xd4a84f,
    label: 'Concierge Swivel Chair',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'lux_cinema_spin_chair',
    x: 5.5,
    z: 27.5,
    floorY: F2,
    rotY: Math.PI,
    kind: 'spin_chair',
    color: 0x881337,
    frameColor: 0xd4a84f,
    label: 'VIP Swivel Lounge Chair',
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
  const ctx = createMapContext(54, '#4d8752');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const lawnMat = createNaturalLawnMaterial('#48854c', '#356939', 22);
  const stoneMat = createArchitecturalStoneMaterial('#d6d0c4', '#b8b1a3', 16);
  const graniteFortMat = createArchitecturalStoneMaterial('#888075', '#6e675d', 8);
  const darkGraniteMat = createArchitecturalStoneMaterial('#5c574f', '#46423c', 6);
  const copperMat = createArchitecturalMetalMaterial('#5aa190', 0.52, 0.44, '#3d7063');
  const copperLightMat = createArchitecturalMetalMaterial('#72bca9', 0.56, 0.38, '#4e8576');
  const darkSteelMat = createArchitecturalMetalMaterial('#2a3644', 0.72, 0.34);
  const brassMat = createArchitecturalMetalMaterial('#cfa144', 0.82, 0.24);
  const warmWoodMat = createArchitecturalWoodMaterial('#855b38', '#5e3c22', 4);
  const displayGlassMat = createModernGlassMaterial(0xa7dcf2, 0.38);
  const torchGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.05,
    metalness: 0.72,
    roughness: 0.2,
  });
  const harborWaterMat = createRealisticWaterMaterial(0x1f678e, 0.92, 18);

  // Shimmering New York Harbor surrounding Liberty Island with animated wave ripples
  const harbor = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), harborWaterMat);
  harbor.rotation.x = -Math.PI / 2;
  harbor.position.y = -0.25;
  ctx.group.add(harbor);

  // Distant Lower Manhattan Skyline Silhouette across New York Harbor (pure scenery)
  const skylineGroup = markLodDetail(new THREE.Group(), 155);
  const skylineMat = new THREE.MeshStandardMaterial({ color: 0x6f849a, roughness: 0.72, metalness: 0.25 });
  const skylineLitMat = new THREE.MeshStandardMaterial({
    color: 0x8da6bd,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.14,
    roughness: 0.55,
    metalness: 0.35,
  });
  const skylineTowerSpecs: Array<[number, number, number, number, boolean]> = [
    [-48, -92, 7, 22, false],
    [-37, -94, 6, 30, true],
    [-26, -90, 8, 25, false],
    [-14, -95, 7, 37, true],
    [-2, -96, 8.5, 50, true],
    [10, -93, 7, 33, false],
    [22, -91, 8, 28, true],
    [34, -94, 6.5, 25, false],
    [46, -90, 7, 21, false],
  ];
  for (const [sx, sz, sw, sh, lit] of skylineTowerSpecs) {
    const tower = new THREE.Mesh(getBoxGeo(sw, sh, sw * 0.85), lit ? skylineLitMat : skylineMat);
    tower.position.set(sx, sh * 0.5 - 0.3, sz);
    skylineGroup.add(tower);
    if (sh >= 48) {
      // Iconic One World Trade-inspired tapered crown & spire
      const crown = new THREE.Mesh(getBoxGeo(sw * 0.62, 5.5, sw * 0.56), skylineLitMat);
      crown.position.set(sx, sh + 2.4, sz);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 11.5, 8), skylineMat);
      spire.position.set(sx, sh + 10.6, sz);
      skylineGroup.add(crown, spire);
    }
  }
  ctx.group.add(skylineGroup);

  // Scenery harbor sailboats gliding outside the seawall
  const sailBoats: Array<{ group: THREE.Group; baseX: number; baseZ: number; phase: number; amp: number }> = [];
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
  const boatSailMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.65, side: THREE.DoubleSide });
  for (const [bx, bz, phase, amp] of [
    [-64, -22, 0.2, 6],
    [66, -12, 1.9, 7],
    [58, 38, 3.6, 5],
  ] as Array<[number, number, number, number]>) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, -0.05, bz);
    const hull = new THREE.Mesh(getBoxGeo(1.8, 0.75, 4.4), boatHullMat);
    hull.position.y = 0.25;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.4, 6), darkSteelMat);
    mast.position.y = 2.5;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.6, 3), boatSailMat);
    sail.position.set(0, 2.5, 0.25);
    sail.scale.set(0.14, 1, 1);
    bGroup.add(hull, mast, sail);
    ctx.group.add(bGroup);
    sailBoats.push({ group: bGroup, baseX: bx, baseZ: bz, phase, amp });
  }

  // Liberty Island ground & granite seawall rim
  const island = new THREE.Mesh(new THREE.CylinderGeometry(51.5, 53.2, 0.5, 40), lawnMat);
  island.position.y = -0.23;
  island.receiveShadow = true;
  ctx.group.add(island);

  // Waterfront Promenade Ring & Central Grand Mall Walkway
  const promenade = new THREE.Mesh(new THREE.RingGeometry(41, 51.0, 42), stoneMat);
  promenade.rotation.x = -Math.PI / 2;
  promenade.position.y = 0.04;
  promenade.receiveShadow = true;
  ctx.group.add(promenade);

  // Solid Granite Seawall Parapet around Liberty Island Perimeter (4 overlapping colliders per segment = ZERO water gaps!)
  const seawallSegments = 28;
  const seawallRadius = 50.0;
  for (let i = 0; i < seawallSegments; i++) {
    const ang = (i / seawallSegments) * Math.PI * 2;
    const sx = Math.sin(ang) * seawallRadius;
    const sz = Math.cos(ang) * seawallRadius;
    // Leave south ferry pier gateway cleanly open (|x| < 7.8, z > 43)
    if (sz > 43 && Math.abs(sx) < 7.8) continue;
    const segLen = (2 * Math.PI * seawallRadius) / seawallSegments + 0.5;
    const wall = new THREE.Mesh(getBoxGeo(segLen, 0.98, 0.74), graniteFortMat);
    wall.position.set(sx, 0.49, sz);
    wall.rotation.y = ang;
    wall.castShadow = true;
    wall.receiveShadow = true;
    const cap = new THREE.Mesh(getBoxGeo(segLen + 0.1, 0.14, 0.88), stoneMat);
    cap.position.set(sx, 1.03, sz);
    cap.rotation.y = ang;
    ctx.group.add(wall, cap);

    // 4 densely overlapping circular colliders per curved seawall segment (center spacing <= 2.95m < 3.7m diameter)
    const tx = Math.cos(ang);
    const tz = -Math.sin(ang);
    for (const offset of [-segLen * 0.375, -segLen * 0.125, segLen * 0.125, segLen * 0.375]) {
      ctx.circles.push({
        x: sx + tx * offset,
        z: sz + tz * offset,
        radius: 1.85,
        blocksSight: false,
      });
    }
  }
  // Twin Solid Granite Pier-Abutment Pillars sealing where the seawall meets the wooden ferry pier
  for (const ax of [-7.35, 7.35]) {
    addSolidBox(ctx, ax, 0.7, 48.8, 1.5, 1.4, 1.5, darkGraniteMat, { blocksSight: false });
    const pierCap = new THREE.Mesh(getBoxGeo(1.75, 0.18, 1.75), stoneMat);
    pierCap.position.set(ax, 1.48, 48.8);
    ctx.group.add(pierCap);
  }

  addRoadSegment(ctx, 0, 16, 11, 54, 0, stoneMat);
  addRoadSegment(ctx, 0, 4, 72, 7.5, 0, stoneMat);

  // ---- STAR-FORT PEDESTAL (FORT WOOD) & RECOGNIZABLE STATUE OF LIBERTY (North-Center, z = -15) ----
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

  // Fort Wood Star-Fort Corner & Flank Bastions (authentic 11-point star-fort presence + solid cover!)
  for (const [bx, bz, bw, bd] of [
    [-10.4, -23.6, 3.6, 3.6],
    [10.4, -23.6, 3.6, 3.6],
    [-10.4, -6.4, 3.6, 3.6],
    [10.4, -6.4, 3.6, 3.6],
    [-10.8, -15.0, 2.2, 4.4],
    [10.8, -15.0, 2.2, 4.4],
    [0, -24.8, 5.2, 2.2],
  ] as Array<[number, number, number, number]>) {
    addSolidBox(ctx, bx, 1.55, bz, bw, 3.1, bd, darkGraniteMat, {
      minY: 0,
      topY: 3.1,
      blocksSight: true,
    });
    const cap = new THREE.Mesh(getBoxGeo(bw + 0.35, 0.22, bd + 0.35), stoneMat);
    cap.position.set(bx, 3.18, bz);
    ctx.group.add(cap);
    if (bw === bd) {
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.56, 8), copperMat);
      lantern.position.set(bx, 3.55, bz);
      ctx.group.add(lantern);
    }
  }

  // Wide Solid-Masonry Stone Stairs ascending to Pedestal Promenade (y: 0 -> 2.8, 12 steps = 0.233m riser)
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: 0.6,
    startY: 0,
    endY: 2.8,
    width: 6.4,
    runLength: 6.6,
    axis: '-z',
    steps: 12,
    stepMat: stoneMat,
    railMat: graniteFortMat,
  });
  // Twin Classical Granite Entrance Newel Piers flanking the bottom of the grand stairs
  for (const nx of [-3.65, 3.65]) {
    addSolidBox(ctx, nx, 0.62, 0.95, 0.9, 1.24, 0.9, darkGraniteMat, { blocksSight: false });
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), copperMat);
    finial.position.set(nx, 1.44, 0.95);
    ctx.group.add(finial);
  }
  // Complete Pedestal Terrace Railings on ALL sides (leaving only the south stair entry open!)
  addGlassRailing(ctx, 0, -23.7, 19.4, 0.16, 2.8, 0x6b655e);
  addGlassRailing(ctx, -9.7, -15, 0.16, 17.4, 2.8, 0x6b655e);
  addGlassRailing(ctx, 9.7, -15, 0.16, 17.4, 2.8, 0x6b655e);
  addGlassRailing(ctx, -6.5, -6.2, 6.4, 0.16, 2.8, 0x6b655e);
  addGlassRailing(ctx, 6.5, -6.2, 6.4, 0.16, 2.8, 0x6b655e);

  // Two Solid Bronze Harbor Viewing Binoculars on the Upper Fort Wood Terrace (y = 2.8m)
  for (const tx of [-7.6, 7.6]) {
    const tPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.28, 8), darkSteelMat);
    tPost.position.set(tx, 2.8 + 0.64, -7.8);
    const tHead = new THREE.Mesh(getBoxGeo(0.32, 0.22, 0.56), brassMat);
    tHead.position.set(tx, 2.8 + 1.34, -7.74);
    ctx.group.add(tPost, tHead);
    ctx.boxes.push({
      minX: tx - 0.26,
      maxX: tx + 0.26,
      minZ: -7.8 - 0.26,
      maxZ: -7.8 + 0.26,
      minY: 2.8,
      topY: 4.3,
      blocksSight: false,
    });
  }

  // Stepped Monumental Upper Granite Pedestal Tower (100% solid with 360° colonnade & cornice)
  addSolidBox(ctx, 0, 3.4, -17.8, 8.6, 1.2, 8.6, darkGraniteMat, {
    minY: 2.8,
    topY: 4.0,
    blocksSight: true,
  });
  addSolidBox(ctx, 0, 7.4, -17.8, 7.6, 6.8, 7.6, stoneMat, {
    minY: 4.0,
    topY: 10.8,
    blocksSight: true,
  });
  // Recessed Bronze Pedestal Portal Frame on South Facade
  const portalFrame = new THREE.Mesh(getBoxGeo(2.2, 3.0, 0.34), darkGraniteMat);
  portalFrame.position.set(0, 5.5, -13.92);
  const portalDoor = new THREE.Mesh(getBoxGeo(1.48, 2.45, 0.38), copperMat);
  portalDoor.position.set(0, 5.25, -13.92);
  // Upper Pedestal Moulded Cornice & Copper Trim Band
  const pedCornice = new THREE.Mesh(getBoxGeo(8.3, 0.62, 8.3), darkGraniteMat);
  pedCornice.position.set(0, 10.65, -17.8);
  pedCornice.castShadow = true;
  const pedTrim = new THREE.Mesh(getBoxGeo(8.5, 0.24, 8.5), copperMat);
  pedTrim.position.set(0, 11.02, -17.8);
  ctx.group.add(portalFrame, portalDoor, pedCornice, pedTrim);

  // Classical Engaged Granite Columns with Bases & Capitals on ALL FOUR Pedestal Facades (flush-mounted, non-floating!)
  const colGeo = new THREE.CylinderGeometry(0.27, 0.31, 4.4, 10);
  const colCapGeo = getBoxGeo(0.76, 0.28, 0.76);
  for (const fz of [-13.92, -21.68]) {
    for (const cx of [-2.7, -1.35, 1.35, 2.7]) {
      const col = new THREE.Mesh(colGeo, graniteFortMat);
      col.position.set(cx, 7.5, fz);
      col.castShadow = true;
      const base = new THREE.Mesh(colCapGeo, darkGraniteMat);
      base.position.set(cx, 5.2, fz);
      const capital = new THREE.Mesh(colCapGeo, darkGraniteMat);
      capital.position.set(cx, 9.8, fz);
      ctx.group.add(col, base, capital);
    }
  }
  for (const fx of [-3.88, 3.88]) {
    for (const cz of [-20.5, -18.7, -16.9, -15.1]) {
      const col = new THREE.Mesh(colGeo, graniteFortMat);
      col.position.set(fx, 7.5, cz);
      col.castShadow = true;
      const base = new THREE.Mesh(colCapGeo, darkGraniteMat);
      base.position.set(fx, 5.2, cz);
      const capital = new THREE.Mesh(colCapGeo, darkGraniteMat);
      capital.position.set(fx, 9.8, cz);
      ctx.group.add(col, base, capital);
    }
  }

  // ---- RECOGNIZABLE OXIDIZED-COPPER STATUE OF LIBERTY ----
  const lady = new THREE.Group();
  lady.position.set(0, 11.1, -17.8);
  ctx.group.add(lady);

  // Copper Statue Plinth Base
  const statuePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.85, 0.9, 16), copperMat);
  statuePlinth.position.y = 0.45;
  lady.add(statuePlinth);

  // Flowing Robed Gown, Sculpted Pleats & Draped Torso
  const gownLower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.35, 9.4, 16), copperMat);
  gownLower.position.y = 5.1;
  gownLower.castShadow = true;
  const gownUpper = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 6.4, 16), copperLightMat);
  gownUpper.position.y = 12.6;
  gownUpper.castShadow = true;
  const shoulders = new THREE.Mesh(getBoxGeo(4.9, 1.5, 2.7), copperLightMat);
  shoulders.position.set(0, 15.1, 0);
  const sash = new THREE.Mesh(getBoxGeo(4.9, 1.35, 3.25), copperMat);
  sash.position.set(0, 12.9, 0.35);
  sash.rotation.z = -0.36;
  // Vertical draped robe folds for crisp silhouette shading
  for (const fx of [-1.55, -0.55, 0.55, 1.55]) {
    const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 8.8, 8), copperLightMat);
    fold.position.set(fx, 5.0, 2.15 - Math.abs(fx) * 0.28);
    lady.add(fold);
  }
  lady.add(gownLower, gownUpper, shoulders, sash);

  // Raised Right Arm Holding Golden Flame Torch
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 7.9, 10), copperLightMat);
  rightArm.position.set(-2.45, 18.6, 0.38);
  rightArm.rotation.z = 0.16;
  rightArm.castShadow = true;
  const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 2.45, 10), copperMat);
  torchHandle.position.set(-3.12, 23.2, 0.44);
  const torchBalcony = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.64, 0.48, 12), copperLightMat);
  torchBalcony.position.set(-3.12, 24.25, 0.44);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.95, 10), torchGoldMat);
  flame.position.set(-3.12, 25.4, 0.44);
  const flameHalo = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  flameHalo.position.set(-3.12, 25.3, 0.44);
  lady.add(rightArm, torchHandle, torchBalcony, flame, flameHalo);

  // Left Arm Cradling the Stone Tablet
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 5.2, 10), copperMat);
  leftArm.position.set(2.4, 13.0, 0.58);
  leftArm.rotation.z = -0.22;
  const tablet = new THREE.Mesh(getBoxGeo(1.85, 2.65, 0.45), copperLightMat);
  tablet.position.set(2.5, 12.6, 1.58);
  tablet.rotation.y = -0.24;
  lady.add(leftArm, tablet);

  // Neck, Dignified Head & Iconic 7-Ray Diadem Crown
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 1.2, 10), copperMat);
  neck.position.set(0, 16.05, 0.08);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.48, 16, 12), copperLightMat);
  head.scale.set(0.92, 1.14, 0.96);
  head.position.set(0, 17.35, 0.14);
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.22, 8, 18), copperMat);
  crownBand.rotation.x = Math.PI / 2 - 0.14;
  crownBand.position.set(0, 18.12, 0.2);
  lady.add(neck, head, crownBand);
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.44 + (i / 6) * Math.PI * 0.88;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.95, 6), copperLightMat);
    ray.position.set(Math.sin(ang) * 1.98, 18.32 + Math.cos(ang) * 1.48, 0.34);
    ray.rotation.z = -ang;
    lady.add(ray);
  }

  animator.add((elapsed, dt) => {
    torchGoldMat.emissiveIntensity = 0.92 + Math.sin(elapsed * 4.5) * 0.25;
    flameHalo.scale.setScalar(0.92 + Math.sin(elapsed * 4.5) * 0.12);
    if (harborWaterMat.map) harborWaterMat.map.offset.x = (harborWaterMat.map.offset.x + dt * 0.02) % 1;
    if (harborWaterMat.bumpMap) {
      harborWaterMat.bumpMap.offset.x = (harborWaterMat.bumpMap.offset.x + dt * 0.03) % 1;
      harborWaterMat.bumpMap.offset.y = (harborWaterMat.bumpMap.offset.y + dt * 0.015) % 1;
    }
    for (let i = 0; i < sailBoats.length; i++) {
      const b = sailBoats[i];
      b.group.position.z = b.baseZ + Math.sin(elapsed * 0.22 + b.phase) * b.amp;
      b.group.position.y = -0.05 + Math.sin(elapsed * 1.6 + b.phase) * 0.08;
      b.group.rotation.z = Math.sin(elapsed * 1.2 + b.phase) * 0.04;
    }
  });

  // ---- SOLID WALKABLE FERRY TERMINAL PIER & GROUNDED GATEWAY (South Waterfront, z = 39.5..53.2) ----
  const woodPierMat = createArchitecturalWoodMaterial('#7a5b3e', '#563c25', 4);
  // Gentle entry transition step onto the wooden pier
  addSolidBox(ctx, 0, 0.11, 41.5, 13.6, 0.22, 1.2, stoneMat, {
    minY: 0,
    topY: 0.22,
    blocksSight: false,
    climbable: true,
  });
  // Solid walkable elevated pier deck (players walk cleanly ON TOP of the pier, never through it!)
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: 47.6,
    w: 14,
    d: 11.2,
    floorY: 0.42,
    thickness: 0.48,
    mat: woodPierMat,
  });
  // Timber pilings supporting pier + solid side & end pier railings + cast-iron mooring bollards
  const pilingGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.4, 8);
  for (const px of [-6.4, 0, 6.4]) {
    for (const pz of [43.2, 47.6, 52.4]) {
      const piling = new THREE.Mesh(pilingGeo, darkGraniteMat);
      piling.position.set(px, -0.25, pz);
      ctx.group.add(piling);
    }
  }
  addSolidBox(ctx, -6.75, 0.92, 47.6, 0.34, 1.0, 11.2, darkSteelMat, {
    minY: 0.42,
    topY: 1.42,
    blocksSight: false,
  });
  addSolidBox(ctx, 6.75, 0.92, 47.6, 0.34, 1.0, 11.2, darkSteelMat, {
    minY: 0.42,
    topY: 1.42,
    blocksSight: false,
  });
  addSolidBox(ctx, 0, 0.92, 53.0, 13.8, 1.0, 0.34, darkSteelMat, {
    minY: 0.42,
    topY: 1.42,
    blocksSight: false,
  });
  for (const bx of [-5.2, 5.2]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.62, 8), darkSteelMat);
    bollard.position.set(bx, 0.72, 51.8);
    ctx.group.add(bollard);
    ctx.circles.push({ x: bx, z: 51.8, radius: 0.32, blocksSight: false });
  }

  // Multi-deck Solid Harbor Ferry docked right beside the pier (solid collider so it's never hollow!)
  const ferryGroup = new THREE.Group();
  ferryGroup.position.set(0, 0, 56.8);
  const ferryHull = new THREE.Mesh(
    getBoxGeo(15.2, 2.2, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x163252, roughness: 0.42, metalness: 0.25 }),
  );
  ferryHull.position.y = 0.8;
  ferryHull.castShadow = true;
  const ferryStripe = new THREE.Mesh(
    getBoxGeo(15.32, 0.28, 5.3),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 }),
  );
  ferryStripe.position.y = 1.65;
  const ferryCabin = new THREE.Mesh(
    getBoxGeo(11.4, 2.3, 4.3),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 }),
  );
  ferryCabin.position.y = 2.85;
  ferryCabin.castShadow = true;
  const ferryWindows = new THREE.Mesh(
    getBoxGeo(11.52, 0.85, 4.42),
    createModernGlassMaterial(0x1f3a56, 0.82),
  );
  ferryWindows.position.y = 3.05;
  const ferryBridge = new THREE.Mesh(
    getBoxGeo(4.8, 1.35, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 }),
  );
  ferryBridge.position.set(2.2, 4.55, 0);
  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.52, 1.7, 10),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }),
  );
  funnel.position.set(-2.4, 4.65, 0);
  const lifeRingMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  for (const lx of [-4.2, 0, 4.2]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 12), lifeRingMat);
    ring.position.set(lx, 2.3, -2.22);
    ferryGroup.add(ring);
  }
  const ferryMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), darkSteelMat);
  ferryMast.position.set(2.2, 6.3, 0);
  const ferryBow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.4, 4), new THREE.MeshStandardMaterial({ color: 0x163252, roughness: 0.42, metalness: 0.25 }));
  ferryBow.rotation.z = -Math.PI / 2;
  ferryBow.rotation.x = Math.PI / 4;
  ferryBow.scale.set(0.65, 1, 1.0);
  ferryBow.position.set(8.6, 0.85, 0);
  const gangway = new THREE.Mesh(getBoxGeo(2.8, 0.16, 1.6), darkSteelMat);
  gangway.position.set(0, 0.92, -3.1);
  ferryGroup.add(ferryHull, ferryStripe, ferryCabin, ferryWindows, ferryBridge, funnel, ferryMast, ferryBow, gangway);
  ctx.group.add(ferryGroup);
  ctx.boxes.push({
    minX: -8.0,
    maxX: 9.8,
    minZ: 53.6,
    maxZ: 59.8,
    minY: 0,
    topY: 5.8,
    blocksSight: true,
  });

  // Grounded Harbor Ferry Gateway Arch with Twin Solid Granite & Steel Support Pillars (NO floating sign!)
  for (const px of [-4.45, 4.45]) {
    addSolidBox(ctx, px, 0.55, 39.5, 1.05, 1.1, 1.05, graniteFortMat, { blocksSight: true });
    addSolidBox(ctx, px, 2.65, 39.5, 0.46, 3.3, 0.46, darkSteelMat, { blocksSight: true });
  }
  const ferryTex = makeSignTexture('LIBERTY HARBOR FERRY', 'VISITOR PLAZA & MUSEUM PIER', '#102a43', '#ffffff', '#72bca9');
  const ferrySignFrame = new THREE.Mesh(getBoxGeo(9.4, 1.68, 0.34), darkSteelMat);
  ferrySignFrame.position.set(0, 3.72, 39.5);
  ferrySignFrame.castShadow = true;
  const ferrySign = new THREE.Mesh(
    getBoxGeo(8.8, 1.4, 0.38),
    new THREE.MeshStandardMaterial({ map: ferryTex, roughness: 0.4 }),
  );
  ferrySign.position.set(0, 3.72, 39.5);
  ctx.group.add(ferrySignFrame, ferrySign);

  // Warm monument & golden torch accent light illuminating Lady Liberty
  const libertyTorchLight = new THREE.PointLight(0xffcb72, 2.2, 42, 1.35);
  libertyTorchLight.position.set(-2.4, 24, -13.5);
  ctx.group.add(libertyTorchLight);

  // ---- ENTERABLE VISITOR MUSEUM & HARBOR PAVILION (RICHLY FURNISHED INTERIORS WITH SOLID COLLIDERS!) ----
  const libertyMuseumWallMat = createArchitecturalWallMaterial('#c9b79c', '#a39177', 6);
  const libertyPavilionWallMat = createArchitecturalWallMaterial('#7f94a6', '#5e7385', 6);
  const libertyOakFloorMat = createArchitecturalWoodMaterial('#805736', '#5a3b22', 6);
  const libertySlateFloorMat = createArchitecturalStoneMaterial('#56616e', '#3e4752', 6);
  const marblePlinthMat = createMarbleTileMaterial('#ece6db', '#cfc7b9', 4);

  buildEnterableRoom(ctx, {
    id: 'lib-museum',
    label: 'Liberty Island Museum',
    x: -24,
    z: 16,
    w: 12,
    d: 9.5,
    h: 5.4,
    doorSide: 'east',
    wallMat: libertyMuseumWallMat,
    roofMat: copperMat,
    floorMat: libertyOakFloorMat,
    minimapKind: 'house',
    addInteriorProps: (room) => {
      // Central Replica Copper Torch Exhibit on Marble Museum Plinth (solid collider, clear of center hiding spot!)
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.05, 1.05, 12), marblePlinthMat);
      plinth.position.set(-1.75, 0.56, 0);
      plinth.castShadow = true;
      const repHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.15, 8), copperMat);
      repHandle.position.set(-1.75, 1.62, 0);
      const repCup = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.32, 0.28, 10), copperLightMat);
      repCup.position.set(-1.75, 2.24, 0);
      const repFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 8), torchGoldMat);
      repFlame.position.set(-1.75, 2.8, 0);
      room.add(plinth, repHandle, repCup, repFlame);
      ctx.circles.push({ x: -25.75, z: 16, radius: 1.05, blocksSight: true });

      // Two Illuminated Heritage Glass Display Vitrines along North & South Museum Walls
      for (const lz of [-3.3, 3.3]) {
        const base = new THREE.Mesh(getBoxGeo(4.4, 0.92, 1.15), warmWoodMat);
        base.position.set(-1.0, 0.5, lz);
        base.castShadow = true;
        const vitrine = new THREE.Mesh(getBoxGeo(4.2, 0.92, 1.0), displayGlassMat);
        vitrine.position.set(-1.0, 1.42, lz);
        const artifact = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.62, 8), copperLightMat);
        artifact.position.set(-1.0, 1.26, lz);
        const brassTrim = new THREE.Mesh(getBoxGeo(4.32, 0.08, 1.08), brassMat);
        brassTrim.position.set(-1.0, 1.9, lz);
        room.add(base, vitrine, artifact, brassTrim);
        ctx.boxes.push({
          minX: -24 - 1.0 - 2.2,
          maxX: -24 - 1.0 + 2.2,
          minZ: 16 + lz - 0.58,
          maxZ: 16 + lz + 0.58,
          topY: 1.95,
          blocksSight: true,
        });
      }

      // Museum Reception & Audio-Guide Desk against West Wall
      const desk = new THREE.Mesh(getBoxGeo(1.1, 1.05, 3.8), darkGraniteMat);
      desk.position.set(-4.6, 0.56, 0);
      desk.castShadow = true;
      const deskTop = new THREE.Mesh(getBoxGeo(1.22, 0.1, 3.95), marblePlinthMat);
      deskTop.position.set(-4.6, 1.12, 0);
      room.add(desk, deskTop);
      ctx.boxes.push({
        minX: -24 - 5.2,
        maxX: -24 - 4.0,
        minZ: 16 - 1.95,
        maxZ: 16 + 1.95,
        topY: 1.18,
        blocksSight: true,
      });
    },
  });

  buildEnterableRoom(ctx, {
    id: 'lib-cafe',
    label: 'Harbor View Visitor Pavilion',
    x: 24,
    z: 16,
    w: 12,
    d: 9.5,
    h: 5.4,
    doorSide: 'west',
    wallMat: libertyPavilionWallMat,
    roofMat: copperMat,
    floorMat: libertySlateFloorMat,
    minimapKind: 'stall',
    addInteriorProps: (room) => {
      // Harbor Café Serving Counter along East Wall with Espresso Machine & Pastry Case
      const counter = new THREE.Mesh(getBoxGeo(1.25, 1.04, 5.2), warmWoodMat);
      counter.position.set(4.5, 0.56, 0);
      counter.castShadow = true;
      const counterTop = new THREE.Mesh(getBoxGeo(1.38, 0.1, 5.32), marblePlinthMat);
      counterTop.position.set(4.5, 1.12, 0);
      const pastryCase = new THREE.Mesh(getBoxGeo(0.85, 0.62, 1.8), displayGlassMat);
      pastryCase.position.set(4.4, 1.48, -1.2);
      const espresso = new THREE.Mesh(getBoxGeo(0.65, 0.56, 0.9), darkSteelMat);
      espresso.position.set(4.55, 1.44, 1.1);
      room.add(counter, counterTop, pastryCase, espresso);
      ctx.boxes.push({
        minX: 24 + 3.82,
        maxX: 24 + 5.18,
        minZ: 16 - 2.66,
        maxZ: 16 + 2.66,
        topY: 1.75,
        blocksSight: true,
      });

      // Souvenir & Bookshop Display Shelving along North Wall
      const shelf = new THREE.Mesh(getBoxGeo(4.8, 2.1, 0.85), warmWoodMat);
      shelf.position.set(0.6, 1.08, -3.75);
      shelf.castShadow = true;
      room.add(shelf);
      for (let i = 0; i < 4; i++) {
        const miniStatue = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.45, 7), copperLightMat);
        miniStatue.position.set(-0.9 + i * 1.0, 2.34, -3.75);
        room.add(miniStatue);
      }
      ctx.boxes.push({
        minX: 24 - 1.8,
        maxX: 24 + 3.0,
        minZ: 16 - 4.2,
        maxZ: 16 - 3.3,
        topY: 2.4,
        blocksSight: true,
      });

      // Two Solid Café Bistro Tables with 4 Tucked Chairs along South Side (solid colliders!)
      for (const tx of [-1.2, 1.9]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.78, 8), darkSteelMat);
        post.position.set(tx, 0.42, 2.5);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 12), marblePlinthMat);
        top.position.set(tx, 0.84, 2.5);
        top.castShadow = true;
        room.add(post, top);
        for (const cx of [-0.95, 0.95]) {
          const seat = new THREE.Mesh(getBoxGeo(0.42, 0.46, 0.42), warmWoodMat);
          seat.position.set(tx + cx, 0.27, 2.5);
          const back = new THREE.Mesh(getBoxGeo(0.08, 0.44, 0.42), darkSteelMat);
          back.position.set(tx + cx + Math.sign(cx) * 0.18, 0.68, 2.5);
          room.add(seat, back);
        }
        ctx.circles.push({ x: 24 + tx, z: 16 + 2.5, radius: 1.05, blocksSight: false });
      }
    },
  });

  // Two Monumental Bronze Flagpoles on Solid Stepped Granite Plinths flanking the Grand Mall
  const flagMeshes: THREE.Mesh[] = [];
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  for (const fx of [-8.6, 8.6]) {
    addSolidBox(ctx, fx, 0.32, 23.0, 1.75, 0.64, 1.75, graniteFortMat, {
      minY: 0,
      topY: 0.64,
      blocksSight: false,
      climbable: true,
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 9.6, 8), brassMat);
    pole.position.set(fx, 5.4, 23.0);
    pole.castShadow = true;
    const poleBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), torchGoldMat);
    poleBall.position.set(fx, 10.28, 23.0);
    const flag = new THREE.Mesh(getBoxGeo(2.2, 1.25, 0.05), flagMat);
    flag.position.set(fx + 1.15, 9.35, 23.0);
    ctx.group.add(pole, poleBall, flag);
    ctx.circles.push({ x: fx, z: 23.0, radius: 0.34, blocksSight: false });
    flagMeshes.push(flag);
  }
  animator.add((elapsed) => {
    for (let i = 0; i < flagMeshes.length; i++) {
      flagMeshes[i].rotation.y = Math.sin(elapsed * 2.8 + i * 1.1) * 0.18;
    }
  });

  // Two Solid Copper-Roofed Park Info Kiosks / Harbor Gazebos on West & East Lawns (solid soffit + roof collider!)
  for (const [kx, kz, label] of [
    [-36, -4, 'West Harbor Gazebo'],
    [36, -4, 'East Harbor Gazebo'],
  ] as Array<[number, number, string]>) {
    // Solid stone plinth floor
    addSolidBox(ctx, kx, 0.14, kz, 4.6, 0.28, 4.6, stoneMat, {
      minY: 0,
      topY: 0.28,
      blocksSight: false,
      climbable: true,
    });
    // Central octagonal harbor info kiosk podium (solid cover!)
    addSolidBox(ctx, kx, 0.88, kz, 1.5, 1.2, 1.5, darkGraniteMat, {
      minY: 0.28,
      topY: 1.48,
      blocksSight: true,
    });
    const kioskCap = new THREE.Mesh(getBoxGeo(1.72, 0.14, 1.72), stoneMat);
    kioskCap.position.set(kx, 1.52, kz);
    ctx.group.add(kioskCap);
    // Four solid corner columns supporting copper pagoda roof
    for (const sx of [-1.9, 1.9]) {
      for (const sz of [-1.9, 1.9]) {
        addSolidBox(ctx, kx + sx, 1.72, kz + sz, 0.32, 2.9, 0.32, graniteFortMat, {
          minY: 0.28,
          topY: 3.18,
          blocksSight: true,
        });
      }
    }
    // Solid wooden ceiling soffit slab beneath the copper cone (never hollow when looking up!)
    addSolidBox(ctx, kx, 3.24, kz, 4.7, 0.2, 4.7, warmWoodMat, {
      minY: 3.14,
      topY: 4.7,
      blocksSight: false,
    });
    const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(3.65, 1.5, 4), copperMat);
    gazeboRoof.rotation.y = Math.PI / 4;
    gazeboRoof.position.set(kx, 4.02, kz);
    gazeboRoof.castShadow = true;
    const roofFinial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), brassMat);
    roofFinial.position.set(kx, 4.82, kz);
    ctx.group.add(gazeboRoof, roofFinial);
    ctx.hidingSpots.push({ x: kx + (kx < 0 ? 1.45 : -1.45), z: kz, label, kind: 'wall' });
  }

  // Waterfront Benches & Pedestal Overlook Benches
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

  // Manicured Island Hedges grounded in Solid Granite Planter Curbs (collider covers full curb footprint!)
  const hedgeMat = createNaturalLawnMaterial('#2f6838', '#224f29', 4);
  const topiaryMat = new THREE.MeshStandardMaterial({ color: 0x37783f, roughness: 0.85 });
  for (const [hx, hz, label] of [
    [-14, 10, 'West Island Hedge'],
    [14, 10, 'East Island Hedge'],
    [-22, -8, 'North-West Garden Hedge'],
    [22, -8, 'North-East Garden Hedge'],
  ] as Array<[number, number, string]>) {
    addSolidBox(ctx, hx, 0.18, hz, 5.6, 0.36, 1.38, graniteFortMat, {
      minY: 0,
      topY: 1.56,
      blocksSight: true,
    });
    const hedgeBody = new THREE.Mesh(getBoxGeo(5.2, 1.24, 1.04), hedgeMat);
    hedgeBody.position.set(hx, 0.94, hz);
    hedgeBody.castShadow = true;
    hedgeBody.receiveShadow = true;
    ctx.group.add(hedgeBody);
    for (const tx of [-2.0, 0, 2.0]) {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), topiaryMat);
      crown.scale.set(1.25, 0.72, 0.95);
      crown.position.set(hx + tx, 1.56, hz);
      ctx.group.add(crown);
    }
    ctx.hidingSpots.push({ x: hx, z: hz - 1.5, label, kind: 'wall' });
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
  const ctx = createMapContext(54, '#e8cfa0');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const sandMat = createArchitecturalStoneMaterial('#ebd2a0', '#dcc089', 20);
  const mosaicPromenadeMat = createCopacabanaWaveMaterial(12);
  const mountainMat = createNaturalLawnMaterial('#366b38', '#265028', 10);
  const granitePeakMat = createArchitecturalStoneMaterial('#72777c', '#5a5f64', 8);
  const darkRockMat = createArchitecturalStoneMaterial('#555b62', '#3f444a', 6);
  const soapstoneMat = createArchitecturalStoneMaterial('#e8e7e1', '#d0cfc8', 6);
  const oceanMat = createRealisticWaterMaterial(0x0ca1c4, 0.9, 14);
  const streetMat = createArchitecturalStoneMaterial('#565c66', '#454b54', 12);
  const timberMat = createArchitecturalWoodMaterial('#855834', '#5c3b20', 4);
  const thatchMat = createArchitecturalStoneMaterial('#c7a05a', '#9e7c3d', 6);
  const darkMetalMat = createArchitecturalMetalMaterial('#2a323d', 0.72, 0.34);
  const whiteStuccoMat = createArchitecturalWallMaterial('#f3efe6', '#d8d2c5', 5);
  const glassMat = createModernGlassMaterial(0xa7ddf5, 0.46);

  // Sunlit Copacabana Golden Beach base
  addGroundPlane(ctx, 136, sandMat);

  // Shimmering Atlantic Ocean along South Waterfront (z = 36..72) + Shore Foam Strip
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(180, 44), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, 0.05, 56);
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xf2fbff,
    roughness: 0.42,
    transparent: true,
    opacity: 0.72,
  });
  const shoreFoam = new THREE.Mesh(new THREE.PlaneGeometry(168, 2.4), foamMat);
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, 0.075, 35.5);
  ctx.group.add(ocean, shoreFoam);
  ctx.minimapLayout.waterRects = [{ x: 0, z: 54, width: 144, length: 32, rotY: 0 }];

  // Natural South Shoreline Boundary & Rocky Coastal Headlands framing Copacabana Beach
  ctx.boxes.push({
    minX: -56,
    maxX: 56,
    minZ: 36.0,
    maxZ: 38.2,
    minY: 0,
    topY: 2.2,
    blocksSight: false,
  });
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  for (const bx of [-34, -20, -6, 8, 22, 36]) {
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), buoyMat);
    buoy.position.set(bx, 0.25, 38.8);
    ctx.group.add(buoy);
  }
  for (const [rx, rz, rad] of [
    [-46, 26.5, 3.2],
    [-44, 31.2, 2.8],
    [-42, 35.6, 2.5],
    [-38, 36.4, 1.9],
    [46, 26.5, 3.2],
    [44, 31.2, 2.8],
    [40, 35.8, 2.4],
    [44, 36.4, 2.0],
  ] as Array<[number, number, number]>) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), darkRockMat);
    rock.scale.set(1.25, 0.72, 1.05);
    rock.position.set(rx, rad * 0.36, rz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    ctx.group.add(rock);
    ctx.circles.push({ x: rx, z: rz, radius: rad * 1.05, blocksSight: rad >= 2.8 });
  }

  // Iconic Copacabana Black-and-White Wave Mosaic Coastal Promenade (z = 16.5..26.5)
  addRoadSegment(ctx, 0, 21.5, 96, 10, 0, mosaicPromenadeMat);
  // Low Portuguese Limestone Promenade Seawall Curbs separating Mosaic Walk from Golden Beach Sand (with wide access gaps!)
  for (const [cx, cw] of [
    [-32.5, 17],
    [-10, 12],
    [10, 12],
    [32.5, 17],
  ] as Array<[number, number]>) {
    addSolidBox(ctx, cx, 0.28, 26.6, cw, 0.56, 0.52, soapstoneMat, {
      minY: 0,
      topY: 0.56,
      blocksSight: false,
      climbable: true,
    });
  }
  // Coastal Avenue & Hillside Streets
  addRoadSegment(ctx, 0, 8, 86, 8, 0, streetMat);
  addRoadSegment(ctx, 0, -4, 10, 44, 0, streetMat);

  // ---- SOLID CORCOVADO MOUNTAIN RIDGE, TIJUCA RAINFOREST & CHRIST THE REDEEMER (North, z = -45) ----
  // Multi-tiered lush mountain peaks & granite domes (positioned cleanly behind solid full-width cliff barrier!)
  const peak = new THREE.Mesh(new THREE.ConeGeometry(21, 19.5, 14), mountainMat);
  peak.position.set(0, 9.4, -45);
  const peakShoulderW = new THREE.Mesh(new THREE.ConeGeometry(16, 14.5, 12), mountainMat);
  peakShoulderW.position.set(-23, 6.9, -46);
  const peakShoulderE = new THREE.Mesh(new THREE.ConeGeometry(16, 15.0, 12), mountainMat);
  peakShoulderE.position.set(23, 7.2, -46);
  const farPeakW = new THREE.Mesh(new THREE.ConeGeometry(14.5, 13.8, 10), granitePeakMat);
  farPeakW.scale.set(1.1, 1, 0.85);
  farPeakW.position.set(-41, 6.5, -42);
  const farPeakE = new THREE.Mesh(new THREE.ConeGeometry(14.5, 14.6, 10), granitePeakMat);
  farPeakE.scale.set(1.1, 1, 0.85);
  farPeakE.position.set(42, 6.8, -42);
  const rockCrown = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 10.6, 4.6, 14), granitePeakMat);
  rockCrown.position.set(0, 18.2, -45);
  ctx.group.add(peak, peakShoulderW, peakShoulderE, farPeakW, farPeakE, rockCrown);

  // Full-Width Solid Stepped Granite Retaining Wall & Boulders sealing the ENTIRE North Mountain Foot (x = -56..+56)
  // Zero gaps anywhere along the ridge — players can NEVER walk behind or inside the mountain meshes!
  addSolidBox(ctx, 0, 2.2, -24.8, 22, 4.4, 2.6, darkRockMat, { blocksSight: true });
  addSolidBox(ctx, -20, 1.8, -25.6, 18, 3.6, 2.4, darkRockMat, { blocksSight: true });
  addSolidBox(ctx, 20, 1.8, -25.6, 18, 3.6, 2.4, darkRockMat, { blocksSight: true });
  addSolidBox(ctx, -42, 2.0, -26.2, 28, 4.0, 3.0, darkRockMat, { blocksSight: true });
  addSolidBox(ctx, 42, 2.0, -26.2, 28, 4.0, 3.0, darkRockMat, { blocksSight: true });
  // Deep full-volume solid mountain mass behind the retaining wall (prevents clipping/jumping inside slopes)
  ctx.boxes.push({
    minX: -56,
    maxX: 56,
    minZ: -58,
    maxZ: -25.6,
    minY: 0,
    topY: 22,
    blocksSight: true,
  });
  // Sculpted Granite Rock Outcrops lining the Corcovado Cliff Base
  for (const [rx, rz, r] of [
    [-10.5, -24.2, 2.0],
    [10.5, -24.2, 2.0],
    [-31, -24.8, 2.5],
    [31, -24.8, 2.5],
    [-40, -25.0, 2.8],
    [45, -25.0, 2.8],
  ] as Array<[number, number, number]>) {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), granitePeakMat);
    boulder.scale.set(1.2, 0.85, 1.0);
    boulder.position.set(rx, r * 0.55, rz);
    boulder.castShadow = true;
    ctx.group.add(boulder);
    ctx.circles.push({ x: rx, z: rz, radius: r * 1.05, blocksSight: true });
  }

  // Art Deco Stepped Chapel Pedestal & Sculpted Christ the Redeemer Statue
  const redeemer = new THREE.Group();
  redeemer.position.set(0, 20.4, -45);
  ctx.group.add(redeemer);

  const pedBase = new THREE.Mesh(getBoxGeo(6.8, 1.4, 6.8), granitePeakMat);
  pedBase.position.y = 0.7;
  const ped = new THREE.Mesh(getBoxGeo(5.2, 3.0, 5.2), soapstoneMat);
  ped.position.y = 2.8;
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 2.42, 11.2, 16), soapstoneMat);
  robe.position.y = 9.6;
  robe.castShadow = true;
  const mantle = new THREE.Mesh(getBoxGeo(4.1, 4.8, 2.45), soapstoneMat);
  mantle.position.set(0, 12.7, 0.25);
  mantle.rotation.z = 0.14;
  const arms = new THREE.Mesh(getBoxGeo(14.8, 1.48, 1.38), soapstoneMat);
  arms.position.set(0, 13.85, 0);
  arms.castShadow = true;
  const sleeves = new THREE.Mesh(getBoxGeo(11.6, 1.72, 1.18), soapstoneMat);
  sleeves.position.set(0, 13.05, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.22, 14, 12), soapstoneMat);
  head.scale.set(0.92, 1.14, 0.96);
  head.position.set(0, 16.25, 0.24);
  head.rotation.x = 0.18;
  redeemer.add(pedBase, ped, robe, mantle, arms, sleeves, head);

  const redeemerLight = new THREE.PointLight(0xfff1d6, 2.2, 46, 1.3);
  redeemerLight.position.set(0, 31, -36);
  ctx.group.add(redeemerLight);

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
  // Solid stone architectural corner piers anchoring the elevated viewpoint terrace
  for (const [px, pz] of [
    [-8.85, -11.15],
    [8.85, -11.15],
    [-8.85, -20.85],
    [8.85, -20.85],
  ] as Array<[number, number]>) {
    addSolidBox(ctx, px, 2.15, pz, 0.56, 4.3, 0.56, soapstoneMat, {
      minY: 0,
      topY: 4.3,
      blocksSight: false,
    });
  }
  // 14 smooth solid-masonry steps (0.229m per riser < 0.30m MAX_STEP_UP_HEIGHT = effortless climbing!)
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -4.2,
    startY: 0,
    endY: 3.2,
    width: 5.4,
    runLength: 6.8,
    axis: '-z',
    steps: 14,
    stepMat: mosaicPromenadeMat,
    railMat: soapstoneMat,
  });
  // Complete Glass Safety Railings on ALL four sides of Viewpoint Deck (flush with stair balustrades!)
  addGlassRailing(ctx, 0, -20.8, 17.6, 0.16, 3.2);
  addGlassRailing(ctx, -5.8, -11.2, 6.2, 0.16, 3.2);
  addGlassRailing(ctx, 5.8, -11.2, 6.2, 0.16, 3.2);
  addGlassRailing(ctx, -8.8, -16, 0.16, 9.6, 3.2);
  addGlassRailing(ctx, 8.8, -16, 0.16, 9.6, 3.2);
  // Two Solid Panoramic Viewpoint Binoculars overlooking Copacabana Beach (y = 3.2m)
  for (const bx of [-3.2, 3.2]) {
    const bPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.24, 8), darkMetalMat);
    bPost.position.set(bx, 3.2 + 0.62, -19.8);
    const bHead = new THREE.Mesh(getBoxGeo(0.3, 0.2, 0.52), soapstoneMat);
    bHead.position.set(bx, 3.2 + 1.3, -19.74);
    ctx.group.add(bPost, bHead);
    ctx.boxes.push({
      minX: bx - 0.24,
      maxX: bx + 0.24,
      minZ: -19.8 - 0.24,
      maxZ: -19.8 + 0.24,
      minY: 3.2,
      topY: 4.6,
      blocksSight: false,
    });
  }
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

  // ---- COLORFUL HILLSIDE RIO HOUSES (Enterable Textured Brazilian Stucco with Rich Solid Interiors!) ----
  const housePalettes: Array<[string, string]> = [
    ['#d98d34', '#b06d20'], // Santa Teresa Terracotta-Saffron
    ['#327fa8', '#226182'], // Copacabana Colonial Cerulean
    ['#c95778', '#9e3e5b'], // Ipanema Bougainvillea Coral
    ['#368566', '#24634a'], // Lapa Tropical Emerald
    ['#cf6a3e', '#a34d28'], // Warm Brazilian Clay
    ['#755c9e', '#58427a'], // Hillside Violet Stucco
  ];
  const rioRoofMat = createArchitecturalStoneMaterial('#a84a2d', '#82341d', 5);
  const sofaRedMat = new THREE.MeshStandardMaterial({ color: 0xb93838, roughness: 0.8 });
  const surfMatA = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.1 });
  const surfMatB = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.1 });
  const surfMatC = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.25, metalness: 0.1 });
  const tileCounterMat = createMarbleTileMaterial('#f5ece0', '#d8cab8', 4);
  const drumBrassMat = createArchitecturalMetalMaterial('#d9a441', 0.78, 0.26);

  // 1. Santa Teresa Saffron Villa (NW)
  buildEnterableRoom(ctx, {
    id: 'rio-house-nw',
    label: 'Santa Teresa Saffron Villa',
    x: -24,
    z: -14,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'south',
    wallMat: createArchitecturalWallMaterial(housePalettes[0][0], housePalettes[0][1], 5),
    roofMat: rioRoofMat,
    floorMat: mosaicPromenadeMat,
    minimapKind: 'house',
    addInteriorProps: (room) => {
      // Cozy Living Sofa & Coffee Table along North Wall (solid colliders!)
      const sofaBase = new THREE.Mesh(getBoxGeo(3.2, 0.52, 1.05), timberMat);
      sofaBase.position.set(0, 0.3, -3.1);
      const sofaBack = new THREE.Mesh(getBoxGeo(3.2, 0.65, 0.25), sofaRedMat);
      sofaBack.position.set(0, 0.84, -3.5);
      const sofaCushion = new THREE.Mesh(getBoxGeo(3.0, 0.18, 0.9), sofaRedMat);
      sofaCushion.position.set(0, 0.6, -3.05);
      room.add(sofaBase, sofaBack, sofaCushion);
      ctx.boxes.push({
        minX: -24 - 1.6,
        maxX: -24 + 1.6,
        minZ: -14 - 3.65,
        maxZ: -14 - 2.55,
        topY: 1.15,
        blocksSight: false,
      });

      const coffeeTable = new THREE.Mesh(getBoxGeo(1.9, 0.46, 0.95), timberMat);
      coffeeTable.position.set(0, 0.27, -1.45);
      coffeeTable.castShadow = true;
      room.add(coffeeTable);
      ctx.boxes.push({
        minX: -24 - 0.95,
        maxX: -24 + 0.95,
        minZ: -14 - 1.92,
        maxZ: -14 - 0.98,
        topY: 0.52,
        blocksSight: false,
      });

      // Tiled Sideboard Cabinet along West Wall
      const sideboard = new THREE.Mesh(getBoxGeo(1.0, 1.05, 3.4), tileCounterMat);
      sideboard.position.set(-4.35, 0.56, -0.3);
      sideboard.castShadow = true;
      room.add(sideboard);
      ctx.boxes.push({
        minX: -24 - 4.88,
        maxX: -24 - 3.82,
        minZ: -14 - 2.0,
        maxZ: -14 + 1.4,
        topY: 1.12,
        blocksSight: true,
      });
    },
  });

  // 2. Copacabana Azure Casa (NE)
  buildEnterableRoom(ctx, {
    id: 'rio-house-ne',
    label: 'Copacabana Azure Casa',
    x: 24,
    z: -14,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'south',
    wallMat: createArchitecturalWallMaterial(housePalettes[1][0], housePalettes[1][1], 5),
    roofMat: rioRoofMat,
    floorMat: mosaicPromenadeMat,
    minimapKind: 'house',
    addInteriorProps: (room) => {
      // Surfboard Rack along North Wall with 3 Vibrant Boards
      const rackBase = new THREE.Mesh(getBoxGeo(3.6, 0.35, 0.95), timberMat);
      rackBase.position.set(0, 0.22, -3.35);
      room.add(rackBase);
      const boardMats = [surfMatA, surfMatB, surfMatC];
      for (let i = 0; i < 3; i++) {
        const board = new THREE.Mesh(getBoxGeo(0.56, 2.35, 0.1), boardMats[i]);
        board.position.set(-1.1 + i * 1.1, 1.48, -3.4);
        board.rotation.x = -0.14;
        board.castShadow = true;
        room.add(board);
      }
      ctx.boxes.push({
        minX: 24 - 1.85,
        maxX: 24 + 1.85,
        minZ: -14 - 3.85,
        maxZ: -14 - 2.85,
        topY: 2.5,
        blocksSight: true,
      });

      // Coastal Wooden Storage Trunk & Table along East Wall
      const trunk = new THREE.Mesh(getBoxGeo(1.15, 0.85, 2.8), timberMat);
      trunk.position.set(4.25, 0.46, -0.4);
      trunk.castShadow = true;
      room.add(trunk);
      ctx.boxes.push({
        minX: 24 + 3.65,
        maxX: 24 + 4.85,
        minZ: -14 - 1.8,
        maxZ: -14 + 1.0,
        topY: 0.92,
        blocksSight: false,
      });
    },
  });

  // 3. Ipanema Coral Café (W)
  buildEnterableRoom(ctx, {
    id: 'rio-house-w',
    label: 'Ipanema Coral Café',
    x: -28,
    z: -1,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial(housePalettes[2][0], housePalettes[2][1], 5),
    roofMat: rioRoofMat,
    floorMat: mosaicPromenadeMat,
    minimapKind: 'house',
    addInteriorProps: (room) => {
      // Açaí & Espresso Bar Counter along West Wall
      const bar = new THREE.Mesh(getBoxGeo(1.2, 1.05, 4.8), tileCounterMat);
      bar.position.set(-4.1, 0.56, 0);
      bar.castShadow = true;
      const barTop = new THREE.Mesh(getBoxGeo(1.32, 0.1, 4.92), timberMat);
      barTop.position.set(-4.1, 1.12, 0);
      const displayCase = new THREE.Mesh(getBoxGeo(0.75, 0.56, 1.5), glassMat);
      displayCase.position.set(-4.05, 1.45, -1.0);
      room.add(bar, barTop, displayCase);
      ctx.boxes.push({
        minX: -28 - 4.76,
        maxX: -28 - 3.44,
        minZ: -1 - 2.46,
        maxZ: -1 + 2.46,
        topY: 1.72,
        blocksSight: true,
      });

      // Two Solid Café Bistro Tables
      for (const lz of [-2.4, 2.4]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.78, 8), darkMetalMat);
        leg.position.set(0.6, 0.42, lz);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.08, 12), timberMat);
        top.position.set(0.6, 0.84, lz);
        top.castShadow = true;
        room.add(leg, top);
        ctx.circles.push({ x: -28 + 0.6, z: -1 + lz, radius: 0.76, blocksSight: false });
      }
    },
  });

  // 4. Lapa Emerald Music House (E)
  buildEnterableRoom(ctx, {
    id: 'rio-house-e',
    label: 'Lapa Emerald Music House',
    x: 28,
    z: -1,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial(housePalettes[3][0], housePalettes[3][1], 5),
    roofMat: rioRoofMat,
    floorMat: mosaicPromenadeMat,
    minimapKind: 'house',
    addInteriorProps: (room) => {
      // Samba Percussion Stage & Surdo Drums along East Wall
      const stage = new THREE.Mesh(getBoxGeo(2.2, 0.28, 4.4), timberMat);
      stage.position.set(3.75, 0.18, 0);
      const surdoA = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.74, 12), drumBrassMat);
      surdoA.position.set(3.7, 0.69, -1.1);
      const surdoB = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.68, 12), surfMatB);
      surdoB.position.set(3.85, 0.66, 0.15);
      const speaker = new THREE.Mesh(getBoxGeo(0.72, 1.2, 0.72), darkMetalMat);
      speaker.position.set(4.1, 0.92, 1.45);
      room.add(stage, surdoA, surdoB, speaker);
      ctx.boxes.push({
        minX: 28 + 2.65,
        maxX: 28 + 4.85,
        minZ: -1 - 2.2,
        maxZ: -1 + 2.2,
        topY: 1.5,
        blocksSight: true,
      });

      // Vinyl & Radio Cabinet along South Wall
      const cabinet = new THREE.Mesh(getBoxGeo(2.8, 0.96, 0.92), timberMat);
      cabinet.position.set(-0.5, 0.52, 3.4);
      cabinet.castShadow = true;
      room.add(cabinet);
      ctx.boxes.push({
        minX: 28 - 1.9,
        maxX: 28 + 0.9,
        minZ: -1 + 2.94,
        maxZ: -1 + 3.86,
        topY: 1.0,
        blocksSight: false,
      });
    },
  });

  // Grounded, Solid Colorful Hillside Santa Teresa Backdrop Houses (stone terrace foundations + terracotta roofs + windows + colliders!)
  const hillsideSpecs: Array<[number, number, number, number, number]> = [
    [-33, -27.5, 5.6, 5.0, 0],
    [-25, -28.0, 5.4, 5.6, 2],
    [-16, -27.5, 5.6, 4.8, 4],
    [16, -27.5, 5.6, 4.8, 1],
    [24.5, -28.0, 5.4, 5.5, 5],
    [-29, -34.0, 5.8, 6.2, 3],
    [-19, -34.5, 5.6, 6.6, 0],
    [19, -34.5, 5.6, 6.4, 2],
    [29, -34.0, 5.8, 5.9, 4],
  ];
  for (const [bx, bz, bw, bh, palIdx] of hillsideSpecs) {
    const [baseHex, seamHex] = housePalettes[palIdx % housePalettes.length];
    const foundationH = bz < -31 ? 2.6 : 1.1;
    // Solid stone retaining foundation grounded to y = 0 (zero floating!)
    addSolidBox(ctx, bx, foundationH * 0.5, bz, bw + 0.4, foundationH, 5.0, darkRockMat, {
      minY: 0,
      topY: foundationH,
      blocksSight: true,
    });
    // Solid stucco house body resting squarely on foundation
    addSolidBox(ctx, bx, foundationH + bh * 0.5, bz, bw, bh, 4.6, createArchitecturalWallMaterial(baseHex, seamHex, 3), {
      minY: foundationH,
      topY: foundationH + bh,
      blocksSight: true,
    });
    // Pitched terracotta roof cap & framed facade window panes
    const roofCap = new THREE.Mesh(getBoxGeo(bw + 0.45, 0.34, 5.05), rioRoofMat);
    roofCap.position.set(bx, foundationH + bh + 0.17, bz);
    roofCap.castShadow = true;
    const winPane = new THREE.Mesh(getBoxGeo(bw * 0.58, 1.15, 0.12), glassMat);
    winPane.position.set(bx, foundationH + bh * 0.55, bz + 2.34);
    ctx.group.add(roofCap, winPane);
  }

  // ---- SUGARLOAF-INSPIRED CABLE-CAR TERMINAL & ANIMATED CABLE CAR ----
  // Multi-part Architectural Cable-Car Station (full-height solid collider + boarding plinth + glass lounge + pylon!)
  addSolidBox(ctx, 36, 1.9, -22.5, 7.8, 3.8, 7.4, whiteStuccoMat, {
    minY: 0,
    topY: 6.4,
    blocksSight: true,
  });
  const stationPlinth = new THREE.Mesh(getBoxGeo(8.5, 0.36, 8.1), darkRockMat);
  stationPlinth.position.set(36, 0.18, -22.5);
  const stationDoor = new THREE.Mesh(getBoxGeo(2.4, 2.6, 0.2), glassMat);
  stationDoor.position.set(36, 1.5, -18.78);
  const upperLounge = new THREE.Mesh(getBoxGeo(7.4, 2.2, 7.0), glassMat);
  upperLounge.position.set(36, 4.9, -22.5);
  const stationRoof = new THREE.Mesh(getBoxGeo(8.6, 0.38, 8.2), darkMetalMat);
  stationRoof.position.set(36, 6.18, -22.5);
  stationRoof.castShadow = true;
  // Steel cable-tower pylon & guide pulley wheel on terminal roof
  const pylonL = new THREE.Mesh(getBoxGeo(0.28, 2.4, 0.28), darkMetalMat);
  pylonL.position.set(34.8, 7.3, -22.5);
  const pylonR = new THREE.Mesh(getBoxGeo(0.28, 2.4, 0.28), darkMetalMat);
  pylonR.position.set(37.2, 7.3, -22.5);
  const pylonCross = new THREE.Mesh(getBoxGeo(2.8, 0.28, 0.34), darkMetalMat);
  pylonCross.position.set(36, 8.4, -22.5);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.11, 8, 14), drumBrassMat);
  pulleyWheel.position.set(36, 8.4, -22.5);
  ctx.group.add(stationPlinth, stationDoor, upperLounge, stationRoof, pylonL, pylonR, pylonCross, pulleyWheel);
  for (const bx of [33.2, 36.0, 38.8]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8), darkMetalMat);
    bollard.position.set(bx, 0.42, -17.9);
    ctx.group.add(bollard);
    ctx.circles.push({ x: bx, z: -17.9, radius: 0.24, blocksSight: false });
  }

  const wireStart = new THREE.Vector3(36, 8.5, -22.5);
  const wireEnd = new THREE.Vector3(6, 21.4, -44);
  const wireLen = wireStart.distanceTo(wireEnd);
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, wireLen, 6),
    darkMetalMat,
  );
  wire.position.copy(wireStart).add(wireEnd).multiplyScalar(0.5);
  wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wireEnd.clone().sub(wireStart).normalize());
  ctx.group.add(wire);

  // Detailed Suspended Cable Car Gondola with Trolley Arm
  const cableCar = new THREE.Group();
  const trolley = new THREE.Mesh(getBoxGeo(1.1, 0.26, 0.4), darkMetalMat);
  trolley.position.y = 1.65;
  const hangerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 6), darkMetalMat);
  hangerArm.position.y = 1.1;
  const carCabin = new THREE.Mesh(
    getBoxGeo(2.8, 2.0, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 }),
  );
  const carGlass = new THREE.Mesh(getBoxGeo(2.88, 0.92, 2.28), glassMat);
  carGlass.position.y = 0.26;
  const carRoof = new THREE.Mesh(getBoxGeo(2.94, 0.18, 2.34), whiteStuccoMat);
  carRoof.position.y = 1.04;
  cableCar.add(trolley, hangerArm, carCabin, carGlass, carRoof);
  ctx.group.add(cableCar);

  animator.add((elapsed, dt) => {
    const t = 0.5 + 0.5 * Math.sin(elapsed * 0.35);
    cableCar.position.lerpVectors(wireStart, wireEnd, t);
    cableCar.position.y -= 1.65;
    pulleyWheel.rotation.z = elapsed * 1.4;
    ocean.position.y = 0.05 + Math.sin(elapsed * 1.9) * 0.03;
    shoreFoam.position.z = 35.5 + Math.sin(elapsed * 1.7) * 0.55;
    foamMat.opacity = 0.58 + Math.sin(elapsed * 1.7) * 0.18;
    if (oceanMat.map) oceanMat.map.offset.y = (oceanMat.map.offset.y - dt * 0.04) % 1;
    if (oceanMat.bumpMap) {
      oceanMat.bumpMap.offset.x = (oceanMat.bumpMap.offset.x + dt * 0.022) % 1;
      oceanMat.bumpMap.offset.y = (oceanMat.bumpMap.offset.y - dt * 0.038) % 1;
    }
  });

  // ---- SOLID BEACH UMBRELLAS, LOUNGE CHAIRS, LIFEGUARD TOWER & VOLLEYBALL COURT ----
  const umbrellaColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xec4899];
  for (let i = 0; i < 6; i++) {
    const ux = -25 + i * 10;
    const uz = 31.5;
    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.22, 10), soapstoneMat);
    baseStone.position.set(ux, 0.11, uz);
    baseStone.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.55, 8), timberMat);
    pole.position.set(ux, 1.35, uz);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: umbrellaColors[i % umbrellaColors.length],
      roughness: 0.62,
      side: THREE.DoubleSide,
    });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.95, 0.74, 12, 1, true), canopyMat);
    canopy.position.set(ux, 2.58, uz);
    canopy.castShadow = true;
    const ribA = new THREE.Mesh(getBoxGeo(3.6, 0.05, 0.06), timberMat);
    ribA.position.set(ux, 2.24, uz);
    const ribB = new THREE.Mesh(getBoxGeo(0.06, 0.05, 3.6), timberMat);
    ribB.position.set(ux, 2.24, uz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), soapstoneMat);
    finial.position.set(ux, 2.98, uz);
    ctx.group.add(baseStone, pole, canopy, ribA, ribB, finial);
    ctx.circles.push({ x: ux, z: uz, radius: 0.44, blocksSight: false });
    ctx.hidingSpots.push({ x: ux, z: uz - 1.2, label: 'Under Beach Umbrella', kind: 'tree' });

    if (i % 2 === 0) {
      // Beach mat & solid collider for lounge chair so players never walk straight through it
      const towel = new THREE.Mesh(
        getBoxGeo(1.1, 0.03, 1.65),
        new THREE.MeshStandardMaterial({ color: umbrellaColors[(i + 2) % umbrellaColors.length], roughness: 0.9 }),
      );
      towel.position.set(ux + 1.4, 0.02, uz);
      ctx.group.add(towel);
      buildInteractiveSeat(ctx, extras, {
        id: `rio_beach_chair_${i}`,
        x: ux + 1.4,
        z: uz,
        rotY: 0,
        kind: 'chair',
        color: umbrellaColors[i % umbrellaColors.length],
        label: 'Beach Lounge Chair',
      });
      ctx.boxes.push({
        minX: ux + 1.4 - 0.38,
        maxX: ux + 1.4 + 0.38,
        minZ: uz - 0.38,
        maxZ: uz + 0.38,
        minY: 0,
        topY: 0.54,
        blocksSight: false,
        climbable: true,
      });
    } else {
      // Solid portable beach ice cooler beside alternate umbrellas
      addSolidBox(ctx, ux - 1.15, 0.28, uz + 0.35, 0.72, 0.56, 0.48, surfMatA, {
        minY: 0,
        topY: 0.56,
        blocksSight: false,
        climbable: true,
      });
      const lid = new THREE.Mesh(getBoxGeo(0.76, 0.08, 0.52), whiteStuccoMat);
      lid.position.set(ux - 1.15, 0.58, uz + 0.35);
      ctx.group.add(lid);
    }
  }

  // Solid Copacabana Lifeguard Tower ("Posto 5") on West Beach (solid stilts, X-braces, ladder & raised cabin collider!)
  const lgX = -34;
  const lgZ = 29.8;
  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-1.1, 1.1]) {
      addSolidBox(ctx, lgX + sx, 1.25, lgZ + sz, 0.24, 2.5, 0.24, timberMat, { blocksSight: false });
    }
  }
  // Diagonal timber X-bracing on west & east flanks + rear access ladder rails
  for (const sx of [-1.2, 1.2]) {
    const brace = new THREE.Mesh(getBoxGeo(0.1, 3.0, 0.14), timberMat);
    brace.position.set(lgX + sx, 1.25, lgZ);
    brace.rotation.x = 0.72;
    ctx.group.add(brace);
  }
  for (const lx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(getBoxGeo(0.08, 2.6, 0.08), timberMat);
    rail.position.set(lgX + lx, 1.3, lgZ - 1.28);
    rail.rotation.x = 0.16;
    ctx.group.add(rail);
  }
  const lgDeck = new THREE.Mesh(getBoxGeo(3.2, 0.24, 3.0), timberMat);
  lgDeck.position.set(lgX, 2.5, lgZ);
  const lgBooth = new THREE.Mesh(getBoxGeo(2.6, 1.9, 2.4), whiteStuccoMat);
  lgBooth.position.set(lgX, 3.55, lgZ);
  lgBooth.castShadow = true;
  const lgWindow = new THREE.Mesh(getBoxGeo(2.68, 0.74, 2.48), glassMat);
  lgWindow.position.set(lgX, 3.85, lgZ);
  const lgRoof = new THREE.Mesh(getBoxGeo(3.4, 0.24, 3.2), surfMatA);
  lgRoof.position.set(lgX, 4.65, lgZ);
  const lgBuoy = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 12), buoyMat);
  lgBuoy.position.set(lgX, 3.15, lgZ + 1.24);
  const lgFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), darkMetalMat);
  lgFlagPole.position.set(lgX + 1.1, 5.4, lgZ + 1.0);
  const lgFlag = new THREE.Mesh(
    getBoxGeo(0.85, 0.45, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6, side: THREE.DoubleSide }),
  );
  lgFlag.position.set(lgX + 1.52, 5.8, lgZ + 1.0);
  ctx.group.add(lgDeck, lgBooth, lgWindow, lgRoof, lgBuoy, lgFlagPole, lgFlag);
  // Solid collider for the elevated lifeguard deck & booth (keeps ground-level hiding spot underneath open!)
  ctx.boxes.push({
    minX: lgX - 1.6,
    maxX: lgX + 1.6,
    minZ: lgZ - 1.5,
    maxZ: lgZ + 1.5,
    minY: 2.35,
    topY: 4.8,
    blocksSight: true,
  });
  ctx.hidingSpots.push({ x: lgX, z: lgZ, label: 'Under Lifeguard Tower', kind: 'wall' });

  // Solid Copacabana Beach Volleyball Court & Net on East Beach (solid net collider — never walk-through!)
  const vbX = 33.5;
  const vbZ = 30.2;
  for (const dz of [-3.2, 3.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.65, 8), timberMat);
    post.position.set(vbX, 1.32, vbZ + dz);
    post.castShadow = true;
    ctx.group.add(post);
    ctx.circles.push({ x: vbX, z: vbZ + dz, radius: 0.24, blocksSight: false });
  }
  const vbNet = new THREE.Mesh(
    getBoxGeo(0.08, 0.96, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.78, roughness: 0.8 }),
  );
  vbNet.position.set(vbX, 1.95, vbZ);
  const vbTopTape = new THREE.Mesh(getBoxGeo(0.11, 0.1, 6.24), whiteStuccoMat);
  vbTopTape.position.set(vbX, 2.44, vbZ);
  const vbBotTape = new THREE.Mesh(getBoxGeo(0.11, 0.08, 6.24), whiteStuccoMat);
  vbBotTape.position.set(vbX, 1.46, vbZ);
  const vBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), surfMatB);
  vBall.position.set(vbX - 2.2, 0.2, vbZ + 1.2);
  ctx.group.add(vbNet, vbTopTape, vbBotTape, vBall);
  // Solid full-length volleyball net collider so players cannot walk straight through the net!
  ctx.boxes.push({
    minX: vbX - 0.18,
    maxX: vbX + 0.18,
    minZ: vbZ - 3.2,
    maxZ: vbZ + 3.2,
    minY: 0,
    topY: 2.5,
    blocksSight: false,
  });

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

  // Tropical Palms & Multi-Part Solid Beach Coconut / Açaí Quiosques (solid soffit, full bar-top collider & bar stools!)
  for (const [tx, tz] of [
    [-34, 18], [-22, 24], [-8, 25], [8, 25], [22, 24], [34, 18],
    [-34, -8], [34, -8], [-15, -4], [15, -4],
  ]) {
    addModernTree(ctx, tx, tz, { scale: 1.05, tropical: true });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.4 : -1.4), z: tz, label: 'Tropical Palm Grove', kind: 'tree' });
  }

  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x3f8c35, roughness: 0.65 });
  for (const [kx, kz, label] of [
    [-26.5, 22, 'West Coconut Kiosk'],
    [26.5, 22, 'East Acai Beach Kiosk'],
  ] as Array<[number, number, string]>) {
    // Solid tiled bar counter base (collider spans full overhanging barTop footprint!)
    addSolidBox(ctx, kx, 0.56, kz, 3.84, 1.12, 2.54, tileCounterMat, {
      minY: 0,
      topY: 1.24,
      blocksSight: true,
    });
    const barTop = new THREE.Mesh(getBoxGeo(3.84, 0.12, 2.54), timberMat);
    barTop.position.set(kx, 1.18, kz);
    ctx.group.add(barTop);
    // Solid timber corner posts supporting thatched roof (with colliders!)
    for (const sx of [-1.62, 1.62]) {
      for (const sz of [-0.98, 0.98]) {
        addSolidBox(ctx, kx + sx, 1.98, kz + sz, 0.18, 1.56, 0.18, timberMat, {
          minY: 1.2,
          topY: 2.78,
          blocksSight: false,
        });
      }
    }
    // Solid wood ceiling soffit slab beneath the thatched roof (never hollow when viewed from below!)
    addSolidBox(ctx, kx, 2.74, kz, 4.1, 0.16, 2.95, timberMat, {
      minY: 2.66,
      topY: 3.9,
      blocksSight: false,
    });
    const thatchRoof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.15, 4), thatchMat);
    thatchRoof.rotation.y = Math.PI / 4;
    thatchRoof.scale.set(1.22, 1, 0.88);
    thatchRoof.position.set(kx, 3.32, kz);
    thatchRoof.castShadow = true;
    ctx.group.add(thatchRoof);
    // Two solid beach bar stools along the front counter edge
    for (const stx of [-0.95, 0.95]) {
      const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.7, 8), darkMetalMat);
      stoolLeg.position.set(kx + stx, 0.35, kz + 1.68);
      const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10), timberMat);
      stoolTop.position.set(kx + stx, 0.72, kz + 1.68);
      ctx.group.add(stoolLeg, stoolTop);
      ctx.circles.push({ x: kx + stx, z: kz + 1.68, radius: 0.28, blocksSight: false });
    }
    // Green coconuts & juice cooler on the bar counter
    for (let c = 0; c < 4; c++) {
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), coconutMat);
      coco.position.set(kx - 0.9 + c * 0.34, 1.36, kz + 0.55);
      ctx.group.add(coco);
    }
    const juiceTank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 10), surfMatC);
    juiceTank.position.set(kx + 0.95, 1.5, kz + 0.45);
    ctx.group.add(juiceTank);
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
