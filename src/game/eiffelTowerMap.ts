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
// LEVEL 26: EIFFEL TOWER – PARIS (CHAMP DE MARS, SEINE RIVERFRONT & CAFÉS)
// ============================================================================
export function buildEiffelTowerParisMap(_textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#9da4ad');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Authentic Parisian 60-30-10 PBR Palette: cool French granite & zinc-blue slate vs warm Lutetian limestone & Eiffel bronze
  const gravelMat = createArchitecturalStoneMaterial('#9da4ad', '#7e8691', 18);
  const ashlarPlazaMat = createMarbleTileMaterial('#d6dbe2', '#b3bcc8', 12);
  const esplanadeMat = createArchitecturalStoneMaterial('#69727f', '#4e5662', 14);
  const lawnMat = createNaturalLawnMaterial('#387a42', '#255a2e', 14);
  const hedgeMat = createNaturalLawnMaterial('#215429', '#153b1c', 6);
  const haussmannWallMat = createArchitecturalWallMaterial('#f4ecdc', '#dcd0b8', 6);
  const slateRoofMat = createArchitecturalMetalMaterial('#2c3b4f', 0.48, 0.46);
  const chevronWoodMat = createArchitecturalWoodMaterial('#855530', '#5a361b', 5);
  const eiffelIronMat = createArchitecturalMetalMaterial('#6e4d37', 0.74, 0.34, '#4c3424');
  const eiffelDarkMat = createArchitecturalMetalMaterial('#483223', 0.78, 0.32);
  const eiffelGoldTrimMat = createArchitecturalMetalMaterial('#e5b95c', 0.88, 0.22);
  eiffelGoldTrimMat.userData.pubgSkip = true;
  const stonePierMat = createArchitecturalStoneMaterial('#d9cfbe', '#b8ac98', 6);
  const parisGreenMat = createArchitecturalMetalMaterial('#15523b', 0.62, 0.36);
  const bistroCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xa81d31,
    roughness: 0.58,
    metalness: 0.06,
  });
  const creamAwningMat = new THREE.MeshStandardMaterial({
    color: 0xfbf5e8,
    roughness: 0.66,
  });
  const glassMat = createModernGlassMaterial(0x9bd6f2, 0.44);
  const seineWaterMat = createRealisticWaterMaterial(0x165e7c, 0.92, 12);
  seineWaterMat.userData.pubgSkip = true;

  // Cool Parisian pebble-slate gravel base
  addGroundPlane(ctx, 136, gravelMat);

  // ---- SEINE RIVER WATERFRONT (North, z = -36..-68) ----
  const seineWater = new THREE.Mesh(new THREE.PlaneGeometry(176, 36), seineWaterMat);
  seineWater.rotation.x = -Math.PI / 2;
  seineWater.position.set(0, 0.06, -54);
  ctx.group.add(seineWater);
  ctx.minimapLayout.waterRects = [{ x: 0, z: -48, width: 146, length: 24, rotY: 0 }];

  animator.add((_elapsed, dt) => {
    if (seineWaterMat.map) {
      seineWaterMat.map.offset.x = (seineWaterMat.map.offset.x + dt * 0.045) % 1;
    }
    if (seineWaterMat.bumpMap) {
      seineWaterMat.bumpMap.offset.x = (seineWaterMat.bumpMap.offset.x + dt * 0.06) % 1;
    }
  });

  // Full-width Seine stone embankment wall (zero gaps so nobody walks into river)
  addSolidBox(ctx, 0, 0.62, -35.8, 112, 1.24, 0.95, stonePierMat, {
    minY: 0,
    topY: 1.24,
    blocksSight: false,
  });
  // Solid water boundary backstop behind embankment
  ctx.boxes.push({
    minX: -56,
    maxX: 56,
    minZ: -58,
    maxZ: -36.2,
    minY: 0,
    topY: 4.0,
    blocksSight: false,
  });

  // Iconic Parisian Green Bouquiniste Riverside Bookstalls along Seine embankment
  for (const bx of [-34, -14, 14, 34]) {
    addSolidBox(ctx, bx, 0.72, -34.4, 3.6, 1.44, 1.15, parisGreenMat, { blocksSight: true });
    const lid = new THREE.Mesh(getBoxGeo(3.55, 0.1, 1.1), parisGreenMat);
    lid.position.set(bx, 1.62, -34.72);
    lid.rotation.x = 0.62;
    ctx.group.add(lid);
  }

  // ---- CHAMP DE MARS ESPLANADE & WALKWAYS ----
  // Central Eiffel Plaza paved in French ashlar stone
  addRoadSegment(ctx, 0, -10, 32, 28, 0, ashlarPlazaMat, 0.03);
  // Grand Champ de Mars South–North Esplanade
  addRoadSegment(ctx, 0, 18, 12, 46, 0, esplanadeMat, 0.025);
  // Transverse Café & Gallery Boulevard
  addRoadSegment(ctx, 0, 12, 74, 8, 0, esplanadeMat, 0.026);
  // Seine Riverside Promenade Walk
  addRoadSegment(ctx, 0, -29, 86, 8, 0, esplanadeMat, 0.026);
  // South Garden Boulevard
  addRoadSegment(ctx, 0, 35, 76, 7, 0, esplanadeMat, 0.025);

  // ---- HERO MONUMENT: THE EIFFEL TOWER (CENTERPIECE AT x = 0, z = -10) ----
  const towerX = 0;
  const towerZ = -10;
  const deckY = 4.2;

  // 4 Solid Stone Masonry Corner Piers (central vaulted arch x ∈ [-5.5, 5.5], z ∈ [-15.5, -4.5] stays open!)
  const pierOffsets: Array<[number, number]> = [
    [-7.2, -7.2],
    [7.2, -7.2],
    [-7.2, 7.2],
    [7.2, 7.2],
  ];
  for (const [ox, oz] of pierOffsets) {
    const px = towerX + ox;
    const pz = towerZ + oz;
    // Lower chamfered masonry footing
    addSolidBox(ctx, px, 1.1, pz, 3.4, 2.2, 3.4, stonePierMat, { blocksSight: true });
    // Upper stone cap
    const cap = new THREE.Mesh(getBoxGeo(3.65, 0.28, 3.65), ashlarPlazaMat);
    cap.position.set(px, 2.34, pz);
    cap.receiveShadow = true;
    ctx.group.add(cap);

    // Slanted wrought-iron leg segment rising from stone pier inward to first-floor deck corner
    const legGroup = new THREE.Group();
    const startVec = new THREE.Vector3(px, 2.3, pz);
    const endVec = new THREE.Vector3(towerX + ox * 0.78, deckY + 0.1, towerZ + oz * 0.78);
    const dir = new THREE.Vector3().subVectors(endVec, startVec);
    const len = dir.length();
    const leg = new THREE.Mesh(getBoxGeo(2.05, len, 2.05), eiffelIronMat);
    leg.position.copy(startVec).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    leg.castShadow = true;
    leg.receiveShadow = true;
    legGroup.add(leg);
    ctx.group.add(legGroup);
  }

  // Iconic Decorative Wrought-Iron Semi-Circular Arches spanning between the 4 legs (overhead y = 3.2..4.1m)
  const archSpanConfigs: Array<{ x: number; z: number; rotY: number }> = [
    { x: towerX, z: towerZ + 6.4, rotY: 0 },
    { x: towerX, z: towerZ - 6.4, rotY: 0 },
    { x: towerX - 6.4, z: towerZ, rotY: Math.PI / 2 },
    { x: towerX + 6.4, z: towerZ, rotY: Math.PI / 2 },
  ];
  for (const cfg of archSpanConfigs) {
    const archGroup = new THREE.Group();
    archGroup.position.set(cfg.x, 3.15, cfg.z);
    archGroup.rotation.y = cfg.rotY;
    // Overhead lattice lintel beam
    const lintel = new THREE.Mesh(getBoxGeo(11.6, 0.65, 0.62), eiffelIronMat);
    lintel.position.y = 0.72;
    lintel.castShadow = true;
    // Decorative scalloped arch ribs (positioned well above player head height)
    const archTorus = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.22, 6, 16, Math.PI),
      eiffelDarkMat,
    );
    archTorus.position.y = -0.35;
    archTorus.scale.set(1.12, 0.28, 1);
    archGroup.add(lintel, archTorus);
    ctx.group.add(archGroup);
  }

  // Walkable First-Floor Eiffel Observation Deck (y = 4.2m, 13.6m x 13.6m, wide open headroom underneath!)
  buildElevatedFloorSlab(ctx, {
    x: towerX,
    z: towerZ,
    w: 13.6,
    d: 13.6,
    floorY: deckY,
    thickness: 0.36,
    mat: ashlarPlazaMat,
  });

  // Ornate Parisian Bronze-Iron Frieze Belt around First-Floor Deck edge
  const deckBelt = new THREE.Mesh(getBoxGeo(14.1, 0.56, 14.1), eiffelIronMat);
  deckBelt.position.set(towerX, deckY - 0.14, towerZ);
  deckBelt.castShadow = true;
  ctx.group.add(deckBelt);
  const deckGoldTrim = new THREE.Mesh(getBoxGeo(14.22, 0.12, 14.22), eiffelGoldTrimMat);
  deckGoldTrim.position.set(towerX, deckY + 0.12, towerZ);
  ctx.group.add(deckGoldTrim);

  // Safety Railings around First-Floor Observation Deck (leaving 4.0m south entrance gap for stairs!)
  addGlassRailing(ctx, towerX, towerZ - 6.65, 13.3, 0.14, deckY, 0x6c5646); // North
  addGlassRailing(ctx, towerX - 6.65, towerZ, 0.14, 13.3, deckY, 0x6c5646); // West
  addGlassRailing(ctx, towerX + 6.65, towerZ, 0.14, 13.3, deckY, 0x6c5646); // East
  addGlassRailing(ctx, towerX - 4.35, towerZ + 6.65, 4.6, 0.14, deckY, 0x6c5646); // South-West
  addGlassRailing(ctx, towerX + 4.35, towerZ + 6.65, 4.6, 0.14, deckY, 0x6c5646); // South-East

  // Smooth Solid Staircase Climbing to Eiffel First-Floor Observation Deck (South face: z = 1.8 -> -3.2)
  buildWalkableStairs(ctx, {
    startX: towerX,
    startZ: 1.8,
    startY: 0,
    endY: deckY,
    width: 3.8,
    runLength: 5.0,
    axis: '-z',
    steps: 18,
    stepMat: stonePierMat,
    railMat: eiffelIronMat,
  });

  // Upper Eiffel Tower Core & Lattice Superstructure (rises from First-Floor Deck y = 4.2m -> 36.4m!)
  // Solid central elevator core on First-Floor Deck so players walk cleanly around it on the deck
  addSolidBox(ctx, towerX, deckY + 2.4, towerZ, 3.8, 4.8, 3.8, eiffelDarkMat, {
    minY: deckY,
    topY: deckY + 4.8,
    blocksSight: true,
  });
  // Glass elevator shaft highlight panels on deck core
  for (const [gx, gz, gw, gd] of [
    [0, 1.94, 2.2, 0.08],
    [0, -1.94, 2.2, 0.08],
    [1.94, 0, 0.08, 2.2],
    [-1.94, 0, 0.08, 2.2],
  ] as Array<[number, number, number, number]>) {
    const gp = new THREE.Mesh(getBoxGeo(gw, 3.8, gd), glassMat);
    gp.position.set(towerX + gx, deckY + 2.1, towerZ + gz);
    ctx.group.add(gp);
  }

  // Interactive Benches & Brass Viewing Telescope on First-Floor Observation Deck
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_deck_bench_w',
    x: towerX - 4.7,
    z: towerZ,
    floorY: deckY,
    rotY: -Math.PI / 2,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Eiffel Deck Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_deck_bench_e',
    x: towerX + 4.7,
    z: towerZ,
    floorY: deckY,
    rotY: Math.PI / 2,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Eiffel Deck Bench',
  });

  // Tapered Upper Eiffel Tower Pylon (2nd Floor Gallery + Soaring Spire + Rotating Golden Beacon)
  const upperTower = new THREE.Group();
  upperTower.position.set(towerX, deckY, towerZ);
  ctx.group.add(upperTower);

  // 4 Tapered Lattice Legs: First Floor (y=0 local) -> Second Floor Gallery (y=9.6 local)
  const midOffBase = 4.6;
  const midOffTop = 2.6;
  const secFloorLocalY = 9.6;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as Array<[number, number]>) {
    const p0 = new THREE.Vector3(sx * midOffBase, 0.2, sz * midOffBase);
    const p1 = new THREE.Vector3(sx * midOffTop, secFloorLocalY, sz * midOffTop);
    const segDir = new THREE.Vector3().subVectors(p1, p0);
    const legMesh = new THREE.Mesh(getBoxGeo(1.18, segDir.length(), 1.18), eiffelIronMat);
    legMesh.position.copy(p0).addScaledVector(segDir, 0.5);
    legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), segDir.clone().normalize());
    legMesh.castShadow = true;
    upperTower.add(legMesh);
  }

  // Horizontal X-brace rings between 1st & 2nd floor
  for (const ly of [3.4, 6.6]) {
    const t = ly / secFloorLocalY;
    const span = (midOffBase * (1 - t) + midOffTop * t) * 2.02;
    const ringN = new THREE.Mesh(getBoxGeo(span, 0.34, 0.34), eiffelDarkMat);
    ringN.position.set(0, ly, -span * 0.5);
    const ringS = new THREE.Mesh(getBoxGeo(span, 0.34, 0.34), eiffelDarkMat);
    ringS.position.set(0, ly, span * 0.5);
    const ringE = new THREE.Mesh(getBoxGeo(0.34, 0.34, span), eiffelDarkMat);
    ringE.position.set(span * 0.5, ly, 0);
    const ringW = new THREE.Mesh(getBoxGeo(0.34, 0.34, span), eiffelDarkMat);
    ringW.position.set(-span * 0.5, ly, 0);
    upperTower.add(ringN, ringS, ringE, ringW);
  }

  // Second-Floor Observation Gallery
  const secDeck = new THREE.Mesh(getBoxGeo(7.6, 0.95, 7.6), eiffelIronMat);
  secDeck.position.y = secFloorLocalY + 0.45;
  secDeck.castShadow = true;
  const secTrim = new THREE.Mesh(getBoxGeo(7.9, 0.16, 7.9), eiffelGoldTrimMat);
  secTrim.position.y = secFloorLocalY + 0.95;
  upperTower.add(secDeck, secTrim);

  // Upper Tapered Spire Shaft (2nd Floor y=10.5 -> Summit y=25.8 local, i.e. 30m world)
  const summitLocalY = 25.8;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as Array<[number, number]>) {
    const p0 = new THREE.Vector3(sx * 2.35, secFloorLocalY + 0.9, sz * 2.35);
    const p1 = new THREE.Vector3(sx * 0.65, summitLocalY, sz * 0.65);
    const segDir = new THREE.Vector3().subVectors(p1, p0);
    const legMesh = new THREE.Mesh(getBoxGeo(0.68, segDir.length(), 0.68), eiffelIronMat);
    legMesh.position.copy(p0).addScaledVector(segDir, 0.5);
    legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), segDir.clone().normalize());
    legMesh.castShadow = true;
    upperTower.add(legMesh);
  }
  // Upper horizontal stiffening bands
  for (const ly of [14.2, 18.2, 22.0]) {
    const t = (ly - secFloorLocalY) / (summitLocalY - secFloorLocalY);
    const span = (2.35 * (1 - t) + 0.65 * t) * 2.08;
    const band = new THREE.Mesh(getBoxGeo(span, 0.3, span), eiffelDarkMat);
    band.position.y = ly;
    upperTower.add(band);
  }

  // Summit Observation Platform, Lantern Cupola & Radio Broadcast Antenna
  const summitDeck = new THREE.Mesh(getBoxGeo(3.4, 0.85, 3.4), eiffelIronMat);
  summitDeck.position.y = summitLocalY + 0.4;
  const summitGold = new THREE.Mesh(getBoxGeo(3.55, 0.14, 3.55), eiffelGoldTrimMat);
  summitGold.position.y = summitLocalY + 0.85;
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.2, 12), eiffelIronMat);
  cupola.position.y = summitLocalY + 1.9;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    eiffelGoldTrimMat,
  );
  dome.position.y = summitLocalY + 3.0;
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 4.4, 8), eiffelDarkMat);
  spireMast.position.y = summitLocalY + 5.6;
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffd260,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), beaconMat);
  beaconOrb.position.y = summitLocalY + 7.9;
  upperTower.add(summitDeck, summitGold, cupola, dome, spireMast, beaconOrb);

  // Rotating Golden Summit Searchlight Beam (iconic Parisian night/twilight beacon!)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = summitLocalY + 2.4;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(1.9, 18, 12, 1, true);
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.rotation.z = Math.PI / 2;
  beamL.position.x = 9.2;
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.rotation.z = -Math.PI / 2;
  beamR.position.x = -9.2;
  beamPivot.add(beamL, beamR);
  upperTower.add(beamPivot);

  // InstancedMesh Golden Eiffel Tower Twinkling Sparkle Lights (1 draw call, 72 bulbs!)
  const sparklePositions: Array<{ x: number; y: number; z: number; phase: number }> = [];
  // Lower & mid legs sparkles
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const ly = 0.6 + t * (secFloorLocalY - 0.8);
    const off = midOffBase * (1 - t) + midOffTop * t + 0.42;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as Array<[number, number]>) {
      sparklePositions.push({
        x: sx * off,
        y: ly,
        z: sz * off,
        phase: i * 1.13 + (sx + 2) * 0.7 + (sz + 2) * 1.9,
      });
    }
  }
  // Upper spire sparkles
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const ly = secFloorLocalY + 1.4 + t * (summitLocalY - secFloorLocalY - 1.8);
    const off = 2.4 * (1 - t) + 0.72 * t + 0.28;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as Array<[number, number]>) {
      sparklePositions.push({
        x: sx * off,
        y: ly,
        z: sz * off,
        phase: i * 1.7 + (sx * 1.3) + (sz * 2.1),
      });
    }
  }
  // Deck perimeter warm lights
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    sparklePositions.push({
      x: Math.cos(a) * 6.9,
      y: 0.25,
      z: Math.sin(a) * 6.9,
      phase: i * 0.9,
    });
  }

  const sparkleGeo = new THREE.OctahedronGeometry(0.16, 0);
  const sparkleMat = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffc847,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const sparkleInstanced = new THREE.InstancedMesh(
    sparkleGeo,
    sparkleMat,
    sparklePositions.length,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sparklePositions.length; i++) {
    const sp = sparklePositions[i];
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    sparkleInstanced.setMatrixAt(i, dummy.matrix);
  }
  sparkleInstanced.instanceMatrix.needsUpdate = true;
  upperTower.add(sparkleInstanced);

  animator.add((elapsed) => {
    beamPivot.rotation.y = elapsed * 0.55;
    beaconMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 3.2) * 0.45;
    for (let i = 0; i < sparklePositions.length; i++) {
      const sp = sparklePositions[i];
      const twinkle = 0.55 + Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.8 + sp.phase), 3) * 0.95;
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.scale.setScalar(twinkle);
      dummy.updateMatrix();
      sparkleInstanced.setMatrixAt(i, dummy.matrix);
    }
    sparkleInstanced.instanceMatrix.needsUpdate = true;
  });

  // ---- CHAMP DE MARS GRAND FOUNTAIN (Center Esplanade at x = 0, z = 12) ----
  buildDecorativeFountain(ctx, animator, 0, 12, 3.0, 0);

  // ---- MANICURED CHAMP DE MARS FRENCH PARTERRE GARDENS (South-West & South-East) ----
  for (const side of [-1, 1]) {
    const gx = side * 19;
    const gz = 25;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), lawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.032, gz);
    lawn.receiveShadow = true;
    ctx.group.add(lawn);

    // Sculpted waist-high boxwood hedges framing each garden with wide open entries for hide-and-seek!
    addSolidBox(ctx, gx - 4.2, 0.82, gz - 5.4, 5.4, 1.64, 0.95, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 4.2, 0.82, gz - 5.4, 5.4, 1.64, 0.95, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx - 4.2, 0.82, gz + 5.4, 5.4, 1.64, 0.95, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 4.2, 0.82, gz + 5.4, 5.4, 1.64, 0.95, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + side * 7.8, 0.82, gz, 0.95, 1.64, 6.2, hedgeMat, { blocksSight: true });

    // Playable Parisian Park Swing inside each Champ de Mars garden lawn!
    buildInteractiveSeat(ctx, extras, {
      id: side < 0 ? 'paris_swing_west' : 'paris_swing_east',
      x: gx,
      z: gz,
      rotY: side < 0 ? Math.PI * 0.15 : -Math.PI * 0.15,
      kind: 'swing',
      color: 0x8b5a34,
      frameColor: 0x1f543d,
      label: 'Champ de Mars Swing',
    });

    ctx.hidingSpots.push(
      { x: gx - side * 5.2, z: gz - 3.6, label: side < 0 ? 'West Parterre Hedge' : 'East Parterre Hedge', kind: 'tree' },
      { x: gx + side * 5.2, z: gz + 3.6, label: side < 0 ? 'West Garden Corner' : 'East Garden Corner', kind: 'tree' },
    );
  }

  // ---- ENTERABLE PARISIAN HAUSSMANN BUILDINGS (ZERO TEMPLES!) ----
  // 1. Café de Paris & Boulangerie (West side, facing East toward Esplanade)
  const cafeRoom = buildEnterableRoom(ctx, {
    id: 'paris_cafe',
    label: 'Café de Paris',
    x: -26,
    z: 12,
    w: 11,
    d: 10,
    h: 5.2,
    doorSide: 'east',
    doorWidth: 2.8,
    wallMat: haussmannWallMat,
    roofMat: slateRoofMat,
    floorMat: chevronWoodMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      // Back bakery pastry display counter along west wall (keeps doorway completely open)
      const counter = new THREE.Mesh(getBoxGeo(1.1, 1.05, 5.8), chevronWoodMat);
      counter.position.set(-4.2, 0.525, 0);
      counter.castShadow = true;
      const glassCase = new THREE.Mesh(getBoxGeo(0.7, 0.65, 3.6), glassMat);
      glassCase.position.set(-4.05, 1.35, 0);
      room.add(counter, glassCase);
      // Striped crimson-and-cream bistro awning over the east facade
      const awningGroup = markLodDetail(new THREE.Group(), 52);
      for (let s = 0; s < 7; s++) {
        const stripe = new THREE.Mesh(
          getBoxGeo(1.55, 0.1, 1.2),
          s % 2 === 0 ? bistroCrimsonMat : creamAwningMat,
        );
        stripe.position.set(6.2, 3.05, -3.6 + s * 1.2);
        stripe.rotation.z = -0.24;
        awningGroup.add(stripe);
      }
      room.add(awningGroup);
    },
  });
  // Solid interior counter collider inside Café de Paris
  ctx.boxes.push({
    minX: -30.8,
    maxX: -29.6,
    minZ: 9.0,
    maxZ: 15.0,
    minY: 0,
    topY: 1.7,
    blocksSight: true,
  });
  const cafeSign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('CAFÉ DE PARIS', 'BOULANGERIE • CROISSANTS', '#2b191d', '#fff6e4', '#e6b85c'),
    }),
  );
  cafeSign.position.set(5.62, 4.35, 0);
  cafeRoom.add(cafeSign);

  // Sidewalk Bistro Tables & Interactive Café Chairs outside Café de Paris (flanking doorway!)
  for (const cz of [8.2, 15.8]) {
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), ashlarPlazaMat);
    tblTop.position.set(-18.5, 0.78, cz);
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.78, 8), parisGreenMat);
    tblLeg.position.set(-18.5, 0.39, cz);
    ctx.group.add(tblTop, tblLeg);
    ctx.circles.push({ x: -18.5, z: cz, radius: 0.65, blocksSight: false });

    buildInteractiveSeat(ctx, extras, {
      id: cz < 12 ? 'paris_cafe_chair_n' : 'paris_cafe_chair_s',
      x: -18.5,
      z: cz < 12 ? cz - 1.15 : cz + 1.15,
      rotY: cz < 12 ? 0 : Math.PI,
      kind: 'chair',
      color: 0xa62632,
      frameColor: 0x262c34,
      label: 'Parisian Café Chair',
    });
  }

  // 2. Galerie Paris – Art & Souvenir Boutique (East side, facing West toward Esplanade)
  const galleryRoom = buildEnterableRoom(ctx, {
    id: 'paris_gallery',
    label: 'Galerie Paris',
    x: 26,
    z: 12,
    w: 11,
    d: 10,
    h: 5.2,
    doorSide: 'west',
    doorWidth: 2.8,
    wallMat: haussmannWallMat,
    roofMat: slateRoofMat,
    floorMat: ashlarPlazaMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      // Framed Parisian artwork panels along north & south walls
      const frameMat = eiffelGoldTrimMat;
      const artColors = [0x2b598a, 0xd98a3c, 0x3b7856, 0x8a3d52];
      for (let i = 0; i < 4; i++) {
        const frame = new THREE.Mesh(getBoxGeo(1.75, 1.35, 0.1), frameMat);
        const canvas = new THREE.Mesh(
          getBoxGeo(1.5, 1.1, 0.13),
          new THREE.MeshStandardMaterial({ color: artColors[i], roughness: 0.6 }),
        );
        const sideZ = i < 2 ? -4.75 : 4.75;
        const posX = i % 2 === 0 ? -1.8 : 1.8;
        frame.position.set(posX, 2.2, sideZ);
        canvas.position.set(posX, 2.2, sideZ);
        room.add(frame, canvas);
      }
      // Curator desk against east back wall
      const desk = new THREE.Mesh(getBoxGeo(1.0, 0.92, 3.2), chevronWoodMat);
      desk.position.set(3.8, 0.46, 0);
      room.add(desk);
    },
  });
  ctx.boxes.push({
    minX: 29.3,
    maxX: 30.3,
    minZ: 10.4,
    maxZ: 13.6,
    minY: 0,
    topY: 1.0,
    blocksSight: false,
  });
  // Interactive Spinning Curator Office Chair inside Galerie Paris!
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_gallery_spin_chair',
    x: 28.4,
    z: 12,
    rotY: -Math.PI / 2,
    kind: 'spin_chair',
    color: 0x1f4f6b,
    frameColor: 0x2a313b,
    label: 'Curator Swivel Chair',
  });
  const gallerySign = new THREE.Mesh(
    getBoxGeo(0.14, 1.05, 6.2),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('GALERIE PARIS', 'ART & EIFFEL SOUVENIRS', '#1b2b44', '#f8fafc', '#e6b85c'),
    }),
  );
  gallerySign.position.set(-5.62, 4.35, 0);
  galleryRoom.add(gallerySign);

  // 3. Seine Riverside Tourist Pavilion (North-West, door facing South)
  const seinePavilion = buildEnterableRoom(ctx, {
    id: 'paris_seine_pavilion',
    label: 'Seine Tourist Pavilion',
    x: -26,
    z: -18,
    w: 10,
    d: 9,
    h: 4.6,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: haussmannWallMat,
    roofMat: slateRoofMat,
    floorMat: ashlarPlazaMat,
    minimapKind: 'house',
  });
  const seineSign = new THREE.Mesh(
    getBoxGeo(5.6, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('SEINE PAVILION', 'TOURIST INFO & MAPS', '#1d4d3e', '#f8fafc', '#f5c76b'),
    }),
  );
  seineSign.position.set(0, 3.85, 4.6);
  seinePavilion.add(seineSign);
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_seine_sofa',
    x: -26,
    z: -20.8,
    rotY: 0,
    kind: 'sofa',
    color: 0x2d5e7a,
    frameColor: 0x3b2d22,
    label: 'Pavilion Lounge Sofa',
  });

  // 4. Métro Champ de Mars Pavilion (North-East, door facing South)
  const metroPavilion = buildEnterableRoom(ctx, {
    id: 'paris_metro_station',
    label: 'Métro Tour Eiffel',
    x: 26,
    z: -18,
    w: 10,
    d: 9,
    h: 4.6,
    doorSide: 'south',
    doorWidth: 2.6,
    wallMat: haussmannWallMat,
    roofMat: parisGreenMat,
    floorMat: ashlarPlazaMat,
    minimapKind: 'house',
  });
  const metroSign = new THREE.Mesh(
    getBoxGeo(5.8, 0.95, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('MÉTRO • TOUR EIFFEL', 'CHAMP DE MARS LINE 6', '#164531', '#fef9e7', '#f0c45c'),
    }),
  );
  metroSign.position.set(0, 3.85, 4.6);
  metroPavilion.add(metroSign);
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_metro_bench',
    x: 26,
    z: -20.8,
    rotY: 0,
    kind: 'bench',
    color: 0x855938,
    frameColor: 0x1f543d,
    label: 'Métro Waiting Bench',
  });

  // ---- ICONIC PARISIAN MORRIS COLUMNS (COLONNES MORRIS), BENCHES, LAMPS & TREES ----
  const morrisCoords: Array<[number, number]> = [
    [-14.5, 4.0],
    [14.5, 4.0],
    [-14.5, 19.5],
    [14.5, 19.5],
  ];
  const posterMat = new THREE.MeshStandardMaterial({
    color: 0xf4e3b8,
    roughness: 0.65,
  });
  for (const [mx, mz] of morrisCoords) {
    const col = new THREE.Group();
    col.position.set(mx, 0, mz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.48, 12), parisGreenMat);
    base.position.y = 0.24;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.55, 12), posterMat);
    drum.position.y = 1.72;
    drum.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 0.35, 12), parisGreenMat);
    cap.position.y = 3.12;
    const domeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      parisGreenMat,
    );
    domeCap.position.y = 3.28;
    col.add(base, drum, cap, domeCap);
    ctx.group.add(col);
    ctx.circles.push({ x: mx, z: mz, radius: 0.92, blocksSight: true });
  }

  // Interactive Park Benches along Champ de Mars Esplanade & Seine Waterfront
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_esplanade_bench_w',
    x: -7.5,
    z: 18.0,
    rotY: Math.PI / 2,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Champ de Mars Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_esplanade_bench_e',
    x: 7.5,
    z: 18.0,
    rotY: -Math.PI / 2,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Champ de Mars Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_seine_bench_w',
    x: -22.0,
    z: -32.2,
    rotY: 0,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Seine Riverfront Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'paris_seine_bench_e',
    x: 22.0,
    z: -32.2,
    rotY: 0,
    kind: 'bench',
    color: 0x7c5333,
    frameColor: 0x1f543d,
    label: 'Seine Riverfront Bench',
  });

  // Warm Golden Parisian Street Lamps lining the Esplanade & Seine
  const lampCoords: Array<[number, number]> = [
    [-7.5, 5.5],
    [7.5, 5.5],
    [-7.5, 25.5],
    [7.5, 25.5],
    [-22.0, -25.5],
    [22.0, -25.5],
    [-36.0, 4.0],
    [36.0, 4.0],
  ];
  for (const [lx, lz] of lampCoords) {
    addModernLamp(ctx, lx, lz, 4.8, true);
  }

  // Parisian Chestnut & Plane Avenue Trees framing the Champ de Mars
  const treeCoords: Array<[number, number, number, number?]> = [
    [-35, 24, 1.15],
    [35, 24, 1.15],
    [-35, -4, 1.1],
    [35, -4, 1.1],
    [-37, -24, 1.12],
    [37, -24, 1.12],
    [-34, 34, 1.05, 0x4b8744],
    [34, 34, 1.05, 0x4b8744],
    [-19, -28, 1.08],
    [19, -28, 1.08],
  ];
  for (const [tx, tz, sc, tint] of treeCoords) {
    addModernTree(ctx, tx, tz, { scale: sc, blossomColor: tint });
  }

  // Decorative Wrought-Iron Perimeter Park Boundary (East, West, South — clean enclosed feel)
  addSolidBox(ctx, -43.5, 0.9, 4, 0.7, 1.8, 76, parisGreenMat, { blocksSight: false });
  addSolidBox(ctx, 43.5, 0.9, 4, 0.7, 1.8, 76, parisGreenMat, { blocksSight: false });
  addSolidBox(ctx, -24, 0.9, 41.5, 39, 1.8, 0.7, parisGreenMat, { blocksSight: false });
  addSolidBox(ctx, 24, 0.9, 41.5, 39, 1.8, 0.7, parisGreenMat, { blocksSight: false });
  // Grand Champ de Mars South Ornamental Gate Arch at (0, 41.5)
  addSolidBox(ctx, -4.4, 2.2, 41.5, 1.2, 4.4, 1.2, stonePierMat, { blocksSight: true });
  addSolidBox(ctx, 4.4, 2.2, 41.5, 1.2, 4.4, 1.2, stonePierMat, { blocksSight: true });
  const southArchBeam = markLodDetail(
    new THREE.Mesh(getBoxGeo(10.4, 0.65, 1.3), parisGreenMat),
    55,
  );
  southArchBeam.position.set(0, 4.55, 41.5);
  ctx.group.add(southArchBeam);
  // Subtle stop collider closing the south gate so players stay neatly inside Champ de Mars
  ctx.boxes.push({
    minX: -4.2,
    maxX: 4.2,
    minZ: 41.2,
    maxZ: 42.2,
    minY: 0,
    topY: 2.2,
    blocksSight: false,
  });

  // Minimap Landmark Markers
  ctx.landmarks.push(
    { x: towerX, z: towerZ, radius: 7.5, kind: 'courtyard' },
    { x: 0, z: 12, radius: 3.1, kind: 'well' },
    { x: -19, z: 25, radius: 7.0, kind: 'garden' },
    { x: 19, z: 25, radius: 7.0, kind: 'garden' },
  );

  // Additional Hiding Spots around Eiffel Piers, Morris Columns, and Seine Bookstalls
  ctx.hidingSpots.push(
    { x: -10.4, z: -17.2, label: 'NW Eiffel Stone Pier', kind: 'wall' },
    { x: 10.4, z: -17.2, label: 'NE Eiffel Stone Pier', kind: 'wall' },
    { x: -10.4, z: -2.8, label: 'SW Eiffel Stone Pier', kind: 'wall' },
    { x: 10.4, z: -2.8, label: 'SE Eiffel Stone Pier', kind: 'wall' },
    { x: -14.0, z: -32.2, label: 'Seine West Bookstall', kind: 'gully' },
    { x: 14.0, z: -32.2, label: 'Seine East Bookstall', kind: 'gully' },
    { x: -16.8, z: 4.0, label: 'West Morris Column', kind: 'tree' },
    { x: 16.8, z: 4.0, label: 'East Morris Column', kind: 'tree' },
    { x: 0, z: -10.0, label: 'Under Eiffel Vault Arch', kind: 'gully' },
  );

  // Unobstructed AI Patrol Points across Champ de Mars, Seine Promenade, and Parisian Cafés
  ctx.patrolPoints.push(
    new THREE.Vector3(0, 0, 22),
    new THREE.Vector3(0, 0, 5),
    new THREE.Vector3(0, 0, -10),
    new THREE.Vector3(-12, 0, -10),
    new THREE.Vector3(12, 0, -10),
    new THREE.Vector3(-16, 0, 12),
    new THREE.Vector3(16, 0, 12),
    new THREE.Vector3(-26, 0, -6),
    new THREE.Vector3(26, 0, -6),
    new THREE.Vector3(-10, 0, -26),
    new THREE.Vector3(10, 0, -26),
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
    pondWater: seineWater,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 0, 18],
      previewCamPos: [15, 10.5, 29],
      previewLookAt: [0, 12, -10],
      seeker: [0, 22.0, Math.PI],
      hiders: [
        [-10.0, 2.0, 0.5],
        [10.0, 2.0, -0.5],
        [-10.0, -22.0, 2.5],
        [10.0, -22.0, -2.5],
        [-16.0, 12.0, 1.57],
        [16.0, 12.0, -1.57],
        [-14.0, 34.0, 0.4],
        [14.0, 34.0, -0.4],
        [-26.0, -6.0, 0.0],
        [26.0, -6.0, 0.0],
      ],
    },
  };
}
