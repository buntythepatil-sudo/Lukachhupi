import * as THREE from 'three';
import { CharacterAnimState, CharacterPreset, FacialExpression } from './types';

export interface CharacterFaceProfile {
  eyeColorHex: string;
  eyeIrisDetailHex: string;
  lipColorHex: string;
  cheekTintHex: string;
  jawTaper: number; // 0.10 (broader) to 0.18 (slender oval)
  chinLength: number; // subtle chin prominence
  cheekFullness: number;
  eyeSpacing: number; // half-IPD around ~0.064
  eyeScaleX: number;
  eyeScaleY: number;
  browThickness: number;
  browArch: number;
  noseBridgeWidth: number;
  noseTipScale: number;
  noseLength: number;
  lipFullness: number;
  mouthWidth: number;
  foreheadMark: 'none' | 'crimson_bindi' | 'maroon_bindi' | 'chandan_tilak';
  cheekMark: 'none' | 'right_mole' | 'chin_mole' | 'freckles';
  kajalLiner: boolean;
  browNick: boolean;
  earStuds: boolean;
  defaultExpression: FacialExpression;
}

const DEFAULT_FACE_PROFILE: CharacterFaceProfile = {
  eyeColorHex: '#2c190f',
  eyeIrisDetailHex: '#5e3920',
  lipColorHex: '#8d4b3e',
  cheekTintHex: '#d4745c',
  jawTaper: 0.14,
  chinLength: 0.008,
  cheekFullness: 0.004,
  eyeSpacing: 0.064,
  eyeScaleX: 1.04,
  eyeScaleY: 0.96,
  browThickness: 0.0048,
  browArch: 0.008,
  noseBridgeWidth: 1.0,
  noseTipScale: 1.0,
  noseLength: 1.0,
  lipFullness: 1.0,
  mouthWidth: 1.0,
  foreheadMark: 'none',
  cheekMark: 'none',
  kajalLiner: false,
  browNick: false,
  earStuds: false,
  defaultExpression: 'happy',
};

export const CHARACTER_FACE_PROFILES: Record<string, CharacterFaceProfile> = {
  raju: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#2d1a0f',
    eyeIrisDetailHex: '#6b4226',
    lipColorHex: '#9d6452',
    cheekTintHex: '#d4826b',
    jawTaper: 0.145,
    chinLength: 0.007,
    cheekFullness: 0.0052,
    eyeSpacing: 0.064,
    eyeScaleX: 1.06,
    eyeScaleY: 1.0,
    browThickness: 0.0046,
    browArch: 0.009,
    noseBridgeWidth: 0.96,
    noseTipScale: 0.96,
    noseLength: 0.94,
    lipFullness: 0.88,
    mouthWidth: 1.04,
    cheekMark: 'freckles',
    defaultExpression: 'happy',
  },
  meena: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#1f120b',
    eyeIrisDetailHex: '#4f2f1c',
    lipColorHex: '#a3584f',
    cheekTintHex: '#d47c6a',
    jawTaper: 0.165,
    chinLength: 0.007,
    cheekFullness: 0.0046,
    eyeSpacing: 0.062,
    eyeScaleX: 1.08,
    eyeScaleY: 1.02,
    browThickness: 0.0042,
    browArch: 0.011,
    noseBridgeWidth: 0.88,
    noseTipScale: 0.88,
    noseLength: 0.92,
    lipFullness: 0.95,
    mouthWidth: 0.96,
    foreheadMark: 'crimson_bindi',
    kajalLiner: true,
    earStuds: true,
    defaultExpression: 'happy',
  },
  chintu: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#28170d',
    eyeIrisDetailHex: '#633c20',
    lipColorHex: '#8d5746',
    cheekTintHex: '#c67862',
    jawTaper: 0.135,
    chinLength: 0.006,
    cheekFullness: 0.0062,
    eyeSpacing: 0.065,
    eyeScaleX: 1.08,
    eyeScaleY: 1.04,
    browThickness: 0.0048,
    browArch: 0.01,
    noseBridgeWidth: 1.02,
    noseTipScale: 1.08,
    noseLength: 0.88,
    lipFullness: 0.9,
    mouthWidth: 1.05,
    cheekMark: 'right_mole',
    defaultExpression: 'excited',
  },
  guddi: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#352012',
    eyeIrisDetailHex: '#744c2b',
    lipColorHex: '#a25c53',
    cheekTintHex: '#d48270',
    jawTaper: 0.168,
    chinLength: 0.009,
    cheekFullness: 0.0036,
    eyeSpacing: 0.063,
    eyeScaleX: 1.05,
    eyeScaleY: 0.95,
    browThickness: 0.004,
    browArch: 0.0105,
    noseBridgeWidth: 0.86,
    noseTipScale: 0.86,
    noseLength: 1.05,
    lipFullness: 0.94,
    mouthWidth: 0.95,
    foreheadMark: 'maroon_bindi',
    kajalLiner: true,
    earStuds: true,
    defaultExpression: 'neutral',
  },
  bhola: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#26160d',
    eyeIrisDetailHex: '#59361d',
    lipColorHex: '#8c5546',
    cheekTintHex: '#c67860',
    jawTaper: 0.105,
    chinLength: 0.011,
    cheekFullness: 0.0032,
    eyeSpacing: 0.065,
    eyeScaleX: 1.02,
    eyeScaleY: 0.9,
    browThickness: 0.0058,
    browArch: 0.007,
    noseBridgeWidth: 1.1,
    noseTipScale: 1.06,
    noseLength: 1.08,
    lipFullness: 0.9,
    mouthWidth: 1.02,
    foreheadMark: 'chandan_tilak',
    defaultExpression: 'determined',
  },
  munna: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#1d120b',
    eyeIrisDetailHex: '#4b2d1a',
    lipColorHex: '#824f40',
    cheekTintHex: '#ba6e59',
    jawTaper: 0.128,
    chinLength: 0.0085,
    cheekFullness: 0.0042,
    eyeSpacing: 0.064,
    eyeScaleX: 1.04,
    eyeScaleY: 0.92,
    browThickness: 0.0052,
    browArch: 0.0085,
    noseBridgeWidth: 1.08,
    noseTipScale: 1.1,
    noseLength: 0.98,
    lipFullness: 0.92,
    mouthWidth: 1.02,
    browNick: true,
    defaultExpression: 'happy',
  },
  kavita: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#432714',
    eyeIrisDetailHex: '#82552b',
    lipColorHex: '#ab6056',
    cheekTintHex: '#db8a76',
    jawTaper: 0.172,
    chinLength: 0.009,
    cheekFullness: 0.004,
    eyeSpacing: 0.062,
    eyeScaleX: 1.08,
    eyeScaleY: 0.98,
    browThickness: 0.004,
    browArch: 0.0115,
    noseBridgeWidth: 0.85,
    noseTipScale: 0.84,
    noseLength: 1.03,
    lipFullness: 0.96,
    mouthWidth: 0.96,
    foreheadMark: 'crimson_bindi',
    kajalLiner: true,
    earStuds: true,
    defaultExpression: 'happy',
  },
  bunty: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#2f1c10',
    eyeIrisDetailHex: '#694022',
    lipColorHex: '#945b4b',
    cheekTintHex: '#cf7d65',
    jawTaper: 0.118,
    chinLength: 0.01,
    cheekFullness: 0.0038,
    eyeSpacing: 0.065,
    eyeScaleX: 1.04,
    eyeScaleY: 0.94,
    browThickness: 0.0052,
    browArch: 0.009,
    noseBridgeWidth: 1.02,
    noseTipScale: 0.98,
    noseLength: 1.05,
    lipFullness: 0.86,
    mouthWidth: 1.03,
    defaultExpression: 'happy',
  },
  pinki: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#23140c',
    eyeIrisDetailHex: '#5a361f',
    lipColorHex: '#a35b52',
    cheekTintHex: '#d6806c',
    jawTaper: 0.158,
    chinLength: 0.006,
    cheekFullness: 0.0058,
    eyeSpacing: 0.062,
    eyeScaleX: 1.1,
    eyeScaleY: 1.05,
    browThickness: 0.004,
    browArch: 0.0105,
    noseBridgeWidth: 0.88,
    noseTipScale: 0.9,
    noseLength: 0.88,
    lipFullness: 0.92,
    mouthWidth: 0.98,
    kajalLiner: true,
    earStuds: true,
    defaultExpression: 'happy',
  },
  sonu: {
    ...DEFAULT_FACE_PROFILE,
    eyeColorHex: '#311d11',
    eyeIrisDetailHex: '#6a4224',
    lipColorHex: '#8d5648',
    cheekTintHex: '#c87862',
    jawTaper: 0.145,
    chinLength: 0.0095,
    cheekFullness: 0.0038,
    eyeSpacing: 0.063,
    eyeScaleX: 1.04,
    eyeScaleY: 0.94,
    browThickness: 0.0048,
    browArch: 0.0085,
    noseBridgeWidth: 0.96,
    noseTipScale: 0.94,
    noseLength: 1.04,
    lipFullness: 0.88,
    mouthWidth: 0.98,
    cheekMark: 'chin_mole',
    defaultExpression: 'neutral',
  },
};

export function getFaceProfile(presetId: string): CharacterFaceProfile {
  return CHARACTER_FACE_PROFILES[presetId] ?? DEFAULT_FACE_PROFILE;
}

let cachedMaxAnisotropy = 4;
const faceTextureCache = new Map<string, THREE.CanvasTexture>();
const eyeTextureCache = new Map<string, THREE.CanvasTexture>();
const headGeometryCache = new Map<string, THREE.BufferGeometry>();

interface SharedFaceGeometries {
  eyeball: THREE.SphereGeometry;
  cornea: THREE.SphereGeometry;
  upperLid: THREE.SphereGeometry;
  lowerLid: THREE.SphereGeometry;
  cheekPad: THREE.SphereGeometry;
  mouthCavity: THREE.SphereGeometry;
  neck: THREE.CylinderGeometry;
}
let sharedFaceGeos: SharedFaceGeometries | null = null;

function markSharedGeo<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData.shared = true;
  return geo;
}

function getSharedFaceGeometries(): SharedFaceGeometries {
  if (sharedFaceGeos) return sharedFaceGeos;
  const eyeRadius = 0.0278;
  sharedFaceGeos = {
    eyeball: markSharedGeo(
      new THREE.SphereGeometry(
        eyeRadius,
        24,
        20,
        -Math.PI / 2,
        Math.PI * 2,
        0,
        Math.PI,
      ),
    ),
    cornea: markSharedGeo(new THREE.SphereGeometry(eyeRadius + 0.0009, 16, 12)),
    upperLid: markSharedGeo(
      new THREE.SphereGeometry(
        eyeRadius + 0.0022,
        18,
        10,
        -Math.PI * 0.08,
        Math.PI * 1.16,
        0,
        Math.PI * 0.52,
      ),
    ),
    lowerLid: markSharedGeo(
      new THREE.SphereGeometry(
        eyeRadius + 0.002,
        18,
        10,
        -Math.PI * 0.06,
        Math.PI * 1.12,
        Math.PI * 0.5,
        Math.PI * 0.5,
      ),
    ),
    cheekPad: markSharedGeo(new THREE.SphereGeometry(0.036, 12, 10)),
    mouthCavity: markSharedGeo(new THREE.SphereGeometry(0.022, 12, 8)),
    neck: markSharedGeo(new THREE.CylinderGeometry(0.068, 0.078, 0.085, 14)),
  };
  return sharedFaceGeos;
}

export function setFaceTextureAnisotropy(maxAnisotropy: number): void {
  cachedMaxAnisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  faceTextureCache.forEach((tex) => {
    tex.anisotropy = cachedMaxAnisotropy;
    tex.needsUpdate = true;
  });
  eyeTextureCache.forEach((tex) => {
    tex.anisotropy = cachedMaxAnisotropy;
    tex.needsUpdate = true;
  });
}

function seededRand(seed: number): () => number {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

const _tmpSrgb = { r: 0, g: 0, b: 0 };
function colorToSrgbCss(col: THREE.Color, alpha = 1): string {
  col.getRGB(_tmpSrgb, THREE.SRGBColorSpace);
  const r = Math.round(THREE.MathUtils.clamp(_tmpSrgb.r, 0, 1) * 255);
  const g = Math.round(THREE.MathUtils.clamp(_tmpSrgb.g, 0, 1) * 255);
  const b = Math.round(THREE.MathUtils.clamp(_tmpSrgb.b, 0, 1) * 255);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Generates a crisp 2:1 equirectangular (1024x512) natural Indian skin texture
 * matched to SphereGeometry(phiStart = -Math.PI/2) so u=0.5 faces directly +Z.
 */
function getOrCreateFaceSkinTexture(
  preset: CharacterPreset,
  profile: CharacterFaceProfile,
): THREE.CanvasTexture {
  const cacheKey = `${preset.id}_${preset.skinHex}_v4`;
  const existing = faceTextureCache.get(cacheKey);
  if (existing) return existing;

  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(preset.skinColor);
  const highlightColor = baseColor.clone().lerp(new THREE.Color(0xfff2e4), 0.19);
  const warmSubsurface = baseColor.clone().lerp(new THREE.Color(0xd96b52), 0.24);
  const shadowColor = baseColor.clone().lerp(new THREE.Color(0x633923), 0.28);
  const cheekColor = baseColor.clone().lerp(new THREE.Color(profile.cheekTintHex), 0.48);

  // 1. Exact sRGB-matched skin base (matches arms, legs, neck & ears seamlessly)
  ctx.fillStyle = colorToSrgbCss(baseColor);
  ctx.fillRect(0, 0, W, H);

  // 2. Natural forehead, brow-ridge, nose bridge & cheekbone tonal warmth
  const foreheadGrad = ctx.createRadialGradient(512, 182, 10, 512, 195, 118);
  foreheadGrad.addColorStop(0, colorToSrgbCss(highlightColor, 0.34));
  foreheadGrad.addColorStop(1, colorToSrgbCss(baseColor, 0));
  ctx.fillStyle = foreheadGrad;
  ctx.fillRect(352, 76, 320, 248);

  // Nose bridge & tip subtle specular skin warmth
  const noseGrad = ctx.createRadialGradient(512, 266, 3, 512, 268, 30);
  noseGrad.addColorStop(0, colorToSrgbCss(highlightColor, 0.32));
  noseGrad.addColorStop(0.55, colorToSrgbCss(warmSubsurface, 0.14));
  noseGrad.addColorStop(1, colorToSrgbCss(baseColor, 0));
  ctx.fillStyle = noseGrad;
  ctx.fillRect(478, 232, 68, 72);

  // Chin highlight
  const chinGrad = ctx.createRadialGradient(512, 344, 4, 512, 344, 52);
  chinGrad.addColorStop(0, colorToSrgbCss(highlightColor, 0.26));
  chinGrad.addColorStop(1, colorToSrgbCss(baseColor, 0));
  ctx.fillStyle = chinGrad;
  ctx.fillRect(430, 290, 164, 110);

  // 3. Soft natural cheek warmth + delicate cheekbone highlight
  for (const side of [-1, 1]) {
    const cx = 512 + side * 78;
    const cy = 278;
    const cGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58);
    cGrad.addColorStop(0, colorToSrgbCss(cheekColor, 0.2));
    cGrad.addColorStop(0.6, colorToSrgbCss(warmSubsurface, 0.08));
    cGrad.addColorStop(1, colorToSrgbCss(cheekColor, 0));
    ctx.fillStyle = cGrad;
    ctx.fillRect(cx - 64, cy - 64, 128, 128);

    // Upper zygomatic highlight catch
    const zGrad = ctx.createRadialGradient(cx + side * 4, cy - 16, 2, cx + side * 4, cy - 16, 28);
    zGrad.addColorStop(0, colorToSrgbCss(highlightColor, 0.2));
    zGrad.addColorStop(1, colorToSrgbCss(highlightColor, 0));
    ctx.fillStyle = zGrad;
    ctx.fillRect(cx - 32, cy - 48, 64, 64);

    // Subtle temple & jawline contour shading for natural facial sculpture
    const jawGrad = ctx.createRadialGradient(512 + side * 124, 318, 8, 512 + side * 124, 318, 62);
    jawGrad.addColorStop(0, colorToSrgbCss(shadowColor, 0.16));
    jawGrad.addColorStop(1, colorToSrgbCss(shadowColor, 0));
    ctx.fillStyle = jawGrad;
    ctx.fillRect(512 + side * 124 - 66, 250, 132, 132);
  }

  // 4. Soft orbital eye socket ambient occlusion & natural lower eyelid crease
  for (const side of [-1, 1]) {
    const ex = 512 + side * 54;
    const ey = 247;
    const sockGrad = ctx.createRadialGradient(ex, ey, 6, ex, ey, 36);
    sockGrad.addColorStop(0, colorToSrgbCss(shadowColor, 0.22));
    sockGrad.addColorStop(0.7, colorToSrgbCss(shadowColor, 0.07));
    sockGrad.addColorStop(1, colorToSrgbCss(shadowColor, 0));
    ctx.fillStyle = sockGrad;
    ctx.fillRect(ex - 40, ey - 40, 80, 80);

    ctx.strokeStyle = colorToSrgbCss(shadowColor, 0.19);
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(ex, ey + 5, 19, 0.24 * Math.PI, 0.76 * Math.PI);
    ctx.stroke();

    // Subtle upper eyelid fold line
    ctx.strokeStyle = colorToSrgbCss(shadowColor, 0.17);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex, ey - 3, 20, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  }

  // 5. Subtle under-lip dimple, nasolabial softness & far-underside neck transition
  const underLipGrad = ctx.createRadialGradient(512, 327, 2, 512, 327, 25);
  underLipGrad.addColorStop(0, colorToSrgbCss(shadowColor, 0.2));
  underLipGrad.addColorStop(1, colorToSrgbCss(shadowColor, 0));
  ctx.fillStyle = underLipGrad;
  ctx.fillRect(480, 300, 64, 54);

  const neckShadow = ctx.createLinearGradient(0, 432, 0, H);
  neckShadow.addColorStop(0, colorToSrgbCss(shadowColor, 0));
  neckShadow.addColorStop(1, colorToSrgbCss(shadowColor, 0.24));
  ctx.fillStyle = neckShadow;
  ctx.fillRect(0, 432, W, H - 432);

  // Subtle philtrum vertical groove & Cupid's-bow edge warmth
  const philtrumGrad = ctx.createLinearGradient(512, 286, 512, 310);
  philtrumGrad.addColorStop(0, colorToSrgbCss(shadowColor, 0.14));
  philtrumGrad.addColorStop(1, colorToSrgbCss(shadowColor, 0));
  ctx.fillStyle = philtrumGrad;
  ctx.fillRect(507, 286, 10, 24);

  // Delicate nasolabial smile-line warmth & brow-bone light bridge for lifelike skin depth
  for (const side of [-1, 1]) {
    ctx.strokeStyle = colorToSrgbCss(shadowColor, 0.12);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(512 + side * 22, 278);
    ctx.quadraticCurveTo(512 + side * 34, 298, 512 + side * 30, 317);
    ctx.stroke();

    // Subtle brow-bone highlight arch just below the eyebrow
    const browBone = ctx.createRadialGradient(
      512 + side * 54,
      231,
      2,
      512 + side * 54,
      231,
      22,
    );
    browBone.addColorStop(0, colorToSrgbCss(highlightColor, 0.18));
    browBone.addColorStop(1, colorToSrgbCss(highlightColor, 0));
    ctx.fillStyle = browBone;
    ctx.fillRect(512 + side * 54 - 24, 208, 48, 44);
  }

  // 6. Soft organic hairline feathering around temples & forehead crown
  const hairCol = new THREE.Color(preset.hairColor);
  const hairlineGrad = ctx.createLinearGradient(0, 95, 0, 160);
  hairlineGrad.addColorStop(0, colorToSrgbCss(hairCol, 0.62));
  hairlineGrad.addColorStop(0.55, colorToSrgbCss(hairCol, 0.14));
  hairlineGrad.addColorStop(1, colorToSrgbCss(hairCol, 0));
  ctx.fillStyle = hairlineGrad;
  ctx.fillRect(220, 95, 584, 66);

  // 7. Character-specific cultural marks & beauty traits
  if (profile.foreheadMark === 'crimson_bindi') {
    ctx.fillStyle = '#b91c22';
    ctx.beginPath();
    ctx.arc(512, 210, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,215,205,0.35)';
    ctx.beginPath();
    ctx.arc(510.5, 208.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.foreheadMark === 'maroon_bindi') {
    ctx.fillStyle = '#7c1824';
    ctx.beginPath();
    ctx.ellipse(512, 211, 4.4, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.foreheadMark === 'chandan_tilak') {
    ctx.fillStyle = 'rgba(222, 162, 62, 0.82)';
    ctx.beginPath();
    ctx.roundRect(509, 198, 6, 22, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(182, 46, 36, 0.85)';
    ctx.beginPath();
    ctx.arc(512, 214, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (profile.cheekMark === 'right_mole') {
    ctx.fillStyle = 'rgba(42, 24, 16, 0.72)';
    ctx.beginPath();
    ctx.arc(448, 286, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.cheekMark === 'chin_mole') {
    ctx.fillStyle = 'rgba(42, 24, 16, 0.72)';
    ctx.beginPath();
    ctx.arc(542, 336, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.cheekMark === 'freckles') {
    const fPts = [
      [446, 272],
      [454, 276],
      [462, 273],
      [562, 273],
      [570, 276],
      [576, 271],
    ];
    ctx.fillStyle = 'rgba(112, 64, 38, 0.28)';
    for (const [fx, fy] of fPts) {
      ctx.beginPath();
      ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. Fine natural organic skin pore/grain micro-variation (prevents flat plastic look)
  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  const rng = seededRand(preset.skinColor ^ 0x51a9);
  for (let i = 0; i < d.length; i += 4) {
    const jitter = (rng() - 0.5) * 7.5;
    d[i] = Math.max(0, Math.min(255, d[i] + jitter));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + jitter * 0.9));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + jitter * 0.8));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = cachedMaxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  faceTextureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Crisp 2:1 equirectangular (512x256) human eye texture:
 * warm ivory sclera, subtle eyelid/corner shading, detailed iris fibers,
 * dark limbal ring, deep pupil, and crisp corneal catchlight.
 */
function getOrCreateEyeTexture(profile: CharacterFaceProfile): THREE.CanvasTexture {
  const key = `${profile.eyeColorHex}_${profile.eyeIrisDetailHex}_v2`;
  const existing = eyeTextureCache.get(key);
  if (existing) return existing;

  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Warm natural ivory sclera (never harsh pure #fff)
  ctx.fillStyle = '#f4ede4';
  ctx.fillRect(0, 0, W, H);

  // Subtle sclera ambient curvature shading + warm caruncle corner tint
  const scleraShade = ctx.createRadialGradient(256, 128, 28, 256, 128, 126);
  scleraShade.addColorStop(0, 'rgba(255, 252, 248, 0.28)');
  scleraShade.addColorStop(0.55, 'rgba(236, 222, 209, 0.16)');
  scleraShade.addColorStop(0.84, 'rgba(196, 146, 132, 0.28)');
  scleraShade.addColorStop(1, 'rgba(176, 118, 106, 0.44)');
  ctx.fillStyle = scleraShade;
  ctx.fillRect(0, 0, W, H);

  // Subtle upper eyelid contact shadow on sclera
  const upperLidAO = ctx.createLinearGradient(0, 66, 0, 118);
  upperLidAO.addColorStop(0, 'rgba(116, 78, 66, 0.36)');
  upperLidAO.addColorStop(1, 'rgba(116, 78, 66, 0)');
  ctx.fillStyle = upperLidAO;
  ctx.fillRect(150, 66, 212, 54);

  // 2. Outer dark limbal ring + Iris (radius ~36.5px at 2:1 scale -> crisp round iris on sphere)
  const cx = 256;
  const cy = 128;
  const irisR = 36.5;
  const pupilR = 15.2;

  const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.68, cx, cy, irisR);
  irisGrad.addColorStop(0, profile.eyeIrisDetailHex);
  irisGrad.addColorStop(0.58, profile.eyeColorHex);
  irisGrad.addColorStop(0.86, '#140c08');
  irisGrad.addColorStop(1, '#0e0805');

  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Organic radial iris crypt fibers & golden collarette detail for lifelike depth in portrait close-ups
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, irisR - 2, 0, Math.PI * 2);
  ctx.clip();
  const rng = seededRand(9041);
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2 + (rng() - 0.5) * 0.07;
    const r0 = pupilR + 1.4;
    const r1 = irisR - 3.2;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(228, 178, 118, 0.22)'
        : i % 3 === 1
          ? 'rgba(18, 9, 5, 0.24)'
          : 'rgba(164, 108, 62, 0.16)';
    ctx.lineWidth = i % 3 === 0 ? 1.35 : 1.05;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();

  // Soft golden-amber peripupillary collarette ring
  ctx.strokeStyle = 'rgba(198, 142, 82, 0.3)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR + 3.5, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Deep black crisp pupil
  ctx.fillStyle = '#080606';
  ctx.beginPath();
  ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Warm lower-iris light scatter + crisp dual corneal catchlights (alive human gaze)
  const lowerScatter = ctx.createRadialGradient(cx, cy + 16, 2, cx, cy + 16, 21);
  lowerScatter.addColorStop(0, 'rgba(228, 176, 116, 0.38)');
  lowerScatter.addColorStop(1, 'rgba(228, 176, 116, 0)');
  ctx.fillStyle = lowerScatter;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 21, 0, Math.PI * 2);
  ctx.fill();

  // Primary bright skylight catchlight
  ctx.fillStyle = 'rgba(255, 254, 248, 0.98)';
  ctx.beginPath();
  ctx.arc(cx + 11.5, cy - 11.5, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Soft secondary catchlight rim
  ctx.fillStyle = 'rgba(255, 250, 238, 0.68)';
  ctx.beginPath();
  ctx.arc(cx - 8.5, cy + 9.5, 2.7, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = cachedMaxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  eyeTextureCache.set(key, texture);
  return texture;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function gaussian2D(
  x: number,
  y: number,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
): number {
  const dx = (x - cx) / sx;
  const dy = (y - cy) / sy;
  return Math.exp(-(dx * dx + dy * dy));
}

/**
 * Sculpts a natural human cranium, eye sockets, brow ridge, cheekbones,
 * jaw taper, and chin while keeping the top/back scalp compatible with all hairstyles.
 */
export function buildSculptedHeadGeometry(
  profile: CharacterFaceProfile,
): THREE.BufferGeometry {
  const radius = 0.195;
  const geo = new THREE.SphereGeometry(
    radius,
    36,
    28,
    -Math.PI / 2,
    Math.PI * 2,
    0,
    Math.PI,
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / radius;
    const ny = y / radius;
    const nz = z / radius;

    // Subtle human oval vertical elongation on face & chin without shifting crown height noticeably
    if (ny < 0) {
      y *= 1.045;
    }

    if (nz > -0.05) {
      const frontMask = smoothstep(-0.05, 0.25, nz);

      // 1. Jawline taper & natural chin contour
      if (ny < -0.1) {
        const jawFactor = smoothstep(-0.1, -0.82, ny);
        x *= 1 - profile.jawTaper * jawFactor * frontMask;
        // Chin gently projects forward at lower center
        const chinSpot = gaussian2D(nx, ny, 0, -0.72, 0.28, 0.24);
        z += profile.chinLength * chinSpot * frontMask;
      }

      // 2. Sculpted eye socket recesses (allows eyeballs to nest naturally inside sockets)
      const leftSocket = gaussian2D(nx, ny, -0.33, 0.06, 0.18, 0.15);
      const rightSocket = gaussian2D(nx, ny, 0.33, 0.06, 0.18, 0.15);
      const socketRecess = (leftSocket + rightSocket) * 0.013 * frontMask;
      z -= socketRecess;

      // 3. Soft brow ridge above sockets
      const leftBrow = gaussian2D(nx, ny, -0.32, 0.26, 0.2, 0.1);
      const rightBrow = gaussian2D(nx, ny, 0.32, 0.26, 0.2, 0.1);
      z += (leftBrow + rightBrow) * 0.0045 * frontMask;

      // 4. Cheekbone fullness
      const leftCheek = gaussian2D(nx, ny, -0.46, -0.14, 0.22, 0.16);
      const rightCheek = gaussian2D(nx, ny, 0.46, -0.14, 0.22, 0.16);
      z += (leftCheek + rightCheek) * profile.cheekFullness * frontMask;

      // 5. Subtle nasal bridge root & mouth plane support
      const bridgeRoot = gaussian2D(nx, ny, 0, 0.06, 0.1, 0.16);
      const mouthMound = gaussian2D(nx, ny, 0, -0.38, 0.26, 0.16);
      z += (bridgeRoot * 0.0045 + mouthMound * 0.0045) * frontMask;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function getOrCreateSculptedHeadGeometry(
  presetId: string,
  profile: CharacterFaceProfile,
): THREE.BufferGeometry {
  const existing = headGeometryCache.get(presetId);
  if (existing) return existing;
  const geo = markSharedGeo(buildSculptedHeadGeometry(profile));
  headGeometryCache.set(presetId, geo);
  return geo;
}

export interface FacialExpressionRig {
  updateExpression: (input: {
    dt: number;
    state: CharacterAnimState;
    moveSpeed?: number;
    expression?: FacialExpression;
    lookAroundPhase?: number;
    caughtElapsed?: number;
    eyeLookX?: number;
    eyeLookY?: number;
    isConversing?: boolean;
    isSpeaking?: boolean;
    idlePhase: number;
  }) => void;
}

interface ExpressionTargets {
  upperLidRot: number; // negative = open wide, positive = closed
  lowerLidRot: number; // smaller = squinted/closed, larger = open wide
  browYOffset: number;
  browTilt: number; // positive = cheerful arch/determined V, negative = worried/sad inner lift
  browFurrow: number; // 0 = neutral, +1 = pinched inward (focused/scared/nervous), -0.4 = relaxed wide
  mouthOpen: number; // 0 = closed, 1 = wide open
  mouthSmile: number; // -1 = frown, 0 = neutral, +1 = big smile
  mouthWidthScale: number;
  cheekLift: number; // 0 = neutral, +1 = warm Duchenne cheek raise, -0.3 = drawn/tense
  nostrilFlare: number; // 0 = relaxed, +1 = breath/exertion/gasp flare
  eyeScale: number;
}

export function resolveExpressionTargets(
  expr: FacialExpression,
  state: CharacterAnimState,
  idlePhase: number,
  caughtElapsed: number,
  moveSpeed = 0,
): ExpressionTargets {
  switch (expr) {
    case 'counting':
      return {
        upperLidRot: 0.27,
        lowerLidRot: 0.02,
        browYOffset: -0.0032,
        browTilt: -0.04,
        browFurrow: 0.28,
        mouthOpen: 0.05 + Math.abs(Math.sin(idlePhase * 4.2)) * 0.08,
        mouthSmile: 0.02,
        mouthWidthScale: 0.96,
        cheekLift: 0.05,
        nostrilFlare: 0.05,
        eyeScale: 1.0,
      };
    case 'surprise': {
      const gaspPulse = Math.sin(idlePhase * 7.8) * 0.035;
      return {
        upperLidRot: -0.76,
        lowerLidRot: 0.54,
        browYOffset: 0.017,
        browTilt: 0.12,
        browFurrow: -0.32,
        mouthOpen: 0.92 + gaspPulse,
        mouthSmile: -0.04,
        mouthWidthScale: 0.65,
        cheekLift: -0.25,
        nostrilFlare: 0.65,
        eyeScale: 1.12,
      };
    }
    case 'nervous': {
      // Alert, tense hiding look: knitted inner brows, slightly wide watchful eyes, subtle lip tension
      const tenseBreath = Math.sin(idlePhase * 4.6) * 0.015;
      return {
        upperLidRot: -0.52,
        lowerLidRot: 0.36,
        browYOffset: 0.0055,
        browTilt: -0.17,
        browFurrow: 0.52,
        mouthOpen: 0.14 + Math.max(0, tenseBreath),
        mouthSmile: -0.24,
        mouthWidthScale: 0.94,
        cheekLift: -0.1,
        nostrilFlare: 0.24,
        eyeScale: 1.03,
      };
    }
    case 'fear': {
      const tremble = Math.sin(idlePhase * 15.5) * 0.025;
      return {
        upperLidRot: -0.66,
        lowerLidRot: 0.46,
        browYOffset: 0.0095,
        browTilt: -0.26, // raised inner eyebrows (scared/worried)
        browFurrow: 0.72,
        mouthOpen: 0.44 + tremble,
        mouthSmile: -0.52,
        mouthWidthScale: 1.09,
        cheekLift: -0.22,
        nostrilFlare: 0.72,
        eyeScale: 1.07,
      };
    }
    case 'sad': {
      const quiver = state === 'emote_cry' ? Math.sin(idlePhase * 12) * 0.08 : 0;
      const slump = state === 'caught_funny' && caughtElapsed > 1.35 ? 0.12 : 0;
      return {
        upperLidRot: -0.18 + slump * 0.4,
        lowerLidRot: 0.21,
        browYOffset: 0.0015,
        browTilt: -0.31,
        browFurrow: 0.46,
        mouthOpen: state === 'emote_cry' ? 0.36 + quiver : 0.08,
        mouthSmile: -0.84,
        mouthWidthScale: 0.9,
        cheekLift: -0.2,
        nostrilFlare: 0.06,
        eyeScale: 0.97,
      };
    }
    case 'laughing': {
      const chuckle = Math.abs(Math.sin(idlePhase * 13.2));
      const softSquint = 0.036 * chuckle;
      return {
        // Joyful crinkled Duchenne-smile eyes + lifted cheeks + open rhythmic laughing mouth
        upperLidRot: -0.2 + softSquint,
        lowerLidRot: 0.068 - softSquint * 0.45,
        browYOffset: 0.0095 + chuckle * 0.0022,
        browTilt: 0.17,
        browFurrow: -0.2,
        mouthOpen: 0.56 + chuckle * 0.34,
        mouthSmile: 1.0,
        mouthWidthScale: 1.24,
        cheekLift: 0.95 + chuckle * 0.12,
        nostrilFlare: 0.42,
        eyeScale: 1.01,
      };
    }
    case 'excited': {
      const cheerPulse = Math.abs(Math.sin(idlePhase * 8.5)) * 0.16;
      const laughPulse =
        state === 'emote_laugh' ? Math.abs(Math.sin(idlePhase * 13)) * 0.25 : 0;
      return {
        upperLidRot: state === 'emote_laugh' ? -0.24 : -0.5,
        lowerLidRot: state === 'emote_laugh' ? 0.09 : 0.17,
        browYOffset: 0.009 + cheerPulse * 0.008,
        browTilt: 0.16,
        browFurrow: -0.22,
        mouthOpen: 0.54 + laughPulse + cheerPulse * 0.45,
        mouthSmile: 0.98,
        mouthWidthScale: 1.18,
        cheekLift: 0.84,
        nostrilFlare: 0.34,
        eyeScale: 1.04,
      };
    }
    case 'happy':
      return {
        upperLidRot: -0.37,
        lowerLidRot: 0.17,
        browYOffset: 0.0042,
        browTilt: 0.1,
        browFurrow: -0.1,
        mouthOpen: 0.09,
        mouthSmile: 0.78,
        mouthWidthScale: 1.14,
        cheekLift: 0.68,
        nostrilFlare: 0.14,
        eyeScale: 1.0,
      };
    case 'determined': {
      // Focused seeking or intense sprinting expression
      const sprintEffort = moveSpeed > 3.5 ? 0.14 : 0;
      return {
        upperLidRot: -0.33,
        lowerLidRot: 0.25,
        browYOffset: -0.0052,
        browTilt: 0.2, // sharp focused brow angle
        browFurrow: 0.66,
        mouthOpen: sprintEffort > 0 ? 0.14 + Math.abs(Math.sin(idlePhase * 6.5)) * 0.08 : 0.02,
        mouthSmile: 0.04,
        mouthWidthScale: 0.96,
        cheekLift: 0.08,
        nostrilFlare: 0.22 + sprintEffort * 1.4,
        eyeScale: 0.99,
      };
    }
    case 'neutral':
    default: {
      // Natural locomotion-responsive expression for walking, running, and relaxed idle
      const isRunning = state === 'run' || moveSpeed > 3.45;
      const isWalking = !isRunning && (state === 'walk' || moveSpeed > 0.35);
      if (isRunning) {
        const breath = Math.abs(Math.sin(idlePhase * 6.4));
        return {
          upperLidRot: -0.39,
          lowerLidRot: 0.27,
          browYOffset: -0.0022,
          browTilt: 0.11,
          browFurrow: 0.3,
          mouthOpen: 0.17 + breath * 0.1,
          mouthSmile: 0.26,
          mouthWidthScale: 1.04,
          cheekLift: 0.28,
          nostrilFlare: 0.45 + breath * 0.2,
          eyeScale: 1.01,
        };
      }
      if (isWalking) {
        return {
          upperLidRot: -0.4,
          lowerLidRot: 0.28,
          browYOffset: 0.0014,
          browTilt: 0.06,
          browFurrow: 0.04,
          mouthOpen: 0.03,
          mouthSmile: 0.34,
          mouthWidthScale: 1.04,
          cheekLift: 0.24,
          nostrilFlare: 0.12,
          eyeScale: 1.0,
        };
      }
      const gentleBreath = Math.sin(idlePhase * 1.8) * 0.0012;
      return {
        upperLidRot: -0.41,
        lowerLidRot: 0.31,
        browYOffset: gentleBreath,
        browTilt: 0.04,
        browFurrow: 0.0,
        mouthOpen: 0.0,
        mouthSmile: 0.26,
        mouthWidthScale: 1.01,
        cheekLift: 0.16,
        nostrilFlare: 0.04,
        eyeScale: 1.0,
      };
    }
  }
}

export function deriveAutoExpression(
  state: CharacterAnimState,
  defaultExpr: FacialExpression,
  idlePhase: number,
  caughtElapsed = 0,
): FacialExpression {
  if (state === 'counting_eyes_closed') return 'counting';
  if (state === 'caught_funny') {
    if (caughtElapsed < 0.55) return 'surprise';
    if (caughtElapsed < 1.35) return 'fear';
    return 'sad';
  }
  if (state === 'emote_laugh') return 'laughing';
  if (state === 'emote_surprise') return 'surprise';
  if (state === 'handshake' || state === 'ring_bell') return 'happy';
  if (state === 'jump') return 'excited';
  if (state === 'emote_dance' || state === 'tag_lunge') {
    return 'excited';
  }
  if (state === 'emote_wave' || state === 'emote_clap') {
    return 'happy';
  }
  if (state === 'emote_cry') {
    return 'sad';
  }
  if (state === 'sitting' || state === 'sit_down' || state === 'stand_up') {
    return defaultExpr === 'determined' ? 'neutral' : 'happy';
  }
  if (state === 'showcase') {
    const waveWindow = idlePhase % 4.6;
    if (waveWindow > 0.6 && waveWindow < 2.2) return 'happy';
    return defaultExpr;
  }
  if (state === 'sneak' || state === 'hide_cover' || state === 'crouch') {
    return defaultExpr === 'determined' ? 'determined' : 'nervous';
  }
  if (state === 'run' || state === 'walk') {
    return 'neutral';
  }
  return defaultExpr;
}

/**
 * Builds and attaches the complete high-detail sculpted human face onto `head`,
 * including skin-textured head, sculpted ears, eyes with irises & catchlights,
 * smoothly animated eyelids & blinking, curved eyebrows, shaped nose, and expressive lips.
 */
export function buildDetailedCharacterFace(
  head: THREE.Group,
  preset: CharacterPreset,
  bodySkinMat: THREE.MeshStandardMaterial,
  hairColor: number,
): FacialExpressionRig {
  const profile = getFaceProfile(preset.id);

  // 1. Sculpted head mesh with high-res procedural skin texture
  const faceTexture = getOrCreateFaceSkinTexture(preset, profile);
  const headSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: faceTexture,
    roughness: 0.58,
    metalness: 0.0,
    sheen: 0.2,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(preset.skinColor).lerp(
      new THREE.Color(0xffe6d4),
      0.45,
    ),
  });

  const sharedGeos = getSharedFaceGeometries();
  const skullGeo = getOrCreateSculptedHeadGeometry(preset.id, profile);
  const skull = new THREE.Mesh(skullGeo, headSkinMat);
  skull.position.y = 0.16;
  skull.castShadow = true;
  head.add(skull);

  // Subtle sculpted neck bridging head & torso collar so tilted poses look seamless
  const neck = new THREE.Mesh(sharedGeos.neck, bodySkinMat);
  neck.position.set(0, 0.005, -0.005);
  head.add(neck);

  // Subtle zygomatic cheek muscle pads (animate during smiles, laughter & surprise)
  const cheekPadMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.skinColor).lerp(
      new THREE.Color(profile.cheekTintHex),
      0.16,
    ),
    roughness: 0.62,
  });
  const cheekPads: Array<{ mesh: THREE.Mesh; baseY: number; baseZ: number }> = [];
  for (const side of [-1, 1]) {
    const baseY = 0.132;
    const baseZ = 0.151 + profile.cheekFullness * 0.45;
    const pad = new THREE.Mesh(sharedGeos.cheekPad, cheekPadMat);
    pad.position.set(side * 0.072, baseY, baseZ);
    pad.scale.set(1.05, 0.72, 0.42);
    head.add(pad);
    cheekPads.push({ mesh: pad, baseY, baseZ });
  }

  // 2. Sculpted multi-part Ears (helix rim + inner bowl + lobe + optional ear studs)
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.skinColor).offsetHSL(-0.01, 0.05, -0.09),
    roughness: 0.68,
  });
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xe6be5a,
    roughness: 0.22,
    metalness: 0.85,
  });

  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.186, 0.155, -0.012);
    earGroup.rotation.y = side * -0.18;
    earGroup.rotation.z = side * -0.06;

    const helix = new THREE.Mesh(
      new THREE.TorusGeometry(0.023, 0.0072, 8, 16, Math.PI * 1.45),
      bodySkinMat,
    );
    helix.rotation.y = Math.PI / 2;
    helix.rotation.x = -0.35;
    earGroup.add(helix);

    const concha = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 10, 8),
      innerEarMat,
    );
    concha.scale.set(0.45, 1.0, 0.78);
    concha.position.set(-side * 0.002, 0, 0.002);
    earGroup.add(concha);

    const lobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      bodySkinMat,
    );
    lobe.scale.set(0.75, 1.05, 0.88);
    lobe.position.set(0, -0.021, 0.003);
    earGroup.add(lobe);

    if (profile.earStuds) {
      const stud = new THREE.Mesh(
        new THREE.SphereGeometry(0.0046, 8, 6),
        studMat,
      );
      stud.position.set(side * 0.007, -0.023, 0.005);
      earGroup.add(stud);
    }

    head.add(earGroup);
  }

  // 3. Natural Eyes (socket -> eyeball with iris/pupil texture -> cornea gloss -> upper & lower eyelids -> eyelash line)
  const eyeTexture = getOrCreateEyeTexture(profile);
  const eyeballMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: eyeTexture,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.08,
  });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  const eyelidSkinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.skinColor).lerp(new THREE.Color(0x8c5c44), 0.08),
    roughness: 0.6,
  });
  const lashColor = profile.kajalLiner ? 0x110c0a : 0x1e1511;
  const lashMat = new THREE.MeshStandardMaterial({
    color: lashColor,
    roughness: 0.45,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hairColor).lerp(new THREE.Color(0x140f0c), 0.25),
    roughness: 0.78,
  });

  const eyeRadius = 0.0278;
  const upperLids: THREE.Group[] = [];
  const lowerLids: THREE.Group[] = [];
  const eyeLookGroups: THREE.Group[] = [];
  const eyeSockets: THREE.Group[] = [];
  const browGroups: Array<{
    group: THREE.Group;
    side: number;
    baseX: number;
    baseY: number;
  }> = [];

  for (const side of [-1, 1]) {
    const socket = new THREE.Group();
    socket.position.set(side * profile.eyeSpacing, 0.173, 0.162);
    socket.rotation.y = side * 0.1;
    socket.scale.set(profile.eyeScaleX, profile.eyeScaleY, 1.0);
    head.add(socket);
    eyeSockets.push(socket);

    const lookGroup = new THREE.Group();
    socket.add(lookGroup);
    eyeLookGroups.push(lookGroup);

    const eyeball = new THREE.Mesh(sharedGeos.eyeball, eyeballMat);
    lookGroup.add(eyeball);

    const cornea = new THREE.Mesh(sharedGeos.cornea, corneaMat);
    lookGroup.add(cornea);

    // Upper eyelid shell pivoted at exact eyeball center
    const upperLidPivot = new THREE.Group();
    upperLidPivot.rotation.x = -0.41;
    socket.add(upperLidPivot);
    upperLids.push(upperLidPivot);

    const upperLidMesh = new THREE.Mesh(sharedGeos.upperLid, eyelidSkinMat);
    upperLidPivot.add(upperLidMesh);

    const upperLashRim = new THREE.Mesh(
      new THREE.TorusGeometry(
        eyeRadius + 0.0025,
        profile.kajalLiner ? 0.0024 : 0.0018,
        6,
        18,
        Math.PI * 0.72,
      ),
      lashMat,
    );
    upperLashRim.rotation.x = Math.PI / 2;
    upperLashRim.rotation.z = Math.PI * 0.14;
    upperLidPivot.add(upperLashRim);

    // Lower eyelid shell pivoted at exact eyeball center
    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.rotation.x = 0.33;
    socket.add(lowerLidPivot);
    lowerLids.push(lowerLidPivot);

    const lowerLidMesh = new THREE.Mesh(sharedGeos.lowerLid, eyelidSkinMat);
    lowerLidPivot.add(lowerLidMesh);

    if (profile.kajalLiner) {
      const lowerKajal = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius + 0.0022, 0.0013, 5, 16, Math.PI * 0.64),
        lashMat,
      );
      lowerKajal.rotation.x = Math.PI / 2;
      lowerKajal.rotation.z = Math.PI * 0.18;
      lowerLidPivot.add(lowerKajal);
    }

    // Sculpted arched eyebrow (smooth tapered curve hugging the forehead brow ridge)
    const browGroup = new THREE.Group();
    const browBaseY = 0.21;
    browGroup.position.set(side * profile.eyeSpacing, browBaseY, 0.176);
    head.add(browGroup);

    const arch = profile.browArch;
    const innerX = -side * 0.025;
    const midX = 0;
    const outerX = side * 0.027;
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(innerX, -0.002, 0.005),
      new THREE.Vector3(innerX * 0.45, arch * 0.75, 0.006),
      new THREE.Vector3(midX, arch, 0.004),
      new THREE.Vector3(outerX * 0.55, arch * 0.55, 0.0005),
      new THREE.Vector3(outerX, -0.0045, -0.006),
    ]);
    const browGeo = new THREE.TubeGeometry(
      browCurve,
      14,
      profile.browThickness,
      7,
      false,
    );
    // Taper eyebrow ends organically
    const bPos = browGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < bPos.count; v++) {
      const vx = bPos.getX(v);
      const t = Math.abs(vx) / 0.028;
      if (t > 0.72) {
        const taper = 1 - (t - 0.72) * 1.1;
        bPos.setY(v, bPos.getY(v) * Math.max(0.45, taper));
      }
    }
    bPos.needsUpdate = true;
    browGeo.computeVertexNormals();

    const browMesh = new THREE.Mesh(browGeo, browMat);
    browGroup.add(browMesh);

    if (profile.browNick && side === 1) {
      // Tiny skin-toned nick accent in right brow for playful character
      const nick = new THREE.Mesh(
        new THREE.BoxGeometry(0.0032, 0.011, 0.011),
        eyelidSkinMat,
      );
      nick.position.set(0.014, arch * 0.45, 0.001);
      nick.rotation.z = -0.25;
      browGroup.add(nick);
    }

    const browBaseX = side * profile.eyeSpacing;
    browGroups.push({ group: browGroup, side, baseX: browBaseX, baseY: browBaseY });
  }

  // 4. Properly shaped multi-part Nose (nasal bridge + rounded tip + alae wings + nostril shading)
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.146, 0.184);
  head.add(noseGroup);

  const bridgeLen = 0.04 * profile.noseLength;
  const bridge = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.0075 * profile.noseBridgeWidth,
      0.0115 * profile.noseBridgeWidth,
      bridgeLen,
      12,
    ),
    bodySkinMat,
  );
  bridge.position.set(0, 0.004, 0.006);
  bridge.rotation.x = -0.34;
  noseGroup.add(bridge);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.0135 * profile.noseTipScale, 14, 10),
    bodySkinMat,
  );
  tip.scale.set(1.05, 0.9, 1.0);
  tip.position.set(0, -0.013 * profile.noseLength, 0.016);
  noseGroup.add(tip);

  const nostrilShadowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.skinColor).offsetHSL(0, 0.04, -0.22),
    roughness: 0.78,
  });

  for (const side of [-1, 1]) {
    const ala = new THREE.Mesh(
      new THREE.SphereGeometry(0.0085 * profile.noseTipScale, 10, 8),
      bodySkinMat,
    );
    ala.scale.set(0.95, 0.82, 0.95);
    ala.position.set(
      side * 0.0125 * profile.noseTipScale,
      -0.0165 * profile.noseLength,
      0.011,
    );
    noseGroup.add(ala);

    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.0038, 8, 6),
      nostrilShadowMat,
    );
    nostril.scale.set(1.0, 0.48, 0.9);
    nostril.position.set(
      side * 0.0085 * profile.noseTipScale,
      -0.02 * profile.noseLength,
      0.0115,
    );
    noseGroup.add(nostril);
  }

  // 5. Expressive Sculpted Lips, Mouth Interior & Teeth
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.091, 0.172);
  head.add(mouthGroup);

  const skinBaseCol = new THREE.Color(preset.skinColor);
  const naturalLipBase = skinBaseCol
    .clone()
    .lerp(new THREE.Color(profile.lipColorHex), 0.52);
  const upperLipMat = new THREE.MeshPhysicalMaterial({
    color: naturalLipBase.clone().multiplyScalar(0.92),
    roughness: 0.5,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
  });
  const lowerLipMat = new THREE.MeshPhysicalMaterial({
    color: naturalLipBase,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.24,
    clearcoatRoughness: 0.38,
  });
  const mouthInnerMat = new THREE.MeshStandardMaterial({
    color: 0x3b1315,
    roughness: 0.85,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xf3ebdc,
    roughness: 0.26,
  });

  const mw = 0.027 * profile.mouthWidth;
  const lipTubeR = 0.0044 * profile.lipFullness;

  const mouthCavity = new THREE.Mesh(sharedGeos.mouthCavity, mouthInnerMat);
  mouthCavity.scale.set(profile.mouthWidth * 0.95, 0.18, 0.35);
  mouthCavity.position.set(0, -0.001, -0.002);
  mouthCavity.visible = false;
  mouthGroup.add(mouthCavity);

  const upperTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(mw * 1.28, 0.0065, 0.008),
    teethMat,
  );
  upperTeeth.position.set(0, 0.0015, 0.0005);
  upperTeeth.visible = false;
  mouthGroup.add(upperTeeth);

  const lowerTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(mw * 1.14, 0.0048, 0.007),
    teethMat,
  );
  lowerTeeth.position.set(0, -0.0065, 0.0);
  lowerTeeth.visible = false;
  mouthGroup.add(lowerTeeth);

  // Upper lip with Cupid's bow contour
  const upperLipGroup = new THREE.Group();
  mouthGroup.add(upperLipGroup);

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mw, -0.001, -0.008),
    new THREE.Vector3(-mw * 0.36, 0.0042, 0.003),
    new THREE.Vector3(0, 0.0024, 0.0045),
    new THREE.Vector3(mw * 0.36, 0.0042, 0.003),
    new THREE.Vector3(mw, -0.001, -0.008),
  ]);
  const upperLipMesh = new THREE.Mesh(
    new THREE.TubeGeometry(upperLipCurve, 18, lipTubeR * 0.88, 8, false),
    upperLipMat,
  );
  upperLipGroup.add(upperLipMesh);

  // Lower lip (fuller gentle curve)
  const lowerLipGroup = new THREE.Group();
  mouthGroup.add(lowerLipGroup);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-mw * 0.92, -0.002, -0.007),
    new THREE.Vector3(-mw * 0.42, -0.0052, 0.0025),
    new THREE.Vector3(0, -0.0062, 0.0048),
    new THREE.Vector3(mw * 0.42, -0.0052, 0.0025),
    new THREE.Vector3(mw * 0.92, -0.002, -0.007),
  ]);
  const lowerLipMesh = new THREE.Mesh(
    new THREE.TubeGeometry(lowerLipCurve, 16, lipTubeR * 1.08, 8, false),
    lowerLipMat,
  );
  lowerLipGroup.add(lowerLipMesh);

  // Natural blinking, human saccadic gaze & smooth facial muscle interpolation state
  let blinkTimer = 1.4 + Math.random() * 2.6;
  let blinkProgress = 0; // 0 = not blinking, 0..1 = blink cycle
  let isDoubleBlink = false;

  let saccadeTimer = 0.7 + Math.random() * 1.5;
  let saccadeTargetX = 0;
  let saccadeTargetY = 0;

  let curUpperLid = -0.41;
  let curLowerLid = 0.31;
  let curBrowY = 0;
  let curBrowTilt = 0.04;
  let curBrowFurrow = 0;
  let curMouthOpen = 0;
  let curMouthSmile = 0.24;
  let curMouthWidth = 1;
  let curCheekLift = 0.16;
  let curNostrilFlare = 0.04;
  let curEyeScale = 1;
  let curEyeLookX = 0;
  let curEyeLookY = 0;

  return {
    updateExpression({
      dt,
      state,
      moveSpeed = 0,
      expression,
      lookAroundPhase = 0,
      caughtElapsed = 0,
      eyeLookX,
      eyeLookY,
      isConversing = false,
      isSpeaking = false,
      idlePhase,
    }) {
      const resolvedExpr =
        expression ??
        deriveAutoExpression(state, profile.defaultExpression, idlePhase, caughtElapsed);
      const targets = resolveExpressionTargets(
        resolvedExpr,
        state,
        idlePhase,
        caughtElapsed,
        moveSpeed,
      );

      // Emotion-modulated natural blinking (faster when nervous/scared, steady when focused/surprised)
      let blinkFactor = 0;
      if (resolvedExpr !== 'counting') {
        if (blinkProgress > 0) {
          const blinkDur =
            resolvedExpr === 'nervous' || resolvedExpr === 'fear' ? 0.16 : 0.19;
          blinkProgress += dt / blinkDur;
          if (blinkProgress >= 1) {
            if (isDoubleBlink) {
              isDoubleBlink = false;
              blinkProgress = 0.001;
            } else {
              blinkProgress = 0;
              if (resolvedExpr === 'nervous' || resolvedExpr === 'fear') {
                blinkTimer = 1.15 + Math.random() * 1.6;
              } else if (
                resolvedExpr === 'surprise' ||
                resolvedExpr === 'determined'
              ) {
                blinkTimer = 3.1 + Math.random() * 3.4;
              } else if (isConversing) {
                blinkTimer = 1.85 + Math.random() * 2.3;
              } else {
                blinkTimer = 2.25 + Math.random() * 3.2;
              }
            }
          } else {
            // Asymmetric fast-close / smooth-open organic eyelid curve
            blinkFactor =
              blinkProgress < 0.38
                ? blinkProgress / 0.38
                : 1 - (blinkProgress - 0.38) / 0.62;
          }
        } else {
          blinkTimer -= dt;
          if (blinkTimer <= 0) {
            blinkProgress = 0.001;
            const doubleChance =
              resolvedExpr === 'nervous'
                ? 0.3
                : isConversing
                  ? 0.24
                  : 0.17;
            isDoubleBlink = Math.random() < doubleChance;
          }
        }
      } else {
        blinkFactor = 1;
      }

      const k = 14;
      const targetUpperWithBlink = THREE.MathUtils.lerp(
        targets.upperLidRot,
        0.27,
        blinkFactor,
      );
      const targetLowerWithBlink = THREE.MathUtils.lerp(
        targets.lowerLidRot,
        0.02,
        blinkFactor,
      );

      // Natural conversational lip articulation when talking (chatting)
      const speechMouthBoost =
        isSpeaking && resolvedExpr !== 'counting' && targets.mouthOpen < 0.35
          ? (0.14 + Math.abs(Math.sin(idlePhase * 12.5)) * 0.22) *
            (0.65 + 0.35 * Math.sin(idlePhase * 4.3))
          : 0;
      const speechBrowLift = isSpeaking ? Math.sin(idlePhase * 5.2) * 0.0024 : 0;

      curUpperLid = THREE.MathUtils.damp(curUpperLid, targetUpperWithBlink, 25, dt);
      curLowerLid = THREE.MathUtils.damp(curLowerLid, targetLowerWithBlink, 25, dt);
      curBrowY = THREE.MathUtils.damp(
        curBrowY,
        targets.browYOffset + speechBrowLift,
        k,
        dt,
      );
      curBrowTilt = THREE.MathUtils.damp(curBrowTilt, targets.browTilt, k, dt);
      curBrowFurrow = THREE.MathUtils.damp(curBrowFurrow, targets.browFurrow, k, dt);
      curMouthOpen = THREE.MathUtils.damp(
        curMouthOpen,
        Math.min(1, targets.mouthOpen + speechMouthBoost),
        k,
        dt,
      );
      curMouthSmile = THREE.MathUtils.damp(curMouthSmile, targets.mouthSmile, k, dt);
      curMouthWidth = THREE.MathUtils.damp(curMouthWidth, targets.mouthWidthScale, k, dt);
      curCheekLift = THREE.MathUtils.damp(curCheekLift, targets.cheekLift, 11, dt);
      curNostrilFlare = THREE.MathUtils.damp(
        curNostrilFlare,
        targets.nostrilFlare,
        12,
        dt,
      );
      curEyeScale = THREE.MathUtils.damp(curEyeScale, targets.eyeScale, k, dt);

      // Human-like jump-and-hold eye saccades + attentive gaze toward nearby players/objects
      saccadeTimer -= dt;
      if (saccadeTimer <= 0) {
        if (resolvedExpr === 'nervous' || resolvedExpr === 'fear') {
          // Quick watchful glances side-to-side when hiding or scared
          saccadeTimer = 0.38 + Math.random() * 0.65;
          saccadeTargetX = (Math.random() * 2 - 1) * 0.26;
          saccadeTargetY = (Math.random() * 2 - 1) * 0.08;
        } else if (resolvedExpr === 'determined' || state === 'run') {
          // Focused forward scanning with subtle micro-checks
          saccadeTimer = 0.75 + Math.random() * 1.1;
          saccadeTargetX = (Math.random() * 2 - 1) * 0.11;
          saccadeTargetY = (Math.random() * 2 - 1) * 0.04;
        } else {
          // Relaxed natural eye micro-glances
          saccadeTimer = 0.9 + Math.random() * 1.8;
          saccadeTargetX = (Math.random() * 2 - 1) * 0.13;
          saccadeTargetY = (Math.random() * 2 - 1) * 0.06;
        }
      }

      const hasExternalGaze =
        eyeLookX !== undefined &&
        eyeLookY !== undefined &&
        (Math.abs(eyeLookX) > 0.005 || Math.abs(eyeLookY) > 0.005);

      let targetLookX = eyeLookX ?? 0;
      let targetLookY = eyeLookY ?? 0;
      if (isConversing) {
        // Organic conversational eye contact micro-saccades
        const microX =
          saccadeTargetX * 0.24 + Math.sin(idlePhase * 4.3) * 0.015;
        const microY =
          saccadeTargetY * 0.22 + Math.cos(idlePhase * 2.9) * 0.01;
        targetLookX = THREE.MathUtils.clamp(targetLookX + microX, -0.34, 0.34);
        targetLookY = THREE.MathUtils.clamp(targetLookY + microY, -0.22, 0.22);
      } else if (hasExternalGaze) {
        // Looking naturally toward a nearby player or map object with tiny micro-saccades
        targetLookX = THREE.MathUtils.clamp(
          targetLookX + saccadeTargetX * 0.16,
          -0.34,
          0.34,
        );
        targetLookY = THREE.MathUtils.clamp(
          targetLookY + saccadeTargetY * 0.16,
          -0.22,
          0.22,
        );
      } else if (lookAroundPhase) {
        targetLookX = THREE.MathUtils.clamp(
          Math.sin(lookAroundPhase) * 0.22 + saccadeTargetX * 0.25,
          -0.32,
          0.32,
        );
        targetLookY = saccadeTargetY * 0.4;
      } else if (state === 'showcase') {
        targetLookX = saccadeTargetX * 0.65;
        targetLookY = saccadeTargetY * 0.5;
      } else if (
        state === 'hide_cover' ||
        resolvedExpr === 'nervous' ||
        resolvedExpr === 'fear'
      ) {
        targetLookX = saccadeTargetX;
        targetLookY = saccadeTargetY;
      } else if (resolvedExpr === 'sad') {
        targetLookX = saccadeTargetX * 0.4;
        targetLookY = 0.11 + saccadeTargetY * 0.25; // slightly downcast disappointed eyes
      } else {
        targetLookX = saccadeTargetX * 0.65;
        targetLookY = saccadeTargetY * 0.55;
      }

      // Crisp saccade damping (human eyes dart faster than heads turn)
      curEyeLookX = THREE.MathUtils.damp(curEyeLookX, targetLookX, 20, dt);
      curEyeLookY = THREE.MathUtils.damp(curEyeLookY, targetLookY, 20, dt);

      // Subtle brow asymmetry makes faces feel genuinely alive instead of mirror-robotic
      const browAsym =
        resolvedExpr === 'nervous'
          ? Math.sin(idlePhase * 2.1) * 0.0018
          : resolvedExpr === 'neutral'
            ? Math.sin(idlePhase * 0.95) * 0.001
            : 0;

      // Apply to eye sockets, eyelids & articulated eyebrows
      for (let i = 0; i < 2; i++) {
        upperLids[i].rotation.x = curUpperLid;
        lowerLids[i].rotation.x = curLowerLid;
        eyeLookGroups[i].rotation.y = curEyeLookX;
        eyeLookGroups[i].rotation.x = curEyeLookY;
        eyeSockets[i].scale.set(
          profile.eyeScaleX * curEyeScale,
          profile.eyeScaleY * curEyeScale,
          1.0,
        );

        const bg = browGroups[i];
        bg.group.position.x = bg.baseX - bg.side * curBrowFurrow * 0.0042;
        bg.group.position.y = bg.baseY + curBrowY + (i === 1 ? browAsym : -browAsym * 0.4);
        bg.group.rotation.z = bg.side * curBrowTilt;

        // Zygomatic cheek muscle pads lift gently during Duchenne smiles & laughs
        const pad = cheekPads[i];
        pad.mesh.position.y = pad.baseY + curCheekLift * 0.0068;
        pad.mesh.position.z = pad.baseZ + Math.max(-0.002, curCheekLift * 0.0042);
        pad.mesh.scale.set(
          1.05 + curCheekLift * 0.09,
          0.72 + curCheekLift * 0.08,
          0.42 + curCheekLift * 0.06,
        );
      }

      // Subtle nose/nostril flare during running breath, laughter, surprise & fear
      noseGroup.scale.set(1 + curNostrilFlare * 0.065, 1, 1 + curNostrilFlare * 0.03);

      // Apply to mouth, lips, teeth & cavity
      mouthGroup.scale.x = curMouthWidth;

      // Upper lip lifts smoothly on smiles & open gasps
      upperLipGroup.position.y = curMouthSmile * 0.0017 + curMouthOpen * 0.0026;
      upperLipGroup.rotation.x = -curMouthSmile * 0.07;

      // Lower lip drops naturally with jaw opening & widens cleanly during smiles
      lowerLipGroup.position.y = -curMouthOpen * 0.011 + curMouthSmile * 0.001;
      lowerLipGroup.rotation.x = curMouthOpen * 0.16 - curMouthSmile * 0.11;

      // Smile/frown mouth-corner curvature
      mouthGroup.rotation.x = -curMouthSmile * 0.14;

      if (curMouthOpen > 0.1) {
        mouthCavity.visible = true;
        mouthCavity.scale.set(
          profile.mouthWidth * (curMouthOpen > 0.72 ? 0.72 : 1.03),
          THREE.MathUtils.clamp(curMouthOpen * 0.45, 0.05, 0.54),
          0.3,
        );
        mouthCavity.position.y = -curMouthOpen * 0.0042;

        const showUpperTeeth = curMouthOpen > 0.13 && curMouthSmile >= -0.35;
        upperTeeth.visible = showUpperTeeth;
        if (showUpperTeeth) {
          upperTeeth.position.y = 0.0012 + curMouthSmile * 0.0013;
          upperTeeth.scale.y = THREE.MathUtils.clamp(curMouthOpen * 1.1, 0.45, 0.95);
        }

        const showLowerTeeth = curMouthOpen > 0.48 && curMouthSmile >= 0.25;
        lowerTeeth.visible = showLowerTeeth;
        if (showLowerTeeth) {
          lowerTeeth.position.y = -curMouthOpen * 0.0082;
        }
      } else {
        mouthCavity.visible = false;
        upperTeeth.visible = false;
        lowerTeeth.visible = false;
      }
    },
  };
}
