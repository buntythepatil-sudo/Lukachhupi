import * as THREE from 'three';
import {
  MapBuildContext,
  createMapContext as baseCreateMapContext,
} from './mapHelpers';
import { PixarAnimator } from './pixarAnimator';
import {
  EscalatorZone,
  InteractiveDoor,
  MinimapBuilding,
  SeatSpot,
  VillageMinimapLayout,
} from './types';

export interface ModernMapBuildContext extends MapBuildContext {
  worldRadius: number;
  minimapLayout: VillageMinimapLayout;
}

export function createMapContext(
  worldRadius: number,
  groundTint: string,
): ModernMapBuildContext {
  const base = baseCreateMapContext();
  const minimapLayout: VillageMinimapLayout = {
    worldRadius,
    groundTint,
    roads: base.roads,
    waterRects: base.waterRects,
    buildings: base.buildings,
    landmarks: base.landmarks,
  };
  return {
    ...base,
    worldRadius,
    minimapLayout,
  };
}

const sharedBoxGeoCache = new Map<string, THREE.BoxGeometry>();

export function getBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  let geo = sharedBoxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    sharedBoxGeoCache.set(key, geo);
  }
  return geo;
}

export function addGroundPlane(
  ctx: MapBuildContext,
  size: number,
  material: THREE.Material,
): THREE.Mesh {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(40, size * 0.6), 48),
    material,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ctx.group.add(ground);
  return ground;
}

export function addRoadSegment(
  ctx: MapBuildContext,
  x: number,
  z: number,
  width: number,
  length: number,
  rotY: number,
  material: THREE.Material,
  yOffset = 0.025,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rotY;
  mesh.position.set(x, yOffset, z);
  mesh.receiveShadow = true;
  ctx.group.add(mesh);
  ctx.roads.push({ x, z, width, length, rotY });
  return mesh;
}

export interface ModernSolidBoxOpts {
  minY?: number;
  topY?: number;
  blocksSight?: boolean;
  climbable?: boolean;
}

export function addSolidBox(
  ctx: MapBuildContext,
  x: number,
  yCenter: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  opts?: ModernSolidBoxOpts,
): THREE.Mesh {
  const mesh = new THREE.Mesh(getBoxGeo(width, height, depth), material);
  mesh.position.set(x, yCenter, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  ctx.group.add(mesh);

  const boxMinY = opts?.minY ?? Math.max(0, yCenter - height * 0.5);
  const boxTopY = opts?.topY ?? yCenter + height * 0.5;
  ctx.boxes.push({
    minX: x - width * 0.5,
    maxX: x + width * 0.5,
    minZ: z - depth * 0.5,
    maxZ: z + depth * 0.5,
    blocksSight: opts?.blocksSight ?? true,
    ...(boxMinY > 0.02 ? { minY: boxMinY } : {}),
    ...(opts?.climbable ? { climbable: true, topY: boxTopY } : opts?.topY !== undefined ? { topY: opts.topY } : {}),
  });
  return mesh;
}

export interface ModernEnterableRoomOptions {
  id: string;
  label: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  doorSide: 'south' | 'north' | 'east' | 'west';
  doorWidth?: number;
  wallMat: THREE.Material;
  roofMat: THREE.Material;
  floorMat: THREE.Material;
  minimapKind: MinimapBuilding['kind'];
  addInteriorProps?: (roomGroup: THREE.Group) => void;
}

export function buildEnterableRoom(
  ctx: MapBuildContext,
  opts: ModernEnterableRoomOptions,
): THREE.Group {
  const {
    id,
    label,
    x,
    z,
    w,
    d,
    h,
    doorSide,
    doorWidth = 2.4,
    wallMat,
    roofMat,
    floorMat,
    minimapKind,
    addInteriorProps,
  } = opts;

  const room = new THREE.Group();
  room.position.set(x, 0, z);
  const t = 0.28;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const floor = new THREE.Mesh(getBoxGeo(w - 0.1, 0.08, d - 0.1), floorMat);
  floor.position.set(0, 0.04, 0);
  floor.receiveShadow = true;
  room.add(floor);

  const addWallSeg = (
    lx: number,
    lz: number,
    sw: number,
    sd: number,
    sh = h,
    yBase = 0,
  ) => {
    if (sw <= 0.05 || sd <= 0.05) return;
    const mesh = new THREE.Mesh(getBoxGeo(sw, sh, sd), wallMat);
    mesh.position.set(lx, yBase + sh * 0.5, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    room.add(mesh);

    if (yBase < 1.2) {
      ctx.boxes.push({
        minX: x + lx - sw * 0.5,
        maxX: x + lx + sw * 0.5,
        minZ: z + lz - sd * 0.5,
        maxZ: z + lz + sd * 0.5,
        blocksSight: true,
      });
    }
  };

  const lintelH = Math.max(0.45, h - 2.35);

  // South wall (+Z)
  if (doorSide === 'south') {
    const segW = Math.max(0.35, (w - doorWidth) * 0.5);
    addWallSeg(-(doorWidth * 0.5 + segW * 0.5), halfD - t * 0.5, segW, t);
    addWallSeg(doorWidth * 0.5 + segW * 0.5, halfD - t * 0.5, segW, t);
    addWallSeg(0, halfD - t * 0.5, doorWidth, t, lintelH, 2.35);
  } else {
    addWallSeg(0, halfD - t * 0.5, w, t);
  }

  // North wall (-Z)
  if (doorSide === 'north') {
    const segW = Math.max(0.35, (w - doorWidth) * 0.5);
    addWallSeg(-(doorWidth * 0.5 + segW * 0.5), -halfD + t * 0.5, segW, t);
    addWallSeg(doorWidth * 0.5 + segW * 0.5, -halfD + t * 0.5, segW, t);
    addWallSeg(0, -halfD + t * 0.5, doorWidth, t, lintelH, 2.35);
  } else {
    addWallSeg(0, -halfD + t * 0.5, w, t);
  }

  // East wall (+X)
  if (doorSide === 'east') {
    const segD = Math.max(0.35, (d - doorWidth) * 0.5);
    addWallSeg(halfW - t * 0.5, -(doorWidth * 0.5 + segD * 0.5), t, segD);
    addWallSeg(halfW - t * 0.5, doorWidth * 0.5 + segD * 0.5, t, segD);
    addWallSeg(halfW - t * 0.5, 0, t, doorWidth, lintelH, 2.35);
  } else {
    addWallSeg(halfW - t * 0.5, 0, t, d - t * 2);
  }

  // West wall (-X)
  if (doorSide === 'west') {
    const segD = Math.max(0.35, (d - doorWidth) * 0.5);
    addWallSeg(-halfW + t * 0.5, -(doorWidth * 0.5 + segD * 0.5), t, segD);
    addWallSeg(-halfW + t * 0.5, doorWidth * 0.5 + segD * 0.5, t, segD);
    addWallSeg(-halfW + t * 0.5, 0, t, doorWidth, lintelH, 2.35);
  } else {
    addWallSeg(-halfW + t * 0.5, 0, t, d - t * 2);
  }

  // Roof slab (fades smoothly when player enters room) with recessed glowing interior ceiling light panel
  const fadeRoofMat = roofMat.clone();
  fadeRoofMat.transparent = true;
  fadeRoofMat.opacity = 1;
  const roof = new THREE.Mesh(getBoxGeo(w + 0.42, 0.24, d + 0.42), fadeRoofMat);
  roof.position.set(0, h + 0.12, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  room.add(roof);

  // Warm recessed ceiling light panel & inner floor baseboard trim so floor/walls/ceiling never visually merge
  const ceilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf6,
    emissive: 0xffe8b8,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const lightPanel = new THREE.Mesh(
    getBoxGeo(Math.max(1.4, w * 0.44), 0.06, Math.max(1.2, d * 0.4)),
    ceilingLightMat,
  );
  lightPanel.position.set(0, h - 0.03, 0);
  room.add(lightPanel);

  // Realistic architectural detailing (plinth trim, roof cornice, mullioned windows, entrance canopy)
  // Tagged as lodDetail so distant facades stay fast on Android while looking razor-sharp up close
  const detailGroup = new THREE.Group();
  detailGroup.userData.lodDetail = true;
  detailGroup.userData.lodDistance = 48;

  const trimMat = createArchitecturalMetalMaterial('#2d3642', 0.66, 0.32);
  const plinthMat = createArchitecturalStoneMaterial('#55514b', '#3f3c37', 4);
  const windowGlassMat = createModernGlassMaterial(0x7cc0e8, 0.52);
  const canopyGlassMat = createModernGlassMaterial(0xa7daf2, 0.46);

  // Base stone plinth, architectural dado accent & upper parapet fascia around full perimeter
  const plinthN = new THREE.Mesh(getBoxGeo(w + 0.14, 0.38, 0.09), plinthMat);
  plinthN.position.set(0, 0.19, -halfD - 0.02);
  const plinthS = new THREE.Mesh(getBoxGeo(w + 0.14, 0.38, 0.09), plinthMat);
  plinthS.position.set(0, 0.19, halfD + 0.02);
  const plinthE = new THREE.Mesh(getBoxGeo(0.09, 0.38, d + 0.14), plinthMat);
  plinthE.position.set(halfW + 0.02, 0.19, 0);
  const plinthW = new THREE.Mesh(getBoxGeo(0.09, 0.38, d + 0.14), plinthMat);
  plinthW.position.set(-halfW - 0.02, 0.19, 0);
  const corniceN = new THREE.Mesh(getBoxGeo(w + 0.56, 0.28, 0.2), trimMat);
  corniceN.position.set(0, h + 0.28, -halfD - 0.16);
  const corniceS = new THREE.Mesh(getBoxGeo(w + 0.56, 0.28, 0.2), trimMat);
  corniceS.position.set(0, h + 0.28, halfD + 0.16);
  const corniceE = new THREE.Mesh(getBoxGeo(0.2, 0.28, d + 0.56), trimMat);
  corniceE.position.set(halfW + 0.16, h + 0.28, 0);
  const corniceW = new THREE.Mesh(getBoxGeo(0.2, 0.28, d + 0.56), trimMat);
  corniceW.position.set(-halfW - 0.16, h + 0.28, 0);
  // Warm exterior doorway sconce light bar above the entrance so doorways stand out clearly
  const porchGlow = new THREE.Mesh(
    getBoxGeo(
      doorSide === 'north' || doorSide === 'south' ? doorWidth + 0.3 : 0.12,
      0.11,
      doorSide === 'east' || doorSide === 'west' ? doorWidth + 0.3 : 0.12,
    ),
    ceilingLightMat,
  );
  if (doorSide === 'south') porchGlow.position.set(0, 2.48, halfD + 0.08);
  else if (doorSide === 'north') porchGlow.position.set(0, 2.48, -halfD - 0.08);
  else if (doorSide === 'east') porchGlow.position.set(halfW + 0.08, 2.48, 0);
  else porchGlow.position.set(-halfW - 0.08, 2.48, 0);

  detailGroup.add(
    plinthN,
    plinthS,
    plinthE,
    plinthW,
    corniceN,
    corniceS,
    corniceE,
    corniceW,
    porchGlow,
  );

  // Architectural facade windows with metallic frames on non-door walls (scales cleanly with tall roofs)
  const winH = Math.min(2.1, Math.max(1.05, h * 0.38));
  const winY = Math.min(h - 1.05, Math.max(1.7, h * 0.52));
  const addWindowBank = (
    wx: number,
    wz: number,
    span: number,
    alongX: boolean,
  ) => {
    const count = Math.max(1, Math.min(3, Math.floor((span - 1.6) / 2.6)));
    const panelW = Math.min(1.9, (span - 1.8) / count - 0.45);
    if (panelW < 0.65) return;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * (panelW + 0.55);
      const px = alongX ? wx + offset : wx;
      const pz = alongX ? wz : wz + offset;
      const frame = new THREE.Mesh(
        getBoxGeo(alongX ? panelW + 0.16 : 0.1, winH + 0.16, alongX ? 0.1 : panelW + 0.16),
        trimMat,
      );
      frame.position.set(px, winY, pz);
      const pane = new THREE.Mesh(
        getBoxGeo(alongX ? panelW : 0.13, winH, alongX ? 0.13 : panelW),
        windowGlassMat,
      );
      pane.position.set(px, winY, pz);
      detailGroup.add(frame, pane);
    }
  };

  if (doorSide !== 'north') addWindowBank(0, -halfD - 0.02, w, true);
  if (doorSide !== 'south') addWindowBank(0, halfD + 0.02, w, true);
  if (doorSide !== 'east') addWindowBank(halfW + 0.02, 0, d, false);
  if (doorSide !== 'west') addWindowBank(-halfW - 0.02, 0, d, false);

  // Sleek glass & steel entrance awning canopy above doorway
  const canopyW = doorWidth + 1.1;
  const canopyY = Math.min(h - 0.25, 2.62);
  const canopy = new THREE.Mesh(
    getBoxGeo(
      doorSide === 'north' || doorSide === 'south' ? canopyW : 1.15,
      0.08,
      doorSide === 'east' || doorSide === 'west' ? canopyW : 1.15,
    ),
    canopyGlassMat,
  );
  const canopyRim = new THREE.Mesh(
    getBoxGeo(
      doorSide === 'north' || doorSide === 'south' ? canopyW + 0.08 : 1.22,
      0.11,
      doorSide === 'east' || doorSide === 'west' ? canopyW + 0.08 : 1.22,
    ),
    trimMat,
  );
  if (doorSide === 'south') {
    canopy.position.set(0, canopyY, halfD + 0.55);
    canopyRim.position.set(0, canopyY - 0.02, halfD + 0.55);
  } else if (doorSide === 'north') {
    canopy.position.set(0, canopyY, -halfD - 0.55);
    canopyRim.position.set(0, canopyY - 0.02, -halfD - 0.55);
  } else if (doorSide === 'east') {
    canopy.position.set(halfW + 0.55, canopyY, 0);
    canopyRim.position.set(halfW + 0.55, canopyY - 0.02, 0);
  } else {
    canopy.position.set(-halfW - 0.55, canopyY, 0);
    canopyRim.position.set(-halfW - 0.55, canopyY - 0.02, 0);
  }
  detailGroup.add(canopy, canopyRim);
  room.add(detailGroup);

  if (addInteriorProps) {
    addInteriorProps(room);
  }

  const doorX =
    doorSide === 'east'
      ? x + halfW + 1.05
      : doorSide === 'west'
        ? x - halfW - 1.05
        : x;
  const doorZ =
    doorSide === 'south'
      ? z + halfD + 1.05
      : doorSide === 'north'
        ? z - halfD - 1.05
        : z;
  const insideX =
    doorSide === 'east'
      ? x + Math.min(1.2, halfW * 0.45)
      : doorSide === 'west'
        ? x - Math.min(1.2, halfW * 0.45)
        : x;
  const insideZ =
    doorSide === 'south'
      ? z + Math.min(1.2, halfD * 0.45)
      : doorSide === 'north'
        ? z - Math.min(1.2, halfD * 0.45)
        : z;

  ctx.group.add(room);
  ctx.buildings.push({ x, z, width: w, depth: d, rotY: 0, kind: minimapKind });
  ctx.houseInteriors.push({
    id,
    label,
    minX: x - halfW + 0.35,
    maxX: x + halfW - 0.35,
    minZ: z - halfD + 0.35,
    maxZ: z + halfD - 0.35,
    doorX,
    doorZ,
    insideX,
    insideZ,
    roofMeshes: [roof],
  });
  ctx.hidingSpots.push({
    x,
    z,
    label: `Inside ${label}`,
    kind: 'house',
  });

  return room;
}

export interface ModernMapExtras {
  seats: SeatSpot[];
  escalators: EscalatorZone[];
  interactiveDoors: InteractiveDoor[];
}

export function createModernExtras(): ModernMapExtras {
  return {
    seats: [],
    escalators: [],
    interactiveDoors: [],
  };
}

/**
 * Shared canvas-based architectural textures for crisp, Android-friendly PBR surfaces.
 */
const canvasTexCache = new Map<string, THREE.CanvasTexture>();

export function getTiledCanvasTexture(
  key: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  size = 256,
): THREE.CanvasTexture {
  const fullKey = `${key}_${repeatX}_${repeatY}_${size}`;
  const cached = canvasTexCache.get(fullKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  canvasTexCache.set(fullKey, tex);
  return tex;
}

export function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const key = `sign_${title}_${subtitle}_${bgHex}_${fgHex}_${accentHex}`;
  const cached = canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 512, 14);
    ctx.fillRect(0, 146, 512, 14);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 20, 492, 120);

    ctx.fillStyle = fgHex;
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, subtitle ? 68 : 82, 468);

    if (subtitle) {
      ctx.fillStyle = accentHex;
      ctx.font = '600 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(subtitle, 256, 114, 468);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  canvasTexCache.set(key, tex);
  return tex;
}

/**
 * Marks a Three.js object/group as a distance-culled detail layer for smooth Android performance.
 * engine.ts toggles visibility automatically based on player/camera distance.
 */
export function markLodDetail<T extends THREE.Object3D>(obj: T, maxDistance = 50): T {
  obj.userData.lodDetail = true;
  obj.userData.lodDistance = maxDistance;
  return obj;
}

/**
 * Shared monochrome canvas bump texture generator for tactile PBR depth (no external asset fetches).
 */
export function getTiledBumpTexture(
  key: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  size = 256,
): THREE.CanvasTexture {
  const fullKey = `bump_${key}_${repeatX}_${repeatY}_${size}`;
  const cached = canvasTexCache.get(fullKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  canvasTexCache.set(fullKey, tex);
  return tex;
}

const pbrMaterialCache = new Map<string, THREE.MeshStandardMaterial>();

/**
 * High-resolution 512px veined marble / terrazzo tile PBR material with grout bump & crisp IBL reflection.
 */
export function createMarbleTileMaterial(
  baseHex = '#ece8df',
  veinHex = '#d5cec0',
  repeat = 14,
): THREE.MeshStandardMaterial {
  const key = `marble_${baseHex}_${veinHex}_${repeat}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `marble512_${baseHex}_${veinHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Subtle per-tile tonal variation (realistic cut natural stone slabs)
      const tiles = 4;
      const step = w / tiles;
      for (let gx = 0; gx < tiles; gx++) {
        for (let gy = 0; gy < tiles; gy++) {
          const shade = ((gx * 7 + gy * 13) % 5) * 2 - 4;
          ctx.fillStyle = shade >= 0 ? `rgba(255,255,255,${shade * 0.012})` : `rgba(30,25,20,${-shade * 0.012})`;
          ctx.fillRect(gx * step, gy * step, step, step);
        }
      }

      // Organic mineral veining
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = i % 3 === 0 ? veinHex : 'rgba(150,140,126,0.22)';
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.1;
        ctx.beginPath();
        const startX = ((i * 61) % w);
        ctx.moveTo(startX, 0);
        ctx.bezierCurveTo(
          (startX + (i % 2 === 0 ? 75 : -65) + w) % w,
          h * 0.33,
          (startX + (i % 2 === 0 ? -55 : 82) + w) % w,
          h * 0.68,
          (startX + (i * 23)) % w,
          h,
        );
        ctx.stroke();
      }

      // Crisp chamfered grout joints
      ctx.strokeStyle = veinHex;
      ctx.lineWidth = 2.5;
      for (let i = 0; i <= tiles; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(w, i * step);
        ctx.stroke();
      }
    },
    repeat,
    repeat,
    512,
  );

  const bump = getTiledBumpTexture(
    `marble_grout_${repeat}`,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(0, 0, w, h);
      const step = w / 4;
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(w, i * step);
        ctx.stroke();
      }
    },
    repeat,
    repeat,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: 0.015,
    roughness: 0.24,
    metalness: 0.08,
    envMapIntensity: 1.35,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Architectural cut stone / travertine / poured concrete PBR material with coursing joints & mineral grain.
 */
export function createArchitecturalStoneMaterial(
  baseHex = '#dcd4c6',
  jointHex = '#b8ae9e',
  repeat = 6,
): THREE.MeshStandardMaterial {
  const key = `stone_${baseHex}_${jointHex}_${repeat}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `stone512_${baseHex}_${jointHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Running-bond architectural stone courses
      const rows = 6;
      const rowH = h / rows;
      const cols = 3;
      const colW = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * colW + offset;
          const y = r * rowH;
          const v = ((r * 11 + c * 17 + 20) % 7) - 3;
          ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.016})` : `rgba(25,20,15,${-v * 0.018})`;
          ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
          ctx.strokeStyle = jointHex;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, colW, rowH);
        }
      }

      // Fine mineral speckle
      for (let i = 0; i < 420; i++) {
        const sx = (i * 97) % w;
        const sy = (i * 53 + Math.floor(i / 5) * 19) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,18,14,0.06)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    },
    repeat,
    repeat,
    512,
  );

  const bump = getTiledBumpTexture(
    `stone_courses_${repeat}`,
    (ctx, w, h) => {
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, w, h);
      const rows = 6;
      const rowH = h / rows;
      const cols = 3;
      const colW = w / cols;
      ctx.strokeStyle = '#404040';
      ctx.lineWidth = 2.5;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.strokeRect(c * colW + offset, r * rowH, colW, rowH);
        }
      }
    },
    repeat,
    repeat,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: 0.028,
    roughness: 0.72,
    metalness: 0.05,
    envMapIntensity: 0.85,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Architectural painted stucco / acoustic wall panel PBR material with rich color depth,
 * subtle vertical panel seams, and fine plaster grain (prevents flat washed-out walls).
 */
export function createArchitecturalWallMaterial(
  baseHex = '#c9b79f',
  seamHex = '#a8967e',
  repeat = 6,
  roughness = 0.68,
): THREE.MeshStandardMaterial {
  const key = `wall_${baseHex}_${seamHex}_${repeat}_${roughness.toFixed(2)}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `wall512_${baseHex}_${seamHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural wall panel tonal depth & shadow reveals
      const cols = 4;
      const rows = 2;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const shade = ((r * 5 + c * 11) % 5) - 2;
          ctx.fillStyle =
            shade >= 0
              ? `rgba(255,255,255,${(shade * 0.014).toFixed(3)})`
              : `rgba(18,16,14,${(-shade * 0.018).toFixed(3)})`;
          ctx.fillRect(c * cw, r * rh, cw, rh);
        }
      }

      // Crisp architectural reveal lines
      ctx.strokeStyle = seamHex;
      ctx.lineWidth = 2;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, rh);
      ctx.lineTo(w, rh);
      ctx.stroke();

      // Subtle organic matte stucco plaster micro-texture
      for (let i = 0; i < 480; i++) {
        const sx = (i * 83) % w;
        const sy = (i * 61 + Math.floor(i / 6) * 23) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(18,15,12,0.05)';
        ctx.fillRect(sx, sy, 3, 2);
      }
    },
    repeat,
    repeat,
    512,
  );

  const bump = getTiledBumpTexture(
    `wall_panel_${repeat}`,
    (ctx, w, h) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#505050';
      ctx.lineWidth = 2.5;
      const cw = w / 4;
      for (let c = 0; c <= 4; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
    },
    repeat,
    repeat,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: 0.018,
    roughness,
    metalness: 0.05,
    envMapIntensity: 0.85,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Brushed architectural metal (steel, bronze, verdigris copper, champagne gold) with subtle grain & patina.
 */
export function createArchitecturalMetalMaterial(
  baseHex = '#8d96a1',
  metalness = 0.78,
  roughness = 0.3,
  patinaHex?: string,
): THREE.MeshStandardMaterial {
  const key = `metal_${baseHex}_${metalness}_${roughness}_${patinaHex ?? ''}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `metal256_${baseHex}_${patinaHex ?? 'none'}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Fine anisotropic brushed lines
      for (let y = 0; y < h; y += 2) {
        const alpha = ((y * 19) % 7) * 0.008;
        ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
        ctx.fillRect(0, y, w, 1);
      }

      // Optional aged bronze / verdigris patina mottling
      if (patinaHex) {
        for (let i = 0; i < 42; i++) {
          const px = (i * 59) % w;
          const py = (i * 41) % h;
          const rad = 12 + (i % 5) * 9;
          const grad = ctx.createRadialGradient(px, py, 1, px, py, rad);
          grad.addColorStop(0, patinaHex);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },
    2,
    2,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    metalness,
    roughness,
    envMapIntensity: 1.45,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Natural hardwood / teak timber plank PBR material with woodgrain fibers and warm satin sheen.
 */
export function createArchitecturalWoodMaterial(
  baseHex = '#8d623e',
  grainHex = '#624026',
  repeat = 4,
): THREE.MeshStandardMaterial {
  const key = `wood_${baseHex}_${grainHex}_${repeat}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `wood256_${baseHex}_${grainHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      const planks = 6;
      const pw = h / planks;
      for (let p = 0; p < planks; p++) {
        const y0 = p * pw;
        ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(0, y0, w, pw);
        ctx.strokeStyle = grainHex;
        ctx.lineWidth = 1.1;
        for (let f = 0; f < 5; f++) {
          ctx.beginPath();
          const fy = y0 + (f + 0.5) * (pw / 5);
          ctx.moveTo(0, fy);
          ctx.bezierCurveTo(w * 0.35, fy + Math.sin(p + f) * 3, w * 0.7, fy - Math.cos(p + f) * 3, w, fy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(28,18,10,0.4)';
        ctx.fillRect(0, y0, w, 1.5);
      }
    },
    repeat,
    repeat,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.58,
    metalness: 0.04,
    envMapIntensity: 0.9,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Natural landscaped park lawn / grass turf PBR material with organic blade variation & micro-relief.
 */
export function createNaturalLawnMaterial(
  baseHex = '#488640',
  darkHex = '#366e31',
  repeat = 22,
): THREE.MeshStandardMaterial {
  const key = `lawn_${baseHex}_${darkHex}_${repeat}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const tex = getTiledCanvasTexture(
    `lawn256_${baseHex}_${darkHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % w;
        const y = (i * 47 + Math.floor(i / 8) * 13) % h;
        ctx.fillStyle = i % 3 === 0 ? darkHex : i % 5 === 0 ? 'rgba(138,194,92,0.34)' : 'rgba(30,68,26,0.22)';
        ctx.fillRect(x, y, 3, 6);
      }
    },
    repeat,
    repeat,
    256,
  );

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.65,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Shimmering architectural / coastal water PBR material with ripple normal/bump detail & sky reflections.
 * Caller can animate `mat.map.offset` and `mat.bumpMap.offset` in PixarAnimator for live ripples!
 */
export function createRealisticWaterMaterial(
  colorHex = 0x1d7ea8,
  opacity = 0.88,
  repeat = 10,
): THREE.MeshStandardMaterial {
  const tex = getTiledCanvasTexture(
    `water_surface_${colorHex}_${repeat}`,
    (ctx, w, h) => {
      const c = new THREE.Color(colorHex);
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(0, 0, w, h);

      // Soft sunlit caustic wave bands
      for (let i = 0; i < 28; i++) {
        const y = (i / 28) * h;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(210,245,255,0.16)' : 'rgba(10,45,75,0.18)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const wy = y + Math.sin((x / w) * Math.PI * 4 + i * 0.7) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    },
    repeat,
    repeat,
    256,
  ).clone();
  tex.needsUpdate = true;

  const bump = getTiledBumpTexture(
    `water_ripples_${repeat}`,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) {
        const x = (i * 53) % w;
        const y = (i * 37) % h;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, 24);
        grad.addColorStop(0, '#dcdcdc');
        grad.addColorStop(0.6, '#505050');
        grad.addColorStop(1, '#808080');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeat,
    repeat,
    256,
  ).clone();
  bump.needsUpdate = true;

  return new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: 0.045,
    roughness: 0.1,
    metalness: 0.32,
    transparent: opacity < 0.99,
    opacity,
    envMapIntensity: 1.65,
  });
}

/**
 * Architectural tempered curtain-wall glass with specular sky reflection & subtle reflectivity.
 */
export function createModernGlassMaterial(tint = 0x99d6f2, opacity = 0.42): THREE.MeshStandardMaterial {
  const key = `glass_${tint}_${opacity.toFixed(2)}`;
  const cached = pbrMaterialCache.get(key);
  if (cached) return cached;

  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.06,
    metalness: 0.36,
    transparent: true,
    opacity,
    envMapIntensity: 1.65,
  });
  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * High-resolution 512px Portuguese-stone Copacabana promenade wave mosaic with stone cobble micro-texture.
 */
export function createCopacabanaWaveMaterial(repeat = 10): THREE.MeshStandardMaterial {
  const tex = getTiledCanvasTexture(
    'rio_copacabana_mosaic_512',
    (ctx, w, h) => {
      ctx.fillStyle = '#f1ede3';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1c2026';
      ctx.lineWidth = 44;
      for (let row = 0; row < 4; row++) {
        const y = row * (h / 4) + h / 8;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const wy = y + Math.sin((x / w) * Math.PI * 4) * 32;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      // Subtle Portuguese limestone cobble speckles
      for (let i = 0; i < 450; i++) {
        const sx = (i * 89) % w;
        const sy = (i * 67 + Math.floor(i / 6) * 23) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(sx, sy, 3, 3);
      }
    },
    repeat,
    repeat,
    512,
  );
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04, envMapIntensity: 0.85 });
}

/**
 * Championship mowed cricket outfield turf with crisp alternating cut bands and realistic grass grain.
 */
export function createCricketTurfMaterial(repeat = 14): THREE.MeshStandardMaterial {
  const tex = getTiledCanvasTexture(
    'cricket_turf_stripes_512',
    (ctx, w, h) => {
      const stripes = 8;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#3a8432' : '#49993f';
        ctx.fillRect(i * sw, 0, sw, h);
      }
      for (let i = 0; i < 800; i++) {
        const gx = (i * 61) % w;
        const gy = (i * 43 + Math.floor(i / 7) * 19) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(15,45,12,0.065)';
        ctx.fillRect(gx, gy, 2, 5);
      }
    },
    repeat,
    repeat,
    512,
  );
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.7 });
}

/**
 * Adds a smooth walkable solid-masonry stairway connecting floorY0 to floorY1 along +Z, -Z, +X, or -X.
 * Every step extends solidly down to `startY` (zero hollow cavities underneath) and side balustrades
 * prevent clipping through or stepping off the staircase flanks.
 */
export function buildWalkableStairs(
  ctx: MapBuildContext,
  opts: {
    startX: number;
    startZ: number;
    startY: number;
    endY: number;
    width: number;
    runLength: number;
    axis: '+z' | '-z' | '+x' | '-x';
    steps?: number;
    stepMat: THREE.Material;
    railMat?: THREE.Material;
    parent?: THREE.Object3D;
  },
): void {
  const parent = opts.parent ?? ctx.group;
  const rise = Math.abs(opts.endY - opts.startY);
  const steps = Math.max(4, opts.steps ?? Math.ceil(rise / 0.25));
  const dy = (opts.endY - opts.startY) / steps;
  const dl = opts.runLength / steps;
  const dirX = opts.axis === '+x' ? 1 : opts.axis === '-x' ? -1 : 0;
  const dirZ = opts.axis === '+z' ? 1 : opts.axis === '-z' ? -1 : 0;
  const baseY = Math.min(opts.startY, opts.endY);

  for (let i = 0; i < steps; i++) {
    const topY = opts.startY + dy * (i + 1);
    const stepH = Math.max(0.24, topY - baseY);
    const dist = dl * (i + 0.5);
    const cx = opts.startX + dirX * dist;
    const cz = opts.startZ + dirZ * dist;
    const sx = dirX !== 0 ? dl + 0.06 : opts.width;
    const sz = dirZ !== 0 ? dl + 0.06 : opts.width;

    const mesh = new THREE.Mesh(getBoxGeo(sx, stepH, sz), opts.stepMat);
    mesh.position.set(cx, baseY + stepH * 0.5, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    parent.add(mesh);

    ctx.boxes.push({
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      minY: baseY,
      topY,
      blocksSight: stepH > 1.35,
      climbable: true,
    });
  }

  if (opts.railMat) {
    const slopeLen = Math.hypot(opts.runLength, opts.endY - opts.startY);
    const pitch = Math.atan2(opts.endY - opts.startY, opts.runLength);
    const midDist = opts.runLength * 0.5;
    const midY = (opts.startY + opts.endY) * 0.5 + 0.95;
    const wallThick = 0.22;
    const wallSegs = 4;
    const segRun = opts.runLength / wallSegs;

    for (const side of [-1, 1]) {
      const offset = side * (opts.width * 0.5 + wallThick * 0.5 + 0.02);
      const rx = opts.startX + dirX * midDist + (dirZ !== 0 ? offset : 0);
      const rz = opts.startZ + dirZ * midDist + (dirX !== 0 ? offset : 0);

      // Sloped top coping handrail
      const rail = new THREE.Mesh(
        getBoxGeo(dirX !== 0 ? slopeLen + 0.14 : wallThick + 0.08, 0.11, dirZ !== 0 ? slopeLen + 0.14 : wallThick + 0.08),
        opts.railMat,
      );
      rail.position.set(rx, midY, rz);
      if (dirZ !== 0) rail.rotation.x = dirZ > 0 ? -pitch : pitch;
      else rail.rotation.z = dirX > 0 ? pitch : -pitch;
      rail.castShadow = true;
      parent.add(rail);

      // Solid stepped masonry balustrade wall & non-climbable side colliders (blocks walking through sides!)
      for (let s = 0; s < wallSegs; s++) {
        const tMid = (s + 0.5) / wallSegs;
        const segTopY = opts.startY + (opts.endY - opts.startY) * ((s + 1) / wallSegs) + 0.84;
        const segH = Math.max(0.75, segTopY - baseY);
        const wx = opts.startX + dirX * (opts.runLength * tMid) + (dirZ !== 0 ? offset : 0);
        const wz = opts.startZ + dirZ * (opts.runLength * tMid) + (dirX !== 0 ? offset : 0);
        const wsx = dirX !== 0 ? segRun + 0.04 : wallThick;
        const wsz = dirZ !== 0 ? segRun + 0.04 : wallThick;

        const wallMesh = new THREE.Mesh(getBoxGeo(wsx, segH, wsz), opts.railMat);
        wallMesh.position.set(wx, baseY + segH * 0.5, wz);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        parent.add(wallMesh);

        ctx.boxes.push({
          minX: wx - wsx * 0.5,
          maxX: wx + wsx * 0.5,
          minZ: wz - wsz * 0.5,
          maxZ: wz + wsz * 0.5,
          minY: baseY,
          topY: segTopY,
          blocksSight: segH > 1.4,
          climbable: false,
        });
      }
    }
  }
}

/**
 * Builds a realistic, fully working 3D escalator (upward or downward) with:
 * - Animated metallic step treads cycling smoothly along the incline
 * - Translucent glass balustrades & black moving handrail strips
 * - Metallic landing comb plates & glowing direction indicator arrows
 * - Stepped climbable colliders so vertical elevation transitions are rock-solid
 * - Registered EscalatorZone so engine.ts conveys players automatically between floors
 */
export function buildWorkingEscalator(
  ctx: MapBuildContext,
  animator: PixarAnimator,
  extras: ModernMapExtras,
  opts: {
    id: string;
    startX: number;
    startZ: number;
    startY: number;
    endY: number;
    runLength: number;
    width?: number;
    axis: '+z' | '-z' | '+x' | '-x';
    direction: 'up' | 'down';
    speed?: number;
    accentColor?: number;
    label?: string;
  },
): void {
  const width = opts.width ?? 2.2;
  const speed = opts.speed ?? 2.45;
  const dirX = opts.axis === '+x' ? 1 : opts.axis === '-x' ? -1 : 0;
  const dirZ = opts.axis === '+z' ? 1 : opts.axis === '-z' ? -1 : 0;
  const endX = opts.startX + dirX * opts.runLength;
  const endZ = opts.startZ + dirZ * opts.runLength;

  const escGroup = new THREE.Group();
  ctx.group.add(escGroup);

  const steelMat = createArchitecturalMetalMaterial('#c2cad4', 0.8, 0.26);
  const treadMat = createArchitecturalMetalMaterial('#3d434d', 0.65, 0.42);
  const yellowEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf4be2a,
    emissive: 0x6b4f08,
    emissiveIntensity: 0.25,
    roughness: 0.42,
  });
  const handrailMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.34,
    metalness: 0.18,
    envMapIntensity: 1.2,
  });
  const glassMat = createModernGlassMaterial(0xa7ddf5, 0.38);
  const arrowMat = new THREE.MeshStandardMaterial({
    color: opts.direction === 'up' ? 0x38d97c : 0xf59e0b,
    emissive: opts.direction === 'up' ? 0x16a34a : 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const dyTotal = opts.endY - opts.startY;
  const slopeLen = Math.hypot(opts.runLength, dyTotal);
  const pitch = Math.atan2(dyTotal, opts.runLength);
  const midX = (opts.startX + endX) * 0.5;
  const midZ = (opts.startZ + endZ) * 0.5;
  const midY = (opts.startY + opts.endY) * 0.5;

  // Under-truss structural spine
  const truss = new THREE.Mesh(
    getBoxGeo(
      dirX !== 0 ? slopeLen + 0.5 : width + 0.34,
      0.46,
      dirZ !== 0 ? slopeLen + 0.5 : width + 0.34,
    ),
    steelMat,
  );
  truss.position.set(midX, midY - 0.32, midZ);
  if (dirZ !== 0) truss.rotation.x = dirZ > 0 ? -pitch : pitch;
  else truss.rotation.z = dirX > 0 ? pitch : -pitch;
  truss.castShadow = true;
  truss.receiveShadow = true;
  escGroup.add(truss);

  // Top & bottom metallic landing comb plates
  const plateLen = 0.9;
  for (const isTop of [false, true]) {
    const px = isTop ? endX + dirX * 0.25 : opts.startX - dirX * 0.25;
    const pz = isTop ? endZ + dirZ * 0.25 : opts.startZ - dirZ * 0.25;
    const py = isTop ? opts.endY : opts.startY;
    const plate = new THREE.Mesh(
      getBoxGeo(dirX !== 0 ? plateLen : width + 0.28, 0.12, dirZ !== 0 ? plateLen : width + 0.28),
      steelMat,
    );
    plate.position.set(px, py - 0.05, pz);
    plate.receiveShadow = true;
    escGroup.add(plate);

    // Direction indicator strip at entry & exit
    const indicator = new THREE.Mesh(
      getBoxGeo(dirX !== 0 ? 0.18 : width * 0.52, 0.03, dirZ !== 0 ? 0.18 : width * 0.52),
      arrowMat,
    );
    indicator.position.set(px, py + 0.02, pz);
    escGroup.add(indicator);
  }

  // Side glass balustrades + black moving handrails + side solid walls (keep player inside lane)
  const sideOffset = width * 0.5 + 0.1;
  for (const side of [-1, 1]) {
    const ox = dirZ !== 0 ? side * sideOffset : 0;
    const oz = dirX !== 0 ? side * sideOffset : 0;

    // Glass panel
    const glassPanel = new THREE.Mesh(
      getBoxGeo(dirX !== 0 ? slopeLen + 0.2 : 0.06, 0.92, dirZ !== 0 ? slopeLen + 0.2 : 0.06),
      glassMat,
    );
    glassPanel.position.set(midX + ox, midY + 0.48, midZ + oz);
    if (dirZ !== 0) glassPanel.rotation.x = dirZ > 0 ? -pitch : pitch;
    else glassPanel.rotation.z = dirX > 0 ? pitch : -pitch;
    escGroup.add(glassPanel);

    // Black moving rubber handrail
    const rail = new THREE.Mesh(
      getBoxGeo(dirX !== 0 ? slopeLen + 0.55 : 0.13, 0.09, dirZ !== 0 ? slopeLen + 0.55 : 0.13),
      handrailMat,
    );
    rail.position.set(midX + ox, midY + 0.98, midZ + oz);
    if (dirZ !== 0) rail.rotation.x = dirZ > 0 ? -pitch : pitch;
    else rail.rotation.z = dirX > 0 ? pitch : -pitch;
    escGroup.add(rail);

    // Steel skirt base
    const skirt = new THREE.Mesh(
      getBoxGeo(dirX !== 0 ? slopeLen + 0.4 : 0.16, 0.22, dirZ !== 0 ? slopeLen + 0.4 : 0.16),
      steelMat,
    );
    skirt.position.set(midX + ox, midY + 0.04, midZ + oz);
    if (dirZ !== 0) skirt.rotation.x = dirZ > 0 ? -pitch : pitch;
    else skirt.rotation.z = dirX > 0 ? pitch : -pitch;
    escGroup.add(skirt);

    // Subtle accent trim strip
    if (opts.accentColor !== undefined) {
      const accentMat = new THREE.MeshStandardMaterial({
        color: opts.accentColor,
        emissive: opts.accentColor,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const strip = new THREE.Mesh(
        getBoxGeo(dirX !== 0 ? slopeLen : 0.04, 0.045, dirZ !== 0 ? slopeLen : 0.04),
        accentMat,
      );
      strip.position.set(midX + ox * 1.06, midY + 0.16, midZ + oz * 1.06);
      if (dirZ !== 0) strip.rotation.x = dirZ > 0 ? -pitch : pitch;
      else strip.rotation.z = dirX > 0 ? pitch : -pitch;
      escGroup.add(strip);
    }
  }

  // Animated escalator steps cycling smoothly along the incline
  const stepCount = Math.max(12, Math.round(opts.runLength * 2.1));
  const stepDepth = (opts.runLength / stepCount) * 0.94;
  const stepMeshes: THREE.Group[] = [];
  const treadGeo = getBoxGeo(
    dirX !== 0 ? stepDepth : width - 0.16,
    0.14,
    dirZ !== 0 ? stepDepth : width - 0.16,
  );
  const edgeGeo = getBoxGeo(
    dirX !== 0 ? 0.06 : width - 0.18,
    0.03,
    dirZ !== 0 ? 0.06 : width - 0.18,
  );

  for (let i = 0; i < stepCount; i++) {
    const stepG = new THREE.Group();
    const tread = new THREE.Mesh(treadGeo, treadMat);
    tread.receiveShadow = true;
    const edge = new THREE.Mesh(edgeGeo, yellowEdgeMat);
    edge.position.set(dirX * stepDepth * 0.42, 0.075, dirZ * stepDepth * 0.42);
    stepG.add(tread, edge);
    escGroup.add(stepG);
    stepMeshes.push(stepG);
  }

  // Moving handrail markers so the handrail motion is visually unmistakable
  const railDotGeo = getBoxGeo(0.14, 0.03, 0.14);
  const railDotMat = new THREE.MeshStandardMaterial({ color: 0x626b78, roughness: 0.4 });
  const railDots: Array<{ mesh: THREE.Mesh; side: number; idx: number }> = [];
  const dotsPerSide = 6;
  for (const side of [-1, 1]) {
    for (let i = 0; i < dotsPerSide; i++) {
      const m = new THREE.Mesh(railDotGeo, railDotMat);
      escGroup.add(m);
      railDots.push({ mesh: m, side, idx: i });
    }
  }

  // Register smooth animation loop (zero per-frame allocations)
  const travelSign = opts.direction === 'up' ? 1 : -1;
  const normSpeed = speed / Math.max(0.5, opts.runLength);
  animator.add((elapsed) => {
    const shift = elapsed * normSpeed * travelSign;
    for (let i = 0; i < stepMeshes.length; i++) {
      let t = (i / stepMeshes.length + shift) % 1;
      if (t < 0) t += 1;
      const sx = opts.startX + dirX * opts.runLength * t;
      const sz = opts.startZ + dirZ * opts.runLength * t;
      const sy = opts.startY + dyTotal * t;
      stepMeshes[i].position.set(sx, sy - 0.06, sz);
    }
    for (let i = 0; i < railDots.length; i++) {
      const rd = railDots[i];
      let t = (rd.idx / dotsPerSide + shift) % 1;
      if (t < 0) t += 1;
      const ox = dirZ !== 0 ? rd.side * sideOffset : 0;
      const oz = dirX !== 0 ? rd.side * sideOffset : 0;
      rd.mesh.position.set(
        opts.startX + dirX * opts.runLength * t + ox,
        opts.startY + dyTotal * t + 1.03,
        opts.startZ + dirZ * opts.runLength * t + oz,
      );
    }
  });

  // Stepped climbable floor colliders along escalator spine (supports walking or riding smoothly)
  const colSteps = Math.max(10, Math.ceil(Math.abs(dyTotal) / 0.28));
  const cdl = opts.runLength / colSteps;
  const cdy = dyTotal / colSteps;
  for (let i = 0; i < colSteps; i++) {
    const topY = opts.startY + cdy * (i + 1);
    const minY = Math.max(0, opts.startY + cdy * i - 0.25);
    const dist = cdl * (i + 0.5);
    const cx = opts.startX + dirX * dist;
    const cz = opts.startZ + dirZ * dist;
    const sx = dirX !== 0 ? cdl + 0.14 : width - 0.1;
    const sz = dirZ !== 0 ? cdl + 0.14 : width - 0.1;
    ctx.boxes.push({
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      minY,
      topY,
      blocksSight: false,
      climbable: true,
    });
  }

  // Register EscalatorZone for automatic transport in engine.ts
  // For 'up': travels from (startX, startZ, startY) -> (endX, endZ, endY).
  // For 'down': travels from (endX, endZ, endY) -> (startX, startZ, startY).
  const minX = Math.min(opts.startX, endX) - (dirX === 0 ? width * 0.48 : 0.35);
  const maxX = Math.max(opts.startX, endX) + (dirX === 0 ? width * 0.48 : 0.35);
  const minZ = Math.min(opts.startZ, endZ) - (dirZ === 0 ? width * 0.48 : 0.35);
  const maxZ = Math.max(opts.startZ, endZ) + (dirZ === 0 ? width * 0.48 : 0.35);

  extras.escalators.push({
    id: opts.id,
    minX,
    maxX,
    minZ,
    maxZ,
    startX: opts.direction === 'up' ? opts.startX : endX,
    startZ: opts.direction === 'up' ? opts.startZ : endZ,
    startY: opts.direction === 'up' ? opts.startY : opts.endY,
    endX: opts.direction === 'up' ? endX : opts.startX,
    endZ: opts.direction === 'up' ? endZ : opts.startZ,
    endY: opts.direction === 'up' ? opts.endY : opts.startY,
    speed,
    direction: opts.direction,
    label: opts.label ?? (opts.direction === 'up' ? 'Up Escalator' : 'Down Escalator'),
  });
}

/**
 * Builds an interactive modern bench, chair, sofa, or playable swing and registers its SeatSpot.
 */
export function buildInteractiveSeat(
  ctx: MapBuildContext,
  extras: ModernMapExtras,
  opts: {
    id: string;
    x: number;
    z: number;
    floorY?: number;
    rotY?: number;
    kind: 'bench' | 'chair' | 'sofa' | 'swing' | 'spin_chair';
    color?: number;
    frameColor?: number;
    label?: string;
    registerCollider?: boolean;
  },
): THREE.Group {
  const floorY = opts.floorY ?? 0;
  const rotY = opts.rotY ?? 0;
  const g = new THREE.Group();
  g.position.set(opts.x, floorY, opts.z);
  g.rotation.y = rotY;
  ctx.group.add(g);

  const mainMat =
    opts.kind === 'bench' || opts.kind === 'swing'
      ? opts.color !== undefined
        ? new THREE.MeshStandardMaterial({
            color: opts.color,
            roughness: 0.54,
            metalness: 0.05,
            envMapIntensity: 0.95,
          })
        : createArchitecturalWoodMaterial('#855938', '#5b3920', 2)
      : new THREE.MeshStandardMaterial({
          color: opts.color ?? (opts.kind === 'sofa' ? 0x3b6e8c : 0x9c6b43),
          roughness: opts.kind === 'sofa' ? 0.82 : 0.58,
          metalness: 0.04,
          envMapIntensity: 0.85,
        });
  const frameHex = opts.frameColor !== undefined ? `#${opts.frameColor.toString(16).padStart(6, '0')}` : '#2f353f';
  const frameMat = createArchitecturalMetalMaterial(frameHex, 0.72, 0.32);

  if (opts.kind === 'bench') {
    const seat = new THREE.Mesh(getBoxGeo(2.0, 0.1, 0.62), mainMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(getBoxGeo(2.0, 0.48, 0.08), mainMat);
    back.position.set(0, 0.82, -0.27);
    back.rotation.x = -0.14;
    back.castShadow = true;
    g.add(seat, back);

    for (const lx of [-0.82, 0.82]) {
      const legF = new THREE.Mesh(getBoxGeo(0.08, 0.48, 0.08), frameMat);
      legF.position.set(lx, 0.24, 0.22);
      const legB = new THREE.Mesh(getBoxGeo(0.08, 0.96, 0.08), frameMat);
      legB.position.set(lx, 0.48, -0.24);
      g.add(legF, legB);
    }

    if (opts.registerCollider !== false) {
      const hw = Math.abs(Math.cos(rotY)) * 1.0 + Math.abs(Math.sin(rotY)) * 0.34;
      const hd = Math.abs(Math.sin(rotY)) * 1.0 + Math.abs(Math.cos(rotY)) * 0.34;
      ctx.boxes.push({
        minX: opts.x - hw,
        maxX: opts.x + hw,
        minZ: opts.z - hd,
        maxZ: opts.z + hd,
        minY: floorY,
        topY: floorY + 0.56,
        blocksSight: false,
        climbable: true,
      });
    }

    extras.seats.push({
      id: opts.id,
      x: opts.x + Math.sin(rotY) * 0.08,
      z: opts.z + Math.cos(rotY) * 0.08,
      floorY,
      seatY: 0.53,
      rotY,
      label: opts.label ?? 'Bench',
      kind: 'bench',
    });
  } else if (opts.kind === 'chair') {
    const seat = new THREE.Mesh(getBoxGeo(0.64, 0.08, 0.6), mainMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    const back = new THREE.Mesh(getBoxGeo(0.62, 0.52, 0.07), mainMat);
    back.position.set(0, 0.78, -0.27);
    back.castShadow = true;
    g.add(seat, back);
    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(getBoxGeo(0.055, 0.46, 0.055), frameMat);
        leg.position.set(lx, 0.23, lz);
        g.add(leg);
      }
    }
    if (opts.registerCollider !== false) {
      ctx.boxes.push({
        minX: opts.x - 0.34,
        maxX: opts.x + 0.34,
        minZ: opts.z - 0.34,
        maxZ: opts.z + 0.34,
        minY: floorY,
        topY: floorY + 0.54,
        blocksSight: false,
        climbable: true,
      });
    }
    extras.seats.push({
      id: opts.id,
      x: opts.x,
      z: opts.z,
      floorY,
      seatY: 0.52,
      rotY,
      label: opts.label ?? 'Chair',
      kind: 'chair',
    });
  } else if (opts.kind === 'spin_chair') {
    // Ergonomic 5-star caster swivel office chair with rotating seat/backrest/armrest pivot!
    const casterMat = createArchitecturalMetalMaterial('#1e242c', 0.62, 0.38);
    const chromeMat = createArchitecturalMetalMaterial('#cbd5e1', 0.88, 0.22);

    // 5-star base & rolling caster wheels
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(getBoxGeo(0.045, 0.036, 0.34), casterMat);
      spoke.position.set(Math.sin(a) * 0.16, 0.08, Math.cos(a) * 0.16);
      spoke.rotation.y = a;
      const wheel = new THREE.Mesh(getBoxGeo(0.05, 0.055, 0.05), casterMat);
      wheel.position.set(Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3);
      g.add(spoke, wheel);
    }
    const stem = new THREE.Mesh(getBoxGeo(0.075, 0.38, 0.075), chromeMat);
    stem.position.y = 0.27;
    g.add(stem);

    // Rotating upper assembly
    const spinPivot = new THREE.Group();
    spinPivot.position.set(0, 0.46, 0);
    g.add(spinPivot);

    const cushion = new THREE.Mesh(getBoxGeo(0.58, 0.09, 0.56), mainMat);
    cushion.castShadow = true;
    const spine = new THREE.Mesh(getBoxGeo(0.07, 0.42, 0.07), frameMat);
    spine.position.set(0, 0.22, -0.28);
    const back = new THREE.Mesh(getBoxGeo(0.54, 0.56, 0.075), mainMat);
    back.position.set(0, 0.42, -0.27);
    back.rotation.x = -0.1;
    back.castShadow = true;
    const armL = new THREE.Mesh(getBoxGeo(0.06, 0.22, 0.36), frameMat);
    armL.position.set(-0.3, 0.14, -0.02);
    const armR = new THREE.Mesh(getBoxGeo(0.06, 0.22, 0.36), frameMat);
    armR.position.set(0.3, 0.14, -0.02);
    spinPivot.add(cushion, spine, back, armL, armR);

    if (opts.registerCollider !== false) {
      ctx.boxes.push({
        minX: opts.x - 0.36,
        maxX: opts.x + 0.36,
        minZ: opts.z - 0.36,
        maxZ: opts.z + 0.36,
        minY: floorY,
        topY: floorY + 0.56,
        blocksSight: false,
        climbable: true,
      });
    }

    extras.seats.push({
      id: opts.id,
      x: opts.x,
      z: opts.z,
      floorY,
      seatY: 0.54,
      rotY,
      label: opts.label ?? 'Spinning Office Chair',
      kind: 'spin_chair',
      spinPivot,
      spinAngle: 0,
      spinVelocity: 0,
    });
  } else if (opts.kind === 'sofa') {
    const base = new THREE.Mesh(getBoxGeo(2.3, 0.36, 0.88), frameMat);
    base.position.y = 0.22;
    base.castShadow = true;
    const cushion = new THREE.Mesh(getBoxGeo(2.14, 0.18, 0.78), mainMat);
    cushion.position.set(0, 0.46, 0.04);
    cushion.castShadow = true;
    const back = new THREE.Mesh(getBoxGeo(2.26, 0.58, 0.2), mainMat);
    back.position.set(0, 0.76, -0.34);
    back.castShadow = true;
    const armL = new THREE.Mesh(getBoxGeo(0.18, 0.44, 0.86), mainMat);
    armL.position.set(-1.08, 0.54, 0);
    const armR = new THREE.Mesh(getBoxGeo(0.18, 0.44, 0.86), mainMat);
    armR.position.set(1.08, 0.54, 0);
    g.add(base, cushion, back, armL, armR);

    if (opts.registerCollider !== false) {
      const hw = Math.abs(Math.cos(rotY)) * 1.15 + Math.abs(Math.sin(rotY)) * 0.46;
      const hd = Math.abs(Math.sin(rotY)) * 1.15 + Math.abs(Math.cos(rotY)) * 0.46;
      ctx.boxes.push({
        minX: opts.x - hw,
        maxX: opts.x + hw,
        minZ: opts.z - hd,
        maxZ: opts.z + hd,
        minY: floorY,
        topY: floorY + 0.6,
        blocksSight: false,
        climbable: true,
      });
    }

    extras.seats.push({
      id: opts.id,
      x: opts.x + Math.sin(rotY) * 0.16,
      z: opts.z + Math.cos(rotY) * 0.16,
      floorY,
      seatY: 0.55,
      rotY,
      label: opts.label ?? 'Lounge Sofa',
      kind: 'sofa',
    });
  } else {
    // Playable park/garden swing with A-frame posts and hinged pendulum pivot
    const swingHeight = 2.65;
    const postGeo = getBoxGeo(0.1, swingHeight, 0.1);
    for (const sx of [-1.25, 1.25]) {
      const pF = new THREE.Mesh(postGeo, frameMat);
      pF.position.set(sx, swingHeight * 0.5, 0.55);
      pF.rotation.x = -0.21;
      pF.castShadow = true;
      const pB = new THREE.Mesh(postGeo, frameMat);
      pB.position.set(sx, swingHeight * 0.5, -0.55);
      pB.rotation.x = 0.21;
      pB.castShadow = true;
      g.add(pF, pB);
    }
    const topBar = new THREE.Mesh(getBoxGeo(2.75, 0.12, 0.12), frameMat);
    topBar.position.set(0, swingHeight - 0.04, 0);
    topBar.castShadow = true;
    g.add(topBar);

    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, swingHeight - 0.08, 0);
    g.add(swingPivot);

    const chainMat = new THREE.MeshStandardMaterial({
      color: 0xb5bec9,
      metalness: 0.72,
      roughness: 0.3,
    });
    const chainLen = 1.92;
    const chainGeo = getBoxGeo(0.035, chainLen, 0.035);
    for (const rx of [-0.46, 0.46]) {
      const chain = new THREE.Mesh(chainGeo, chainMat);
      chain.position.set(rx, -chainLen * 0.5, 0);
      swingPivot.add(chain);
    }
    const seatPlank = new THREE.Mesh(getBoxGeo(1.06, 0.09, 0.46), mainMat);
    seatPlank.position.set(0, -chainLen, 0);
    seatPlank.castShadow = true;
    swingPivot.add(seatPlank);

    // Side post colliders only (center stays clear for swinging!)
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    for (const sx of [-1.25, 1.25]) {
      const wx = opts.x + sx * cosR;
      const wz = opts.z - sx * sinR;
      ctx.circles.push({ x: wx, z: wz, radius: 0.28, blocksSight: false });
    }

    extras.seats.push({
      id: opts.id,
      x: opts.x,
      z: opts.z,
      floorY,
      seatY: swingHeight - 0.08 - chainLen + 0.048,
      rotY,
      label: opts.label ?? 'Garden Swing',
      kind: 'swing',
      swingPivot,
      swingRadius: chainLen,
      swingPhase: 0,
    });
  }

  return g;
}

/**
 * Builds an interactive hinged classroom/building door that swings open smoothly
 * when players or AI approach (registered on extras.interactiveDoors).
 */
export function buildInteractiveDoor(
  ctx: MapBuildContext,
  extras: ModernMapExtras,
  opts: {
    id: string;
    hingeX: number;
    hingeZ: number;
    floorY?: number;
    width?: number;
    height?: number;
    closedRotY?: number;
    openDeltaY?: number;
    color?: number;
    label?: string;
  },
): void {
  const floorY = opts.floorY ?? 0;
  const w = opts.width ?? 1.5;
  const h = opts.height ?? 2.35;
  const closedRotY = opts.closedRotY ?? 0;
  const openRotY = closedRotY + (opts.openDeltaY ?? Math.PI * 0.52);

  const pivot = new THREE.Group();
  pivot.position.set(opts.hingeX, floorY, opts.hingeZ);
  pivot.rotation.y = closedRotY;
  ctx.group.add(pivot);

  const doorMat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0x7a4e32,
    roughness: 0.62,
  });
  const glassMat = createModernGlassMaterial(0xbde4f7, 0.55);
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xd4b16a,
    metalness: 0.78,
    roughness: 0.25,
  });

  const panel = new THREE.Mesh(getBoxGeo(w, h, 0.09), doorMat);
  panel.position.set(w * 0.5, h * 0.5, 0);
  panel.castShadow = true;
  pivot.add(panel);

  const visionGlass = new THREE.Mesh(getBoxGeo(w * 0.42, h * 0.34, 0.11), glassMat);
  visionGlass.position.set(w * 0.52, h * 0.66, 0);
  pivot.add(visionGlass);

  const handle = new THREE.Mesh(getBoxGeo(0.14, 0.05, 0.18), handleMat);
  handle.position.set(w - 0.18, h * 0.46, 0);
  pivot.add(handle);

  extras.interactiveDoors.push({
    id: opts.id,
    pivot,
    hingeX: opts.hingeX,
    hingeZ: opts.hingeZ,
    floorY,
    closedRotY,
    openRotY,
    currentAngle: closedRotY,
    triggerRadius: 2.85,
    label: opts.label ?? 'Classroom Door',
  });
}

/**
 * Adds a sleek modern tree (rounded leafy crown or tropical palm) with light Android draw cost.
 */
export function addModernTree(
  ctx: MapBuildContext,
  x: number,
  z: number,
  opts?: {
    scale?: number;
    tropical?: boolean;
    blossomColor?: number;
    floorY?: number;
    withCollider?: boolean;
  },
): void {
  const scale = opts?.scale ?? 1.0;
  const floorY = opts?.floorY ?? 0;
  const g = new THREE.Group();
  g.position.set(x, floorY, z);
  ctx.group.add(g);

  const trunkMat = createArchitecturalWoodMaterial('#62442e', '#3e291b', 2);
  if (opts?.tropical) {
    // Segmented naturally leaning palm trunk with ringed bark silhouette
    const lean = ((Math.abs(Math.round(x * 13 + z * 7)) % 10) - 5) * 0.016;
    const lowerTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19 * scale, 0.3 * scale, 2.4 * scale, 8),
      trunkMat,
    );
    lowerTrunk.position.y = 1.2 * scale;
    lowerTrunk.rotation.z = lean;
    lowerTrunk.castShadow = true;
    const upperTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13 * scale, 0.19 * scale, 2.5 * scale, 8),
      trunkMat,
    );
    upperTrunk.position.set(-lean * 2.2 * scale, 3.55 * scale, 0);
    upperTrunk.rotation.z = lean * 1.45;
    upperTrunk.castShadow = true;
    g.add(lowerTrunk, upperTrunk);

    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x2b7e3c,
      roughness: 0.68,
      side: THREE.DoubleSide,
    });
    const frondTipMat = new THREE.MeshStandardMaterial({
      color: 0x3f9649,
      roughness: 0.64,
      side: THREE.DoubleSide,
    });
    const crown = new THREE.Group();
    crown.position.set(-lean * 4.2 * scale, 4.72 * scale, 0);
    // Two-segment naturally arching palm fronds (primary + drooping tip)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + (i % 2) * 0.18;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = ang;
      const baseSeg = new THREE.Mesh(
        getBoxGeo(0.46 * scale, 0.05 * scale, 1.45 * scale),
        frondMat,
      );
      baseSeg.position.set(0, 0.18 * scale, 0.72 * scale);
      baseSeg.rotation.x = -0.18;
      const tipSeg = new THREE.Mesh(
        getBoxGeo(0.34 * scale, 0.04 * scale, 1.35 * scale),
        frondTipMat,
      );
      tipSeg.position.set(0, -0.05 * scale, 1.95 * scale);
      tipSeg.rotation.x = 0.42;
      frondGroup.add(baseSeg, tipSeg);
      crown.add(frondGroup);
    }
    g.add(crown);
    ctx.swayFoliage.push(crown);
  } else {
    // Tapered hardwood trunk with forked upper branches and organic multi-tone foliage
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.3 * scale, 2.3 * scale, 8),
      trunkMat,
    );
    trunk.position.y = 1.15 * scale;
    trunk.castShadow = true;
    const branchA = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07 * scale, 0.12 * scale, 1.15 * scale, 6),
      trunkMat,
    );
    branchA.position.set(0.32 * scale, 2.15 * scale, 0.12 * scale);
    branchA.rotation.z = -0.52;
    const branchB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07 * scale, 0.11 * scale, 1.05 * scale, 6),
      trunkMat,
    );
    branchB.position.set(-0.28 * scale, 2.1 * scale, -0.18 * scale);
    branchB.rotation.z = 0.48;
    g.add(trunk, branchA, branchB);

    const baseCol = new THREE.Color(opts?.blossomColor ?? 0x356e37);
    const darkLeafMat = new THREE.MeshStandardMaterial({
      color: baseCol.clone().multiplyScalar(0.84),
      roughness: 0.86,
    });
    const litLeafMat = new THREE.MeshStandardMaterial({
      color: baseCol.clone().lerp(new THREE.Color(0x98b96a), 0.18),
      roughness: 0.78,
    });
    const canopy = new THREE.Group();
    canopy.position.y = 2.75 * scale;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18 * scale, 1), darkLeafMat);
    core.scale.set(1.15, 0.85, 1.12);
    core.castShadow = true;
    const lobe1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88 * scale, 1), litLeafMat);
    lobe1.position.set(0.68 * scale, 0.35 * scale, 0.36 * scale);
    lobe1.scale.set(1.1, 0.82, 1.05);
    const lobe2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82 * scale, 1), litLeafMat);
    lobe2.position.set(-0.62 * scale, 0.28 * scale, -0.34 * scale);
    lobe2.scale.set(1.05, 0.8, 1.12);
    const crownTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72 * scale, 1), litLeafMat);
    crownTop.position.set(0.08 * scale, 0.78 * scale, -0.06 * scale);
    canopy.add(core, lobe1, lobe2, crownTop);
    g.add(canopy);
    ctx.swayFoliage.push(canopy);
  }

  if (opts?.withCollider !== false) {
    ctx.circles.push({ x, z, radius: 0.42 * scale, blocksSight: true });
  }
}

/**
 * Builds an elevated walkable floor slab + optional perimeter glass railings.
 */
export function buildElevatedFloorSlab(
  ctx: MapBuildContext,
  opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    floorY: number;
    thickness?: number;
    mat: THREE.Material;
    supportPillars?: boolean;
    pillarMat?: THREE.Material;
  },
): THREE.Mesh {
  const th = opts.thickness ?? 0.32;
  const slab = new THREE.Mesh(getBoxGeo(opts.w, th, opts.d), opts.mat);
  slab.position.set(opts.x, opts.floorY - th * 0.5, opts.z);
  slab.receiveShadow = true;
  slab.castShadow = true;
  ctx.group.add(slab);

  ctx.boxes.push({
    minX: opts.x - opts.w * 0.5,
    maxX: opts.x + opts.w * 0.5,
    minZ: opts.z - opts.d * 0.5,
    maxZ: opts.z + opts.d * 0.5,
    minY: opts.floorY - th,
    topY: opts.floorY,
    blocksSight: true,
    climbable: true,
  });

  if (opts.supportPillars) {
    const pMat =
      opts.pillarMat ??
      new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.45, metalness: 0.12 });
    const h = Math.max(0.5, opts.floorY - th);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = opts.x + sx * (opts.w * 0.5 - 0.65);
        const pz = opts.z + sz * (opts.d * 0.5 - 0.65);
        addSolidBox(ctx, px, h * 0.5, pz, 0.52, h, 0.52, pMat, {
          minY: 0,
          topY: h,
          blocksSight: true,
        });
      }
    }
  }

  return slab;
}

/**
 * Adds a sleek modern glass safety railing along an elevated balcony edge (blocks falling off).
 */
export function addGlassRailing(
  ctx: MapBuildContext,
  x: number,
  z: number,
  w: number,
  d: number,
  floorY: number,
  railColor = 0xc5cdd6,
): void {
  const h = 1.05;
  const glass = new THREE.Mesh(getBoxGeo(w, h - 0.14, d), createModernGlassMaterial(0xb4e2f7, 0.34));
  glass.position.set(x, floorY + (h - 0.14) * 0.5 + 0.06, z);
  ctx.group.add(glass);

  const railMat = new THREE.MeshStandardMaterial({
    color: railColor,
    metalness: 0.68,
    roughness: 0.28,
  });
  const topCap = new THREE.Mesh(getBoxGeo(w + 0.04, 0.08, d + 0.04), railMat);
  topCap.position.set(x, floorY + h, z);
  ctx.group.add(topCap);

  ctx.boxes.push({
    minX: x - w * 0.5,
    maxX: x + w * 0.5,
    minZ: z - d * 0.5,
    maxZ: z + d * 0.5,
    minY: floorY,
    topY: floorY + h,
    blocksSight: false,
    climbable: false,
  });
}

/**
 * Adds a decorative modern animated marble fountain with shimmering water jets.
 */
export function buildDecorativeFountain(
  ctx: MapBuildContext,
  animator: PixarAnimator,
  x: number,
  z: number,
  radius = 3.2,
  floorY = 0,
): void {
  const g = new THREE.Group();
  g.position.set(x, floorY, z);
  ctx.group.add(g);

  const marbleMat = createMarbleTileMaterial('#f1ece3', '#d5ccbe', 4);
  const goldMat = createArchitecturalMetalMaterial('#d4aa4f', 0.84, 0.24);
  const waterMat = createRealisticWaterMaterial(0x2899c9, 0.86, 4);

  // Molded multi-step stone rim & basin
  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.1, radius * 1.14, 0.18, 24),
    marbleMat,
  );
  basePlinth.position.y = 0.09;
  basePlinth.receiveShadow = true;
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.05, 0.56, 24),
    marbleMat,
  );
  basin.position.y = 0.42;
  basin.castShadow = true;
  basin.receiveShadow = true;
  const rimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.08, 0.11, 10, 28),
    marbleMat,
  );
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.7;
  g.add(basePlinth, basin, rimTorus);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.2, radius - 0.2, 0.14, 24),
    waterMat,
  );
  water.position.y = 0.62;
  g.add(water);

  // Sculpted classical 2-tier pedestal + bronze/gold finial
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.62, 1.55, 16),
    marbleMat,
  );
  pedestal.position.y = 1.18;
  pedestal.castShadow = true;
  const lowerBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 0.62, 0.34, 20),
    marbleMat,
  );
  lowerBowl.position.y = 1.88;
  const upperStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 0.8, 12),
    marbleMat,
  );
  upperStem.position.y = 2.35;
  const upperBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.34, 0.24, 16),
    marbleMat,
  );
  upperBowl.position.y = 2.75;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 12), goldMat);
  finial.position.y = 3.16;
  g.add(pedestal, lowerBowl, upperStem, upperBowl, finial);

  const jets: THREE.Mesh[] = [];
  const splashRings: THREE.Mesh[] = [];
  const jetGeo = new THREE.CylinderGeometry(0.032, 0.075, 1.25, 7);
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xd9f6ff,
    emissive: 0x6ec7e8,
    emissiveIntensity: 0.2,
    transparent: true,
    opacity: 0.72,
    roughness: 0.08,
  });
  const ringGeo = new THREE.TorusGeometry(0.24, 0.028, 6, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const j = new THREE.Mesh(jetGeo, jetMat);
    const rDist = radius * 0.56;
    j.position.set(Math.cos(a) * rDist, 1.24, Math.sin(a) * rDist);
    j.rotation.z = Math.cos(a) * 0.32;
    j.rotation.x = -Math.sin(a) * 0.32;
    g.add(j);
    jets.push(j);

    const ring = new THREE.Mesh(ringGeo, jetMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(Math.cos(a) * (rDist * 1.15), 0.71, Math.sin(a) * (rDist * 1.15));
    g.add(ring);
    splashRings.push(ring);
  }

  animator.add((elapsed, dt) => {
    water.position.y = 0.62 + Math.sin(elapsed * 3.1) * 0.015;
    if (waterMat.map) {
      waterMat.map.offset.x = (waterMat.map.offset.x + dt * 0.08) % 1;
    }
    if (waterMat.bumpMap) {
      waterMat.bumpMap.offset.y = (waterMat.bumpMap.offset.y + dt * 0.12) % 1;
    }
    for (let i = 0; i < jets.length; i++) {
      const pulse = 0.85 + Math.sin(elapsed * 5.4 + i * 0.85) * 0.2;
      jets[i].scale.y = pulse;
      const rScale = 0.8 + ((elapsed * 1.4 + i * 0.25) % 1) * 0.75;
      splashRings[i].scale.set(rScale, rScale, 1);
    }
  });

  ctx.circles.push({ x, z, radius: radius + 0.15, blocksSight: false });
}

/**
 * Adds a sleek architectural park/street lamp post with tapered plinth, arm, and hooded lantern.
 */
export function addModernLamp(ctx: MapBuildContext, x: number, z: number, height = 4.6, warm = true): void {
  const poleMat = createArchitecturalMetalMaterial('#2a313b', 0.65, 0.34);
  const glowMat = new THREE.MeshStandardMaterial({
    color: warm ? 0xfff4d4 : 0xe8f5ff,
    emissive: warm ? 0xffc85c : 0xa8d8ff,
    emissiveIntensity: 1.05,
    roughness: 0.16,
  });
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), poleMat);
  base.position.y = 0.21;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, height, 8), poleMat);
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.16, 10), poleMat);
  hood.position.y = height + 0.24;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glowMat);
  bulb.position.y = height + 0.1;
  g.add(base, pole, hood, bulb);
  ctx.group.add(g);
  ctx.circles.push({ x, z, radius: 0.2, blocksSight: false });
}
