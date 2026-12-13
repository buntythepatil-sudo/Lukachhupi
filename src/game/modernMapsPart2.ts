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
  buildElevatedFloorSlab,
  buildEnterableRoom,
  buildInteractiveDoor,
  buildInteractiveSeat,
  buildWalkableStairs,
  buildWorkingEscalator,
  createArchitecturalMetalMaterial,
  createArchitecturalStoneMaterial,
  createArchitecturalWallMaterial,
  createArchitecturalWoodMaterial,
  createMapContext,
  createMarbleTileMaterial,
  createModernExtras,
  createModernGlassMaterial,
  createNaturalLawnMaterial,
  getBoxGeo,
  makeSignTexture,
  markLodDetail,
} from './modernMapHelpers';

// ============================================================================
// LEVEL 19: INTERNATIONAL AIRPORT TERMINAL
// ============================================================================
export function buildInternationalAirportMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(56, '#dce2e8');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const terminalFloorMat = createMarbleTileMaterial('#ebe3d5', '#cfc4b2', 22);
  const tarmacMat = createArchitecturalStoneMaterial('#363b43', '#292e36', 14);
  const wallMat = createArchitecturalWallMaterial('#7390ad', '#54708d', 10);
  const wallNavyBandMat = createArchitecturalWallMaterial('#1f3854', '#16293f', 10, 0.52);
  const ceilingDeckMat = createArchitecturalWallMaterial('#eef3f8', '#d2dce6', 12);
  const steelMat = createArchitecturalMetalMaterial('#5e6978', 0.78, 0.28);
  const blueAccentMat = new THREE.MeshStandardMaterial({ color: 0x1a4b88, roughness: 0.36, metalness: 0.18, envMapIntensity: 1.1 });
  const deskMat = createArchitecturalWoodMaterial('#394d61', '#273645', 3);
  const glassMat = createModernGlassMaterial(0x9bd7f2, 0.32);

  addGroundPlane(ctx, 130, terminalFloorMat);

  // Exterior Airport Tarmac & Runway Apron visible outside the giant North panoramic glass windows
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(140, 42), tarmacMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, 0.03, -44);
  ctx.group.add(tarmac);

  // Yellow tarmac taxiway line
  const taxiLine = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 }),
  );
  taxiLine.rotation.x = -Math.PI / 2;
  taxiLine.position.set(0, 0.05, -42);
  ctx.group.add(taxiLine);

  // Giant Panoramic Glass Curtain Wall facing Tarmac (z = -24.5, soaring 14.2m terminal height!)
  const terminalH = 14.2;
  const curtainGlass = new THREE.Mesh(getBoxGeo(82, terminalH, 0.25), glassMat);
  curtainGlass.position.set(0, terminalH * 0.5, -24.5);
  ctx.group.add(curtainGlass);
  ctx.boxes.push({
    minX: -41,
    maxX: 41,
    minZ: -25.1,
    maxZ: -24.0,
    minY: 0,
    topY: terminalH,
    blocksSight: false,
  });
  for (let mx = -36; mx <= 36; mx += 9) {
    const mullion = new THREE.Mesh(getBoxGeo(0.36, terminalH + 0.4, 0.48), steelMat);
    mullion.position.set(mx, (terminalH + 0.4) * 0.5, -24.5);
    ctx.group.add(mullion);
  }

  // ---- SCENERY-ONLY PARKED PASSENGER AIRCRAFT OUTSIDE WINDOWS (2 Jets) ----
  const buildParkedAircraft = (ax: number, az: number, rotY: number, liveryColor: number) => {
    const plane = new THREE.Group();
    plane.position.set(ax, 2.75, az);
    plane.rotation.y = rotY;
    ctx.group.add(plane);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafd, roughness: 0.2, metalness: 0.24, envMapIntensity: 1.4 });
    const liveryMat = new THREE.MeshStandardMaterial({ color: liveryColor, roughness: 0.28, metalness: 0.22, envMapIntensity: 1.25 });
    const wingMat = createArchitecturalMetalMaterial('#d4dce5', 0.65, 0.32);
    const cockpitGlassMat = createModernGlassMaterial(0x162438, 0.88);
    const intakeMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.6, metalness: 0.4 });

    // Fuselage + tapered nose cone + cockpit windshield
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 22, 18), whiteMat);
    body.rotation.x = Math.PI / 2;
    plane.add(body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), whiteMat);
    nose.scale.set(1, 1, 2.2);
    nose.position.z = 11.2;
    const windshield = new THREE.Mesh(getBoxGeo(2.0, 0.62, 1.35), cockpitGlassMat);
    windshield.position.set(0, 0.72, 11.6);
    plane.add(nose, windshield);
    const stripe = new THREE.Mesh(getBoxGeo(3.56, 0.45, 21.5), liveryMat);
    stripe.position.y = -0.15;
    const windowBand = new THREE.Mesh(getBoxGeo(3.54, 0.26, 18.2), cockpitGlassMat);
    windowBand.position.set(0, 0.46, 0.2);
    plane.add(stripe, windowBand);

    // Swept main wings + blended winglets + twin turbofan jet engines
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(getBoxGeo(13.8, 0.3, 4.1), wingMat);
      wing.position.set(side * 7.2, -0.35, -0.5);
      wing.rotation.y = side * -0.26;
      const winglet = new THREE.Mesh(getBoxGeo(0.24, 1.8, 1.4), liveryMat);
      winglet.position.set(side * 13.7, 0.52, -2.2);
      winglet.rotation.z = side * -0.22;
      plane.add(wing, winglet);

      const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.68, 3.2, 14), liveryMat);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(side * 5.2, -1.1, 0.8);
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.14, 12), intakeMat);
      intake.rotation.x = Math.PI / 2;
      intake.position.set(side * 5.2, -1.1, 2.42);
      plane.add(engine, intake);
    }

    // Vertical tailfin & horizontal stabilizers
    const tail = new THREE.Mesh(getBoxGeo(0.32, 5.5, 3.8), liveryMat);
    tail.position.set(0, 3.2, -10.2);
    tail.rotation.x = -0.24;
    const hStab = new THREE.Mesh(getBoxGeo(8.2, 0.22, 2.1), wingMat);
    hStab.position.set(0, 0.5, -10.5);
    plane.add(tail, hStab);

    // Landing gear struts + rubber wheels
    for (const [gx, gz] of [[0, 7.5], [-2.4, -1.5], [2.4, -1.5]]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), steelMat);
      strut.position.set(gx, -1.8, gz);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 10), intakeMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(gx, -2.55, gz);
      plane.add(strut, wheel);
    }

    // Glass-sided jetbridge connecting terminal window to aircraft door (scenery)
    const bridge = new THREE.Mesh(getBoxGeo(2.4, 2.4, 11.5), steelMat);
    bridge.position.set(-2.5, 0.3, 14.5);
    plane.add(bridge);

    // Solid fuselage & jet engine colliders so parked aircraft are never hollow
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    for (const lz of [-9, -4.5, 0, 4.5, 9]) {
      ctx.circles.push({
        x: ax + lz * sinY,
        z: az + lz * cosY,
        radius: 2.0,
        blocksSight: true,
      });
    }
    for (const side of [-1, 1]) {
      const lx = side * 5.2;
      const lz = 0.8;
      ctx.circles.push({
        x: ax + lx * cosY + lz * sinY,
        z: az - lx * sinY + lz * cosY,
        radius: 1.3,
        blocksSight: true,
      });
    }
  };
  buildParkedAircraft(-18, -42, 0.14, 0x1d4ed8);
  buildParkedAircraft(20, -44, -0.18, 0xd97706);

  // Soaring curved steel terminal roof arches & skylight ceiling strips overhead (14.6m height, LOD detail)
  const roofArches = markLodDetail(new THREE.Group(), 92);
  const terminalLedMat = new THREE.MeshStandardMaterial({
    color: 0xf6fbff,
    emissive: 0xdbeeff,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  // Enclosed vaulted bright acoustic ceiling deck above steel trusses so roof, walls & floor read distinctly
  const ceilingDeck = new THREE.Mesh(getBoxGeo(82, 0.38, 62), ceilingDeckMat);
  ceilingDeck.position.set(0, terminalH + 0.85, 6.2);
  roofArches.add(ceilingDeck);
  for (let rz = -18; rz <= 30; rz += 12) {
    const truss = new THREE.Mesh(getBoxGeo(80, 0.65, 0.68), steelMat);
    truss.position.set(0, terminalH + 0.4, rz);
    const led = new THREE.Mesh(getBoxGeo(58, 0.12, 0.28), terminalLedMat);
    led.position.set(0, terminalH + 0.02, rz);
    roofArches.add(truss, led);
  }
  // Concourse architectural lighting pools illuminating check-in, security & gate lounges
  for (const lx of [-15, 15]) {
    const concourseLight = new THREE.PointLight(0xf2f8ff, 1.85, 52, 1.3);
    concourseLight.position.set(lx, 12.2, 6);
    ctx.group.add(concourseLight);
  }
  // Architectural aviation-navy upper frieze & lower dado accent strips along terminal perimeter
  for (const [bx, bz, bw, bd] of [
    [0, 36.4, 80, 0.18],
    [-39.9, 6.2, 0.18, 61],
    [39.9, 6.2, 0.18, 61],
  ] as Array<[number, number, number, number]>) {
    const dado = new THREE.Mesh(getBoxGeo(bw, 1.4, bd), wallNavyBandMat);
    dado.position.set(bx, 0.7, bz);
    const topBand = new THREE.Mesh(getBoxGeo(bw, 2.2, bd), wallNavyBandMat);
    topBand.position.set(bx, terminalH - 1.1, bz);
    roofArches.add(dado, topBand);
  }
  ctx.group.add(roofArches);

  // Terminal Side & South Enclosing Walls (14.2m soaring concourse)
  addSolidBox(ctx, 0, terminalH * 0.5, 37, 82, terminalH, 1.0, wallMat, { blocksSight: true });
  addSolidBox(ctx, -40.5, terminalH * 0.5, 6.2, 1.0, terminalH, 62.5, wallMat, { blocksSight: true });
  addSolidBox(ctx, 40.5, terminalH * 0.5, 6.2, 1.0, terminalH, 62.5, wallMat, { blocksSight: true });

  // Main Concourse Walkways on minimap
  addRoadSegment(ctx, 0, 6, 12, 58, 0, terminalFloorMat);
  addRoadSegment(ctx, 0, -6, 74, 12, 0, terminalFloorMat);
  addRoadSegment(ctx, 0, 18, 74, 10, 0, terminalFloorMat);

  // ---- CHECK-IN COUNTER ISLANDS (South Concourse) ----
  const checkInSignTex = makeSignTexture('CHECK-IN COUNTERS A1–B8', 'INTERNATIONAL DEPARTURES', '#0f2544', '#ffffff', '#38bdf8');
  const checkInSign = new THREE.Mesh(
    getBoxGeo(12, 1.5, 0.2),
    new THREE.MeshStandardMaterial({ map: checkInSignTex, roughness: 0.35 }),
  );
  checkInSign.position.set(0, 4.8, 25.5);
  ctx.group.add(checkInSign);

  for (const cx of [-20, -6.5, 6.5, 20]) {
    addSolidBox(ctx, cx, 0.65, 25.5, 7.6, 1.3, 1.7, deskMat, { blocksSight: true });
    // Overhead backlit desk monitor strip
    const monitor = new THREE.Mesh(getBoxGeo(6.8, 0.65, 0.18), blueAccentMat);
    monitor.position.set(cx, 2.3, 25.5);
    ctx.group.add(monitor);
    ctx.hidingSpots.push({ x: cx, z: 27.6, label: 'Behind Check-In Counter', kind: 'wall' });
  }

  // ---- SECURITY CHECKPOINT ARCHES & X-RAY CONVEYORS (Mid Concourse) ----
  const secSignTex = makeSignTexture('SECURITY CHECK', 'BOARDING PASS & CABIN BAG SCREENING', '#1e293b', '#f8fafc', '#facc15');
  const secSign = new THREE.Mesh(
    getBoxGeo(9.5, 1.3, 0.2),
    new THREE.MeshStandardMaterial({ map: secSignTex, roughness: 0.4 }),
  );
  secSign.position.set(0, 4.6, 8.5);
  ctx.group.add(secSign);

  for (const sx of [-18, -6, 6, 18]) {
    // X-ray scanner belt block (solid cover)
    addSolidBox(ctx, sx - 1.6, 0.68, 8.5, 1.4, 1.36, 4.2, steelMat, { blocksSight: true });
    // Walk-through metal detector arch (passable!)
    const leftPost = new THREE.Mesh(getBoxGeo(0.24, 2.4, 0.6), steelMat);
    leftPost.position.set(sx + 0.5, 1.2, 8.5);
    const rightPost = new THREE.Mesh(getBoxGeo(0.24, 2.4, 0.6), steelMat);
    rightPost.position.set(sx + 2.1, 1.2, 8.5);
    const archTop = new THREE.Mesh(getBoxGeo(1.85, 0.28, 0.62), blueAccentMat);
    archTop.position.set(sx + 1.3, 2.45, 8.5);
    ctx.group.add(leftPost, rightPost, archTop);
    ctx.hidingSpots.push({ x: sx - 2.9, z: 8.5, label: 'Behind Security Scanner', kind: 'wall' });
  }

  // ---- DEPARTURE LOUNGES (North Concourse near Panoramic Windows) ----
  const depSignTex = makeSignTexture('GATES 1 – 6  •  DEPARTURES', 'MUMBAI • DELHI • LONDON • NEW YORK • RIO', '#0b192c', '#f8fafc', '#4ade80');
  const depSign = new THREE.Mesh(
    getBoxGeo(13, 1.75, 0.22),
    new THREE.MeshStandardMaterial({ map: depSignTex, roughness: 0.3 }),
  );
  depSign.position.set(0, 8.4, -21.8);
  ctx.group.add(depSign);

  // ---- ELEVATED SKY-LOUNGE MEZZANINE & WORKING CLIMBABLE AIRPORT ESCALATORS ----
  const F2 = 4.6;
  const skyDeckFloorMat = createMarbleTileMaterial('#dbe4ef', '#b8c7d9', 14);
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -16.5,
    w: 32,
    d: 11,
    floorY: F2,
    mat: skyDeckFloorMat,
    supportPillars: true,
    pillarMat: steelMat,
  });

  // Panoramic Glass Railings around Sky-Lounge Mezzanine (central 7.2m gap at z = -11.1 for twin escalators!)
  addGlassRailing(ctx, 0, -21.9, 31.6, 0.14, F2, 0x38bdf8);
  addGlassRailing(ctx, -15.9, -16.5, 0.14, 10.8, F2, 0x38bdf8);
  addGlassRailing(ctx, 15.9, -16.5, 0.14, 10.8, F2, 0x38bdf8);
  addGlassRailing(ctx, -9.8, -11.1, 12.2, 0.14, F2, 0x38bdf8);
  addGlassRailing(ctx, 9.8, -11.1, 12.2, 0.14, F2, 0x38bdf8);

  const skySignTex = makeSignTexture('SKY-LOUNGE DECK  •  LEVEL 2', 'ESCALATOR ACCESS • PANORAMIC RUNWAY VIEW', '#0f2544', '#f8fafc', '#38bdf8');
  const skySign = new THREE.Mesh(
    getBoxGeo(10.5, 1.25, 0.2),
    new THREE.MeshStandardMaterial({ map: skySignTex, roughness: 0.32 }),
  );
  skySign.position.set(0, F2 + 3.0, -11.1);
  ctx.group.add(skySign);

  // Airport UP Escalator: Ground Concourse (z = -2.0, y = 0) -> Sky-Lounge Mezzanine (z = -11.2, y = 4.6)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'air_esc_up',
    startX: -1.9,
    startZ: -2.0,
    startY: 0,
    endY: F2,
    runLength: 9.2,
    width: 2.3,
    axis: '-z',
    direction: 'up',
    speed: 2.55,
    accentColor: 0x38bdf8,
    label: 'Airport Sky-Lounge Up Escalator',
  });

  // Airport DOWN Escalator: Sky-Lounge Mezzanine (z = -11.2, y = 4.6) -> Ground Concourse (z = -2.0, y = 0)
  buildWorkingEscalator(ctx, animator, extras, {
    id: 'air_esc_down',
    startX: 1.9,
    startZ: -2.0,
    startY: 0,
    endY: F2,
    runLength: 9.2,
    width: 2.3,
    axis: '-z',
    direction: 'down',
    speed: 2.55,
    accentColor: 0xf59e0b,
    label: 'Airport Sky-Lounge Down Escalator',
  });

  // Sky-Lounge Mezzanine seating & espresso counters overlooking parked jets
  for (const [lx, sideLabel, idSuffix] of [
    [-9.5, 'West Sky-Lounge', 'w'],
    [9.5, 'East Sky-Lounge', 'e'],
  ] as Array<[number, string, string]>) {
    buildInteractiveSeat(ctx, extras, {
      id: `air_sky_sofa_${idSuffix}`,
      x: lx,
      z: -18.5,
      floorY: F2,
      rotY: Math.PI,
      kind: 'sofa',
      color: 0x0f4c81,
      label: `${sideLabel} Runway Sofa`,
    });
    const counterX = lx < 0 ? -11.5 : 11.5;
    addSolidBox(ctx, counterX, F2 + 0.62, -13.8, 4.4, 1.24, 1.3, deskMat, {
      minY: F2,
      topY: F2 + 1.24,
      blocksSight: true,
    });
    buildInteractiveSeat(ctx, extras, {
      id: `air_sky_spin_${idSuffix}`,
      x: lx < 0 ? -7.2 : 7.2,
      z: -14.8,
      floorY: F2,
      rotY: 0,
      kind: 'spin_chair',
      color: 0x0284c7,
      label: `${sideLabel} Swivel Chair`,
    });
    ctx.hidingSpots.push({
      x: counterX,
      z: -15.4,
      label: `Behind ${sideLabel} Bar`,
      kind: 'wall',
    });
  }

  // Boarding gate podiums & rows of sit-able departure lounge benches/chairs/sofas
  for (const [gx, gz, idx] of [[-24, -17, 1], [-8, -17, 2], [8, -17, 3], [24, -17, 4]]) {
    addSolidBox(ctx, gx, 0.65, gz - 3.0, 2.8, 1.3, 1.2, blueAccentMat, { blocksSight: false });
    buildInteractiveSeat(ctx, extras, {
      id: `air_gate_bench_${idx}`,
      x: gx,
      z: gz + 1.5,
      rotY: Math.PI,
      kind: 'bench',
      color: 0x334155,
      label: `Gate ${idx} Waiting Bench`,
    });
    buildInteractiveSeat(ctx, extras, {
      id: `air_gate_sofa_${idx}`,
      x: gx,
      z: gz + 4.4,
      rotY: 0,
      kind: 'sofa',
      color: 0x1e4e8c,
      label: `Gate ${idx} Lounge Sofa`,
    });
  }

  // ---- ARRIVAL HALL & CLIMBABLE MOVING BAGGAGE CLAIM CAROUSEL (East Wing) ----
  const bagBeltMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.72 });
  const bagYellowTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.45,
    metalness: 0.12,
  });
  const bagSlatMat = createArchitecturalMetalMaterial('#475569', 0.65, 0.38);
  const carouselCenterX = 29;
  const carouselCenterZ = 14;

  // Three gentle climbable steps (0 -> 0.28 -> 0.56 -> 0.84, all <= 0.30m MAX_STEP_UP_HEIGHT!)
  // so players can climb straight onto the moving luggage conveyor belt from any side!
  addSolidBox(ctx, carouselCenterX, 0.14, carouselCenterZ, 7.1, 0.28, 12.9, steelMat, {
    blocksSight: false,
    climbable: true,
    topY: 0.28,
  });
  addSolidBox(ctx, carouselCenterX, 0.28, carouselCenterZ, 6.65, 0.56, 12.45, bagYellowTrimMat, {
    blocksSight: false,
    climbable: true,
    topY: 0.56,
  });
  addSolidBox(ctx, carouselCenterX, 0.42, carouselCenterZ, 6.2, 0.84, 12.0, bagBeltMat, {
    blocksSight: false,
    climbable: true,
    topY: 0.84,
  });
  // Raised brushed-steel center luggage island (step-up +0.28m to y = 1.12m)
  addSolidBox(ctx, carouselCenterX, 0.98, carouselCenterZ, 2.5, 0.28, 8.2, steelMat, {
    minY: 0.84,
    topY: 1.12,
    blocksSight: false,
    climbable: true,
  });

  // Overhead illuminated Baggage Claim sign
  const bagSignTex = makeSignTexture('BAGGAGE CLAIM  •  BELT 4', 'CLIMB & RIDE MOVING CONVEYOR', '#0f2544', '#f8fafc', '#facc15');
  const bagSign = new THREE.Mesh(
    getBoxGeo(5.8, 1.0, 0.18),
    new THREE.MeshStandardMaterial({ map: bagSignTex, roughness: 0.32 }),
  );
  bagSign.position.set(carouselCenterX, 3.85, carouselCenterZ);
  bagSign.rotation.y = Math.PI / 2;
  ctx.group.add(bagSign);

  // Moving metallic conveyor belt slats cycling visibly along the top of the luggage belt
  const slatCount = 16;
  const slats: Array<{ mesh: THREE.Mesh; offset: number }> = [];
  const slatGeo = getBoxGeo(0.75, 0.03, 0.18);
  for (let i = 0; i < slatCount; i++) {
    const slat = new THREE.Mesh(slatGeo, bagSlatMat);
    ctx.group.add(slat);
    slats.push({ mesh: slat, offset: i / slatCount });
  }

  // Animated multi-part hard-shell suitcases looping along the baggage claim belt
  const suitcaseColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed, 0x0f766e];
  const suitcases: Array<{ mesh: THREE.Object3D; offset: number }> = [];
  for (let i = 0; i < 6; i++) {
    const bagG = new THREE.Group();
    const body = new THREE.Mesh(
      getBoxGeo(0.84, 0.56, 0.44),
      new THREE.MeshStandardMaterial({ color: suitcaseColors[i], roughness: 0.35, metalness: 0.14, envMapIntensity: 1.1 }),
    );
    body.castShadow = true;
    const handle = new THREE.Mesh(getBoxGeo(0.28, 0.14, 0.06), steelMat);
    handle.position.set(0, 0.34, 0);
    const strap = new THREE.Mesh(getBoxGeo(0.86, 0.08, 0.46), bagBeltMat);
    bagG.add(body, handle, strap);
    ctx.group.add(bagG);
    suitcases.push({ mesh: bagG, offset: i / 6 });
  }
  const beltAngularRate = 0.12 * Math.PI * 2;
  animator.add((elapsed) => {
    for (const s of suitcases) {
      const t = ((elapsed * 0.12 + s.offset) % 1) * Math.PI * 2;
      s.mesh.position.set(
        carouselCenterX + Math.cos(t) * 2.35,
        1.12,
        carouselCenterZ + Math.sin(t) * 5.05,
      );
      s.mesh.rotation.y = -t;
    }
    for (const sl of slats) {
      const t = ((elapsed * 0.12 + sl.offset) % 1) * Math.PI * 2;
      sl.mesh.position.set(
        carouselCenterX + Math.cos(t) * 2.35,
        0.855,
        carouselCenterZ + Math.sin(t) * 5.05,
      );
      sl.mesh.rotation.y = -t;
    }
  });
  const baggageBeltPlatform = {
    id: 'air_baggage_conveyor',
    centerX: carouselCenterX,
    centerZ: carouselCenterZ,
    radius: 3.2,
    radiusZ: 6.1,
    surfaceY: 0.84,
    angularSpeed: -beltAngularRate,
    rotateYaw: false,
    label: 'Baggage Claim Conveyor Belt',
  };
  ctx.hidingSpots.push({ x: 33.8, z: 14, label: 'Behind Baggage Carousel', kind: 'wall' });
  ctx.hidingSpots.push({ x: 29, z: 14, label: 'On Baggage Claim Island', kind: 'wall' });

  // ---- ENTERABLE AIRPORT RESTAURANTS, DUTY-FREE & LOUNGE (DISTINCT ROOFS & INTERIOR FLOORS) ----
  const shopOakFloorMat = createArchitecturalWoodMaterial('#845a38', '#5e3d23', 6);
  const loungeSlateFloorMat = createArchitecturalStoneMaterial('#566373', '#3e4a58', 6);
  const dutyRoofMat = createArchitecturalMetalMaterial('#1e334d', 0.56, 0.34);
  const cafeRoofMat = createArchitecturalMetalMaterial('#6b3c28', 0.54, 0.36);
  const vipRoofMat = createArchitecturalMetalMaterial('#214a3e', 0.54, 0.36);
  buildEnterableRoom(ctx, {
    id: 'air-duty-free',
    label: 'Skyline Duty-Free Shop',
    x: -31,
    z: -4,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#d9c29e', '#b59b75', 5),
    roofMat: dutyRoofMat,
    floorMat: loungeSlateFloorMat,
    minimapKind: 'market',
  });
  buildEnterableRoom(ctx, {
    id: 'air-restaurant',
    label: 'Cloud Nine Airport Café',
    x: -31,
    z: 16,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'east',
    wallMat: createArchitecturalWallMaterial('#c28b63', '#996845', 5),
    roofMat: cafeRoofMat,
    floorMat: shopOakFloorMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'air-vip-lounge',
    label: 'Executive Departure Lounge',
    x: 31,
    z: -6,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'west',
    wallMat: createArchitecturalWallMaterial('#5b7491', '#425973', 5),
    roofMat: vipRoofMat,
    floorMat: shopOakFloorMat,
    minimapKind: 'house',
  });

  // Tall structural concourse columns & potted indoor palms
  for (const [px, pz] of [[-14, -4], [14, -4], [-14, 18], [14, 18]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, terminalH, 12), steelMat);
    col.position.set(px, terminalH * 0.5, pz);
    ctx.group.add(col);
    ctx.circles.push({ x: px, z: pz, radius: 0.62, blocksSight: true });
  }
  for (const [tx, tz] of [[-22, -6], [22, -6], [-18, 31], [18, 31]]) {
    addModernTree(ctx, tx, tz, { scale: 0.85, tropical: true });
  }

  for (const [px, pz] of [
    [0, -10], [0, 0], [0, 16], [-18, 0], [18, 0], [-18, -12], [18, -12],
    [-12, 31], [12, 31], [23, 14], [-22, 14],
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
    rotatingPlatforms: [baggageBeltPlatform],
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 1, 2],
      previewCamPos: [0, 8, 22],
      previewLookAt: [0, 3, -24],
      seeker: [0, 0, Math.PI],
      hiders: [
        [-14.5, -9.5, 0.5],
        [14.5, -9.5, -0.5],
        [-22.0, 2.0, 1.2],
        [22.0, 2.0, -1.2],
        [-13.0, 15.0, 2.4],
        [13.0, 15.0, -2.4],
        [0.0, 18.0, Math.PI],
        [-8.0, -6.5, 0.0],
        [-13.0, 31.0, 0.3],
        [13.0, 31.0, -0.3],
      ],
    },
  };
}

// ============================================================================
// LEVEL 20: MODERN UNIVERSITY CAMPUS
// ============================================================================
export function buildUniversityCampusMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(58, '#4f8c46');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const lawnMat = createNaturalLawnMaterial('#4a8b42', '#376d31', 24);
  const walkwayMat = createMarbleTileMaterial('#e5e0d7', '#cac3b6', 18);
  const brickMat = createArchitecturalStoneMaterial('#9e4835', '#783324', 8);
  const academicWallMat = createArchitecturalWallMaterial('#d4b48a', '#b08e63', 8);
  const labWallMat = createArchitecturalWallMaterial('#56728f', '#3d5670', 8);
  const roofConcreteMat = createArchitecturalStoneMaterial('#5c6775', '#444e5a', 8);
  const terracottaRoofMat = createArchitecturalStoneMaterial('#8c3a28', '#69281a', 6);
  const copperSlateRoofMat = createArchitecturalMetalMaterial('#2c5468', 0.56, 0.36);
  const forestBronzeRoofMat = createArchitecturalMetalMaterial('#2e543a', 0.54, 0.36);
  const oakParquetMat = createArchitecturalWoodMaterial('#805736', '#5a3a20', 6);
  const labSlateFloorMat = createArchitecturalStoneMaterial('#5b6673', '#434d59', 6);
  const hostelWallMat = createArchitecturalWallMaterial('#cc966e', '#a8724b', 8);
  const sportTurfMat = createNaturalLawnMaterial('#2f7d49', '#236339', 10);
  const railMat = createArchitecturalMetalMaterial('#495566', 0.72, 0.32);
  const uniWoodMat = createArchitecturalWoodMaterial('#805434', '#58371f', 3);

  addGroundPlane(ctx, 136, lawnMat);

  // Campus main quad pathways
  addRoadSegment(ctx, 0, 0, 8.5, 84, 0, walkwayMat);
  addRoadSegment(ctx, 0, 0, 84, 8.5, 0, walkwayMat);
  addRoadSegment(ctx, 0, -22, 62, 6, 0, walkwayMat);
  addRoadSegment(ctx, 0, 22, 62, 6, 0, walkwayMat);

  // Central University Quad Plaza with Classic Stone Clock Tower Landmark
  const quad = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 0.06, 32), walkwayMat);
  quad.position.set(0, 0.03, 0);
  quad.receiveShadow = true;
  ctx.group.add(quad);
  ctx.minimapLayout.landmarks.push({ x: 0, z: 0, radius: 10.5, kind: 'courtyard' });

  // Sculpted University Clock Tower on the North Quad Lawn (clear of paths & spawns)
  const towerG = markLodDetail(new THREE.Group(), 85);
  towerG.position.set(0, 0, -13.5);
  const towerShaft = new THREE.Mesh(getBoxGeo(2.4, 9.2, 2.4), brickMat);
  towerShaft.position.y = 4.6;
  towerShaft.castShadow = true;
  const towerCap = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.6, 4), railMat);
  towerCap.rotation.y = Math.PI / 4;
  towerCap.position.y = 10.5;
  const clockFaceMat = new THREE.MeshStandardMaterial({
    color: 0xfffef8,
    emissive: 0xffe8b6,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  for (const [fx, fz, ry] of [[0, 1.24, 0], [0, -1.24, Math.PI], [1.24, 0, Math.PI / 2], [-1.24, 0, -Math.PI / 2]]) {
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), clockFaceMat);
    face.rotation.x = Math.PI / 2;
    face.rotation.z = ry;
    face.position.set(fx, 7.6, fz);
    towerG.add(face);
  }
  towerG.add(towerShaft, towerCap);
  ctx.group.add(towerG);
  ctx.boxes.push({ minX: -1.3, maxX: 1.3, minZ: -14.8, maxZ: -12.2, minY: 0, topY: 9.2, blocksSight: true });

  // Campus Welcome Arch Sign
  const uniSignTex = makeSignTexture('NATIONAL INSTITUTE OF INNOVATION', 'MODERN UNIVERSITY CAMPUS', '#1e3a5f', '#ffffff', '#f59e0b');
  const uniSign = new THREE.Mesh(
    getBoxGeo(9.4, 1.7, 0.28),
    new THREE.MeshStandardMaterial({ map: uniSignTex, roughness: 0.4 }),
  );
  uniSign.position.set(0, 4.4, 34);
  ctx.group.add(uniSign);
  addSolidBox(ctx, -4.6, 2.2, 34, 0.65, 4.4, 0.65, brickMat, { blocksSight: false });
  addSolidBox(ctx, 4.6, 2.2, 34, 0.65, 4.4, 0.65, brickMat, { blocksSight: false });

  // Warm campus quad lantern lighting flanking the central clock tower & plaza
  for (const lx of [-8.5, 8.5]) {
    const quadLight = new THREE.PointLight(0xffd89c, 1.75, 36, 1.4);
    quadLight.position.set(lx, 5.2, -9);
    ctx.group.add(quadLight);
  }

  // ---- ACADEMIC BUILDINGS WITH INTERACTIVE CLASSROOM DOORS & ACCESSIBLE ROOFTOP ----
  // 1. Academic Classroom Hall (North-West) — with interactive swinging classroom door + desks!
  buildEnterableRoom(ctx, {
    id: 'uni-classroom-a',
    label: 'Lecture Classroom 101',
    x: -22,
    z: -30,
    w: 13,
    d: 9.5,
    h: 5.2,
    doorSide: 'south',
    wallMat: academicWallMat,
    roofMat: terracottaRoofMat,
    floorMat: oakParquetMat,
    minimapKind: 'school',
  });
  buildInteractiveDoor(ctx, extras, {
    id: 'uni_door_class_101',
    hingeX: -22.9,
    hingeZ: -25.25,
    width: 1.8,
    height: 2.35,
    closedRotY: 0,
    openDeltaY: -Math.PI * 0.56,
    label: 'Classroom 101 Door',
  });
  // Classroom chairs inside Lecture Hall 101 (offset from door->center path)
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_chair_101_w',
    x: -25.8,
    z: -30.5,
    rotY: 0,
    kind: 'chair',
    color: 0x3b82f6,
    label: 'Classroom Desk Chair',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_chair_101_e',
    x: -18.2,
    z: -30.5,
    rotY: 0,
    kind: 'spin_chair',
    color: 0x2563eb,
    label: 'Professor Swivel Chair',
  });

  // 2. Science Laboratory (North-East) — with interactive lab door & accessible Rooftop Study Terrace!
  buildEnterableRoom(ctx, {
    id: 'uni-science-lab',
    label: 'Science & Robotics Lab',
    x: 22,
    z: -30,
    w: 13,
    d: 9.5,
    h: 5.2,
    doorSide: 'south',
    wallMat: labWallMat,
    roofMat: copperSlateRoofMat,
    floorMat: labSlateFloorMat,
    minimapKind: 'school',
  });
  buildInteractiveDoor(ctx, extras, {
    id: 'uni_door_lab',
    hingeX: 21.1,
    hingeZ: -25.25,
    width: 1.8,
    height: 2.35,
    closedRotY: 0,
    openDeltaY: -Math.PI * 0.56,
    color: 0x334155,
    label: 'Science Lab Door',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_lab_spin_chair',
    x: 24.8,
    z: -31.2,
    rotY: Math.PI,
    kind: 'spin_chair',
    color: 0x0f766e,
    label: 'Lab Spinning Chair',
  });

  // Walkable Rooftop Observation Terrace on top of the Library/Academic Wing (West Building)
  buildElevatedFloorSlab(ctx, {
    x: -29,
    z: -4,
    w: 14,
    d: 14,
    floorY: 3.8,
    mat: roofConcreteMat,
    supportPillars: true,
    pillarMat: brickMat,
  });
  // Stairs climbing cleanly up to the Rooftop Study Terrace (y: 0 -> 3.8)
  buildWalkableStairs(ctx, {
    startX: -19.2,
    startZ: 1.5,
    startY: 0,
    endY: 3.8,
    width: 2.8,
    runLength: 8.6,
    axis: '-z',
    steps: 12,
    stepMat: walkwayMat,
    railMat,
  });
  // Rooftop railings (leaving stair arrival gap open on east side)
  addGlassRailing(ctx, -29, -10.8, 13.6, 0.16, 3.8);
  addGlassRailing(ctx, -29, 2.8, 13.6, 0.16, 3.8);
  addGlassRailing(ctx, -35.8, -4, 0.16, 13.6, 3.8);
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_rooftop_bench',
    x: -32.2,
    z: -4,
    floorY: 3.8,
    rotY: Math.PI / 2,
    kind: 'bench',
    label: 'Rooftop Study Bench',
  });
  ctx.hidingSpots.push({ x: -33.5, z: -8.5, label: 'Rooftop Study Terrace', kind: 'wall' });

  // 3. Central Library (North Center) — with interactive double-width door & interior bookshelves
  buildEnterableRoom(ctx, {
    id: 'uni-library',
    label: 'Central Campus Library',
    x: 0,
    z: -32,
    w: 13.5,
    d: 10.5,
    h: 5.8,
    doorSide: 'south',
    wallMat: brickMat,
    roofMat: copperSlateRoofMat,
    floorMat: oakParquetMat,
    minimapKind: 'school',
    addInteriorProps: (roomG) => {
      for (const sx of [-4.6, 4.6]) {
        const shelf = new THREE.Mesh(getBoxGeo(1.1, 2.5, 5.2), uniWoodMat);
        shelf.position.set(sx, 1.25, -1.2);
        roomG.add(shelf);
        ctx.boxes.push({
          minX: sx - 0.58,
          maxX: sx + 0.58,
          minZ: -32 - 1.2 - 2.62,
          maxZ: -32 - 1.2 + 2.62,
          topY: 2.55,
          blocksSight: true,
        });
      }
    },
  });
  buildInteractiveDoor(ctx, extras, {
    id: 'uni_door_library',
    hingeX: -0.95,
    hingeZ: -26.75,
    width: 1.9,
    height: 2.45,
    closedRotY: 0,
    openDeltaY: -Math.PI * 0.58,
    color: 0x5c3a21,
    label: 'Library Entrance Door',
  });

  // 4. Auditorium Pavilion (East Wing)
  buildEnterableRoom(ctx, {
    id: 'uni-auditorium',
    label: 'University Auditorium',
    x: 30,
    z: -6,
    w: 13,
    d: 12,
    h: 6.0,
    doorSide: 'west',
    wallMat: academicWallMat,
    roofMat: terracottaRoofMat,
    floorMat: oakParquetMat,
    minimapKind: 'house',
  });

  // 5. Campus Cafeteria (South-West) & Student Hostel Block (South-East)
  buildEnterableRoom(ctx, {
    id: 'uni-cafeteria',
    label: 'Campus Cafeteria',
    x: -24,
    z: 29,
    w: 13,
    d: 9.5,
    h: 5.0,
    doorSide: 'north',
    wallMat: academicWallMat,
    roofMat: forestBronzeRoofMat,
    floorMat: labSlateFloorMat,
    minimapKind: 'stall',
  });
  buildEnterableRoom(ctx, {
    id: 'uni-hostel',
    label: 'Student Hostel Block A',
    x: 24,
    z: 29,
    w: 13.5,
    d: 10.0,
    h: 5.6,
    doorSide: 'north',
    wallMat: hostelWallMat,
    roofMat: copperSlateRoofMat,
    floorMat: oakParquetMat,
    minimapKind: 'house',
  });
  buildInteractiveDoor(ctx, extras, {
    id: 'uni_door_hostel',
    hingeX: 23.1,
    hingeZ: 24.0,
    width: 1.8,
    height: 2.35,
    closedRotY: Math.PI,
    openDeltaY: Math.PI * 0.56,
    label: 'Hostel Entrance Door',
  });

  // ---- CAMPUS SPORTS GROUND WITH COURT LINES & GLASS BACKBOARDS (South-East Lawn) ----
  const sportsField = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), sportTurfMat);
  sportsField.rotation.x = -Math.PI / 2;
  sportsField.position.set(16, 0.04, 12);
  ctx.group.add(sportsField);
  const courtLineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.9, 24), courtLineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(16, 0.055, 12);
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 11.4), courtLineMat);
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.set(16, 0.055, 12);
  ctx.group.add(centerCircle, midLine);
  ctx.minimapLayout.landmarks.push({ x: 16, z: 12, radius: 9, kind: 'grass' });

  // Basketball hoop poles with tempered glass backboards & orange rims
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.5, roughness: 0.35 });
  const backboardGlass = createModernGlassMaterial(0xdcf0ff, 0.52);
  for (const bx of [8.2, 23.8]) {
    const dir = bx < 16 ? 1 : -1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), railMat);
    pole.position.set(bx, 1.8, 12);
    const board = new THREE.Mesh(getBoxGeo(0.1, 1.15, 1.7), backboardGlass);
    board.position.set(bx + dir * 0.3, 3.3, 12);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 14), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(bx + dir * 0.62, 3.05, 12);
    ctx.group.add(pole, board, rim);
    ctx.circles.push({ x: bx, z: 12, radius: 0.22, blocksSight: false });
  }

  // ---- CAMPUS GARDEN WITH PLAYABLE SWINGS & BENCHES ----
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_swing_1',
    x: -14,
    z: 13,
    rotY: 0,
    kind: 'swing',
    color: 0xd97706,
    label: 'Campus Garden Swing',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_swing_2',
    x: -9.5,
    z: 13,
    rotY: 0,
    kind: 'swing',
    color: 0x0284c7,
    label: 'Campus Garden Swing',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_bench_quad_w',
    x: -7.5,
    z: 0,
    rotY: Math.PI / 2,
    kind: 'bench',
    label: 'Quad Lawn Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_bench_quad_e',
    x: 7.5,
    z: 0,
    rotY: -Math.PI / 2,
    kind: 'bench',
    label: 'Quad Lawn Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'uni_cafe_sofa',
    x: -15,
    z: 21,
    rotY: Math.PI,
    kind: 'sofa',
    color: 0x2c6e59,
    label: 'Cafeteria Terrace Sofa',
  });

  // Campus trees, hedges & lamp posts
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f6b32, roughness: 0.88 });
  for (const [hx, hz, label] of [
    [-12, -13, 'Academic Lawn Hedge'],
    [12, -13, 'Library Garden Hedge'],
    [-28, 12, 'Cafeteria Garden Hedge'],
  ] as Array<[number, number, string]>) {
    addSolidBox(ctx, hx, 0.72, hz, 4.8, 1.44, 1.0, hedgeMat, { blocksSight: true });
    ctx.hidingSpots.push({ x: hx, z: hz - 1.3, label, kind: 'wall' });
  }
  for (const [tx, tz] of [
    [-34, -22], [34, -22], [-37, 8], [37, 8], [-11, 35], [11, 35],
    [-35, 32], [35, 32], [-10, -19], [10, -19],
  ]) {
    addModernTree(ctx, tx, tz, { scale: 1.05 });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.4 : -1.4), z: tz, label: 'Shaded Campus Tree', kind: 'tree' });
  }
  for (const [lx, lz] of [[-5.5, -14], [5.5, -14], [-5.5, 14], [5.5, 14]]) {
    addModernLamp(ctx, lx, lz, 4.6, true);
  }

  for (const [px, pz] of [
    [0, 0], [0, -18], [0, 18], [-18, 0], [18, 0], [-22, -20], [22, -20],
    [-22, 20], [22, 20], [16, 12], [-12, 16],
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
      previewPos: [0, 1, 2],
      previewCamPos: [16, 11, 28],
      previewLookAt: [0, 2.5, -12],
      seeker: [0, 4.5, Math.PI],
      hiders: [
        [-14.0, -21.0, 0.4],
        [14.0, -21.0, -0.4],
        [-14.0, 21.0, 2.6],
        [14.0, 21.0, -2.6],
        [-16.0, -6.0, 1.2],
        [16.0, -6.0, -1.2],
        [0.0, -20.0, 0.0],
        [0.0, 22.0, Math.PI],
        [16.0, 12.0, -1.5],
        [-23.0, 18.0, 0.8],
      ],
    },
  };
}

// ============================================================================
// LEVEL 21: INDIAN MARRIAGE CELEBRATION (MODERN WEDDING VENUE)
// ============================================================================
export function buildIndianWeddingMap(textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#3d783d');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  const lawnMat = createNaturalLawnMaterial('#3b7a3a', '#2b5e2b', 22);
  const redCarpetMat = new THREE.MeshStandardMaterial({ color: 0x99192b, roughness: 0.78, envMapIntensity: 0.7 });
  const goldMat = createArchitecturalMetalMaterial('#e6b640', 0.85, 0.24);
  const ivoryMat = createMarbleTileMaterial('#faf3e4', '#dfd3be', 10);
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.62 });
  const pinkDrapeMat = new THREE.MeshStandardMaterial({ color: 0xd43e88, roughness: 0.7, envMapIntensity: 0.8 });
  const fairyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d4,
    emissive: 0xffc857,
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });

  addGroundPlane(ctx, 124, lawnMat);

  // Grand Red Carpet Entrance Aisle & Venue Walkways
  addRoadSegment(ctx, 0, 10, 6.2, 54, 0, redCarpetMat);
  addRoadSegment(ctx, 0, -4, 52, 6.0, 0, ivoryMat);
  addRoadSegment(ctx, 0, 16, 48, 5.5, 0, ivoryMat);

  // ---- GRAND ILLUMINATED WEDDING ENTRANCE GATE (South, z = 31) ----
  addSolidBox(ctx, -4.4, 2.8, 31, 1.3, 5.6, 1.3, ivoryMat, { blocksSight: true });
  addSolidBox(ctx, 4.4, 2.8, 31, 1.3, 5.6, 1.3, ivoryMat, { blocksSight: true });
  const archBeam = new THREE.Mesh(getBoxGeo(11.4, 1.5, 1.6), pinkDrapeMat);
  archBeam.position.set(0, 5.9, 31);
  ctx.group.add(archBeam);
  const wedSignTex = makeSignTexture('SHUBH VIVAH', 'WELCOME TO THE ROYAL WEDDING CELEBRATION', '#6d1228', '#fff5d6', '#facc15');
  const wedSign = new THREE.Mesh(
    getBoxGeo(8.2, 1.3, 0.16),
    new THREE.MeshStandardMaterial({ map: wedSignTex, roughness: 0.35 }),
  );
  wedSign.position.set(0, 5.9, 31.86);
  ctx.group.add(wedSign);

  // ---- ORNATE DECORATED MANDAP (Center Courtyard, z = 3) ----
  const mandapPlatform = new THREE.Mesh(getBoxGeo(9.2, 0.56, 9.2), ivoryMat);
  mandapPlatform.position.set(0, 0.28, 3);
  mandapPlatform.receiveShadow = true;
  ctx.group.add(mandapPlatform);
  ctx.boxes.push({
    minX: -4.6,
    maxX: 4.6,
    minZ: -1.6,
    maxZ: 7.6,
    minY: 0,
    topY: 0.56,
    blocksSight: false,
    climbable: true,
  });
  ctx.minimapLayout.landmarks.push({ x: 0, z: 3, radius: 5.5, kind: 'stage' });

  // 4 Carved Golden Mandap Pillars + Floral Marigold Torans + Velvet Canopy Dome
  for (const [px, pz] of [[-4.1, -1.1], [4.1, -1.1], [-4.1, 7.1], [4.1, 7.1]]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 10), goldMat);
    pillar.position.set(px, 2.8, pz);
    pillar.castShadow = true;
    ctx.group.add(pillar);
    const garland = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 6, 12), marigoldMat);
    garland.rotation.x = Math.PI / 2;
    garland.position.set(px, 4.6, pz);
    ctx.group.add(garland);
    ctx.circles.push({ x: px, z: pz, radius: 0.34, blocksSight: false });
  }
  const mandapCanopy = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.2, 4), redCarpetMat);
  mandapCanopy.rotation.y = Math.PI / 4;
  mandapCanopy.position.set(0, 6.2, 3);
  ctx.group.add(mandapCanopy);

  // Sacred Havan Kund in center of Mandap with gentle glowing flame
  const kund = new THREE.Mesh(getBoxGeo(1.15, 0.42, 1.15), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }));
  kund.position.set(0, 0.77, 3);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xff922b, emissive: 0xff5500, emissiveIntensity: 1.5 }),
  );
  flame.position.set(0, 1.24, 3);
  ctx.group.add(kund, flame);
  ctx.boxes.push({
    minX: -0.62,
    maxX: 0.62,
    minZ: 2.38,
    maxZ: 3.62,
    minY: 0.56,
    topY: 1.6,
    blocksSight: false,
  });

  // ---- GRAND RAISED WEDDING STAGE (North Focal Point, z = -22) ----
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: -22,
    w: 18,
    d: 8.5,
    floorY: 1.1,
    thickness: 1.1,
    mat: ivoryMat,
  });
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -15.4,
    startY: 0,
    endY: 1.1,
    width: 4.8,
    runLength: 2.4,
    axis: '-z',
    steps: 4,
    stepMat: redCarpetMat,
  });

  // Ornate Floral Backdrop Arch behind Wedding Stage
  addSolidBox(ctx, 0, 3.6, -25.8, 17.6, 5.0, 0.6, pinkDrapeMat, { minY: 1.1, topY: 6.1, blocksSight: true });
  for (let fx = -7.5; fx <= 7.5; fx += 2.5) {
    const flowerCluster = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6), marigoldMat);
    flowerCluster.position.set(fx, 5.6, -25.3);
    ctx.group.add(flowerCluster);
  }
  ctx.hidingSpots.push({ x: 0, z: -27.5, label: 'Behind Royal Wedding Stage', kind: 'wall' });

  // Royal Couple Sofa on the Wedding Stage (sit-able!)
  buildInteractiveSeat(ctx, extras, {
    id: 'wed_stage_sofa',
    x: 0,
    z: -23.4,
    floorY: 1.1,
    rotY: 0,
    kind: 'sofa',
    color: 0xb91c1c,
    frameColor: 0xeab308,
    label: 'Royal Stage Sofa',
  });

  // ---- GUEST SEATING & DINING PAVILION (West & East Wings) ----
  // Guest seating sofas & chairs facing the Mandap & Stage
  for (const [sx, sz, rot, idx] of [
    [-11.5, -9, Math.PI * 0.25, 1],
    [11.5, -9, -Math.PI * 0.25, 2],
    [-11.5, 4, Math.PI / 2, 3],
    [11.5, 4, -Math.PI / 2, 4],
  ] as Array<[number, number, number, number]>) {
    buildInteractiveSeat(ctx, extras, {
      id: `wed_guest_sofa_${idx}`,
      x: sx,
      z: sz,
      rotY: rot,
      kind: 'sofa',
      color: idx % 2 === 0 ? 0xbe185d : 0xd97706,
      label: 'Wedding Guest Sofa',
    });
  }

  // Grand Buffet & Dining Area (East Lawn, x = 22..32)
  const buffetMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.6 });
  for (const bz of [-10, 2, 14]) {
    addSolidBox(ctx, 29, 0.56, bz, 2.2, 1.12, 7.6, buffetMat, { blocksSight: true });
    // Warm chafing dishes on buffet table
    for (const dz of [-2.2, 0, 2.2]) {
      const dish = new THREE.Mesh(getBoxGeo(0.75, 0.28, 0.95), goldMat);
      dish.position.set(29, 1.26, bz + dz);
      ctx.group.add(dish);
    }
    ctx.hidingSpots.push({ x: 31.6, z: bz, label: 'Behind Buffet Counter', kind: 'wall' });
  }
  // Dining round tables & chairs
  for (const [tx, tz, idx] of [[21, -8, 1], [21, 6, 2], [21, 18, 3]]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.82, 14), ivoryMat);
    tbl.position.set(tx, 0.41, tz);
    ctx.group.add(tbl);
    ctx.circles.push({ x: tx, z: tz, radius: 1.12, blocksSight: false });
    buildInteractiveSeat(ctx, extras, {
      id: `wed_dine_chair_${idx}`,
      x: tx - 1.6,
      z: tz,
      rotY: Math.PI / 2,
      kind: 'chair',
      color: 0x9f1239,
      label: 'Dining Table Chair',
    });
  }

  // ---- ENTERABLE BRIDAL SUITE, GROOM LOUNGE & CATERING TENT ----
  const jaipurWallMat = createArchitecturalWallMaterial('#dfbe95', '#be986b', 6);
  const royalTentWallMat = createArchitecturalWallMaterial('#cfa078', '#ad7c54', 6);
  buildEnterableRoom(ctx, {
    id: 'wed-bridal-pavilion',
    label: 'Bridal Preparation Pavilion',
    x: -27,
    z: -16,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'east',
    wallMat: jaipurWallMat,
    roofMat: pinkDrapeMat,
    floorMat: redCarpetMat,
    minimapKind: 'house',
  });
  buildEnterableRoom(ctx, {
    id: 'wed-family-lounge',
    label: 'Family Hospitality Tent',
    x: -27,
    z: 14,
    w: 10.5,
    d: 8.5,
    h: 5.2,
    doorSide: 'east',
    wallMat: royalTentWallMat,
    roofMat: marigoldMat,
    floorMat: ivoryMat,
    minimapKind: 'stall',
  });

  // Playable Floral Garden Swing (West Garden)
  buildInteractiveSeat(ctx, extras, {
    id: 'wed_floral_swing',
    x: -16.5,
    z: 24,
    rotY: 0,
    kind: 'swing',
    color: 0xeab308,
    frameColor: 0x9f1239,
    label: 'Floral Wedding Swing',
  });

  // Overhead Fairy Light Canopy & Marigold Floral Garlands (single InstancedMesh each for 60fps Android!)
  const bulbGeo = new THREE.SphereGeometry(0.13, 6, 5);
  const fairyRows = [-16, -8, 0, 8, 16, 24];
  const bulbsPerRow = 15;
  const fairyInst = new THREE.InstancedMesh(bulbGeo, fairyGlowMat, fairyRows.length * bulbsPerRow);
  const fDummy = new THREE.Object3D();
  let fIdx = 0;
  for (const fz of fairyRows) {
    for (let c = 0; c < bulbsPerRow; c++) {
      const fx = -24 + c * 3.42;
      const sag = Math.cos((fx / 24) * Math.PI * 1.5) * 0.42;
      fDummy.position.set(fx, 6.4 + sag, fz);
      fDummy.scale.setScalar(0.9 + (c % 3) * 0.14);
      fDummy.updateMatrix();
      fairyInst.setMatrixAt(fIdx++, fDummy.matrix);
    }
  }
  fairyInst.instanceMatrix.needsUpdate = true;
  markLodDetail(fairyInst, 68);
  ctx.group.add(fairyInst);

  // Instanced marigold & rose hanging garlands draping Mandap eaves & Stage arch
  const garlandGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const garlandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 });
  const garlandInst = new THREE.InstancedMesh(garlandGeo, garlandMat, 72);
  const gColor = new THREE.Color();
  const garlandPalette = [0xf97316, 0xfacc15, 0xe11d48, 0xfb923c];
  let gIdx = 0;
  // Mandap 4 hanging marigold swag sides (4 x 9 = 36)
  for (let side = 0; side < 4; side++) {
    for (let k = 0; k < 9; k++) {
      const t = (k / 8) * 2 - 1;
      const sag = (1 - t * t) * 0.68;
      let gx = 0;
      let gz = 3;
      if (side === 0) { gx = t * 4.0; gz = -1.1; }
      else if (side === 1) { gx = t * 4.0; gz = 7.1; }
      else if (side === 2) { gx = -4.1; gz = 3 + t * 4.0; }
      else { gx = 4.1; gz = 3 + t * 4.0; }
      fDummy.position.set(gx, 4.95 - sag, gz);
      fDummy.scale.setScalar(1.0);
      fDummy.updateMatrix();
      garlandInst.setMatrixAt(gIdx, fDummy.matrix);
      gColor.setHex(garlandPalette[gIdx % garlandPalette.length]);
      garlandInst.setColorAt(gIdx, gColor);
      gIdx++;
    }
  }
  // Stage & Entrance Gate hanging floral curtains (36)
  for (let k = 0; k < 36; k++) {
    const isStage = k < 24;
    const fx = isStage ? -8.2 + (k % 12) * 1.48 : -3.8 + (k - 24) * 0.69;
    const fy = isStage ? 5.8 - Math.floor(k / 12) * 0.52 - Math.abs(Math.sin(k)) * 0.25 : 5.15 - (k % 3) * 0.24;
    const fz = isStage ? -25.4 : 31.6;
    fDummy.position.set(fx, fy, fz);
    fDummy.scale.setScalar(1.05);
    fDummy.updateMatrix();
    garlandInst.setMatrixAt(gIdx, fDummy.matrix);
    gColor.setHex(garlandPalette[(k + 1) % garlandPalette.length]);
    garlandInst.setColorAt(gIdx, gColor);
    gIdx++;
  }
  garlandInst.instanceMatrix.needsUpdate = true;
  if (garlandInst.instanceColor) garlandInst.instanceColor.needsUpdate = true;
  markLodDetail(garlandInst, 64);
  ctx.group.add(garlandInst);

  animator.add((elapsed) => {
    flame.scale.y = 0.86 + Math.sin(elapsed * 8.5) * 0.18;
    flame.scale.x = 0.92 + Math.cos(elapsed * 7.1) * 0.1;
    fairyGlowMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.4) * 0.32;
  });

  // Decorative Trees & Wedding Lamps
  for (const [tx, tz] of [[-33, -2], [-33, 25], [33, -22], [33, 25], [-14, -31], [14, -31], [-12, 34], [12, 34]]) {
    addModernTree(ctx, tx, tz, { scale: 1.05, blossomColor: 0xe67e22 });
    ctx.hidingSpots.push({ x: tx + (tx < 0 ? 1.5 : -1.5), z: tz, label: 'Lit Garden Tree', kind: 'tree' });
  }
  for (const [lx, lz] of [[-6, 22], [6, 22], [-15, -2], [15, -2]]) {
    addModernLamp(ctx, lx, lz, 4.4, true);
  }

  for (const [px, pz] of [
    [0, 14], [0, -8], [-16, 0], [16, 0], [-16, -18], [16, -18],
    [-16, 16], [16, 16], [0, 26], [25, 0], [-20, 4],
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
      previewPos: [0, 1, 12],
      previewCamPos: [14, 9, 28],
      previewLookAt: [0, 3, -6],
      seeker: [0, 18.0, Math.PI],
      hiders: [
        [-14.5, -13.0, 0.5],
        [14.5, -13.0, -0.5],
        [-16.0, 4.0, 1.3],
        [16.0, 4.0, -1.3],
        [-15.0, 16.0, 2.2],
        [15.0, 16.0, -2.2],
        [0.0, -10.5, 0.0],
        [0.0, 26.0, Math.PI],
        [-22.0, -3.0, 0.8],
        [25.0, -14.0, -0.8],
      ],
    },
  };
}
