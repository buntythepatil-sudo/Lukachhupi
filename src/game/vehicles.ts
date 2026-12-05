import * as THREE from 'three';
import { VehicleType } from './types';

export const VEHICLE_MAX_DURATION_SEC = 5.0;

export interface VehicleSpec {
  type: VehicleType;
  label: string;
  speed: number;
  turnRate: number;
  maxBankAngle: number;
  wheelRadius: number;
  riderHipY: number;
  riderZOffset: number;
}

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  bicycle: {
    type: 'bicycle',
    label: 'Bicycle',
    speed: 8.6,
    turnRate: 12.0,
    maxBankAngle: 0.22,
    wheelRadius: 0.3,
    riderHipY: 0.74,
    riderZOffset: -0.05,
  },
  scooter: {
    type: 'scooter',
    label: 'Scooter',
    speed: 10.4,
    turnRate: 10.5,
    maxBankAngle: 0.25,
    wheelRadius: 0.21,
    riderHipY: 0.68,
    riderZOffset: -0.1,
  },
};

export interface VehicleRig {
  type: VehicleType;
  root: THREE.Group;
  update: (dt: number, moveSpeed: number, steerAngle: number) => void;
  dispose: () => void;
}

function createTubeBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  radialSegments = 10,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildSpokedWheel(
  radius: number,
  tireTube: number,
  tireMat: THREE.Material,
  chromeMat: THREE.Material,
  spokeCount = 8,
): THREE.Group {
  const wheel = new THREE.Group();

  // Rubber tire (lies in YZ plane so rolling spins around X axis)
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(radius - tireTube, tireTube, 10, 24),
    tireMat,
  );
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // Inner metallic rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius - tireTube * 1.95, tireTube * 0.42, 8, 22),
    chromeMat,
  );
  rim.rotation.y = Math.PI / 2;
  wheel.add(rim);

  // Hub axle
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.075, 10),
    chromeMat,
  );
  hub.rotation.z = Math.PI / 2;
  wheel.add(hub);

  // Radial spokes
  const spokeLen = (radius - tireTube * 2.1) * 2;
  for (let i = 0; i < spokeCount / 2; i++) {
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, spokeLen, 5),
      chromeMat,
    );
    spoke.rotation.x = (i / (spokeCount / 2)) * Math.PI;
    wheel.add(spoke);
  }

  return wheel;
}

function buildScooterWheel(
  radius: number,
  tireTube: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  chromeMat: THREE.Material,
): THREE.Group {
  const wheel = new THREE.Group();

  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(radius - tireTube, tireTube, 12, 22),
    tireMat,
  );
  tire.rotation.y = Math.PI / 2;
  tire.scale.set(1, 1, 1.35);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // Classic solid steel rim dish with cooling slots
  const rimDish = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - tireTube * 1.65, radius - tireTube * 1.65, 0.082, 16),
    rimMat,
  );
  rimDish.rotation.z = Math.PI / 2;
  wheel.add(rimDish);

  // Center chrome hubcap
  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.056, 0.095, 12),
    chromeMat,
  );
  hubCap.rotation.z = Math.PI / 2;
  wheel.add(hubCap);

  // 4 lug accents so wheel spin is unmistakably visible
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.092, 6),
      tireMat,
    );
    lug.rotation.z = Math.PI / 2;
    lug.position.set(0, Math.sin(angle) * 0.078, Math.cos(angle) * 0.078);
    wheel.add(lug);
  }

  return wheel;
}

function createLicensePlateTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 120, 56);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN 95', 64, 28);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('1995', 64, 52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildClassicBicycle(): VehicleRig {
  const root = new THREE.Group();
  root.name = 'vehicle_bicycle';

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f766e, // Classic 1995 desi roadster emerald-teal
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.04,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x451f10,
    roughness: 0.62,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.25,
    metalness: 0.85,
  });
  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffd778,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.6,
    roughness: 0.28,
  });

  // Soft contact shadow grounded right at y = 0.01
  const contactShadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b0705,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 20),
    contactShadowMat,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.scale.set(0.45, 1.35, 1);
  shadowPlane.position.set(0, 0.012, 0.02);
  root.add(shadowPlane);

  const wheelRadius = VEHICLE_SPECS.bicycle.wheelRadius;

  // Rear wheel (z = -0.52, center y = 0.30 -> tire flush at y = 0)
  const rearWheel = buildSpokedWheel(wheelRadius, 0.028, tireMat, chromeMat, 8);
  rearWheel.position.set(0, wheelRadius, -0.52);
  root.add(rearWheel);

  // Rear curved mudguard fender
  const rearFender = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.022, 0.018, 8, 16, Math.PI * 0.95),
    frameMat,
  );
  rearFender.rotation.y = Math.PI / 2;
  rearFender.rotation.z = Math.PI * 0.15;
  rearFender.position.set(0, wheelRadius, -0.52);
  root.add(rearFender);

  // Frame key joints
  const bb = new THREE.Vector3(0, 0.26, 0.0); // Bottom bracket
  const seatCluster = new THREE.Vector3(0, 0.61, -0.14);
  const headBottom = new THREE.Vector3(0, 0.49, 0.39);
  const headTop = new THREE.Vector3(0, 0.68, 0.33);
  const rearAxleL = new THREE.Vector3(-0.048, wheelRadius, -0.52);
  const rearAxleR = new THREE.Vector3(0.048, wheelRadius, -0.52);

  // Classic diamond roadster frame
  root.add(
    createTubeBetween(bb, seatCluster, 0.019, frameMat), // Seat tube
    createTubeBetween(bb, headBottom, 0.021, frameMat), // Down tube
    createTubeBetween(seatCluster, headTop, 0.018, frameMat), // Top tube
    createTubeBetween(headBottom, headTop, 0.022, frameMat), // Head tube
    createTubeBetween(bb, rearAxleL, 0.012, frameMat), // Chainstay L
    createTubeBetween(bb, rearAxleR, 0.012, frameMat), // Chainstay R
    createTubeBetween(seatCluster, rearAxleL, 0.012, frameMat), // Seatstay L
    createTubeBetween(seatCluster, rearAxleR, 0.012, frameMat), // Seatstay R
  );

  // Seat post & classic leather spring saddle
  const seatPostTop = new THREE.Vector3(0, 0.72, -0.16);
  root.add(createTubeBetween(seatCluster, seatPostTop, 0.014, chromeMat));

  const saddle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.14, 6, 12),
    leatherMat,
  );
  saddle.rotation.x = Math.PI / 2;
  saddle.scale.set(1.22, 1.0, 0.52);
  saddle.position.set(0, 0.74, -0.14);
  saddle.castShadow = true;
  root.add(saddle);

  // Rear metal carrier luggage rack (classic Indian cycle detail)
  const rackTopRear = new THREE.Vector3(0, 0.64, -0.78);
  const rackTopFront = new THREE.Vector3(0, 0.64, -0.32);
  for (const s of [-1, 1]) {
    const x = s * 0.08;
    root.add(
      createTubeBetween(
        new THREE.Vector3(x, 0.64, -0.32),
        new THREE.Vector3(x, 0.64, -0.78),
        0.009,
        tireMat,
        6,
      ),
      createTubeBetween(
        new THREE.Vector3(x, 0.64, -0.74),
        new THREE.Vector3(s * 0.055, wheelRadius, -0.52),
        0.008,
        tireMat,
        6,
      ),
    );
  }
  const rackDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.016, 0.44),
    tireMat,
  );
  rackDeck.position.set(0, 0.645, (rackTopRear.z + rackTopFront.z) * 0.5);
  rackDeck.castShadow = true;
  root.add(rackDeck);

  // Red tail reflector on rear carrier
  const tailReflector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.018, 10),
    tailMat,
  );
  tailReflector.rotation.x = Math.PI / 2;
  tailReflector.position.set(0, 0.635, -0.79);
  root.add(tailReflector);

  // Crankset + chainring + rotating pedals
  const crankPivot = new THREE.Group();
  crankPivot.position.copy(bb);
  root.add(crankPivot);

  const chainring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.012, 16),
    chromeMat,
  );
  chainring.rotation.z = Math.PI / 2;
  chainring.position.x = 0.042;
  crankPivot.add(chainring);

  for (const side of [-1, 1]) {
    const crankArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.125, 0.024),
      chromeMat,
    );
    crankArm.position.set(side * 0.068, side * 0.055, 0);
    crankPivot.add(crankArm);

    const pedal = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.02, 0.058),
      tireMat,
    );
    pedal.position.set(side * 0.112, side * 0.115, 0);
    crankPivot.add(pedal);
  }

  // Steering assembly (pivots around steering axis!)
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 0.58, 0.36);
  root.add(steeringPivot);

  // Front fork arms reaching down to front wheel center (local y = -0.28, z = +0.20)
  const frontWheelLocalPos = new THREE.Vector3(0, wheelRadius - 0.58, 0.2);
  const frontWheel = buildSpokedWheel(wheelRadius, 0.028, tireMat, chromeMat, 8);
  frontWheel.position.copy(frontWheelLocalPos);
  steeringPivot.add(frontWheel);

  // Front mudguard
  const frontFender = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.022, 0.018, 8, 14, Math.PI * 0.78),
    frameMat,
  );
  frontFender.rotation.y = Math.PI / 2;
  frontFender.rotation.z = Math.PI * 0.1;
  frontFender.position.copy(frontWheelLocalPos);
  steeringPivot.add(frontFender);

  const forkCrown = new THREE.Vector3(0, -0.04, 0.04);
  for (const s of [-1, 1]) {
    steeringPivot.add(
      createTubeBetween(
        new THREE.Vector3(s * 0.036, forkCrown.y, forkCrown.z),
        new THREE.Vector3(s * 0.046, frontWheelLocalPos.y, frontWheelLocalPos.z),
        0.013,
        frameMat,
      ),
    );
  }

  // Stem & curved cruiser handlebars (grips sit at world y ≈ 0.89, z ≈ 0.34, x ≈ ±0.24)
  const stemTop = new THREE.Vector3(0, 0.31, -0.02);
  steeringPivot.add(
    createTubeBetween(new THREE.Vector3(0, 0.06, -0.01), stemTop, 0.015, chromeMat),
  );

  for (const s of [-1, 1]) {
    const midBar = new THREE.Vector3(s * 0.14, 0.32, 0.01);
    const gripEnd = new THREE.Vector3(s * 0.255, 0.305, -0.075);
    steeringPivot.add(
      createTubeBetween(stemTop, midBar, 0.012, chromeMat, 8),
      createTubeBetween(midBar, gripEnd, 0.012, chromeMat, 8),
      createTubeBetween(
        midBar.clone().lerp(gripEnd, 0.42),
        gripEnd,
        0.018,
        tireMat,
        8,
      ),
    );
  }

  // Classic brass bicycle bell on right handlebar
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    brassMat,
  );
  bellDome.position.set(0.135, 0.34, 0.008);
  steeringPivot.add(bellDome);

  // Vintage chrome headlamp mounted on front stem
  const lampHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.026, 0.078, 12),
    chromeMat,
  );
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.16, 0.085);
  steeringPivot.add(lampHousing);

  const lampLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.035, 12),
    lampGlassMat,
  );
  lampLens.position.set(0, 0.16, 0.126);
  steeringPivot.add(lampLens);

  let currentSteer = 0;

  return {
    type: 'bicycle',
    root,
    update(dt: number, moveSpeed: number, steerAngle: number) {
      const wheelSpin = (moveSpeed * dt) / wheelRadius;
      frontWheel.rotation.x += wheelSpin;
      rearWheel.rotation.x += wheelSpin;
      // Crank rotates slightly slower than wheel for authentic gear ratio
      crankPivot.rotation.x += wheelSpin * 0.68;

      currentSteer = THREE.MathUtils.damp(
        currentSteer,
        THREE.MathUtils.clamp(steerAngle, -0.48, 0.48),
        14,
        dt,
      );
      steeringPivot.rotation.y = currentSteer;
    },
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    },
  };
}

function buildVintageScooter(): VehicleRig {
  const root = new THREE.Group();
  root.name = 'vehicle_scooter';

  // Retro 1995 Indian Chetak pastel sky-teal body with glossy clearcoat
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.22,
    metalness: 0.38,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
  });
  const creamTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef3c7,
    roughness: 0.32,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.94,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.86,
    metalness: 0.05,
  });
  const seatLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b1d12,
    roughness: 0.58,
    metalness: 0.06,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffd97d,
    emissiveIntensity: 1.25,
    roughness: 0.12,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.72,
  });
  const plateTex = createLicensePlateTexture();
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: plateTex ?? undefined,
    roughness: 0.4,
    metalness: 0.1,
  });
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 22),
    new THREE.MeshBasicMaterial({
      color: 0x0b0705,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.scale.set(0.58, 1.38, 1);
  shadowPlane.position.set(0, 0.012, 0.02);
  root.add(shadowPlane);

  const wheelRadius = VEHICLE_SPECS.scooter.wheelRadius;

  // Rear wheel (z = -0.46, y = wheelRadius -> flush at y = 0)
  const rearWheel = buildScooterWheel(
    wheelRadius,
    0.052,
    tireMat,
    creamTrimMat,
    chromeMat,
  );
  rearWheel.position.set(0, wheelRadius, -0.46);
  root.add(rearWheel);

  // Floorboard deck (rider rests feet comfortably here)
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.055, 0.56),
    bodyPaintMat,
  );
  floorDeck.position.set(0, 0.19, 0.16);
  floorDeck.castShadow = true;
  floorDeck.receiveShadow = true;
  root.add(floorDeck);

  // Black rubber floorboard mat strips
  for (const s of [-0.14, 0, 0.14]) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.012, 0.42),
      tireMat,
    );
    rib.position.set(s, 0.222, 0.16);
    root.add(rib);
  }

  // Center spine tunnel under floorboard
  const spineTunnel = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.08, 0.52),
    bodyPaintMat,
  );
  spineTunnel.position.set(0, 0.23, 0.14);
  root.add(spineTunnel);

  // Rear under-seat chassis body block
  const rearHull = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.34, 0.62),
    bodyPaintMat,
  );
  rearHull.position.set(0, 0.42, -0.35);
  rearHull.castShadow = true;
  rearHull.receiveShadow = true;
  root.add(rearHull);

  // Iconic bulbous retro scooter side cowls (left & right teardrop cheeks)
  for (const s of [-1, 1]) {
    const cowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      bodyPaintMat,
    );
    cowl.scale.set(0.62, 0.88, 1.95);
    cowl.position.set(s * 0.18, 0.39, -0.38);
    cowl.castShadow = true;
    root.add(cowl);

    // Cream racing pinstripe along each cowl
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.032, 0.46),
      creamTrimMat,
    );
    stripe.position.set(s * 0.275, 0.4, -0.37);
    root.add(stripe);
  }

  // Stepped cushioned retro leather seat (rider sits at y ≈ 0.66, z ≈ -0.10)
  const mainSeat = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.38, 6, 12),
    seatLeatherMat,
  );
  mainSeat.rotation.x = Math.PI / 2;
  mainSeat.scale.set(1.18, 1.0, 0.55);
  mainSeat.position.set(0, 0.64, -0.26);
  mainSeat.castShadow = true;
  root.add(mainSeat);

  // Chrome rear pillion grab rail
  const grabRail = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.014, 8, 16, Math.PI),
    chromeMat,
  );
  grabRail.rotation.x = Math.PI / 2;
  grabRail.rotation.z = Math.PI;
  grabRail.position.set(0, 0.62, -0.58);
  root.add(grabRail);

  // Glowing red tail lamp & retro number plate
  const tailLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.068, 0.045),
    tailLightMat,
  );
  tailLamp.position.set(0, 0.51, -0.71);
  root.add(tailLamp);

  const rearPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.075, 0.014),
    plateMat,
  );
  rearPlate.position.set(0, 0.38, -0.71);
  root.add(rearPlate);

  // Side exhaust muffler pipe
  const muffler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 0.36, 10),
    exhaustMat,
  );
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.21, 0.19, -0.48);
  root.add(muffler);

  // Animated 2-stroke exhaust smoke puffs
  const exhaustPuffs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), puffMat);
    puff.position.set(0.21, 0.2, -0.72 - i * 0.12);
    puff.visible = false;
    root.add(puff);
    exhaustPuffs.push({ mesh: puff, phase: i / 3 });
  }

  // Curved steel front legshield fairing
  const legShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.62, 0.075),
    bodyPaintMat,
  );
  legShield.position.set(0, 0.51, 0.43);
  legShield.rotation.x = -0.22;
  legShield.castShadow = true;
  legShield.receiveShadow = true;
  root.add(legShield);

  // Classic front nose horn-cast & badge
  const noseCast = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.26, 6, 10),
    creamTrimMat,
  );
  noseCast.position.set(0, 0.56, 0.485);
  noseCast.rotation.x = -0.22;
  root.add(noseCast);

  const hornGrille = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.02, 12),
    chromeMat,
  );
  hornGrille.rotation.x = Math.PI / 2 - 0.22;
  hornGrille.position.set(0, 0.46, 0.52);
  root.add(hornGrille);

  // Steering assembly (front wheel + fender + headset + headlight + handlebars + mirrors)
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(0, 0.56, 0.42);
  root.add(steeringPivot);

  const frontWheelLocal = new THREE.Vector3(0, wheelRadius - 0.56, 0.14);
  const frontWheel = buildScooterWheel(
    wheelRadius,
    0.052,
    tireMat,
    creamTrimMat,
    chromeMat,
  );
  frontWheel.position.copy(frontWheelLocal);
  steeringPivot.add(frontWheel);

  // Sculpted front wheel mudguard dome
  const frontMudguard = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    bodyPaintMat,
  );
  frontMudguard.scale.set(0.75, 0.85, 1.48);
  frontMudguard.position.set(0, wheelRadius - 0.56 + 0.08, 0.15);
  frontMudguard.castShadow = true;
  steeringPivot.add(frontMudguard);

  // Headset housing with round vintage glowing headlight (y ≈ 0.88 world)
  const headset = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.11, 0.15),
    bodyPaintMat,
  );
  headset.position.set(0, 0.31, -0.02);
  headset.castShadow = true;
  steeringPivot.add(headset);

  const headlightBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.076, 0.045, 16),
    chromeMat,
  );
  headlightBezel.rotation.x = Math.PI / 2;
  headlightBezel.position.set(0, 0.31, 0.06);
  steeringPivot.add(headlightBezel);

  const headlightLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.062, 16),
    headlightMat,
  );
  headlightLens.position.set(0, 0.31, 0.085);
  steeringPivot.add(headlightLens);

  // Handlebar grips & twin chrome side mirrors
  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10),
      tireMat,
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(s * 0.21, 0.31, -0.045);
    steeringPivot.add(grip);

    // Chrome mirror stalk & round mirror head
    steeringPivot.add(
      createTubeBetween(
        new THREE.Vector3(s * 0.13, 0.35, -0.01),
        new THREE.Vector3(s * 0.22, 0.48, -0.02),
        0.007,
        chromeMat,
        6,
      ),
    );
    const mirrorHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.016, 12),
      chromeMat,
    );
    mirrorHead.rotation.x = Math.PI / 2;
    mirrorHead.position.set(s * 0.225, 0.495, -0.02);
    steeringPivot.add(mirrorHead);
  }

  let currentSteer = 0;
  let puffClock = 0;

  return {
    type: 'scooter',
    root,
    update(dt: number, moveSpeed: number, steerAngle: number) {
      const wheelSpin = (moveSpeed * dt) / wheelRadius;
      frontWheel.rotation.x += wheelSpin;
      rearWheel.rotation.x += wheelSpin;

      currentSteer = THREE.MathUtils.damp(
        currentSteer,
        THREE.MathUtils.clamp(steerAngle, -0.45, 0.45),
        12,
        dt,
      );
      steeringPivot.rotation.y = currentSteer;

      // Gentle 2-stroke idle vibration + moving smoke puffs
      puffClock += dt * (1.8 + moveSpeed * 0.32);
      for (const puff of exhaustPuffs) {
        const life = (puffClock + puff.phase) % 1;
        puff.mesh.visible = moveSpeed > 0.3 || life < 0.7;
        puff.mesh.position.set(
          0.21 + Math.sin(life * 5) * 0.03,
          0.2 + life * 0.18,
          -0.68 - life * (0.25 + moveSpeed * 0.06),
        );
        const s = 0.55 + life * 1.45;
        puff.mesh.scale.setScalar(s);
      }
    },
    dispose() {
      plateTex?.dispose();
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    },
  };
}

export function createVehicleRig(type: VehicleType): VehicleRig {
  return type === 'scooter' ? buildVintageScooter() : buildClassicBicycle();
}

/**
 * Builds a parked world vehicle group resting on its kickstand at ground level,
 * matching the exact drivable 3D bicycle/scooter visuals so mounting feels seamless.
 */
export function createParkedVehicleMesh(
  type: VehicleType,
  x: number,
  y: number,
  z: number,
  rotY: number,
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = type === 'scooter' ? 'parked_map_scooter' : 'parked_map_bicycle';
  wrapper.position.set(x, y, z);
  wrapper.rotation.y = rotY;

  const rig = createVehicleRig(type);
  // Natural parked kickstand lean
  rig.root.rotation.z = type === 'bicycle' ? 0.11 : 0.06;
  wrapper.add(rig.root);
  return wrapper;
}
