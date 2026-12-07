import * as THREE from 'three';
import { GraphicsQuality, LevelConfig, PubgGraphicStyle } from './types';

export const GRAPHICS_STYLE_STORAGE_KEY = 'gcc95_pubg_graphics_style_v1';

export interface PubgStylePreset {
  id: PubgGraphicStyle;
  label: string;
  shortLabel: string;
  description: string;
  /** Directional sun key intensity multiplier */
  sunIntensityMult: number;
  /** Sky/ground hemisphere fill multiplier (lower = deeper tactical shadows) */
  hemiIntensityMult: number;
  /** Rim backlight multiplier */
  rimIntensityMult: number;
  /** ACES Filmic exposure multiplier */
  exposureMult: number;
  /** Target cool-sky tint blend factor for daylight hemisphere sky */
  skyCoolBlend: number;
  /** Target daylight sky zenith tint hex */
  skyZenithTint: number;
  /** Target daylight horizon haze tint hex */
  skyHorizonTint: number;
  /** Fog density multiplier (lower = crisper long-distance visibility) */
  fogDensityMult: number;
  /** PBR material HSL saturation offset (-0.25..+0.20) */
  saturationShift: number;
  /** PBR material HSL lightness offset (-0.08..+0.05) */
  lightnessShift: number;
  /** PBR environment reflection intensity base */
  envMapIntensity: number;
  /** Shared micro-grain bump relief depth for tactile matte surfaces */
  bumpScale: number;
  /** Subtle hardware-accelerated tone curve on WebGL canvas mount (never backdrop-filter) */
  canvasFilter: string;
  /** Subtle tactical edge vignette opacity (0..0.45) */
  vignetteOpacity: number;
}

export const PUBG_GRAPHIC_STYLES: Record<PubgGraphicStyle, PubgStylePreset> = {
  realistic: {
    id: 'realistic',
    label: 'Realistic',
    shortLabel: 'Real',
    description: 'PUBG tactical PBR contrast, crisp shadows & grounded tones',
    sunIntensityMult: 1.24,
    hemiIntensityMult: 0.78,
    rimIntensityMult: 1.18,
    exposureMult: 1.03,
    skyCoolBlend: 0.38,
    skyZenithTint: 0x3b6fa8,
    skyHorizonTint: 0xc2d5e6,
    fogDensityMult: 0.86,
    saturationShift: -0.13,
    lightnessShift: -0.022,
    envMapIntensity: 1.16,
    bumpScale: 0.046,
    canvasFilter: 'contrast(1.08) saturate(0.95) brightness(1.01)',
    vignetteOpacity: 0.24,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    shortLabel: 'Classic',
    description: 'Balanced daylight with crisp PBR detail & natural warmth',
    sunIntensityMult: 1.12,
    hemiIntensityMult: 0.9,
    rimIntensityMult: 1.05,
    exposureMult: 1.01,
    skyCoolBlend: 0.16,
    skyZenithTint: 0x4e86be,
    skyHorizonTint: 0xd9e1e6,
    fogDensityMult: 0.94,
    saturationShift: -0.03,
    lightnessShift: 0.0,
    envMapIntensity: 1.04,
    bumpScale: 0.036,
    canvasFilter: 'contrast(1.04) saturate(1.02)',
    vignetteOpacity: 0.14,
  },
  colorful: {
    id: 'colorful',
    label: 'Colorful',
    shortLabel: 'Color',
    description: 'High-clarity vivid daylight with punchy greens & clear horizon',
    sunIntensityMult: 1.18,
    hemiIntensityMult: 0.96,
    rimIntensityMult: 1.12,
    exposureMult: 1.05,
    skyCoolBlend: 0.28,
    skyZenithTint: 0x267be0,
    skyHorizonTint: 0xbde1ff,
    fogDensityMult: 0.76,
    saturationShift: 0.09,
    lightnessShift: 0.014,
    envMapIntensity: 1.12,
    bumpScale: 0.034,
    canvasFilter: 'contrast(1.07) saturate(1.15) brightness(1.02)',
    vignetteOpacity: 0.12,
  },
  movie: {
    id: 'movie',
    label: 'Movie',
    shortLabel: 'Movie',
    description: 'Cinematic high-contrast shadows & moody filmic atmosphere',
    sunIntensityMult: 1.32,
    hemiIntensityMult: 0.68,
    rimIntensityMult: 1.36,
    exposureMult: 0.98,
    skyCoolBlend: 0.44,
    skyZenithTint: 0x284b74,
    skyHorizonTint: 0xa6b9cb,
    fogDensityMult: 1.05,
    saturationShift: -0.21,
    lightnessShift: -0.042,
    envMapIntensity: 1.24,
    bumpScale: 0.054,
    canvasFilter: 'contrast(1.15) saturate(0.85) brightness(0.98)',
    vignetteOpacity: 0.36,
  },
};

export const PUBG_GRAPHIC_STYLE_LIST: PubgStylePreset[] = [
  PUBG_GRAPHIC_STYLES.realistic,
  PUBG_GRAPHIC_STYLES.classic,
  PUBG_GRAPHIC_STYLES.colorful,
  PUBG_GRAPHIC_STYLES.movie,
];

export const PUBG_QUALITY_OPTIONS: Array<{
  id: GraphicsQuality;
  label: string;
  shortLabel: string;
}> = [
  { id: 'low', label: 'Smooth', shortLabel: 'Smooth' },
  { id: 'medium', label: 'Balanced', shortLabel: 'Bal' },
  { id: 'high', label: 'HD', shortLabel: 'HD' },
];

export function isPubgGraphicStyle(value: unknown): value is PubgGraphicStyle {
  return (
    value === 'realistic' ||
    value === 'classic' ||
    value === 'colorful' ||
    value === 'movie'
  );
}

export function loadInitialGraphicsStyle(): PubgGraphicStyle {
  try {
    const saved = window.localStorage.getItem(GRAPHICS_STYLE_STORAGE_KEY);
    if (isPubgGraphicStyle(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'realistic';
}

export function saveGraphicsStyle(style: PubgGraphicStyle): void {
  try {
    window.localStorage.setItem(GRAPHICS_STYLE_STORAGE_KEY, style);
  } catch {
    // Ignore storage restriction
  }
}

export function getPubgStylePreset(style: PubgGraphicStyle): PubgStylePreset {
  return PUBG_GRAPHIC_STYLES[style] ?? PUBG_GRAPHIC_STYLES.realistic;
}

interface StoredMaterialBase {
  colorHex: number;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  hadBumpMap: boolean;
  origBumpScale: number;
  hadNormalMap: boolean;
}

const _tmpColor = new THREE.Color();
const _tmpHsl = { h: 0, s: 0, l: 0 };

/**
 * Losslessly applies PUBG-style PBR calibration & micro-detail surface relief to
 * every MeshStandardMaterial / MeshPhysicalMaterial in an object subtree.
 * Original values are cached once in `material.userData.__pubgBase` so switching
 * styles live never drifts or corrupts colors/roughness.
 */
export function applyPubgMaterialPass(
  root: THREE.Object3D | null,
  style: PubgGraphicStyle,
  quality: GraphicsQuality,
  detailBumpTex: THREE.Texture | null,
): void {
  if (!root) return;
  const preset = getPubgStylePreset(style);
  const visited = new Set<THREE.Material>();
  const enableDetailBump = quality !== 'low' && detailBumpTex !== null;

  const calibrateMaterial = (mat: THREE.Material) => {
    if (visited.has(mat)) return;
    visited.add(mat);

    if (
      !(
        mat instanceof THREE.MeshStandardMaterial ||
        mat instanceof THREE.MeshPhysicalMaterial
      )
    ) {
      return;
    }
    if (mat.userData?.pubgSkip === true) return;

    let base = mat.userData.__pubgBase as StoredMaterialBase | undefined;
    if (!base) {
      base = {
        colorHex: mat.color.getHex(),
        roughness: mat.roughness,
        metalness: mat.metalness,
        envMapIntensity: mat.envMapIntensity,
        hadBumpMap: mat.bumpMap !== null && mat.bumpMap !== detailBumpTex,
        origBumpScale: mat.bumpScale,
        hadNormalMap: mat.normalMap !== null,
      };
      mat.userData.__pubgBase = base;
    }

    // Recompute calibrated color from lossless base color
    _tmpColor.setHex(base.colorHex);
    _tmpColor.getHSL(_tmpHsl);

    // Keep white-mapped textured surfaces neutral so albedo textures keep full tonal fidelity
    const isNearWhiteTextured =
      mat.map !== null && _tmpHsl.s < 0.08 && _tmpHsl.l > 0.9;

    if (!isNearWhiteTextured) {
      const satWeight = _tmpHsl.s > 0.04 ? 1 : 0.2;
      const targetS = THREE.MathUtils.clamp(
        _tmpHsl.s + preset.saturationShift * satWeight,
        0,
        1,
      );
      const targetL = THREE.MathUtils.clamp(
        _tmpHsl.l + preset.lightnessShift,
        0.03,
        0.97,
      );
      mat.color.setHSL(_tmpHsl.h, targetS, targetL);
    } else {
      // Subtle exposure-safe toning on textured white base
      const lShift = THREE.MathUtils.clamp(1 + preset.lightnessShift * 0.7, 0.92, 1.04);
      mat.color.setRGB(lShift, lShift, lShift);
    }

    // Realistic PBR roughness/specular separation (glossy metals/glass vs grounded matte earth/walls)
    const isReflective = base.metalness >= 0.42 || base.roughness <= 0.36;
    if (isReflective) {
      mat.roughness = THREE.MathUtils.clamp(base.roughness * 0.88, 0.08, 0.55);
      mat.metalness = THREE.MathUtils.clamp(
        base.metalness > 0.25 ? base.metalness * 1.08 : base.metalness,
        0,
        0.96,
      );
      mat.envMapIntensity = Math.max(base.envMapIntensity, 1.0) * preset.envMapIntensity * 1.18;
    } else {
      mat.roughness = THREE.MathUtils.clamp(base.roughness * 1.04, 0.42, 0.96);
      mat.metalness = base.metalness;
      mat.envMapIntensity = Math.max(0.55, base.envMapIntensity) * preset.envMapIntensity * 0.82;
    }

    // Inject subtle micro-grain bump texture on opaque matte/textured materials that lack normal/bump maps
    if (!base.hadBumpMap && !base.hadNormalMap) {
      const isGlowing =
        mat.emissive.getHex() !== 0 && mat.emissiveIntensity >= 0.35;
      const canReceiveMicroBump =
        enableDetailBump &&
        !mat.transparent &&
        !isGlowing &&
        !mat.userData?.pubgNoBump;

      if (canReceiveMicroBump && detailBumpTex) {
        if (mat.bumpMap !== detailBumpTex) {
          mat.bumpMap = detailBumpTex;
          mat.needsUpdate = true;
        }
        const scaleFactor = isReflective ? 0.25 : mat.map ? 0.85 : 1.0;
        mat.bumpScale = preset.bumpScale * scaleFactor;
      } else if (mat.bumpMap === detailBumpTex) {
        mat.bumpMap = null;
        mat.bumpScale = base.origBumpScale;
        mat.needsUpdate = true;
      }
    }
  };

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) {
      for (let i = 0; i < obj.material.length; i++) {
        calibrateMaterial(obj.material[i]);
      }
    } else if (obj.material) {
      calibrateMaterial(obj.material);
    }
  });
}

/**
 * Builds a procedural outdoor sky-and-sun PMREM environment mini-scene so
 * metallic vehicles, windows, water, and specular rims reflect a crisp PUBG
 * daylight sky dome & warm earthy ground bounce instead of an indoor studio box.
 */
export function createPubgOutdoorEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x6f99c4);

  // Upper sky hemisphere shell
  const skyGeo = new THREE.SphereGeometry(40, 24, 16);
  const skyColors = new Float32Array(skyGeo.attributes.position.count * 3);
  const posAttr = skyGeo.attributes.position;
  const zenith = new THREE.Color(0x2d62a3);
  const horizon = new THREE.Color(0xd2e2f0);
  const ground = new THREE.Color(0x6e5c48);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const ny = posAttr.getY(i) / 40;
    if (ny >= 0) {
      const t = Math.pow(ny, 0.55);
      tmp.copy(horizon).lerp(zenith, t);
    } else {
      const t = Math.min(1, Math.pow(-ny, 0.65) * 1.4);
      tmp.copy(horizon).lerp(ground, t);
    }
    skyColors[i * 3] = tmp.r;
    skyColors[i * 3 + 1] = tmp.g;
    skyColors[i * 3 + 2] = tmp.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMesh = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
  );
  envScene.add(skyMesh);

  // Bright sun lobe for crisp specular glints on metal, paint & glass
  const sunLobe = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 4.1, 3.4) }),
  );
  sunLobe.position.set(20, 22, 14);
  envScene.add(sunLobe);

  // Broad bright cloud deck patch opposite the sun for balanced rim reflections
  const cloudBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 14),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.45, 1.52, 1.64),
      side: THREE.DoubleSide,
    }),
  );
  cloudBounce.position.set(-18, 16, -16);
  cloudBounce.lookAt(0, 0, 0);
  envScene.add(cloudBounce);

  return envScene;
}

export function disposePubgEnvironmentScene(envScene: THREE.Scene): void {
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

export interface CalibratedAtmosphere {
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  skyTopHex: string;
  skyMidHex: string;
  skyHorizonHex: string;
  skyBottomHex: string;
  isNight: boolean;
}

/**
 * Computes PUBG-calibrated lighting, fog, exposure, and sky palette from any
 * level's base atmosphere + active PUBG Graphic Style preset.
 */
export function computePubgAtmosphere(
  config: LevelConfig,
  style: PubgGraphicStyle,
): CalibratedAtmosphere {
  const atm = config.atmosphere;
  const preset = getPubgStylePreset(style);
  const isNight = atm.exposure < 0.96;

  const skyTop = new THREE.Color(atm.skyTop);
  const skyMid = new THREE.Color(atm.skyMid);
  const skyHorizon = new THREE.Color(atm.skyHorizon);
  const skyBottom = new THREE.Color(atm.skyBottom);
  const fogColor = new THREE.Color(atm.fogColor);
  const hemiSky = new THREE.Color(atm.hemiSky);
  const hemiGround = new THREE.Color(atm.hemiGround);
  const sunColor = new THREE.Color(atm.sunColor);
  const rimColor = new THREE.Color(atm.rimColor);

  if (!isNight) {
    const zenithTarget = new THREE.Color(preset.skyZenithTint);
    const horizonTarget = new THREE.Color(preset.skyHorizonTint);

    skyTop.lerp(zenithTarget, preset.skyCoolBlend * 0.82);
    skyMid.lerp(zenithTarget, preset.skyCoolBlend * 0.48);
    skyHorizon.lerp(horizonTarget, preset.skyCoolBlend * 0.56);
    fogColor.lerp(horizonTarget, preset.skyCoolBlend * 0.45);
    hemiSky.lerp(new THREE.Color(0x9ac6f2), preset.skyCoolBlend * 0.55);
    hemiGround.lerp(new THREE.Color(0x5c4f41), preset.skyCoolBlend * 0.35);
    // Crisp realistic sunlight (less orange wash, cleaner white-gold beam)
    sunColor.lerp(new THREE.Color(0xfff1d8), preset.skyCoolBlend * 0.42);
    rimColor.lerp(new THREE.Color(0xbcd8f8), preset.skyCoolBlend * 0.4);
  } else {
    // Night / twilight maps get sharper moonlight & atmospheric blue contrast
    hemiSky.lerp(new THREE.Color(0x5c7eb8), 0.2);
    rimColor.lerp(new THREE.Color(0x88b0ee), 0.25);
  }

  return {
    fogColor: fogColor.getHex(),
    fogDensity: THREE.MathUtils.clamp(atm.fogDensity * preset.fogDensityMult, 0.0028, 0.018),
    sunColor: sunColor.getHex(),
    sunIntensity: atm.sunIntensity * preset.sunIntensityMult,
    hemiSky: hemiSky.getHex(),
    hemiGround: hemiGround.getHex(),
    hemiIntensity: atm.hemiIntensity * preset.hemiIntensityMult,
    rimColor: rimColor.getHex(),
    rimIntensity: atm.rimIntensity * preset.rimIntensityMult,
    exposure: THREE.MathUtils.clamp(atm.exposure * preset.exposureMult, 0.78, 1.24),
    skyTopHex: `#${skyTop.getHexString()}`,
    skyMidHex: `#${skyMid.getHexString()}`,
    skyHorizonHex: `#${skyHorizon.getHexString()}`,
    skyBottomHex: `#${skyBottom.getHexString()}`,
    isNight,
  };
}

/**
 * Generates a high-clarity PUBG-style realistic atmospheric sky texture with
 * zenith-to-horizon Rayleigh gradient, sunlit stratocumulus clouds with shaded
 * undersides, subtle distant mountain/treeline silhouette ridge, and crisp sun corona.
 */
export function buildPubgSkyGradientTexture(
  config: LevelConfig,
  style: PubgGraphicStyle,
): THREE.CanvasTexture {
  const cal = computePubgAtmosphere(config, style);
  const w = 1024;
  const h = 512;
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = w;
  skyCanvas.height = h;
  const sctx = skyCanvas.getContext('2d');

  if (sctx) {
    // 1. Atmospheric sky gradient
    const grad = sctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, cal.skyTopHex);
    grad.addColorStop(0.28, cal.skyMidHex);
    grad.addColorStop(0.49, cal.skyHorizonHex);
    grad.addColorStop(0.56, cal.skyHorizonHex);
    grad.addColorStop(1.0, cal.skyBottomHex);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, w, h);

    // 2. Crisp atmospheric Rayleigh scattering sun glow aligned roughly with sun azimuth
    const sunAz = Math.atan2(config.atmosphere.sunPos[2], config.atmosphere.sunPos[0]);
    const sunU = (((sunAz / (Math.PI * 2)) % 1) + 1) % 1;
    const glowX = w * sunU;
    const glowY = h * (cal.isNight ? 0.34 : 0.43);

    const drawGlowAt = (cx: number) => {
      const glow = sctx.createRadialGradient(cx, glowY, 6, cx, glowY, w * 0.3);
      glow.addColorStop(
        0,
        cal.isNight ? 'rgba(155, 185, 245, 0.32)' : 'rgba(255, 250, 232, 0.56)',
      );
      glow.addColorStop(
        0.28,
        cal.isNight ? 'rgba(105, 136, 205, 0.16)' : 'rgba(255, 240, 204, 0.24)',
      );
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sctx.fillStyle = glow;
      sctx.fillRect(0, 0, w, h);
    };
    drawGlowAt(glowX);
    if (glowX < w * 0.3) drawGlowAt(glowX + w);
    if (glowX > w * 0.7) drawGlowAt(glowX - w);

    // Deterministic seeded PRNG per map
    let seed = (config.id * 9301 + 49297) % 233280;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    // 3. High-altitude cirrus wisps + mid-altitude volumetric stratocumulus clouds
    for (let i = 0; i < 34; i++) {
      const cx = rand() * w;
      const cy = h * (0.12 + rand() * 0.32);
      const rx = 44 + rand() * 112;
      const ry = 7 + rand() * 18;
      const alpha = cal.isNight ? 0.06 + rand() * 0.07 : 0.15 + rand() * 0.22;

      // Soft shaded cloud base (PUBG realistic volumetric cloud look)
      const baseGrad = sctx.createRadialGradient(cx, cy + ry * 0.22, 2, cx, cy + ry * 0.22, rx);
      baseGrad.addColorStop(
        0,
        cal.isNight
          ? `rgba(62, 78, 118, ${(alpha * 0.72).toFixed(3)})`
          : `rgba(138, 156, 178, ${(alpha * 0.52).toFixed(3)})`,
      );
      baseGrad.addColorStop(1, 'rgba(140, 158, 180, 0)');
      sctx.save();
      sctx.translate(cx, cy + ry * 0.22);
      sctx.scale(1, (ry * 0.85) / rx);
      sctx.fillStyle = baseGrad;
      sctx.beginPath();
      sctx.arc(0, 0, rx, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();

      // Sunlit bright cloud crown
      const topGrad = sctx.createRadialGradient(cx, cy - ry * 0.12, 2, cx, cy, rx);
      topGrad.addColorStop(
        0,
        cal.isNight
          ? `rgba(164, 184, 224, ${alpha.toFixed(3)})`
          : `rgba(255, 253, 248, ${alpha.toFixed(3)})`,
      );
      topGrad.addColorStop(0.55, cal.isNight ? 'rgba(140, 160, 200, 0.05)' : 'rgba(246, 250, 255, 0.09)');
      topGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sctx.save();
      sctx.translate(cx, cy);
      sctx.scale(1, ry / rx);
      sctx.fillStyle = topGrad;
      sctx.beginPath();
      sctx.arc(0, 0, rx, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
    }

    // 4. Distant PUBG-style hazy mountain / treeline horizon silhouette ridge
    const horizonY = h * 0.518;
    const ridgeLayers = [
      {
        amp: 19,
        freqA: 3,
        freqB: 7,
        phase: config.id * 0.9,
        color: cal.isNight ? 'rgba(28, 38, 62, 0.55)' : 'rgba(116, 138, 158, 0.32)',
      },
      {
        amp: 11,
        freqA: 5,
        freqB: 13,
        phase: config.id * 1.7 + 1.2,
        color: cal.isNight ? 'rgba(20, 28, 46, 0.68)' : 'rgba(92, 114, 126, 0.42)',
      },
    ];
    for (const layer of ridgeLayers) {
      sctx.beginPath();
      sctx.moveTo(0, horizonY + 46);
      for (let x = 0; x <= w; x += 8) {
        const u = (x / w) * Math.PI * 2;
        const ridge =
          Math.sin(u * layer.freqA + layer.phase) * layer.amp * 0.55 +
          Math.cos(u * layer.freqB - layer.phase * 0.6) * layer.amp * 0.32 +
          Math.sin(u * (layer.freqB + 4) + layer.phase * 1.4) * layer.amp * 0.13;
        sctx.lineTo(x, horizonY - Math.max(0, ridge + layer.amp * 0.42));
      }
      sctx.lineTo(w, horizonY + 46);
      sctx.closePath();
      sctx.fillStyle = layer.color;
      sctx.fill();
    }

    // Soft atmospheric mist band blending ridge foot seamlessly into fog
    const mistGrad = sctx.createLinearGradient(0, horizonY - 12, 0, horizonY + 34);
    mistGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    mistGrad.addColorStop(0.55, cal.skyHorizonHex);
    mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sctx.globalAlpha = 0.52;
    sctx.fillStyle = mistGrad;
    sctx.fillRect(0, horizonY - 12, w, 46);
    sctx.globalAlpha = 1;

    // 5. Crisp starfield for night / stadium evening maps
    if (cal.isNight) {
      for (let s = 0; s < 140; s++) {
        const sx = rand() * w;
        const sy = rand() * h * 0.44;
        const r = 0.6 + rand() * 1.3;
        const a = 0.35 + rand() * 0.62;
        sctx.fillStyle = `rgba(235, 245, 255, ${a.toFixed(2)})`;
        sctx.beginPath();
        sctx.arc(sx, sy, r, 0, Math.PI * 2);
        sctx.fill();
      }
    }
  }

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.RepeatWrapping;
  skyTex.needsUpdate = true;
  return skyTex;
}
