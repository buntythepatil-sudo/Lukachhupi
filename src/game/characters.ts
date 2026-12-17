import * as THREE from 'three';
import { getPresetById } from './characterPresets';
import {
  buildDetailedCharacterFace,
  FacialExpressionRig,
} from './characterFaces';
import {
  AccessoryType,
  CharacterAnimState,
  CharacterCustomization,
  CharacterPreset,
  FacialExpression,
  HairStyle,
  OutfitStyle,
} from './types';

export interface CharacterAnimationInput {
  dt: number;
  moveSpeed: number;
  state: CharacterAnimState;
  lookAroundPhase?: number;
  caughtElapsed?: number;
  expression?: FacialExpression;
  eyeLookX?: number;
  eyeLookY?: number;
  headLookYaw?: number;
  headLookPitch?: number;
  isConversing?: boolean;
  isSpeaking?: boolean;
  interactionProgress?: number;
  seatY?: number;
  /** Local X pitch tilt (radians) of a moving seat surface (e.g. swinging plank). */
  seatTiltX?: number;
  airHeight?: number;
  /** 0..1 landing impact shock-absorption compression. */
  landingSquash?: number;
  /** 0..1 forward-bracing momentum lean when stopping abruptly from a run. */
  stopMomentum?: number;
  /** -1..1 local-space lateral recoil from wall/object/player bump (+X = pushed right). */
  bumpLocalX?: number;
  /** -1..1 local-space front/back recoil from wall/object/player bump (-Z = hit obstacle ahead). */
  bumpLocalZ?: number;
  /** Vertical velocity (m/s) during airborne jump for takeoff stretch vs descent prep. */
  verticalVelocity?: number;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyRoot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  dizzyStars: THREE.Group;
  faceRig: FacialExpressionRig;
  tagRing: THREE.Mesh | null;
  crouchBlend: number;
  coverBlend: number;
  walkPhase: number;
  idlePhase: number;
  updateAnimation: (input: CharacterAnimationInput) => void;
}

export interface CharacterBuildConfig {
  preset: CharacterPreset;
  outfitStyle: OutfitStyle;
  outfitColor: number;
  accessory: AccessoryType;
  isSeeker: boolean;
  includeTagRing: boolean;
}

// ============================================================================
// Cached Procedural 1990s Indian Fabric, Skin Pore & Hair Strand PBR Textures
// Shared across all player rigs for silky Android GPU performance
// ============================================================================
const fabricTexCache = new Map<string, THREE.CanvasTexture>();
const zariBorderTexCache = new Map<string, THREE.CanvasTexture>();
let cachedSkinBumpTex: THREE.CanvasTexture | null = null;
let cachedHairStrandTex: THREE.CanvasTexture | null = null;
let cachedSchoolCrestTex: THREE.CanvasTexture | null = null;
let cachedSchoolTieTex: THREE.CanvasTexture | null = null;

function getSchoolTieTexture(): THREE.CanvasTexture {
  if (cachedSchoolTieTex) return cachedSchoolTieTex;
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Classic Indian school uniform maroon & navy diagonal-striped tie with crisp gold pinhole lines
  ctx.fillStyle = '#182447';
  ctx.fillRect(0, 0, W, H);

  for (let y = -W; y < H + W; y += 36) {
    ctx.fillStyle = '#a81c2c';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y + W * 0.72);
    ctx.lineTo(W, y + W * 0.72 + 16);
    ctx.lineTo(0, y + 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(0, y + 17);
    ctx.lineTo(W, y + W * 0.72 + 17);
    ctx.lineTo(W, y + W * 0.72 + 21);
    ctx.lineTo(0, y + 21);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedSchoolTieTex = tex;
  return tex;
}

function getZariBorderTexture(baseHex: number): THREE.CanvasTexture {
  const key = baseHex.toString(16);
  const hit = zariBorderTexCache.get(key);
  if (hit) return hit;

  const W = 256;
  const H = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, W, H);

  // Upper & lower shimmering zari bands
  ctx.fillStyle = '#e7b944';
  ctx.fillRect(0, 3, W, 7);
  ctx.fillRect(0, H - 10, W, 7);

  ctx.fillStyle = '#fff0b3';
  ctx.fillRect(0, 12, W, 2);
  ctx.fillRect(0, H - 14, W, 2);

  // Traditional Indian temple triangle & diamond gota-patti motif repeat
  for (let x = 0; x < W; x += 24) {
    ctx.fillStyle = '#f5cb5c';
    ctx.beginPath();
    ctx.moveTo(x + 12, 17);
    ctx.lineTo(x + 21, H - 17);
    ctx.lineTo(x + 3, H - 17);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b91c3a';
    ctx.beginPath();
    ctx.arc(x + 12, H * 0.54, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  zariBorderTexCache.set(key, tex);
  return tex;
}

function getSchoolCrestTexture(): THREE.CanvasTexture {
  if (cachedSchoolCrestTex) return cachedSchoolCrestTex;
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, S, S);

  // Outer golden-navy circular embroidered crest
  ctx.fillStyle = '#e8a818';
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b2748';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 53, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#1b2748';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 41, 0, Math.PI * 2);
  ctx.stroke();

  // Inner emblem shield + open book / torch motif
  ctx.fillStyle = '#1b2748';
  ctx.beginPath();
  ctx.arc(64, 64, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f9d45c';
  ctx.beginPath();
  ctx.moveTo(64, 43);
  ctx.lineTo(76, 58);
  ctx.lineTo(64, 83);
  ctx.lineTo(52, 58);
  ctx.closePath();
  ctx.fill();

  // Decorative embroidered dots around wreath border
  ctx.fillStyle = '#1b2748';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(a) * 47, 64 + Math.sin(a) * 47, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedSchoolCrestTex = tex;
  return tex;
}

function getSkinBumpTexture(): THREE.CanvasTexture {
  if (cachedSkinBumpTex) return cachedSkinBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const px = (i * 53) % 128;
    const py = (i * 97) % 128;
    const v = 114 + ((i * 29) % 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(px, py, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  cachedSkinBumpTex = tex;
  return tex;
}

function getHairStrandTexture(): THREE.CanvasTexture {
  if (cachedHairStrandTex) return cachedHairStrandTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    const shade = 104 + Math.round(Math.sin(x * 0.7) * 24 + ((x * 19) % 18));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  cachedHairStrandTex = tex;
  return tex;
}

function getFabricTexture(
  kind: 'cotton_weave' | 'kurta_khadi' | 'frock_print' | 'twill',
  baseHex: number,
): THREE.CanvasTexture {
  const key = `${kind}_${baseHex.toString(16)}`;
  const hit = fabricTexCache.get(key);
  if (hit) return hit;

  const W = 256;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const light = base.clone().lerp(new THREE.Color(0xffffff), 0.24);
  const dark = base.clone().lerp(new THREE.Color(0x1a1410), 0.26);
  const accent = base.clone().offsetHSL(0.08, 0.16, 0.24);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, W, H);

  // Fine woven cotton warp & weft threads (authentic Indian handloom/mill cloth)
  for (let y = 0; y < H; y += 4) {
    ctx.fillStyle =
      y % 8 === 0
        ? `rgba(255,250,240,0.065)`
        : `rgba(20,14,10,0.055)`;
    ctx.fillRect(0, y, W, 1);
  }
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle =
      x % 8 === 0
        ? `rgba(255,250,240,0.05)`
        : `rgba(20,14,10,0.045)`;
    ctx.fillRect(x, 0, 1, H);
  }

  if (kind === 'cotton_weave') {
    // Classic Indian Madras-check cotton bush-shirt plaid
    ctx.fillStyle = `#${dark.getHexString()}`;
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < W; i += 32) {
      ctx.fillRect(i, 0, 5, H);
      ctx.fillRect(0, i, W, 5);
    }
    ctx.fillStyle = `#${light.getHexString()}`;
    ctx.globalAlpha = 0.2;
    for (let i = 16; i < W; i += 32) {
      ctx.fillRect(i, 0, 3, H);
      ctx.fillRect(0, i, W, 3);
    }
    ctx.fillStyle = '#f8e3a8';
    ctx.globalAlpha = 0.18;
    for (let i = 8; i < W; i += 32) {
      ctx.fillRect(i, 0, 1.5, H);
      ctx.fillRect(0, i, W, 1.5);
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'kurta_khadi') {
    // Hand-spun khadi slub texture + delicate woven Indian golden/ivory butti dots
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = `#${light.getHexString()}`;
    for (let x = 0; x < W; x += 24) {
      ctx.fillRect(x, 0, 2, H);
      ctx.fillRect(x + 5, 0, 1, H);
    }
    ctx.fillStyle = `#${dark.getHexString()}`;
    for (let i = 0; i < 160; i++) {
      const sx = (i * 47) % W;
      const sy = (i * 83) % H;
      ctx.fillRect(sx, sy, 10 + (i % 14), 1);
    }
    // Traditional tiny diamond butti weave
    ctx.fillStyle = '#f7dfa0';
    ctx.globalAlpha = 0.22;
    for (let gy = 16; gy < H; gy += 32) {
      for (let gx = 16; gx < W; gx += 32) {
        const ox = gx + ((gy / 32) % 2 === 0 ? 0 : 16);
        ctx.beginPath();
        ctx.moveTo(ox, gy - 3.2);
        ctx.lineTo(ox + 2.8, gy);
        ctx.lineTo(ox, gy + 3.2);
        ctx.lineTo(ox - 2.8, gy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'frock_print') {
    // Traditional Indian block-printed floral & gold zari pattu motifs
    for (let gy = 16; gy < H; gy += 32) {
      for (let gx = 16; gx < W; gx += 32) {
        const ox = gx + ((gy / 32) % 2 === 0 ? 0 : 14);
        ctx.fillStyle = '#fff3cf';
        ctx.globalAlpha = 0.38;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(ox + Math.cos(a) * 4.6, gy + Math.sin(a) * 4.6, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `#${accent.getHexString()}`;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(ox, gy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else {
    // Crisp Indian school-uniform cotton poplin/twill weave
    ctx.strokeStyle = 'rgba(20, 26, 48, 0.045)';
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  fabricTexCache.set(key, tex);
  return tex;
}

function addHairGeometry(
  head: THREE.Group,
  hairStyle: HairStyle,
  hairMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
): void {
  // Base scalp cap scaled cleanly to the 0.242 Pixar head (centered at y = 0.21)
  if (hairStyle === 'buzz') {
    const buzz = new THREE.Mesh(
      new THREE.SphereGeometry(0.246, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    buzz.position.set(0, 0.222, -0.012);
    buzz.rotation.x = -0.18;
    head.add(buzz);
    return;
  }

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  cap.position.set(0, 0.226, -0.018);
  cap.rotation.x = -0.22;
  cap.castShadow = true;
  head.add(cap);

  // Soft back nape hair volume so rear & 3/4 views look lush and complete
  const backCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 16, 12),
    hairMat,
  );
  backCap.scale.set(1.03, 0.94, 0.86);
  backCap.position.set(0, 0.205, -0.058);
  backCap.castShadow = true;
  head.add(backCap);

  // Subtle sideburn/temple locks framing the cute Pixar ears cleanly
  for (const side of [-1, 1]) {
    const temple = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.085, 5, 8),
      hairMat,
    );
    temple.position.set(side * 0.228, 0.222, 0.03);
    temple.rotation.z = side * 0.14;
    head.add(temple);
  }

  switch (hairStyle) {
    case 'short_part': {
      // Lush Pixar side-swept layered hair with soft rounded forehead wave
      const mainLock = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 14, 10),
        hairMat,
      );
      mainLock.scale.set(1.16, 0.44, 0.78);
      mainLock.position.set(0.045, 0.375, 0.125);
      mainLock.rotation.z = -0.18;
      mainLock.rotation.x = 0.24;
      mainLock.castShadow = true;
      head.add(mainLock);

      const sideLock = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 12, 8),
        hairMat,
      );
      sideLock.scale.set(1.12, 0.42, 0.72);
      sideLock.position.set(-0.11, 0.362, 0.13);
      sideLock.rotation.z = 0.28;
      head.add(sideLock);

      const frontTuft = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        hairMat,
      );
      frontTuft.scale.set(1.25, 0.6, 0.75);
      frontTuft.position.set(-0.02, 0.355, 0.19);
      frontTuft.rotation.z = -0.22;
      head.add(frontTuft);
      break;
    }

    case 'twin_braids': {
      // Reference Pixar girl hairstyle: soft center-parted wavy crown sweeping behind ears
      // into TWO chunky woven braids draping gracefully forward over both shoulders!
      for (const side of [-1, 1]) {
        // Wavy center-parted forehead bangs sweeping smoothly to each side
        const frontWave = new THREE.Mesh(
          new THREE.SphereGeometry(0.145, 14, 10),
          hairMat,
        );
        frontWave.scale.set(0.95, 0.56, 0.84);
        frontWave.position.set(side * 0.105, 0.365, 0.125);
        frontWave.rotation.z = -side * 0.34;
        frontWave.rotation.x = 0.22;
        frontWave.castShadow = true;
        head.add(frontWave);

        const templeWave = new THREE.Mesh(
          new THREE.SphereGeometry(0.095, 12, 8),
          hairMat,
        );
        templeWave.scale.set(0.68, 1.08, 0.86);
        templeWave.position.set(side * 0.218, 0.268, 0.055);
        templeWave.rotation.z = side * 0.16;
        head.add(templeWave);

        // Soft bunched braid root behind ear
        const rootGather = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 10, 8),
          hairMat,
        );
        rootGather.position.set(side * 0.205, 0.135, -0.055);
        head.add(rootGather);

        // Long front-draping woven braid flowing cleanly over the shoulder onto chest
        const braid = new THREE.Group();
        braid.position.set(side * 0.208, 0.11, -0.02);
        const plaitCount = 8;
        for (let b = 0; b < plaitCount; b++) {
          const t = b / (plaitCount - 1);
          const r = 0.044 - t * 0.015;
          // Gently curves forward over the front of the shoulder (just like the reference image)
          const bx = side * (0.014 * Math.sin(t * Math.PI) - t * 0.025);
          const by = -b * 0.054;
          const bz = 0.03 + t * 0.135;

          const leftPlait = new THREE.Mesh(
            new THREE.SphereGeometry(r, 8, 8),
            hairMat,
          );
          leftPlait.scale.set(0.88, 1.15, 0.78);
          leftPlait.position.set(bx - 0.012, by, bz);
          leftPlait.rotation.z = 0.38;
          leftPlait.castShadow = true;
          braid.add(leftPlait);

          const rightPlait = new THREE.Mesh(
            new THREE.SphereGeometry(r, 8, 8),
            hairMat,
          );
          rightPlait.scale.set(0.88, 1.15, 0.78);
          rightPlait.position.set(bx + 0.012, by - 0.018, bz + 0.004);
          rightPlait.rotation.z = -0.38;
          rightPlait.castShadow = true;
          braid.add(rightPlait);
        }

        // Bright Indian school/festival hair ribbon & bow near bottom of braid
        const tieBand = new THREE.Mesh(
          new THREE.TorusGeometry(0.028, 0.011, 6, 12),
          accentMat,
        );
        tieBand.rotation.x = Math.PI / 2;
        tieBand.position.set(-side * 0.024, -0.405, 0.168);
        braid.add(tieBand);

        const bowWing = new THREE.Mesh(
          new THREE.BoxGeometry(0.068, 0.024, 0.024),
          accentMat,
        );
        bowWing.position.set(-side * 0.024, -0.405, 0.185);
        bowWing.rotation.z = side * 0.22;
        braid.add(bowWing);

        // Soft wispy tapered hair tassel below the elastic band
        const tassel = new THREE.Mesh(
          new THREE.ConeGeometry(0.034, 0.088, 8),
          hairMat,
        );
        tassel.rotation.x = Math.PI;
        tassel.position.set(-side * 0.026, -0.46, 0.174);
        braid.add(tassel);

        head.add(braid);
      }
      break;
    }

    case 'curly': {
      // Reference Pixar boy hairstyle: lush, bouncy, voluminous dark-espresso curly mop!
      const curlClusters: Array<[number, number, number, number]> = [
        // Top lush crown curls
        [0, 0.455, 0.04, 0.092],
        [-0.095, 0.445, 0.065, 0.086],
        [0.095, 0.445, 0.065, 0.086],
        [-0.175, 0.405, 0.055, 0.078],
        [0.175, 0.405, 0.055, 0.078],
        [0, 0.465, -0.065, 0.09],
        [-0.11, 0.435, -0.075, 0.084],
        [0.11, 0.435, -0.075, 0.084],
        // Bouncy forehead fringe curls spilling softly toward brows
        [-0.045, 0.395, 0.165, 0.074],
        [0.055, 0.402, 0.162, 0.076],
        [-0.135, 0.372, 0.145, 0.072],
        [0.14, 0.374, 0.142, 0.072],
        [0.0, 0.382, 0.192, 0.064],
        [-0.085, 0.365, 0.188, 0.06],
        [0.092, 0.368, 0.185, 0.062],
        // Side curls framing above the cute Pixar ears
        [-0.228, 0.34, 0.075, 0.07],
        [0.228, 0.34, 0.075, 0.07],
        [-0.242, 0.285, 0.01, 0.066],
        [0.242, 0.285, 0.01, 0.066],
        [-0.225, 0.33, -0.07, 0.074],
        [0.225, 0.33, -0.07, 0.074],
        [-0.21, 0.255, -0.105, 0.068],
        [0.21, 0.255, -0.105, 0.068],
        // Full back & nape curly volume
        [0, 0.39, -0.165, 0.085],
        [-0.115, 0.365, -0.17, 0.08],
        [0.115, 0.365, -0.17, 0.08],
        [0, 0.295, -0.21, 0.082],
        [-0.115, 0.275, -0.195, 0.074],
        [0.115, 0.275, -0.195, 0.074],
        [0, 0.2, -0.215, 0.072],
        [-0.095, 0.185, -0.195, 0.064],
        [0.095, 0.185, -0.195, 0.064],
      ];
      for (let i = 0; i < curlClusters.length; i++) {
        const [px, py, pz, r] = curlClusters[i];
        const curl = new THREE.Mesh(
          new THREE.SphereGeometry(r, 10, 8),
          hairMat,
        );
        curl.scale.set(
          1 + ((i % 3) - 1) * 0.08,
          0.92 + ((i % 2) * 0.12),
          1 - ((i % 3) - 1) * 0.06,
        );
        curl.position.set(px, py, pz);
        curl.castShadow = i < 16;
        head.add(curl);
      }
      break;
    }

    case 'long_braid': {
      // Soft center-parted front waves + single lush central braid with white jasmine gajra
      for (const side of [-1, 1]) {
        const wave = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 12, 10),
          hairMat,
        );
        wave.scale.set(0.95, 0.52, 0.82);
        wave.position.set(side * 0.1, 0.365, 0.122);
        wave.rotation.z = -side * 0.32;
        head.add(wave);
      }
      const gajraMat = new THREE.MeshStandardMaterial({
        color: 0xfdf6e8,
        roughness: 0.65,
      });
      const gajra = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.022, 6, 14),
        gajraMat,
      );
      gajra.position.set(0, 0.19, -0.255);
      head.add(gajra);

      for (let b = 0; b < 6; b++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(0.062 - b * 0.0055, 10, 8),
          hairMat,
        );
        seg.position.set(0, 0.155 - b * 0.08, -0.26 - b * 0.008);
        seg.castShadow = true;
        head.add(seg);
      }
      const tie = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 0.036, 0.036),
        accentMat,
      );
      tie.position.set(0, -0.265, -0.295);
      head.add(tie);
      break;
    }

    case 'swept_back': {
      // Voluminous sculpted Pixar swept-back hair
      const crest = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 14, 10),
        hairMat,
      );
      crest.scale.set(0.98, 0.5, 1.12);
      crest.position.set(0, 0.4, 0.04);
      crest.rotation.x = -0.24;
      crest.castShadow = true;
      head.add(crest);

      const frontWave = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 8),
        hairMat,
      );
      frontWave.scale.set(1.3, 0.55, 0.72);
      frontWave.position.set(0.01, 0.375, 0.175);
      frontWave.rotation.x = -0.2;
      head.add(frontWave);

      const backSweep = new THREE.Mesh(
        new THREE.SphereGeometry(0.185, 12, 8),
        hairMat,
      );
      backSweep.scale.set(1.14, 0.78, 0.65);
      backSweep.position.set(0, 0.215, -0.195);
      head.add(backSweep);
      break;
    }

    case 'high_bun': {
      // Soft parted bangs + neat high bun (jooda) with bright clip
      for (const side of [-1, 1]) {
        const wave = new THREE.Mesh(
          new THREE.SphereGeometry(0.138, 12, 8),
          hairMat,
        );
        wave.scale.set(0.92, 0.5, 0.8);
        wave.position.set(side * 0.1, 0.362, 0.12);
        wave.rotation.z = -side * 0.32;
        head.add(wave);
      }
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), hairMat);
      bun.position.set(0, 0.37, -0.205);
      bun.castShadow = true;
      head.add(bun);

      const clip = new THREE.Mesh(
        new THREE.TorusGeometry(0.106, 0.018, 6, 14),
        accentMat,
      );
      clip.position.set(0, 0.362, -0.182);
      clip.rotation.x = 0.45;
      head.add(clip);
      break;
    }

    case 'spiky': {
      // Rounded playful Pixar hair spikes (soft curved tufts instead of sharp rigid cones)
      const spikes: Array<[number, number, number, number, number]> = [
        [0, 0.455, 0.09, 0.32, 0],
        [-0.105, 0.44, 0.08, 0.26, 0.32],
        [0.105, 0.44, 0.08, 0.26, -0.32],
        [-0.075, 0.45, -0.055, -0.22, 0.22],
        [0.075, 0.45, -0.055, -0.22, -0.22],
        [0, 0.425, 0.165, 0.52, 0.08],
      ];
      for (const [sx, sy, sz, rx, rz] of spikes) {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.072, 0.165, 8),
          hairMat,
        );
        spike.position.set(sx, sy, sz);
        spike.rotation.set(rx, 0, rz);
        spike.castShadow = true;
        head.add(spike);
      }
      break;
    }

    case 'bob_band': {
      // Adorable Pixar rounded bob framing cheeks + sleek hairband
      const bob = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.264,
          0.28,
          0.26,
          16,
          1,
          false,
          Math.PI * 0.28,
          Math.PI * 1.44,
        ),
        hairMat,
      );
      bob.position.set(0, 0.185, -0.012);
      bob.rotation.y = Math.PI;
      bob.castShadow = true;
      head.add(bob);

      const fringe = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 14, 10),
        hairMat,
      );
      fringe.scale.set(1.22, 0.4, 0.72);
      fringe.position.set(0, 0.36, 0.145);
      fringe.rotation.x = 0.24;
      head.add(fringe);

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.255, 0.022, 8, 18, Math.PI),
        accentMat,
      );
      band.position.set(0, 0.265, 0.025);
      band.rotation.x = -0.32;
      head.add(band);
      break;
    }

    case 'wavy': {
      // Soft voluminous wavy Pixar hair
      const backMass = new THREE.Mesh(
        new THREE.SphereGeometry(0.258, 16, 12),
        hairMat,
      );
      backMass.scale.set(1.06, 0.94, 0.96);
      backMass.position.set(0, 0.23, -0.065);
      backMass.castShadow = true;
      head.add(backMass);

      const wave = new THREE.Mesh(
        new THREE.SphereGeometry(0.175, 14, 10),
        hairMat,
      );
      wave.scale.set(1.12, 0.44, 0.74);
      wave.position.set(-0.025, 0.382, 0.115);
      wave.rotation.z = 0.16;
      wave.rotation.x = 0.18;
      head.add(wave);
      break;
    }
  }
}

function addAccessoryGeometry(
  accessory: AccessoryType,
  torso: THREE.Group,
  head: THREE.Group,
  leftForearm: THREE.Group,
  rightForearm: THREE.Group,
): void {
  switch (accessory) {
    case 'none':
      return;

    case 'gamcha': {
      // Classic Indian red-and-cream checkered cotton gamcha draped over shoulder
      const gamchaMat = new THREE.MeshStandardMaterial({
        color: 0xc43628,
        roughness: 0.92,
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        color: 0xf4e3c5,
        roughness: 0.92,
      });

      const neckWrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.165, 0.04, 8, 16),
        gamchaMat,
      );
      neckWrap.rotation.x = Math.PI / 2;
      neckWrap.position.set(0, 0.57, 0);
      torso.add(neckWrap);

      const frontDrape = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.36, 0.045),
        gamchaMat,
      );
      frontDrape.position.set(0.14, 0.4, 0.145);
      frontDrape.rotation.z = -0.08;
      frontDrape.castShadow = true;
      torso.add(frontDrape);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(0.114, 0.05, 0.048),
        stripeMat,
      );
      border.position.set(0.15, 0.24, 0.145);
      torso.add(border);
      break;
    }

    case 'cap': {
      // Playful cotton cricket cap scaled cleanly for the Pixar head
      const capMat = new THREE.MeshStandardMaterial({
        color: 0x224b7a,
        roughness: 0.72,
      });
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.262, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
        capMat,
      );
      crown.position.set(0, 0.245, 0);
      crown.castShadow = true;
      head.add(crown);

      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.026, 0.2),
        new THREE.MeshStandardMaterial({ color: 0xf7b71d, roughness: 0.68 }),
      );
      visor.position.set(0, 0.29, 0.235);
      visor.rotation.x = 0.14;
      visor.castShadow = true;
      head.add(visor);
      break;
    }

    case 'spectacles': {
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x24201e,
        roughness: 0.3,
        metalness: 0.65,
      });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.058, 0.0068, 6, 18),
          frameMat,
        );
        rim.position.set(side * 0.075, 0.214, 0.244);
        head.add(rim);
      }
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.0075, 0.0075),
        frameMat,
      );
      bridge.position.set(0, 0.218, 0.247);
      head.add(bridge);
      break;
    }

    case 'satchel': {
      // Classic 1990s khaki canvas village school bag slung diagonally across back
      const bagMat = new THREE.MeshStandardMaterial({
        color: 0x7a5c3c,
        roughness: 0.9,
      });
      const strapMat = new THREE.MeshStandardMaterial({
        color: 0x5c422a,
        roughness: 0.88,
      });
      const flapMat = new THREE.MeshStandardMaterial({
        color: 0x8e6d48,
        roughness: 0.88,
      });

      const bagBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.3, 0.12),
        bagMat,
      );
      bagBody.position.set(-0.04, 0.28, -0.185);
      bagBody.castShadow = true;
      torso.add(bagBody);

      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(0.33, 0.12, 0.13),
        flapMat,
      );
      flap.position.set(-0.04, 0.37, -0.19);
      torso.add(flap);

      // Diagonal shoulder strap across chest
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.56, 0.29),
        strapMat,
      );
      strap.position.set(0.02, 0.34, 0);
      strap.rotation.z = 0.62;
      torso.add(strap);
      break;
    }

    case 'bangles': {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xd9a841,
        roughness: 0.28,
        metalness: 0.85,
      });
      const redMat = new THREE.MeshStandardMaterial({
        color: 0xc2342c,
        roughness: 0.38,
        metalness: 0.25,
      });
      for (const arm of [leftForearm, rightForearm]) {
        for (let b = 0; b < 3; b++) {
          const bangle = new THREE.Mesh(
            new THREE.TorusGeometry(0.056, 0.008, 6, 12),
            b === 1 ? redMat : goldMat,
          );
          bangle.rotation.x = Math.PI / 2;
          bangle.position.y = -0.18 - b * 0.022;
          arm.add(bangle);
        }
      }
      break;
    }

    case 'wristwatch': {
      const strapMat = new THREE.MeshStandardMaterial({
        color: 0x262220,
        roughness: 0.7,
      });
      const dialMat = new THREE.MeshStandardMaterial({
        color: 0xe6dec8,
        roughness: 0.25,
        metalness: 0.5,
      });
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.011, 6, 12),
        strapMat,
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.21;
      leftForearm.add(strap);

      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.016, 10),
        dialMat,
      );
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-0.055, -0.21, 0.01);
      leftForearm.add(dial);
      break;
    }
  }
}

export function createCustomizedCharacter(
  config: CharacterBuildConfig,
  contactShadowTexture: THREE.Texture,
): CharacterRig {
  const { preset, outfitStyle, outfitColor, accessory, isSeeker, includeTagRing } =
    config;

  const root = new THREE.Group();
  root.scale.setScalar(preset.heightScale);

  // Grounded radial contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  // Diegetic TAG range ring for hiders
  let tagRing: THREE.Mesh | null = null;
  if (includeTagRing) {
    const ringGeo = new THREE.RingGeometry(0.68, 0.84, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffc845,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    tagRing = new THREE.Mesh(ringGeo, ringMat);
    tagRing.rotation.x = -Math.PI / 2;
    tagRing.position.y = 0.05;
    root.add(tagRing);
  }

  // Materials (Pixar-styled luminous skin, silky hair, crisp polo cotton & glossy leather shoes)
  const isGirl =
    preset.hairStyle === 'twin_braids' ||
    preset.hairStyle === 'long_braid' ||
    preset.hairStyle === 'high_bun' ||
    preset.hairStyle === 'bob_band';

  const primaryOutfitColor =
    outfitStyle === 'school_uniform'
      ? outfitColor || 0xf4f1e6
      : outfitColor;
  const secondaryBottomColor =
    outfitStyle === 'school_uniform'
      ? 0x1b294b
      : outfitStyle === 'kurta_pyjama'
        ? 0xf3ead7
        : outfitStyle === 'shirt_shorts'
          ? (preset.secondaryColor || 0x5d4c37)
          : preset.secondaryColor;

  const topFabricKind =
    outfitStyle === 'kurta_pyjama'
      ? 'kurta_khadi'
      : outfitStyle === 'frock'
        ? 'frock_print'
        : outfitStyle === 'school_uniform'
          ? 'twill'
          : 'cotton_weave';
  const bottomFabricKind =
    outfitStyle === 'kurta_pyjama' ? 'kurta_khadi' : 'twill';

  const topMat = new THREE.MeshPhysicalMaterial({
    map: getFabricTexture(topFabricKind, primaryOutfitColor),
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.0,
    sheen: 0.36,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(primaryOutfitColor).lerp(
      new THREE.Color(0xfff8e6),
      0.42,
    ),
  });
  const bottomMat = new THREE.MeshPhysicalMaterial({
    map: getFabricTexture(bottomFabricKind, secondaryBottomColor),
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.0,
    sheen: 0.24,
    sheenRoughness: 0.82,
  });
  const uniformNavyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b294b,
    roughness: 0.74,
    metalness: 0.0,
    sheen: 0.25,
    sheenRoughness: 0.8,
  });
  const uniformTieMat = new THREE.MeshStandardMaterial({
    map: getSchoolTieTexture(),
    roughness: 0.6,
  });
  const zariBorderMat = new THREE.MeshStandardMaterial({
    map: getZariBorderTexture(
      outfitStyle === 'frock' ? secondaryBottomColor : primaryOutfitColor,
    ),
    roughness: 0.42,
    metalness: 0.32,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b543,
    roughness: 0.28,
    metalness: 0.78,
  });
  const silverMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd9dee6,
    roughness: 0.24,
    metalness: 0.85,
  });
  const beltLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x261d18,
    roughness: 0.52,
  });
  const trimAccentMat = new THREE.MeshStandardMaterial({
    color:
      outfitStyle === 'school_uniform'
        ? 0xb82430 // Iconic crimson Indian school ribbon & trim
        : outfitStyle === 'frock'
          ? 0xc4263d
          : new THREE.Color(outfitColor).offsetHSL(0.06, 0.08, -0.14),
    roughness: 0.6,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: preset.skinColor,
    bumpMap: getSkinBumpTexture(),
    bumpScale: 0.0008,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.34,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(preset.skinColor).lerp(
      new THREE.Color(0xffe9da),
      0.55,
    ),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: preset.hairColor,
    bumpMap: getHairStrandTexture(),
    bumpScale: 0.0032,
    roughness: 0.42,
    metalness: 0.04,
    sheen: 0.32,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(0x6e4730),
  });
  const sandalMat =
    outfitStyle === 'school_uniform'
      ? new THREE.MeshPhysicalMaterial({
          color: 0x15161a,
          roughness: 0.2,
          metalness: 0.08,
          clearcoat: 0.78,
          clearcoatRoughness: 0.14,
        })
      : outfitStyle === 'kurta_pyjama'
        ? new THREE.MeshStandardMaterial({
            color: 0x7a341e,
            roughness: 0.46,
            metalness: 0.08,
          })
        : new THREE.MeshStandardMaterial({
            color: preset.sandalColor,
            roughness: 0.58,
          });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0x222328,
    roughness: 0.78,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xf8f6f0,
    roughness: 0.8,
  });

  // Clean Pixar animated Indian child/teen proportions
  const isTeen = preset.ageGroup === 'teen';
  const shoulderHalfW = isTeen ? 0.236 : 0.222;
  const hipHalfW = isTeen ? 0.106 : 0.1;

  // Hip-level articulated body container
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.68;
  root.add(bodyRoot);

  // Articulated 2-segment legs:
  // - kurta_pyjama: full-length churidar/pyjama trousers with ankle gathers + Mojari shoes
  // - school_uniform: boys wear classic navy half-pants (shorts); girls wear pleated navy tunic skirt (bare thighs/knees) + knee socks & black school shoes
  // - shirt_shorts: knee-length cotton half-pants + Hawai/Kolhapuri chappal
  // - frock: bare legs with silver payal anklets + chappal under flared pattu skirt
  const isLongPants = outfitStyle === 'kurta_pyjama';
  const hasBareThighs =
    outfitStyle === 'frock' || (outfitStyle === 'school_uniform' && isGirl);
  const makeLeg = (xOffset: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0, 0);

    const thighMat = hasBareThighs ? skinMat : bottomMat;
    const hipCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 10, 8),
      thighMat,
    );
    hip.add(hipCap);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        isLongPants ? 0.086 : 0.08,
        isLongPants ? 0.072 : 0.064,
        0.34,
        12,
      ),
      thighMat,
    );
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    hip.add(thigh);

    // Neat hem cuff for boys' half-pants (school_uniform boys & shirt_shorts)
    if (!isLongPants && !hasBareThighs) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.075, 0.06, 12),
        bottomMat,
      );
      cuff.position.y = -0.265;
      hip.add(cuff);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.32, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(
      new THREE.SphereGeometry(isLongPants ? 0.07 : 0.06, 10, 8),
      isLongPants ? bottomMat : skinMat,
    );
    knee.add(kneeCap);

    // Straight tailored pyjama leg down to ankle (or natural bare knee transitioning into socks/anklets)
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(
        isLongPants ? 0.07 : 0.058,
        isLongPants ? 0.062 : 0.042,
        isLongPants ? 0.295 : 0.31,
        12,
      ),
      isLongPants ? bottomMat : skinMat,
    );
    calf.position.y = isLongPants ? -0.145 : -0.155;
    calf.castShadow = true;
    knee.add(calf);

    if (outfitStyle === 'school_uniform') {
      // Signature calf/knee-high crisp white Indian school socks with double navy elastic stripes!
      const sockCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.044, 0.225, 12),
        sockMat,
      );
      sockCylinder.position.y = -0.195;
      knee.add(sockCylinder);

      for (const bandY of [-0.092, -0.11]) {
        const sockStripe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0565, 0.0555, 0.009, 12),
          uniformNavyMat,
        );
        sockStripe.position.y = bandY;
        knee.add(sockStripe);
      }

      if (isGirl) {
        // Girl's glossy black Bata Mary-Jane school shoe over white sock instep
        const whiteInstep = new THREE.Mesh(
          new THREE.SphereGeometry(0.048, 10, 8),
          sockMat,
        );
        whiteInstep.scale.set(0.95, 0.62, 1.38);
        whiteInstep.position.set(0, -0.312, 0.038);
        knee.add(whiteInstep);

        const shoeShell = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.054, 0.11, 6, 12),
          sandalMat,
        );
        shoeShell.rotation.x = Math.PI / 2;
        shoeShell.scale.set(1.08, 1.0, 0.66);
        shoeShell.position.set(0, -0.324, 0.048);
        shoeShell.castShadow = true;
        knee.add(shoeShell);

        const mjStrap = new THREE.Mesh(
          new THREE.TorusGeometry(0.052, 0.011, 6, 14, Math.PI),
          sandalMat,
        );
        mjStrap.position.set(0, -0.32, 0.025);
        mjStrap.rotation.x = 0.28;
        knee.add(mjStrap);

        const sole = new THREE.Mesh(
          new THREE.BoxGeometry(0.114, 0.02, 0.22),
          shoeSoleMat,
        );
        sole.position.set(0, -0.349, 0.048);
        knee.add(sole);
      } else {
        // Boy's glossy black leather school shoe
        const ankleCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.05, 0.045, 10),
          sandalMat,
        );
        ankleCollar.position.y = -0.302;
        knee.add(ankleCollar);

        const shoeUpper = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.055, 0.112, 6, 12),
          sandalMat,
        );
        shoeUpper.rotation.x = Math.PI / 2;
        shoeUpper.scale.set(1.08, 1.0, 0.74);
        shoeUpper.position.set(0, -0.318, 0.048);
        shoeUpper.castShadow = true;
        knee.add(shoeUpper);

        for (let l = 0; l < 2; l++) {
          const lace = new THREE.Mesh(
            new THREE.BoxGeometry(0.046, 0.008, 0.014),
            shoeSoleMat,
          );
          lace.position.set(0, -0.282, 0.048 + l * 0.024);
          lace.rotation.x = 0.25;
          knee.add(lace);
        }

        const sole = new THREE.Mesh(
          new THREE.BoxGeometry(0.114, 0.022, 0.222),
          shoeSoleMat,
        );
        sole.position.set(0, -0.349, 0.048);
        knee.add(sole);
      }
    } else if (outfitStyle === 'kurta_pyjama') {
      // Churidar ankle gathers + traditional Indian embroidered Mojari / Jutti shoes
      for (let r = 0; r < 2; r++) {
        const gather = new THREE.Mesh(
          new THREE.TorusGeometry(0.058, 0.01, 6, 12),
          bottomMat,
        );
        gather.rotation.x = Math.PI / 2;
        gather.position.y = -0.255 - r * 0.026;
        knee.add(gather);
      }

      const mojariUpper = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.054, 0.115, 6, 12),
        sandalMat,
      );
      mojariUpper.rotation.x = Math.PI / 2;
      mojariUpper.scale.set(1.06, 1.0, 0.7);
      mojariUpper.position.set(0, -0.32, 0.048);
      mojariUpper.castShadow = true;
      knee.add(mojariUpper);

      const mojariZari = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.012, 0.065),
        goldTrimMat,
      );
      mojariZari.position.set(0, -0.292, 0.072);
      mojariZari.rotation.x = 0.18;
      knee.add(mojariZari);

      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(0.112, 0.02, 0.22),
        shoeSoleMat,
      );
      sole.position.set(0, -0.349, 0.048);
      knee.add(sole);
    } else {
      // Traditional silver Payal (anklet) for girls wearing pattu frock
      if (outfitStyle === 'frock') {
        const payal = new THREE.Mesh(
          new THREE.TorusGeometry(0.046, 0.007, 6, 12),
          silverMetalMat,
        );
        payal.rotation.x = Math.PI / 2;
        payal.position.y = -0.285;
        knee.add(payal);
      }

      // Sculpted foot + classic Indian Kolhapuri / Hawai chappal
      const footMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.046, 0.095, 5, 10),
        skinMat,
      );
      footMesh.rotation.x = Math.PI / 2;
      footMesh.scale.set(1.04, 1.0, 0.72);
      footMesh.position.set(0, -0.318, 0.046);
      footMesh.castShadow = true;
      knee.add(footMesh);

      const chappalSole = new THREE.Mesh(
        new THREE.BoxGeometry(0.112, 0.022, 0.22),
        sandalMat,
      );
      chappalSole.position.set(0, -0.35, 0.048);
      chappalSole.castShadow = true;
      knee.add(chappalSole);

      for (const s of [-1, 1]) {
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.012, 0.105),
          sandalMat,
        );
        strap.position.set(s * 0.025, -0.292, 0.068);
        strap.rotation.y = s * -0.32;
        strap.rotation.x = 0.22;
        knee.add(strap);
      }
    }

    return { hip, knee };
  };

  const leftLegParts = makeLeg(-hipHalfW);
  const rightLegParts = makeLeg(hipHalfW);
  bodyRoot.add(leftLegParts.hip, rightLegParts.hip);

  // Torso group pivoted at waist with clean Pixar Indian child silhouette
  const torso = new THREE.Group();
  bodyRoot.add(torso);

  // Sculpted pelvis & waist/pinafore base
  const hipsMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175, 0.186, 0.18, 16),
    outfitStyle === 'frock' || outfitStyle === 'kurta_pyjama'
      ? topMat
      : bottomMat,
  );
  hipsMesh.scale.set(1.04, 1.0, 0.68);
  hipsMesh.position.y = 0.045;
  hipsMesh.castShadow = true;
  torso.add(hipsMesh);

  // Sculpted contoured upper torso (soft Pixar child/teen taper)
  const torsoLathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.178, 0.015),
    new THREE.Vector2(0.174, 0.15),
    new THREE.Vector2(isTeen ? 0.2 : 0.19, 0.35),
    new THREE.Vector2(isTeen ? 0.212 : 0.198, 0.455),
    new THREE.Vector2(0.135, 0.515),
    new THREE.Vector2(0.078, 0.535),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoLathePts, 18);
  const chestMesh = new THREE.Mesh(torsoGeo, topMat);
  chestMesh.scale.set(1.0, 1.0, 0.65);
  chestMesh.position.y = 0.085;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Slender Pixar neck cylinder bridging collar into head
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.066, 0.13, 12),
    skinMat,
  );
  neckMesh.position.y = 0.635;
  neckMesh.castShadow = true;
  torso.add(neckMesh);

  // Crisp Indian clothing collars, ties, belts, kurtas, frocks & dupattas
  if (outfitStyle === 'school_uniform') {
    // Crisp pointed shirt collar band
    const collarBase = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.022, 8, 18),
      topMat,
    );
    collarBase.rotation.x = Math.PI / 2 + 0.14;
    collarBase.scale.set(1.06, 0.92, 1.0);
    collarBase.position.set(0, 0.608, 0.008);
    torso.add(collarBase);

    for (const s of [-1, 1]) {
      const collarPoint = new THREE.Mesh(
        new THREE.BoxGeometry(0.068, 0.044, 0.014),
        topMat,
      );
      collarPoint.position.set(s * 0.05, 0.566, 0.095);
      collarPoint.rotation.set(-0.28, s * 0.34, s * 0.48);
      torso.add(collarPoint);
    }

    // Classic Indian maroon-gold-navy striped school tie!
    const tieKnot = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.042, 0.022),
      uniformTieMat,
    );
    tieKnot.position.set(0, 0.556, 0.114);
    torso.add(tieKnot);

    const tieBlade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.036, 0.32, 4),
      uniformTieMat,
    );
    tieBlade.rotation.y = Math.PI / 4;
    tieBlade.scale.set(1.0, 1.0, 0.3);
    tieBlade.position.set(0, 0.382, 0.13);
    torso.add(tieBlade);

    // Shirt breast pocket + circular gold-and-navy school crest badge on left chest
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.075, 0.01),
      topMat,
    );
    pocket.position.set(0.092, 0.415, 0.123);
    pocket.rotation.y = 0.28;
    torso.add(pocket);

    const crestMat = new THREE.MeshStandardMaterial({
      map: getSchoolCrestTexture(),
      transparent: true,
      roughness: 0.68,
    });
    const crest = new THREE.Mesh(new THREE.CircleGeometry(0.034, 18), crestMat);
    crest.position.set(0.092, 0.418, 0.132);
    crest.rotation.y = 0.28;
    crest.rotation.x = -0.08;
    torso.add(crest);

    // Waist belt + silver buckle
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.18, 0.044, 18),
      beltLeatherMat,
    );
    belt.scale.set(1.04, 1.0, 0.69);
    belt.position.y = 0.105;
    torso.add(belt);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.048, 0.024),
      silverMetalMat,
    );
    buckle.position.set(0, 0.105, 0.124);
    torso.add(buckle);

    if (isGirl) {
      // Classic Indian schoolgirl pleated navy pinafore / tunic skirt & shoulder straps
      const schoolSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.178, 0.32, 0.36, 18),
        uniformNavyMat,
      );
      schoolSkirt.scale.set(1.02, 1.0, 0.8);
      schoolSkirt.position.y = -0.06;
      schoolSkirt.castShadow = true;
      torso.add(schoolSkirt);

      for (const s of [-1, 1]) {
        const strap = new THREE.Mesh(
          new THREE.BoxGeometry(0.046, 0.46, 0.25),
          uniformNavyMat,
        );
        strap.position.set(s * 0.1, 0.35, 0.0);
        torso.add(strap);
      }
    }
  } else if (outfitStyle === 'kurta_pyjama') {
    // Crisp standing Mandarin / Bandhgala collar with golden trim
    const mandarinCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.084, 0.056, 16, 1, true, 0.35, Math.PI * 1.78),
      topMat,
    );
    mandarinCollar.position.set(0, 0.608, 0.006);
    mandarinCollar.rotation.y = Math.PI * 0.1;
    torso.add(mandarinCollar);

    const collarPiping = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.008, 6, 16),
      goldTrimMat,
    );
    collarPiping.rotation.x = Math.PI / 2;
    collarPiping.position.set(0, 0.635, 0.006);
    torso.add(collarPiping);

    // Flared traditional Kurta skirt with shimmering woven zari hem border
    const kurtaSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.255, 0.47, 18),
      topMat,
    );
    kurtaSkirt.scale.set(1.02, 1.0, 0.7);
    kurtaSkirt.position.y = -0.08;
    kurtaSkirt.castShadow = true;
    torso.add(kurtaSkirt);

    const kurtaZariHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.242, 0.256, 0.068, 18),
      zariBorderMat,
    );
    kurtaZariHem.scale.set(1.02, 1.0, 0.7);
    kurtaZariHem.position.y = -0.285;
    torso.add(kurtaZariHem);

    // Embroidered button placket + 4 golden kurta buttons
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.054, 0.27, 0.02),
      zariBorderMat,
    );
    placket.position.set(0, 0.43, 0.125);
    torso.add(placket);

    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.011, 8, 6),
        goldTrimMat,
      );
      btn.position.set(0, 0.515 - b * 0.058, 0.136);
      torso.add(btn);
    }

    if (isGirl) {
      // Graceful diagonal Silk Dupatta draped over left shoulder & chest (Salwar Kameez)
      const dupattaColor = new THREE.Color(primaryOutfitColor).offsetHSL(0.45, 0.08, 0.05);
      const dupattaMat = new THREE.MeshPhysicalMaterial({
        color: dupattaColor,
        roughness: 0.6,
        sheen: 0.55,
        sheenColor: new THREE.Color(0xfff4d4),
      });
      const dupattaSash = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.58, 0.275),
        dupattaMat,
      );
      dupattaSash.position.set(-0.02, 0.32, 0.008);
      dupattaSash.rotation.z = -0.58;
      dupattaSash.castShadow = true;
      torso.add(dupattaSash);

      const dupattaTail = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.36, 0.03),
        dupattaMat,
      );
      dupattaTail.position.set(-0.145, 0.32, -0.145);
      dupattaTail.rotation.z = 0.14;
      torso.add(dupattaTail);
    }
  } else if (outfitStyle === 'frock') {
    // Traditional Indian Pattu Pavadai / Ghagra Choli / Zari Frock
    const neckZari = new THREE.Mesh(
      new THREE.TorusGeometry(0.092, 0.016, 8, 18),
      goldTrimMat,
    );
    neckZari.rotation.x = Math.PI / 2 + 0.12;
    neckZari.scale.set(1.06, 0.92, 1.0);
    neckZari.position.set(0, 0.6, 0.012);
    torso.add(neckZari);

    // Flared pleated silk skirt with thick woven gold Zari border at hem
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.375, 0.5, 20),
      topMat,
    );
    skirt.scale.set(1.0, 1.0, 0.85);
    skirt.position.y = -0.09;
    skirt.castShadow = true;
    torso.add(skirt);

    const hemTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.378, 0.095, 20),
      zariBorderMat,
    );
    hemTrim.scale.set(1.0, 1.0, 0.85);
    hemTrim.position.y = -0.295;
    torso.add(hemTrim);

    // Embroidered Kamarbandh waistband with central gold medallion
    const sash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.182, 0.188, 0.075, 18),
      zariBorderMat,
    );
    sash.scale.set(1.02, 1.0, 0.72);
    sash.position.y = 0.12;
    torso.add(sash);

    const waistGem = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      goldTrimMat,
    );
    waistGem.scale.set(1.2, 1.0, 0.55);
    waistGem.position.set(0, 0.12, 0.132);
    torso.add(waistGem);

    // Sheer contrasting Odhni / Dupatta sash
    const odhniMat = new THREE.MeshPhysicalMaterial({
      color: secondaryBottomColor,
      roughness: 0.58,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffeab3),
    });
    const odhni = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.54, 0.27),
      odhniMat,
    );
    odhni.position.set(-0.025, 0.325, 0.008);
    odhni.rotation.z = -0.58;
    torso.add(odhni);
  } else if (outfitStyle === 'shirt_shorts') {
    // 1990s Indian kid Madras-check half-shirt: pointed collar, breast pocket, button placket & belt
    const collarBase = new THREE.Mesh(
      new THREE.TorusGeometry(0.086, 0.022, 8, 16),
      topMat,
    );
    collarBase.rotation.x = Math.PI / 2 + 0.14;
    collarBase.scale.set(1.05, 0.9, 1.0);
    collarBase.position.set(0, 0.606, 0.01);
    torso.add(collarBase);

    for (const s of [-1, 1]) {
      const collarFlap = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.042, 0.014),
        topMat,
      );
      collarFlap.position.set(s * 0.05, 0.564, 0.095);
      collarFlap.rotation.set(-0.28, s * 0.34, s * 0.45);
      torso.add(collarFlap);
    }

    const buttonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.41, 0.015),
      trimAccentMat,
    );
    buttonStrip.position.set(0, 0.35, 0.124);
    torso.add(buttonStrip);

    const btnMat = new THREE.MeshStandardMaterial({
      color: 0xf4ecdc,
      roughness: 0.38,
    });
    for (let b = 0; b < 4; b++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.01, 6, 6),
        btnMat,
      );
      btn.position.set(0, 0.21 + b * 0.095, 0.134);
      torso.add(btn);
    }

    // Left breast pocket
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.074, 0.014),
      trimAccentMat,
    );
    pocket.position.set(0.09, 0.415, 0.125);
    pocket.rotation.y = 0.26;
    torso.add(pocket);

    // Shorts waist belt & brass buckle
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.18, 0.042, 16),
      beltLeatherMat,
    );
    belt.scale.set(1.04, 1.0, 0.69);
    belt.position.y = 0.105;
    torso.add(belt);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.044, 0.022),
      goldTrimMat,
    );
    buckle.position.set(0, 0.105, 0.124);
    torso.add(buckle);
  }

  // Articulated 2-segment Pixar arms (crisp shirt/kurta/choli sleeves + smooth forearm & hand)
  const isLongSleeve = outfitStyle === 'kurta_pyjama';
  const makeArm = (
    xOffset: number,
  ): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const side = xOffset < 0 ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.525, 0);

    const deltoid = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 8),
      topMat,
    );
    deltoid.scale.set(0.96, 1.0, 0.92);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.056, 0.21, 12),
      topMat,
    );
    upperArm.position.y = -0.105;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Folded sleeve cuff / Zari gold arm trim for traditional & school outfits
    if (outfitStyle === 'frock') {
      const choliBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.059, 0.059, 0.03, 12),
        goldTrimMat,
      );
      choliBand.position.y = -0.195;
      shoulder.add(choliBand);
    } else if (outfitStyle === 'school_uniform' || outfitStyle === 'shirt_shorts') {
      const sleeveHem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.026, 12),
        topMat,
      );
      sleeveHem.position.y = -0.196;
      shoulder.add(sleeveHem);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.23, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.047, 8, 8),
      isLongSleeve ? topMat : skinMat,
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.036, 0.245, 12),
      isLongSleeve ? topMat : skinMat,
    );
    forearm.position.y = -0.122;
    forearm.castShadow = true;
    elbow.add(forearm);

    // Soft rounded Pixar sculpted hand (smooth palm + curved finger cluster + thumb)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.255, 0);
    elbow.add(handGroup);

    const palm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.026, 5, 8),
      skinMat,
    );
    palm.scale.set(0.95, 1.0, 0.66);
    palm.position.set(0, -0.025, 0.004);
    handGroup.add(palm);

    const fingers = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.023, 0.036, 5, 8),
      skinMat,
    );
    fingers.scale.set(1.04, 1.0, 0.62);
    fingers.position.set(0, -0.07, 0.012);
    fingers.rotation.x = 0.2;
    handGroup.add(fingers);

    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.013, 0.026, 4, 6),
      skinMat,
    );
    thumb.position.set(-side * 0.03, -0.032, 0.02);
    thumb.rotation.z = side * 0.48;
    thumb.rotation.x = 0.35;
    handGroup.add(thumb);

    return { shoulder, elbow };
  };

  const leftArmParts = makeArm(-shoulderHalfW);
  const rightArmParts = makeArm(shoulderHalfW);
  torso.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // Head + Pixar Facial Features + Volumetric Hairstyle
  const head = new THREE.Group();
  head.position.set(0, 0.665, 0);
  torso.add(head);

  const faceRig = buildDetailedCharacterFace(
    head,
    preset,
    skinMat,
    preset.hairColor,
  );
  addHairGeometry(head, preset.hairStyle, hairMat, trimAccentMat);

  // Add chosen accessory
  addAccessoryGeometry(
    accessory,
    torso,
    head,
    leftArmParts.elbow,
    rightArmParts.elbow,
  );

  // Bright saffron Seeker headband scaled cleanly for the Pixar head
  if (isSeeker) {
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xf4b632,
      roughness: 0.48,
    });
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.252, 0.032, 8, 20),
      bandMat,
    );
    band.rotation.x = Math.PI / 2 - 0.1;
    band.position.set(0, 0.295, 0);
    head.add(band);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.26, 0.032), bandMat);
    tail.position.set(0.045, 0.18, -0.27);
    tail.rotation.x = 0.38;
    tail.rotation.z = -0.22;
    head.add(tail);
  }

  // Comical floating golden dizzy stars shown above head during funny caught animation
  const dizzyStars = new THREE.Group();
  dizzyStars.position.set(0, 0.54, 0);
  dizzyStars.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), starMat);
    star.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
    dizzyStars.add(star);
  }
  head.add(dizzyStars);

  // Track angular yaw velocity & physical body reaction damping internally
  let prevRootYaw = root.rotation.y;
  let smoothTurnRate = 0;
  let smoothLandingSquash = 0;
  let smoothStopMomentum = 0;
  let smoothBumpX = 0;
  let smoothBumpZ = 0;

  // Reusable smooth animation controller
  const rig: CharacterRig = {
    root,
    bodyRoot,
    torso,
    head,
    leftArm: leftArmParts.shoulder,
    leftForearm: leftArmParts.elbow,
    rightArm: rightArmParts.shoulder,
    rightForearm: rightArmParts.elbow,
    leftLeg: leftLegParts.hip,
    leftShin: leftLegParts.knee,
    rightLeg: rightLegParts.hip,
    rightShin: rightLegParts.knee,
    dizzyStars,
    faceRig,
    tagRing,
    crouchBlend: 0,
    coverBlend: 0,
    walkPhase: 0,
    idlePhase: Math.random() * Math.PI * 2,

    updateAnimation({
      dt,
      moveSpeed,
      state,
      lookAroundPhase = 0,
      caughtElapsed = 0,
      expression,
      eyeLookX,
      eyeLookY,
      headLookYaw = 0,
      headLookPitch = 0,
      isConversing = false,
      isSpeaking = false,
      interactionProgress = 0,
      seatY = 0.46,
      seatTiltX = 0,
      airHeight = 0,
      landingSquash = 0,
      stopMomentum = 0,
      bumpLocalX = 0,
      bumpLocalZ = 0,
      verticalVelocity = 0,
    }: CharacterAnimationInput) {
      rig.idlePhase += dt;
      // Measure smooth turning rate (rad/sec) from root yaw changes
      let yawDelta = root.rotation.y - prevRootYaw;
      while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
      while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
      prevRootYaw = root.rotation.y;
      const rawTurnRate = dt > 0.0005 ? THREE.MathUtils.clamp(yawDelta / dt, -6, 6) : 0;
      smoothTurnRate = THREE.MathUtils.damp(smoothTurnRate, rawTurnRate, 10, dt);

      // Smoothly damp physical balance & collision impulses for lifelike weight
      smoothLandingSquash = THREE.MathUtils.damp(
        smoothLandingSquash,
        THREE.MathUtils.clamp(landingSquash, 0, 1),
        18,
        dt,
      );
      smoothStopMomentum = THREE.MathUtils.damp(
        smoothStopMomentum,
        THREE.MathUtils.clamp(stopMomentum, 0, 1),
        14,
        dt,
      );
      smoothBumpX = THREE.MathUtils.damp(
        smoothBumpX,
        THREE.MathUtils.clamp(bumpLocalX, -1, 1),
        18,
        dt,
      );
      smoothBumpZ = THREE.MathUtils.damp(
        smoothBumpZ,
        THREE.MathUtils.clamp(bumpLocalZ, -1, 1),
        18,
        dt,
      );

      const safeAir = Math.max(0, airHeight);
      shadowPlane.position.y = 0.03 - safeAir;
      const shadowScale = Math.max(0.55, 1 - safeAir * 0.25);
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      faceRig.updateExpression({
        dt,
        state,
        moveSpeed,
        expression,
        lookAroundPhase,
        caughtElapsed,
        eyeLookX,
        eyeLookY,
        isConversing,
        isSpeaking,
        idlePhase: rig.idlePhase,
      });

      // Funny Caught Animation: startled jump -> frantic dizzy spin -> comical hands-on-head slump
      if (state === 'caught_funny') {
        dizzyStars.visible = true;
        dizzyStars.rotation.y += dt * 7.5;

        const t = caughtElapsed;
        if (t < 0.45) {
          // Stage 1: Surprised "Dhappa!" jump with arms & legs splayed wide
          const jumpArc = Math.sin((t / 0.45) * Math.PI);
          bodyRoot.position.y = 0.68 + jumpArc * 0.62;
          bodyRoot.rotation.set(0, 0, 0);
          torso.rotation.set(-0.22 * jumpArc, 0, Math.sin(t * 28) * 0.15);
          leftArmParts.shoulder.rotation.set(-2.65, 0, -0.55);
          rightArmParts.shoulder.rotation.set(-2.65, 0, 0.55);
          leftArmParts.elbow.rotation.x = -0.35;
          rightArmParts.elbow.rotation.x = -0.35;
          leftLegParts.hip.rotation.set(-0.35, 0, -0.28);
          rightLegParts.hip.rotation.set(-0.35, 0, 0.28);
          leftLegParts.knee.rotation.x = 0.7;
          rightLegParts.knee.rotation.x = 0.7;
          head.rotation.set(-0.2, 0, Math.sin(t * 32) * 0.2);
        } else if (t < 1.35) {
          // Stage 2: Comical dizzy wobble spin with flailing arms
          const u = t - 0.45;
          bodyRoot.position.y = 0.68 + Math.abs(Math.sin(u * 10)) * 0.08;
          bodyRoot.rotation.y = u * 9.5;
          bodyRoot.rotation.z = Math.sin(u * 12) * 0.14;
          torso.rotation.set(0.1, 0, Math.cos(u * 11) * 0.18);
          leftArmParts.shoulder.rotation.set(
            -1.9 + Math.sin(u * 16) * 0.5,
            0,
            -0.7,
          );
          rightArmParts.shoulder.rotation.set(
            -1.9 - Math.sin(u * 16) * 0.5,
            0,
            0.7,
          );
          leftArmParts.elbow.rotation.x = -0.6;
          rightArmParts.elbow.rotation.x = -0.6;
          leftLegParts.hip.rotation.set(Math.sin(u * 14) * 0.35, 0, 0);
          rightLegParts.hip.rotation.set(-Math.sin(u * 14) * 0.35, 0, 0);
          leftLegParts.knee.rotation.x = 0.25;
          rightLegParts.knee.rotation.x = 0.25;
          head.rotation.set(0.1, Math.sin(u * 14) * 0.3, Math.cos(u * 10) * 0.22);
        } else {
          // Stage 3: Dramatic "Oh no!" slump crouching with feet planted cleanly on ground
          const s = Math.min(1, (t - 1.35) / 0.4);
          bodyRoot.position.y = THREE.MathUtils.lerp(0.68, 0.5, s);
          bodyRoot.rotation.y = THREE.MathUtils.damp(bodyRoot.rotation.y, 0, 8, dt);
          bodyRoot.rotation.z = THREE.MathUtils.damp(bodyRoot.rotation.z, 0, 8, dt);
          torso.rotation.set(0.32 * s, 0, 0);
          leftArmParts.shoulder.rotation.set(-2.3 * s, 0, -0.35 * s);
          rightArmParts.shoulder.rotation.set(-2.3 * s, 0, 0.35 * s);
          leftArmParts.elbow.rotation.x = -1.65 * s;
          rightArmParts.elbow.rotation.x = -1.65 * s;
          leftLegParts.hip.rotation.set(-0.95 * s, 0, -0.15 * s);
          rightLegParts.hip.rotation.set(-0.95 * s, 0, 0.15 * s);
          leftLegParts.knee.rotation.x = 1.45 * s;
          rightLegParts.knee.rotation.x = 1.45 * s;
          head.rotation.set(0.28 * s, Math.sin(t * 7) * 0.28, 0);
        }
        return;
      }

      // Reset caught extras & elevated shoulder stretch
      dizzyStars.visible = false;
      if (state !== 'sit_down' && state !== 'sitting' && state !== 'stand_up') {
        bodyRoot.rotation.x = THREE.MathUtils.damp(bodyRoot.rotation.x, 0, 12, dt);
      }
      bodyRoot.rotation.y = THREE.MathUtils.damp(bodyRoot.rotation.y, 0, 12, dt);
      bodyRoot.rotation.z = THREE.MathUtils.damp(bodyRoot.rotation.z, 0, 12, dt);
      if (state !== 'ring_bell') {
        rightArmParts.shoulder.position.y = THREE.MathUtils.damp(
          rightArmParts.shoulder.position.y,
          0.525,
          16,
          dt,
        );
      }

      const isCrouched =
        state === 'crouch' || state === 'sneak' || state === 'hide_cover';
      const isCoverHide = state === 'hide_cover';
      rig.crouchBlend = THREE.MathUtils.damp(
        rig.crouchBlend,
        isCrouched ? 1 : 0,
        11,
        dt,
      );
      rig.coverBlend = THREE.MathUtils.damp(
        rig.coverBlend,
        isCoverHide ? 1 : 0,
        9,
        dt,
      );

      const c = rig.crouchBlend;
      const cov = rig.coverBlend;

      // Traditional Hide-and-Seek Seeker Pose: Eyes tightly closed, both hands covering face while counting
      if (state === 'counting_eyes_closed') {
        const t = rig.idlePhase;
        const countNod = Math.sin(t * 2.6);
        const k = 14;
        bodyRoot.position.y = THREE.MathUtils.damp(
          bodyRoot.position.y,
          0.68 + Math.abs(countNod) * 0.015,
          k,
          dt,
        );
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, 0.1 + countNod * 0.03, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, 0, k, dt);

        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, 0.04, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, -0.04, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, 0.08, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, 0.08, k, dt);

        // Raise both arms and fold elbows so hands cover closed eyes
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, -1.78, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, -1.78, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, -0.18, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, 0.18, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, -1.72, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, -1.72, k, dt);

        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, 0.18 + countNod * 0.07, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, 0, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, 0, k, dt);
        return;
      }

      // Realistic "Dhappa!" Tag Lunge Pose: Seeker leans forward and reaches out with right hand to tag
      if (state === 'tag_lunge') {
        const k = 18;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.62, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, 0.44, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0.28, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, 0.06, k, dt);

        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, 0.45, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, -0.52, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, 0.42, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, 0.56, k, dt);

        // Left arm swings back for balance, right arm stretches out forward to tap
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, 0.58, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, 0.24, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, -0.5, k, dt);

        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, -1.62, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, -0.06, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, -0.08, k, dt);

        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.26, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, -0.18, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, 0, k, dt);
        return;
      }

      // Temple / School Bell Ringing Pose: snappy, unmistakable overhead right-hand reach high above the head
      if (state === 'ring_bell') {
        const p = THREE.MathUtils.clamp(interactionProgress, 0, 1);
        // Snappy lift up (0..0.16), clear sustained overhead reach (0.16..0.74), smooth return (0.74..1.0)
        const raiseEnv =
          p < 0.16
            ? THREE.MathUtils.smoothstep(p, 0, 0.16)
            : p > 0.74
              ? 1 - THREE.MathUtils.smoothstep(p, 0.74, 1)
              : 1;
        // Crisp upward bell-tap pulse while hand stays high overhead
        const strikePulse =
          p >= 0.16 && p <= 0.68
            ? Math.sin(((p - 0.16) / 0.52) * Math.PI * 2)
            : 0;
        const k = 32;

        // Tiptoe upward stretch + slight right-side lift toward the hanging bell
        const hipY = 0.68 + 0.1 * raiseEnv + Math.max(0, strikePulse) * 0.035;
        const torsoX = -0.09 * raiseEnv;
        const torsoY = -0.14 * raiseEnv;
        const torsoZ = 0.05 * raiseEnv;

        const lHipX = 0.08 * raiseEnv;
        const rHipX = -0.1 * raiseEnv;
        const lKneeX = 0.04;
        const rKneeX = 0.05;

        // Left arm rests composed near waist/chest for natural temple posture
        const lArmX = -0.32 * raiseEnv;
        const lArmZ = 0.16;
        const lElbowX = -0.58 * raiseEnv - 0.14;

        // Right arm extends STRAIGHT UP high above the head!
        // Because Euler order is 'XYZ' and rightArmParts sits at +shoulderHalfW,
        // positive rArmZ (+0.24) angles the raised arm cleanly outward past the head silhouette
        // so the raised hand is unmistakably visible from behind, front, and side cameras.
        const shoulderLiftY = THREE.MathUtils.lerp(
          0.525,
          0.625 + Math.max(0, strikePulse) * 0.02,
          raiseEnv,
        );
        const rArmX = THREE.MathUtils.lerp(
          0.02,
          -3.04 + strikePulse * 0.12,
          raiseEnv,
        );
        const rArmZ = THREE.MathUtils.lerp(-0.08, 0.24, raiseEnv);
        const rElbowX = THREE.MathUtils.lerp(
          -0.16,
          -0.04 - Math.max(0, -strikePulse) * 0.08,
          raiseEnv,
        );

        // Head tilts upward looking toward the hanging bell
        const headX = -0.36 * raiseEnv;
        const headY = 0.05 * raiseEnv;
        const headZ = -0.04 * raiseEnv;

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, torsoY, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, torsoZ, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
        rightArmParts.shoulder.position.y = THREE.MathUtils.damp(
          rightArmParts.shoulder.position.y,
          shoulderLiftY,
          k,
          dt,
        );
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, k, dt);
        return;
      }

      // Village Hand Pump Lever-Pumping Pose: leans in and clasps the pump handle with both hands, pumping down/up in sync with the lever
      if (state === 'pump_water') {
        const p = THREE.MathUtils.clamp(interactionProgress, 0, 1);
        const downStroke = Math.sin(p * Math.PI);
        const k = 28;

        const hipY = 0.68 - 0.055 * downStroke;
        const torsoX = 0.24 + 0.24 * downStroke;
        const lHipX = -0.14 - 0.14 * downStroke;
        const rHipX = 0.12 + 0.06 * downStroke;
        const lKneeX = 0.22 + 0.16 * downStroke;
        const rKneeX = 0.16 + 0.14 * downStroke;

        // Both arms angle forward and inward (+Z on left shoulder, -Z on right shoulder in XYZ Euler) to clasp the lever handle grip
        const armForwardX = THREE.MathUtils.lerp(-1.12, -0.58, downStroke);
        const elbowFlexX = THREE.MathUtils.lerp(-0.22, -0.45, downStroke);

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, 0, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);

        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, armForwardX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, armForwardX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, 0.28, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, -0.28, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, elbowFlexX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, elbowFlexX, k, dt);

        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, 0.22 + 0.12 * downStroke, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, 0, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, 0, k, dt);
        return;
      }

      // Crisp athletic Jump pose with velocity-aware takeoff stretch, apex tuck, and landing prep
      if (state === 'jump') {
        const k = 18;
        const vzNorm = THREE.MathUtils.clamp(verticalVelocity / 6.5, -1, 1);
        const ascending = Math.max(0, vzNorm);
        const descending = Math.max(0, -vzNorm);
        const apexTuck = 1 - Math.abs(vzNorm) * 0.55;
        const turnBankJump = THREE.MathUtils.clamp(smoothTurnRate * 0.035, -0.14, 0.14);

        const jumpHipY = 0.7 + ascending * 0.035 - descending * 0.035;
        const jumpTorsoX = 0.12 + descending * 0.09 - ascending * 0.06 - smoothBumpZ * 0.12;
        const jumpTorsoZ = -turnBankJump - smoothBumpX * 0.14;

        // Knees tuck gracefully at apex and extend down slightly before landing
        const lHipJump = -0.52 * apexTuck - descending * 0.16;
        const rHipJump = -0.34 * apexTuck - descending * 0.12;
        const lKneeJump = 0.92 * apexTuck + ascending * 0.12 - descending * 0.32;
        const rKneeJump = 0.68 * apexTuck + ascending * 0.1 - descending * 0.24;

        // Arms drive upward on takeoff and flare out for landing balance on descent
        const lArmJumpX = -1.05 - ascending * 0.28 + descending * 0.24;
        const rArmJumpX = -0.88 - ascending * 0.24 + descending * 0.24;
        const lArmJumpZ = 0.42 + descending * 0.2;
        const rArmJumpZ = -0.42 - descending * 0.2;

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, jumpHipY, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, jumpTorsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, 0, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, jumpTorsoZ, k, dt);

        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipJump, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipJump, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeJump, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeJump, k, dt);

        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmJumpX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmJumpX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmJumpZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmJumpZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, -0.78 + descending * 0.22, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, -0.78 + descending * 0.22, k, dt);

        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.1 + descending * 0.16, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, 0, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, -turnBankJump * 0.4, k, dt);
        return;
      }

      // Start screen character showcase: expressive breathing idle + friendly periodic wave
      if (state === 'showcase') {
        const t = rig.idlePhase;
        const breathe = Math.sin(t * 2.2) * 0.015;
        const waveWindow = (t % 4.6);
        const waving = waveWindow > 0.6 && waveWindow < 2.2;
        const waveEnv = waving
          ? Math.sin(((waveWindow - 0.6) / 1.6) * Math.PI)
          : 0;

        bodyRoot.position.y = THREE.MathUtils.damp(
          bodyRoot.position.y,
          0.68 + breathe,
          10,
          dt,
        );
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, 0.02, 8, dt);
        torso.rotation.y = THREE.MathUtils.damp(
          torso.rotation.y,
          Math.sin(t * 1.1) * 0.08,
          8,
          dt,
        );
        torso.rotation.z = THREE.MathUtils.damp(
          torso.rotation.z,
          Math.sin(t * 0.9) * 0.03,
          8,
          dt,
        );

        leftLegParts.hip.rotation.set(0.03, 0, -0.04);
        rightLegParts.hip.rotation.set(-0.03, 0, 0.04);
        leftLegParts.knee.rotation.x = 0.04;
        rightLegParts.knee.rotation.x = 0.04;

        leftArmParts.shoulder.rotation.set(0.06 + Math.sin(t * 1.6) * 0.04, 0, 0.12);
        leftArmParts.elbow.rotation.x = -0.18;

        // Friendly right-hand wave
        rightArmParts.shoulder.rotation.set(
          THREE.MathUtils.lerp(0.06, -2.55, waveEnv),
          0,
          THREE.MathUtils.lerp(-0.12, -0.45 + Math.sin(t * 11) * 0.24, waveEnv),
        );
        rightArmParts.elbow.rotation.x = THREE.MathUtils.lerp(-0.18, -0.65, waveEnv);

        head.rotation.set(
          Math.sin(t * 1.3) * 0.04,
          Math.sin(t * 0.85) * 0.16,
          waveEnv * 0.08,
        );
        return;
      }

      // Friendly Two-Player Handshake Animation: reach forward, clasp & 3 smooth vertical pumps, warm nod
      if (state === 'handshake') {
        const t = rig.idlePhase;
        const p = THREE.MathUtils.clamp(interactionProgress, 0, 1);
        // Smooth attack (0..0.18), sustained pumping clasp (0.18..0.82), smooth release (0.82..1)
        const reachEnv =
          p < 0.18
            ? THREE.MathUtils.smoothstep(p, 0, 0.18)
            : p > 0.82
              ? 1 - THREE.MathUtils.smoothstep(p, 0.82, 1)
              : 1;
        const shakeWave =
          p > 0.15 && p < 0.85
            ? Math.sin(((p - 0.15) / 0.7) * Math.PI * 5) * reachEnv
            : 0;
        const k = 15;

        const hipY = 0.68 - 0.015 * reachEnv + Math.abs(shakeWave) * 0.01;
        const torsoX = 0.1 * reachEnv + shakeWave * 0.025;
        const torsoY = -0.14 * reachEnv; // slight right-shoulder lead
        const torsoZ = -0.03 * reachEnv;

        const lHipX = 0.08 * reachEnv;
        const rHipX = -0.1 * reachEnv;
        const lKneeX = 0.08;
        const rKneeX = 0.12 * reachEnv + 0.05;

        // Left arm rests naturally slightly back for poise
        const lArmX = 0.12 * reachEnv;
        const lArmZ = 0.14;
        const lElbowX = -0.26;

        // Right arm extends naturally forward at waist/chest height and pumps gently
        const rArmX = THREE.MathUtils.lerp(0.04, -1.04 + shakeWave * 0.17, reachEnv);
        const rArmZ = THREE.MathUtils.lerp(-0.1, 0.12, reachEnv);
        const rElbowX = THREE.MathUtils.lerp(-0.18, -0.52 + shakeWave * 0.14, reachEnv);

        // Warm nod & attentive eye contact
        const headX = -0.04 + shakeWave * 0.07 + THREE.MathUtils.clamp(headLookPitch, -0.35, 0.35);
        const headY =
          THREE.MathUtils.clamp(headLookYaw, -0.55, 0.55) + Math.sin(t * 2.2) * 0.03;
        const headZ = 0.06 * reachEnv;

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, torsoY, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, torsoZ, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.hip.rotation.z = THREE.MathUtils.damp(leftLegParts.hip.rotation.z, -0.04, k, dt);
        rightLegParts.hip.rotation.z = THREE.MathUtils.damp(rightLegParts.hip.rotation.z, 0.04, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, 12, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, 12, dt);
        return;
      }

      // Natural Sitting Down, Seated Relaxed Pose, and Standing Up Animations (for charpais & benches)
      if (state === 'sit_down' || state === 'sitting' || state === 'stand_up') {
        const t = rig.idlePhase;
        const p = THREE.MathUtils.clamp(interactionProgress, 0, 1);
        const ease = p * p * (3 - 2 * p);
        // Position pelvis & underside of horizontal thighs flush ON TOP of the seat surface
        // (thigh/hip underside sits ~0.088 local units below bodyRoot; divide by heightScale
        // and allow up to 1.08 so tall seats like park swings never clamp below the plank!)
        const heightScale = Math.max(0.75, preset.heightScale);
        const seatedHipY = THREE.MathUtils.clamp(
          (seatY + 0.014) / heightScale + 0.088,
          0.42,
          1.08,
        );

        let sitBlend = 1;
        let leanArc = 0;
        let braceHands = 0;
        if (state === 'sit_down') {
          sitBlend = ease;
          leanArc = Math.sin(p * Math.PI);
          braceHands = leanArc;
        } else if (state === 'stand_up') {
          sitBlend = 1 - ease;
          leanArc = Math.sin(p * Math.PI);
          braceHands = leanArc;
        }

        const breathe = Math.sin(t * 2.1) * 0.008 * sitBlend;
        const legRelax = state === 'sitting' ? Math.sin(t * 0.95) * 0.04 : 0;
        const hipY = THREE.MathUtils.lerp(0.68, seatedHipY, sitBlend) + breathe;
        const torsoX = 0.04 * sitBlend + leanArc * 0.28;
        const torsoY =
          state === 'sitting'
            ? THREE.MathUtils.clamp(headLookYaw * 0.22, -0.18, 0.18) + Math.sin(t * 0.7) * 0.02
            : 0;
        const torsoZ = state === 'sitting' ? Math.sin(t * 0.85) * 0.02 : 0;

        // Thighs rest level along the seat top; shins hang cleanly down over the front edge
        const lHipX = THREE.MathUtils.lerp(0, -1.54, sitBlend);
        const rHipX = THREE.MathUtils.lerp(0, -1.52, sitBlend);
        const lKneeX = THREE.MathUtils.lerp(0.05, 1.56 + legRelax, sitBlend);
        const rKneeX = THREE.MathUtils.lerp(0.05, 1.54 - legRelax, sitBlend);

        // Hands rest relaxed on knees/thighs while seated; push gently during sit_down / stand_up
        const lArmX = THREE.MathUtils.lerp(0.04, -0.58, sitBlend) - braceHands * 0.24;
        const rArmX = THREE.MathUtils.lerp(0.04, -0.56, sitBlend) - braceHands * 0.24;
        const lArmZ = THREE.MathUtils.lerp(0.1, 0.18, sitBlend) + braceHands * 0.08;
        const rArmZ = THREE.MathUtils.lerp(-0.1, -0.18, sitBlend) - braceHands * 0.08;
        const lElbowX = THREE.MathUtils.lerp(-0.16, -0.72, sitBlend) + braceHands * 0.28;
        const rElbowX = THREE.MathUtils.lerp(-0.16, -0.7, sitBlend) + braceHands * 0.28;

        // Conversational head look-at & natural nodding while seated
        const convNod = isConversing
          ? Math.sin(t * (isSpeaking ? 5.2 : 2.3)) * (isSpeaking ? 0.055 : 0.03)
          : 0;
        const convTilt = isConversing ? Math.sin(t * 1.4) * 0.06 : 0;
        const headX =
          -leanArc * 0.16 +
          THREE.MathUtils.clamp(headLookPitch, -0.35, 0.35) +
          convNod;
        const headY =
          isConversing || Math.abs(headLookYaw) > 0.01
            ? THREE.MathUtils.clamp(headLookYaw, -0.72, 0.72)
            : Math.sin(t * 0.75) * 0.14;
        const headZ = convTilt;

        const k = state === 'sitting' ? 18 : 16;
        const targetSeatTiltX = THREE.MathUtils.clamp(seatTiltX, -0.55, 0.55) * sitBlend;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        bodyRoot.rotation.x =
          state === 'sitting' && Math.abs(seatTiltX) > 0.001
            ? targetSeatTiltX
            : THREE.MathUtils.damp(bodyRoot.rotation.x, targetSeatTiltX, 18, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, torsoY, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, torsoZ, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.hip.rotation.z = THREE.MathUtils.damp(leftLegParts.hip.rotation.z, -0.07 * sitBlend, k, dt);
        rightLegParts.hip.rotation.z = THREE.MathUtils.damp(rightLegParts.hip.rotation.z, 0.07 * sitBlend, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, 11, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, 10, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, 10, dt);
        return;
      }

      // Expressive 3D Emotes & Funny Gestures
      if (
        state === 'emote_laugh' ||
        state === 'emote_surprise' ||
        state === 'emote_wave' ||
        state === 'emote_dance' ||
        state === 'emote_clap' ||
        state === 'emote_cry' ||
        state === 'emote_chicken' ||
        state === 'emote_nagin' ||
        state === 'emote_banana_slip' ||
        state === 'emote_selfie' ||
        state === 'emote_robot' ||
        state === 'emote_tease'
      ) {
        const t = rig.idlePhase;
        const k = state === 'emote_robot' ? 24 : 15;
        let hipY = 0.68;
        let torsoX = 0;
        let torsoY = 0;
        let torsoZ = 0;
        let lHipX = 0;
        let rHipX = 0;
        let lKneeX = 0.05;
        let rKneeX = 0.05;
        let lArmX = 0;
        let rArmX = 0;
        let lArmZ = 0.1;
        let rArmZ = -0.1;
        let lElbowX = -0.2;
        let rElbowX = -0.2;
        let headX = 0;
        let headY = 0;
        let headZ = 0;

        if (state === 'emote_laugh') {
          const shake = Math.sin(t * 16);
          const bounce = Math.abs(Math.sin(t * 8));
          hipY = 0.68 - 0.04 + bounce * 0.06;
          torsoX = -0.14 + shake * 0.08;
          torsoY = Math.sin(t * 5) * 0.08;
          torsoZ = Math.sin(t * 7) * 0.06;
          lHipX = -0.14;
          rHipX = -0.14;
          lKneeX = 0.24;
          rKneeX = 0.24;
          // Holding belly & shaking with laughter
          lArmX = -0.78 + shake * 0.12;
          rArmX = -0.78 - shake * 0.12;
          lArmZ = 0.28;
          rArmZ = -0.28;
          lElbowX = -1.25;
          rElbowX = -1.25;
          headX = -0.24 + shake * 0.1;
          headY = Math.sin(t * 6) * 0.14;
          headZ = Math.cos(t * 7) * 0.12;
        } else if (state === 'emote_surprise') {
          // Startled lean-back with raised hands and wide-eyed surprise expression
          const pulse = Math.sin(t * 9) * 0.04;
          hipY = 0.68 + Math.abs(Math.sin(t * 4.5)) * 0.045;
          torsoX = -0.15 + pulse;
          torsoY = Math.sin(t * 3.2) * 0.06;
          torsoZ = Math.cos(t * 3.6) * 0.05;
          lHipX = -0.08;
          rHipX = -0.08;
          lKneeX = 0.16;
          rKneeX = 0.16;
          // Hands pop up open near cheeks/chest in genuine surprise
          lArmX = -1.62 + pulse;
          rArmX = -1.62 - pulse;
          lArmZ = 0.36;
          rArmZ = -0.36;
          lElbowX = -1.35;
          rElbowX = -1.35;
          headX = -0.14 + pulse * 0.5;
          headY = THREE.MathUtils.clamp(headLookYaw, -0.45, 0.45) + Math.sin(t * 4) * 0.08;
          headZ = 0.08 * Math.sin(t * 3.5);
        } else if (state === 'emote_wave') {
          hipY = 0.68 + Math.sin(t * 3.5) * 0.02;
          torsoX = -0.02;
          torsoY = 0.1;
          torsoZ = -0.06;
          lArmX = 0.08;
          lArmZ = 0.16;
          lElbowX = -0.22;
          // Enthusiastic high wave with right hand
          rArmX = -2.65;
          rArmZ = -0.45 + Math.sin(t * 12) * 0.34;
          rElbowX = -0.55 + Math.cos(t * 12) * 0.18;
          headX = -0.05;
          headY = Math.sin(t * 3) * 0.14;
          headZ = 0.12;
        } else if (state === 'emote_dance') {
          // Joyful 1990s desi bhangra-style shoulder & alternating-arm dance!
          const beat = Math.sin(t * 9.5);
          const halfBeat = Math.sin(t * 4.75);
          const stepBounce = Math.abs(Math.cos(t * 9.5));
          hipY = 0.68 - 0.07 + stepBounce * 0.11;
          torsoX = 0.05;
          torsoY = beat * 0.26;
          torsoZ = halfBeat * 0.14;
          lHipX = Math.max(0, beat) * -0.42;
          rHipX = Math.max(0, -beat) * -0.42;
          lKneeX = 0.22 + Math.max(0, beat) * 0.62;
          rKneeX = 0.22 + Math.max(0, -beat) * 0.62;
          lArmX = -2.15 + beat * 0.48;
          rArmX = -2.15 - beat * 0.48;
          lArmZ = 0.52 + halfBeat * 0.22;
          rArmZ = -0.52 + halfBeat * 0.22;
          lElbowX = -0.95 + Math.sin(t * 19) * 0.2;
          rElbowX = -0.95 - Math.sin(t * 19) * 0.2;
          headX = -0.06;
          headY = -beat * 0.18;
          headZ = halfBeat * 0.18;
        } else if (state === 'emote_clap') {
          const clapCycle = Math.abs(Math.sin(t * 9.5));
          hipY = 0.68 + clapCycle * 0.03;
          torsoX = 0.04;
          torsoY = Math.sin(t * 3.5) * 0.06;
          // Hands come together rhythmically in front of chest
          lArmX = -1.08;
          rArmX = -1.08;
          lArmZ = -0.26 + clapCycle * 0.34;
          rArmZ = 0.26 - clapCycle * 0.34;
          lElbowX = -1.12;
          rElbowX = -1.12;
          headX = 0.04 + clapCycle * 0.07;
          headY = Math.sin(t * 4.5) * 0.1;
        } else if (state === 'emote_chicken') {
          // Hilarious Murga / Chicken Flap: tucked elbows flapping like wings + pecking head + strutting knees!
          const flap = Math.sin(t * 16.5);
          const strut = Math.sin(t * 8.25);
          const peck = Math.abs(Math.sin(t * 8.25));
          hipY = 0.68 - 0.09 + peck * 0.075;
          torsoX = 0.22 + peck * 0.12;
          torsoY = strut * 0.18;
          torsoZ = strut * 0.12;
          lHipX = -0.22 + Math.max(0, strut) * -0.45;
          rHipX = -0.22 + Math.max(0, -strut) * -0.45;
          lKneeX = 0.34 + Math.max(0, strut) * 0.55;
          rKneeX = 0.34 + Math.max(0, -strut) * 0.55;
          // Tucked chicken wings flapping rapidly out to the sides
          lArmX = -0.35 + flap * 0.22;
          rArmX = -0.35 + flap * 0.22;
          lArmZ = 0.88 + flap * 0.52;
          rArmZ = -0.88 - flap * 0.52;
          lElbowX = -2.05;
          rElbowX = -2.05;
          // Comedic forward rooster peck
          headX = 0.28 * peck - 0.16;
          headY = strut * 0.22;
          headZ = -strut * 0.16;
        } else if (state === 'emote_nagin') {
          // Classic 1990s Indian Nagin (Snake-Charmer) Dance: hands joined overhead like a cobra hood + hypnotic sway!
          const slither = Math.sin(t * 6.8);
          const hoodBob = Math.sin(t * 13.6);
          const dip = Math.abs(Math.cos(t * 6.8));
          hipY = 0.68 - 0.12 + dip * 0.09;
          torsoX = 0.08 + hoodBob * 0.05;
          torsoY = slither * 0.38;
          torsoZ = slither * 0.26;
          lHipX = -0.28 + slither * 0.16;
          rHipX = -0.28 - slither * 0.16;
          lKneeX = 0.48 + dip * 0.2;
          rKneeX = 0.48 + dip * 0.2;
          // Both arms raised high & inward forming a swaying snake hood above the head
          lArmX = -2.42 + hoodBob * 0.16;
          rArmX = -2.42 + hoodBob * 0.16;
          lArmZ = -0.34 + slither * 0.28;
          rArmZ = 0.34 + slither * 0.28;
          lElbowX = -0.62 - hoodBob * 0.14;
          rElbowX = -0.62 - hoodBob * 0.14;
          headX = -0.14 + hoodBob * 0.08;
          headY = -slither * 0.24;
          headZ = -slither * 0.22;
        } else if (state === 'emote_banana_slip') {
          // Comedic Banana-Peel / Puddle Slip: flailing windmill arms, high leg kick & comical wobble recovery!
          const cycle = (t * 0.85) % 1;
          const slipWave = cycle < 0.62 ? Math.sin((cycle / 0.62) * Math.PI) : 0;
          const recoverWave = cycle >= 0.56 ? Math.sin(((cycle - 0.56) / 0.44) * Math.PI) : 0;
          const flail = Math.sin(t * 24);
          hipY = 0.68 - slipWave * 0.16 - recoverWave * 0.05 + Math.abs(flail) * 0.025 * slipWave;
          torsoX = -0.44 * slipWave + 0.18 * recoverWave;
          torsoY = flail * 0.18 * slipWave;
          torsoZ = flail * 0.24 * slipWave;
          // One leg shoots forward comically in the air!
          lHipX = -1.05 * slipWave - 0.14 * recoverWave;
          rHipX = 0.28 * slipWave - 0.14 * recoverWave;
          lKneeX = 0.12 + 0.24 * recoverWave;
          rKneeX = 0.62 * slipWave + 0.26 * recoverWave;
          // Arms windmill wildly to keep balance
          lArmX = (-1.8 + flail * 0.85) * slipWave - 0.55 * recoverWave;
          rArmX = (-1.8 - flail * 0.85) * slipWave - 0.55 * recoverWave;
          lArmZ = 0.68 * slipWave + 0.18 * recoverWave;
          rArmZ = -0.68 * slipWave - 0.18 * recoverWave;
          lElbowX = -0.3 - 0.6 * recoverWave;
          rElbowX = -0.3 - 0.6 * recoverWave;
          headX = 0.22 * slipWave - 0.08 * recoverWave;
          headY = Math.sin(t * 11) * 0.24 * recoverWave;
          headZ = -flail * 0.22 * slipWave;
        } else if (state === 'emote_selfie') {
          // Cheeky Landmark Selfie Pose: extended camera arm, peace-sign cheek arm, tilted grin & shutter pop!
          const snap = Math.sin(t * 3.6);
          const pop = Math.max(0, Math.sin(t * 7.2));
          hipY = 0.68 - 0.03 + pop * 0.035;
          torsoX = -0.05;
          torsoY = -0.26 + snap * 0.08;
          torsoZ = 0.1;
          lHipX = 0.06;
          rHipX = -0.14;
          lKneeX = 0.12;
          rKneeX = 0.26;
          // Right arm held high & forward taking the selfie; left hand near cheek throwing a pose
          rArmX = -1.78 + snap * 0.06;
          rArmZ = -0.24;
          rElbowX = -0.36;
          lArmX = -1.68 + pop * 0.12;
          lArmZ = 0.34;
          lElbowX = -1.48;
          headX = -0.08;
          headY = 0.24 - snap * 0.08;
          headZ = 0.24 + snap * 0.06;
        } else if (state === 'emote_robot') {
          // Retro 90s Mechanical Robot: crisp quantized step poses & tick-tock head snaps!
          const stepIdx = Math.floor(t * 3.2) % 4;
          const microBuzz = Math.sin(t * 32) * 0.012;
          hipY = 0.68 - (stepIdx % 2 === 1 ? 0.04 : 0) + microBuzz;
          torsoX = stepIdx === 2 ? 0.08 : 0.0;
          torsoY = stepIdx === 0 ? 0.24 : stepIdx === 2 ? -0.24 : 0;
          torsoZ = stepIdx === 1 ? 0.1 : stepIdx === 3 ? -0.1 : 0;
          lHipX = stepIdx === 1 ? -0.2 : 0;
          rHipX = stepIdx === 3 ? -0.2 : 0;
          lKneeX = stepIdx === 1 ? 0.35 : 0.06;
          rKneeX = stepIdx === 3 ? 0.35 : 0.06;
          // Alternating crisp 90-degree robotic arm lifts
          lArmX = stepIdx === 0 || stepIdx === 1 ? -1.55 : -0.35;
          rArmX = stepIdx === 2 || stepIdx === 3 ? -1.55 : -0.35;
          lArmZ = stepIdx === 1 ? 0.45 : 0.14;
          rArmZ = stepIdx === 3 ? -0.45 : -0.14;
          lElbowX = -1.52;
          rElbowX = -1.52;
          headX = stepIdx === 2 ? -0.14 : 0.04;
          headY = stepIdx === 0 ? -0.32 : stepIdx === 2 ? 0.32 : 0;
          headZ = stepIdx === 1 ? 0.2 : stepIdx === 3 ? -0.2 : 0;
        } else if (state === 'emote_tease') {
          // Cheeky Playground "Catch Me!" Tease: hands wiggling beside ears + cheeky hip shimmy!
          const wig = Math.sin(t * 14);
          const shimmy = Math.sin(t * 7);
          hipY = 0.68 - 0.05 + Math.abs(shimmy) * 0.05;
          torsoX = 0.14;
          torsoY = shimmy * 0.24;
          torsoZ = -shimmy * 0.16;
          lHipX = -0.16 + shimmy * 0.12;
          rHipX = -0.16 - shimmy * 0.12;
          lKneeX = 0.28;
          rKneeX = 0.28;
          // Both hands up beside ears wiggling playfully
          lArmX = -2.18 + wig * 0.1;
          rArmX = -2.18 - wig * 0.1;
          lArmZ = 0.62 + wig * 0.24;
          rArmZ = -0.62 + wig * 0.24;
          lElbowX = -1.68;
          rElbowX = -1.68;
          headX = 0.06 + Math.abs(wig) * 0.06;
          headY = -shimmy * 0.26;
          headZ = shimmy * 0.24;
        } else {
          // emote_cry: dramatic comical sobbing with hands rubbing eyes
          const sob = Math.sin(t * 11);
          hipY = 0.68 - 0.08 + Math.abs(sob) * 0.025;
          torsoX = 0.26 + sob * 0.04;
          torsoZ = Math.sin(t * 4.5) * 0.08;
          lHipX = -0.18;
          rHipX = -0.18;
          lKneeX = 0.32;
          rKneeX = 0.32;
          lArmX = -1.85 + sob * 0.1;
          rArmX = -1.85 - sob * 0.1;
          lArmZ = -0.12;
          rArmZ = 0.12;
          lElbowX = -1.75;
          rElbowX = -1.75;
          headX = 0.32;
          headY = Math.sin(t * 5) * 0.2;
          headZ = Math.cos(t * 5) * 0.14;
        }

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, torsoY, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, torsoZ, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, k, dt);
        return;
      }

      if (state === 'ride_bicycle' || state === 'ride_scooter') {
        const isBike = state === 'ride_bicycle';
        const k = 15;
        const speedNorm = THREE.MathUtils.clamp(moveSpeed / (isBike ? 8.6 : 10.4), 0, 1.2);
        const turnLean = THREE.MathUtils.clamp(smoothTurnRate * 0.055, -0.22, 0.22);
        const turnHead = THREE.MathUtils.clamp(smoothTurnRate * 0.085, -0.32, 0.32);

        if (isBike && moveSpeed > 0.2) {
          rig.walkPhase += dt * (moveSpeed / 0.3) * 0.68;
        }
        const pedalSin = Math.sin(rig.walkPhase);
        const pedalCos = Math.cos(rig.walkPhase);

        const rideBounce =
          isBike
            ? Math.sin(rig.walkPhase * 2) * 0.012 * speedNorm
            : Math.sin(rig.idlePhase * 18) * 0.004 * (0.4 + speedNorm);

        // Seated on saddle/scooter seat with hands firmly gripping handlebars
        const hipY = (isBike ? 0.74 : 0.66) + rideBounce;
        const torsoX = isBike ? 0.34 + speedNorm * 0.08 : 0.12 + speedNorm * 0.05;
        const torsoY = turnLean * 0.35;
        const torsoZ = -turnLean * 0.65;

        // Legs: alternating pedal strokes on bicycle; relaxed feet on floorboard on scooter
        const lHipX = isBike ? -0.92 + pedalSin * 0.38 : -1.16;
        const rHipX = isBike ? -0.92 - pedalSin * 0.38 : -1.16;
        const lKneeX = isBike ? 1.15 - pedalCos * 0.42 : 1.24;
        const rKneeX = isBike ? 1.15 + pedalCos * 0.42 : 1.24;

        // Arms extended forward reaching left & right handlebar grips
        const steerArmShift = THREE.MathUtils.clamp(smoothTurnRate * 0.04, -0.14, 0.14);
        const lArmX = (isBike ? -1.18 : -1.04) + steerArmShift;
        const rArmX = (isBike ? -1.18 : -1.04) - steerArmShift;
        const lArmZ = isBike ? 0.12 : 0.14;
        const rArmZ = isBike ? -0.12 : -0.14;
        const lElbowX = isBike ? -0.32 : -0.44;
        const rElbowX = isBike ? -0.32 : -0.44;

        const headX = isBike ? -0.24 : -0.08;
        const headY = turnHead;
        const headZ = -turnLean * 0.35;

        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, hipY, k, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(
          bodyRoot.position.z,
          isBike ? -0.11 : -0.16,
          k,
          dt,
        );
        torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, torsoX, k, dt);
        torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, torsoY, k, dt);
        torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, torsoZ, k, dt);
        leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
        rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
        leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
        rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);
        leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
        rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
        leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
        rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
        leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
        rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, k, dt);
        head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, k, dt);
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, k, dt);
        return;
      }

      // Reset any riding Z-offset smoothly when off a vehicle
      if (Math.abs(bodyRoot.position.z) > 0.001) {
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 14, dt);
      }

      // Compute movement gait parameters (Idle / Walk / Run / Sneak / Hide-in-Cover)
      const isMoving =
        moveSpeed > 0.15 &&
        (state === 'walk' || state === 'run' || state === 'sneak');
      const isRunning = state === 'run' && moveSpeed > 3.6;

      if (isMoving) {
        const cadence = isRunning
          ? 7.8 + moveSpeed * 1.2
          : state === 'sneak'
            ? 4.4 + moveSpeed * 1.3
            : 5.2 + moveSpeed * 1.35;
        rig.walkPhase += dt * cadence;
      }

      const sinW = Math.sin(rig.walkPhase);
      const cosW = Math.cos(rig.walkPhase);

      let targetHipY = 0.68;
      let targetTorsoX = 0;
      let targetTorsoY = 0;
      let targetTorsoZ = 0;
      let lHipX = 0;
      let rHipX = 0;
      let lKneeX = 0;
      let rKneeX = 0;
      let lArmX = 0;
      let rArmX = 0;
      let lArmZ = 0.09;
      let rArmZ = -0.09;
      let lElbowX = -0.15;
      let rElbowX = -0.15;
      let headX = 0;
      let headY = lookAroundPhase ? Math.sin(lookAroundPhase) * 0.58 : 0;
      let headZ = 0;

      const turnBank = THREE.MathUtils.clamp(smoothTurnRate * 0.045, -0.18, 0.18);
      const turnHeadLead = THREE.MathUtils.clamp(smoothTurnRate * 0.08, -0.26, 0.26);

      if (!isMoving) {
        // Natural Breathing Idle, Relaxed Weight-Shift & In-Place Turn Step
        // Hip height calibrated to exact leg kinematics so shoes/chappals sit flush on y = 0 in idle & crouch!
        const breathe = Math.sin(rig.idlePhase * 2.25) * 0.01;
        const sway = Math.sin(rig.idlePhase * 1.05) * 0.032;
        const weightShift = Math.sin(rig.idlePhase * 0.85) * 0.022;
        const idleTurnStep = Math.min(1, Math.abs(smoothTurnRate) * 0.22);
        const pivotStep = Math.sin(rig.idlePhase * 7.5) * 0.16 * idleTurnStep;

        targetHipY = 0.683 - c * 0.066 - cov * 0.032 + breathe;
        targetTorsoX = c * 0.5 + cov * 0.18 + Math.sin(rig.idlePhase * 2.25) * 0.014;
        targetTorsoY = sway + turnHeadLead * 0.35;
        targetTorsoZ = weightShift * (1 - c) - turnBank * 0.35;

        lHipX = -c * 0.64 - cov * 0.12 + pivotStep;
        rHipX = -c * 0.64 - cov * 0.12 - pivotStep;
        lKneeX = c * 0.98 + cov * 0.18 + Math.max(0, pivotStep) * 0.75 + 0.04;
        rKneeX = c * 0.98 + cov * 0.18 + Math.max(0, -pivotStep) * 0.75 + 0.04;

        // Relaxed natural arms with gentle breathing swing (or hugged close when hiding behind cover)
        const peekCycle = Math.sin(rig.idlePhase * 1.7);
        const armBreath = Math.sin(rig.idlePhase * 2.25) * 0.025;
        lArmX = -c * 0.62 - cov * 0.35 + armBreath;
        rArmX = -c * 0.62 - cov * 0.35 - armBreath * 0.6;
        lArmZ = 0.1 + c * 0.14 - cov * 0.16;
        rArmZ = -0.1 - c * 0.14 + cov * 0.16;
        lElbowX = -0.22 - c * 0.52 - cov * 0.48;
        rElbowX = -0.22 - c * 0.52 - cov * 0.48;

        headX = -c * 0.34 - cov * 0.14 + Math.sin(rig.idlePhase * 1.4) * 0.022;
        if (!lookAroundPhase) {
          if (cov > 0.25) {
            headY = peekCycle * 0.65 * cov;
            headZ = cov * peekCycle * 0.12;
          } else if (isConversing || Math.abs(headLookYaw) > 0.01) {
            // Attentive conversational head tracking, natural nodding & gentle listening tilt
            const nodAmp = isSpeaking ? 0.06 : 0.032;
            const nodFreq = isSpeaking ? 5.6 : 2.4;
            headX +=
              THREE.MathUtils.clamp(headLookPitch, -0.35, 0.35) +
              Math.sin(rig.idlePhase * nodFreq) * nodAmp;
            headY = THREE.MathUtils.clamp(headLookYaw, -0.68, 0.68);
            headZ = Math.sin(rig.idlePhase * 1.45) * 0.065;
            targetTorsoY += THREE.MathUtils.clamp(headLookYaw * 0.18, -0.14, 0.14);
          } else {
            headY = Math.sin(rig.idlePhase * 0.75) * 0.16 + turnHeadLead * 0.85;
            headZ = Math.sin(rig.idlePhase * 0.6) * 0.035;
          }
        }
      } else if (state === 'sneak') {
        // Cautious crouched tiptoe sneaking with grounded foot height & smooth turn lean
        const step = sinW * 0.34;
        const bob = Math.abs(cosW) * 0.02;

        targetHipY = 0.618 + bob;
        targetTorsoX = 0.5;
        targetTorsoY = -sinW * 0.14;
        targetTorsoZ = sinW * 0.05 - turnBank * 0.5;

        lHipX = -0.58 + step;
        rHipX = -0.58 - step;
        lKneeX = 0.92 + Math.max(0, -cosW) * 0.34;
        rKneeX = 0.92 + Math.max(0, cosW) * 0.34;

        // Arms held out slightly for quiet balance while sneaking
        lArmX = -0.45 - step * 0.55;
        rArmX = -0.45 + step * 0.55;
        lArmZ = 0.32;
        rArmZ = -0.32;
        lElbowX = -0.82;
        rElbowX = -0.82;
        headX = -0.4;
        if (!lookAroundPhase) headY = turnHeadLead * 0.8;
      } else if (isRunning) {
        // Energetic athletic running biomechanics: forward drive, high knee lift, banking into turns!
        const stride = sinW * 0.9;
        const bounce = Math.abs(cosW) * 0.075;

        targetHipY = 0.683 + bounce - 0.034;
        targetTorsoX = 0.25;
        targetTorsoY = -sinW * 0.21;
        targetTorsoZ = sinW * 0.04 - turnBank * 1.15;

        lHipX = stride - 0.14;
        rHipX = -stride - 0.14;
        lKneeX = Math.max(0.08, -cosW * 1.02 + 0.34);
        rKneeX = Math.max(0.08, cosW * 1.02 + 0.34);

        lArmX = -stride * 1.08;
        rArmX = stride * 1.08;
        lArmZ = 0.17;
        rArmZ = -0.17;
        lElbowX = -1.22 + Math.max(0, -sinW) * 0.32;
        rElbowX = -1.22 + Math.max(0, sinW) * 0.32;
        headX = -0.16;
        if (!lookAroundPhase) headY = turnHeadLead;
      } else {
        // Natural fluid human walking gait with heel-strike rhythm & turn banking
        const amp = Math.min(0.58, moveSpeed * 0.155);
        const stride = sinW * amp;
        const bounce = Math.abs(cosW) * 0.036;

        targetHipY = 0.683 + bounce - 0.008;
        targetTorsoX = 0.075;
        targetTorsoY = -sinW * 0.115;
        targetTorsoZ = sinW * 0.028 - turnBank * 0.72;

        lHipX = stride - 0.03;
        rHipX = -stride - 0.03;
        lKneeX = Math.max(0.05, -cosW * 0.58 + 0.15);
        rKneeX = Math.max(0.05, cosW * 0.58 + 0.15);

        lArmX = -stride * 0.86;
        rArmX = stride * 0.86;
        lArmZ = 0.11;
        rArmZ = -0.11;
        lElbowX = -0.34 + Math.max(0, -sinW) * 0.22;
        rElbowX = -0.34 + Math.max(0, sinW) * 0.22;
        headX = -0.04;
        if (!lookAroundPhase && (isConversing || Math.abs(headLookYaw) > 0.01)) {
          headY = THREE.MathUtils.clamp(headLookYaw * 0.65, -0.45, 0.45);
          headX += THREE.MathUtils.clamp(headLookPitch * 0.5, -0.2, 0.2);
        } else if (!lookAroundPhase) {
          headY = turnHeadLead * 0.9;
        }
      }

      // Additive physical body dynamics: landing shock absorption, braking momentum balance, and wall/player bump recoil
      const land = smoothLandingSquash;
      if (land > 0.004) {
        // Knees flex smoothly while hips dip in exact proportion so feet stay planted on ground
        const maxDip = Math.max(0, 0.105 * (1 - c * 0.7));
        targetHipY -= land * maxDip;
        targetTorsoX += land * 0.2;
        lHipX -= land * 0.36 * (1 - c * 0.65);
        rHipX -= land * 0.36 * (1 - c * 0.65);
        lKneeX += land * 0.68 * (1 - c * 0.65);
        rKneeX += land * 0.68 * (1 - c * 0.65);
        // Arms flare slightly outward for natural landing balance
        lArmZ += land * 0.24;
        rArmZ -= land * 0.24;
        lArmX += land * 0.18;
        rArmX += land * 0.18;
        headX += land * 0.09;
      }

      const brake = smoothStopMomentum;
      if (brake > 0.004) {
        // Subtle deceleration lean + counterbalance step & arm check when halting from a run
        targetHipY -= brake * 0.025 * (1 - c * 0.7);
        targetTorsoX += brake * 0.16;
        lHipX -= brake * 0.14;
        rHipX += brake * 0.12;
        lKneeX += brake * 0.22;
        rKneeX += brake * 0.14;
        lArmX += brake * 0.26;
        rArmX -= brake * 0.18;
        lArmZ += brake * 0.12;
        rArmZ -= brake * 0.12;
        headX -= brake * 0.07;
      }

      const bumpMag = Math.hypot(smoothBumpX, smoothBumpZ);
      if (bumpMag > 0.004) {
        // Subtle body recoil opposite the collision push normal (wall/furniture/animal/player bump)
        const clampedMag = Math.min(1, bumpMag);
        targetTorsoX += smoothBumpZ * 0.17;
        targetTorsoZ -= smoothBumpX * 0.22;
        targetTorsoY += smoothBumpX * 0.24;
        targetHipY -= clampedMag * 0.022 * (1 - c * 0.6);
        // Bracing arms lift gently when bumping head-on or laterally
        const frontBrace = Math.max(0, -smoothBumpZ);
        lArmX -= frontBrace * 0.42 + Math.max(0, smoothBumpX) * 0.18;
        rArmX -= frontBrace * 0.42 + Math.max(0, -smoothBumpX) * 0.18;
        lArmZ += clampedMag * 0.16;
        rArmZ -= clampedMag * 0.16;
        lElbowX -= frontBrace * 0.45;
        rElbowX -= frontBrace * 0.45;
        headX -= smoothBumpZ * 0.09;
        headZ += smoothBumpX * 0.11;
      }

      // Smooth exponential joint damping for realistic weight and fluid state transitions
      const k = 14;
      bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, targetHipY, k, dt);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, targetTorsoX, k, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, targetTorsoY, k, dt);
      torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, targetTorsoZ, k, dt);

      leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
      rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
      leftLegParts.hip.rotation.z = THREE.MathUtils.damp(leftLegParts.hip.rotation.z, 0, k, dt);
      rightLegParts.hip.rotation.z = THREE.MathUtils.damp(rightLegParts.hip.rotation.z, 0, k, dt);
      leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
      rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);

      leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
      rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
      leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, lArmZ, k, dt);
      rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.z, rArmZ, k, dt);
      leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(leftArmParts.elbow.rotation.x, lElbowX, k, dt);
      rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(rightArmParts.elbow.rotation.x, rElbowX, k, dt);

      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headX, k, dt);
      head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headY, 10, dt);
      head.rotation.z = THREE.MathUtils.damp(head.rotation.z, headZ, 10, dt);
    },
  };

  return rig;
}

export function createCharacterFromCustomization(
  customization: CharacterCustomization,
  isSeeker: boolean,
  contactShadowTexture: THREE.Texture,
): CharacterRig {
  const preset = getPresetById(customization.presetId);
  return createCustomizedCharacter(
    {
      preset,
      outfitStyle: customization.outfitStyle,
      outfitColor: customization.outfitColor,
      accessory: customization.accessory,
      isSeeker,
      includeTagRing: !isSeeker,
    },
    contactShadowTexture,
  );
}

export function disposeCharacterRig(rig: CharacterRig): void {
  rig.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!obj.geometry.userData?.shared) {
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
