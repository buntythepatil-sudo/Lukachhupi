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
  getBoxGeo,
  getTiledBumpTexture,
  getTiledCanvasTexture,
  makeSignTexture,
  markLodDetail,
} from './modernMapHelpers';

// ============================================================================
// HIGH-FIDELITY PROCEDURAL PBR TEXTURE & MATERIAL LIBRARY (LEVELS 29 & 30)
// ============================================================================

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * 512px European Venetian fan-pattern cobblestone PBR material with matching
 * mortar-groove bump map and realistic specular grazing sharpness.
 */
function createVenetianCobbleMaterial(
  baseHex = '#cfc3b0',
  mortarHex = '#8d806f',
  repeat = 14,
): THREE.MeshStandardMaterial {
  const colorTex = getTiledCanvasTexture(
    `venice_cobble_512_${baseHex}_${mortarHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, 0, w, h);

      const rows = 16;
      const cols = 12;
      const rowH = h / rows;
      const colW = w / cols;
      let seed = 199529;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const baseCol = new THREE.Color(baseHex);
      const hsl = { h: 0, s: 0, l: 0 };
      baseCol.getHSL(hsl);
      const tmp = new THREE.Color();

      for (let r = 0; r < rows; r++) {
        const stagger = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const sx = c * colW + stagger + 2;
          const sy = r * rowH + 2;
          const sw = colW - 4;
          const sh = rowH - 4;

          const lShift = (rand() - 0.5) * 0.12;
          const sShift = (rand() - 0.5) * 0.06;
          tmp.setHSL(
            hsl.h + (rand() - 0.5) * 0.015,
            THREE.MathUtils.clamp(hsl.s + sShift, 0, 1),
            THREE.MathUtils.clamp(hsl.l + lShift, 0.15, 0.92),
          );
          ctx.fillStyle = `#${tmp.getHexString()}`;
          drawRoundedRectPath(ctx, sx, sy, sw, sh, 5);
          ctx.fill();

          // Warm sunlit top bevel edge on each stone
          ctx.strokeStyle = 'rgba(255,248,236,0.28)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Subtle mineral speckle
          ctx.fillStyle = 'rgba(40,34,26,0.08)';
          ctx.fillRect(sx + sw * 0.25, sy + sh * 0.55, sw * 0.4, 2);
        }
      }
    },
    repeat,
    repeat,
    512,
  );
  colorTex.anisotropy = 8;

  const bumpTex = getTiledBumpTexture(
    `venice_cobble_bump_512`,
    (ctx, w, h) => {
      ctx.fillStyle = '#242424';
      ctx.fillRect(0, 0, w, h);
      const rows = 16;
      const cols = 12;
      const rowH = h / rows;
      const colW = w / cols;
      for (let r = 0; r < rows; r++) {
        const stagger = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const sx = c * colW + stagger + 2.5;
          const sy = r * rowH + 2.5;
          const grad = ctx.createLinearGradient(sx, sy, sx, sy + rowH - 5);
          grad.addColorStop(0, '#f2f2f2');
          grad.addColorStop(0.5, '#d0d0d0');
          grad.addColorStop(1, '#8c8c8c');
          ctx.fillStyle = grad;
          drawRoundedRectPath(ctx, sx, sy, colW - 5, rowH - 5, 5);
          ctx.fill();
        }
      }
    },
    repeat,
    repeat,
    512,
  );
  bumpTex.anisotropy = 8;

  return new THREE.MeshStandardMaterial({
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: 0.06,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.95,
  });
}

/**
 * Weathered Venetian Renaissance stucco wall PBR material with subtle water patina,
 * plaster grain, and Istrian stone trim veins.
 */
function createVenetianPlasterMaterial(
  baseHex: string,
  patinaHex: string,
  repeat = 4,
): THREE.MeshStandardMaterial {
  const tex = getTiledCanvasTexture(
    `venice_stucco_${baseHex}_${patinaHex}`,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);

      // Soft Mediterranean sunlit fresco patches
      let seed = baseHex.charCodeAt(1) * 997 + 41;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 42; i++) {
        const cx = rand() * w;
        const cy = rand() * h;
        const r = 18 + rand() * 56;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255,244,225,0.14)' : 'rgba(92,52,32,0.1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }

      // Subtle architectural limestone course lines
      ctx.strokeStyle = 'rgba(255,250,240,0.14)';
      ctx.lineWidth = 2;
      for (let y = 64; y < h; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Lower canal-side stone patina band
      const baseGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
      baseGrad.addColorStop(0, 'rgba(0,0,0,0)');
      baseGrad.addColorStop(1, patinaHex);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.globalAlpha = 1;
    },
    repeat,
    repeat,
    512,
  );
  tex.anisotropy = 8;

  const bump = getTiledBumpTexture(
    `venice_stucco_bump`,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      let s = 31337;
      const rnd = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 650; i++) {
        const v = Math.floor(105 + rnd() * 55);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 14, 3 + rnd() * 8);
      }
    },
    repeat,
    repeat,
    256,
  );

  return new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: bump,
    bumpScale: 0.045,
    roughness: 0.76,
    metalness: 0.02,
    envMapIntensity: 0.85,
  });
}

/**
 * Shimmering Adriatic turquoise-emerald lagoon water with clearcoat specular reflection
 * and high-res scrolling caustic wave maps.
 */
function createCinematicCanalWaterMaterial(): THREE.MeshPhysicalMaterial {
  const colorTex = getTiledCanvasTexture(
    'venice_adriatic_water_512',
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0d6f7a');
      grad.addColorStop(0.5, '#13828c');
      grad.addColorStop(1, '#0b5e6b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Luminous golden-sunset caustic shimmer bands
      for (let i = 0; i < 44; i++) {
        const y = (i / 44) * h;
        const amp = 6 + (i % 4) * 3;
        ctx.strokeStyle =
          i % 3 === 0
            ? 'rgba(255, 224, 168, 0.28)'
            : 'rgba(130, 232, 238, 0.22)';
        ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.8;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const wy = y + Math.sin((x / w) * Math.PI * 4 + i * 0.9) * amp;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    },
    10,
    3,
    512,
  );
  colorTex.anisotropy = 8;

  const waveBump = getTiledBumpTexture(
    'venice_water_wave_bump_512',
    (ctx, w, h) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 64; i++) {
        const y = (i / 64) * h;
        ctx.strokeStyle = i % 2 === 0 ? '#e8e8e8' : '#3a3a3a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const wy = y + Math.sin((x / w) * Math.PI * 6 + i * 0.7) * 5;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    },
    14,
    5,
    512,
  );

  const mat = new THREE.MeshPhysicalMaterial({
    map: colorTex,
    bumpMap: waveBump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.94,
  });
  mat.userData.pubgSkip = true;
  return mat;
}

/**
 * High-resolution 512px Rain-Kissed Wet Shibuya Asphalt with puddle roughness variation
 * and crisp white Tokyo lane markings + specular clearcoat sheen.
 */
function createWetTokyoAsphaltMaterial(repeat = 10): THREE.MeshPhysicalMaterial {
  const colorTex = getTiledCanvasTexture(
    'tokyo_wet_asphalt_512',
    (ctx, w, h) => {
      ctx.fillStyle = '#232833';
      ctx.fillRect(0, 0, w, h);

      let seed = 301995;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      // Fine tarmac aggregate grain
      for (let i = 0; i < 2400; i++) {
        const v = Math.floor(26 + rand() * 34);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
        ctx.fillRect(rand() * w, rand() * h, 2, 2);
      }

      // Subtle reflective rain-puddle dark sheen patches with neon tint reflections
      const puddleTints = [
        'rgba(56, 189, 248, 0.12)',
        'rgba(244, 114, 182, 0.11)',
        'rgba(250, 204, 21, 0.09)',
      ];
      for (let p = 0; p < 14; p++) {
        const px = rand() * w;
        const py = rand() * h;
        const rx = 26 + rand() * 64;
        const ry = 18 + rand() * 44;
        const g = ctx.createRadialGradient(px, py, 2, px, py, rx);
        g.addColorStop(0, puddleTints[p % puddleTints.length]);
        g.addColorStop(0.65, 'rgba(14, 18, 28, 0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    repeat,
    repeat,
    512,
  );
  colorTex.anisotropy = 8;

  // Puddle roughness map: dark = mirror-wet puddle (0.12), bright = damp tarmac (0.72)
  const roughTex = getTiledBumpTexture(
    'tokyo_wet_asphalt_rough_512',
    (ctx, w, h) => {
      ctx.fillStyle = '#b4b4b4';
      ctx.fillRect(0, 0, w, h);
      let s = 301995;
      const rnd = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let p = 0; p < 16; p++) {
        const px = rnd() * w;
        const py = rnd() * h;
        const r = 24 + rnd() * 62;
        const g = ctx.createRadialGradient(px, py, 3, px, py, r);
        g.addColorStop(0, '#1e1e1e');
        g.addColorStop(0.65, '#464646');
        g.addColorStop(1, '#b4b4b4');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeat,
    repeat,
    512,
  );

  const mat = new THREE.MeshPhysicalMaterial({
    map: colorTex,
    roughnessMap: roughTex,
    bumpMap: roughTex,
    bumpScale: 0.025,
    roughness: 0.85,
    metalness: 0.12,
    clearcoat: 0.68,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.65,
  });
  mat.userData.pubgSkip = true;
  return mat;
}

/**
 * Custom 1024px Shibuya Scramble Crossing intersection surface with crisp diagonal
 * and orthogonal white pedestrian zebra stripes + subtle wet rain-slick sheen.
 */
function createShibuyaScrambleTexture(): THREE.CanvasTexture {
  const tex = getTiledCanvasTexture(
    'shibuya_scramble_1024',
    (ctx, w, h) => {
      ctx.fillStyle = '#1e2533';
      ctx.fillRect(0, 0, w, h);

      // Subtle wet asphalt sheen streaks
      const sheen = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.55);
      sheen.addColorStop(0, 'rgba(0, 212, 255, 0.14)');
      sheen.addColorStop(0.52, 'rgba(255, 77, 148, 0.08)');
      sheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      // Helper to draw crisp zebra stripe band between two points
      const drawZebra = (
        cx: number,
        cy: number,
        len: number,
        bandW: number,
        angleRad: number,
        stripes: number,
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angleRad);
        const step = len / stripes;
        ctx.fillStyle = '#f8fafc';
        for (let i = 0; i < stripes; i++) {
          const x = -len * 0.5 + i * step + step * 0.22;
          ctx.fillRect(x, -bandW * 0.5, step * 0.56, bandW);
        }
        ctx.restore();
      };

      // 4 perimeter crosswalks + iconic central X-diagonal Shibuya Scramble crosswalks!
      drawZebra(w * 0.5, h * 0.13, w * 0.58, h * 0.1, 0, 12);
      drawZebra(w * 0.5, h * 0.87, w * 0.58, h * 0.1, 0, 12);
      drawZebra(w * 0.13, h * 0.5, h * 0.58, w * 0.1, Math.PI / 2, 12);
      drawZebra(w * 0.87, h * 0.5, h * 0.58, w * 0.1, Math.PI / 2, 12);
      drawZebra(w * 0.5, h * 0.5, w * 0.72, h * 0.11, Math.PI / 4, 14);
      drawZebra(w * 0.5, h * 0.5, w * 0.72, h * 0.11, -Math.PI / 4, 14);

      // Crisp amber-gold Japanese tactile road border lines
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.strokeRect(22, 22, w - 44, h - 44);
    },
    1,
    1,
    1024,
  );
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates high-impact glowing 512px procedural Tokyo LED Billboard material
 * (stays vivid and luminous across all PUBG graphic presets via pubgSkip).
 */
function createTokyoBillboardMaterial(
  key: string,
  headline: string,
  subline: string,
  bgTop: string,
  bgBottom: string,
  accentHex: string,
  neonHex: string,
): { mat: THREE.MeshStandardMaterial; tex: THREE.CanvasTexture } {
  const tex = getTiledCanvasTexture(
    `tokyo_billboard_${key}`,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(1, bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Diagonal futuristic light beams
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.2);
      ctx.lineTo(w * 0.65, 0);
      ctx.lineTo(w * 0.85, 0);
      ctx.lineTo(w * 0.2, h);
      ctx.closePath();
      ctx.fill();

      // Equalizer / cyber graphic bars along bottom
      for (let i = 0; i < 16; i++) {
        const bh = 22 + ((i * 37) % 58);
        ctx.fillStyle = i % 2 === 0 ? accentHex : neonHex;
        ctx.globalAlpha = 0.78;
        ctx.fillRect(18 + i * 30, h - bh - 18, 18, bh);
      }
      ctx.globalAlpha = 1;

      // Glowing neon outer border
      ctx.strokeStyle = neonHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);

      // Crisp bold typography
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 72px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = neonHex;
      ctx.shadowBlur = 18;
      ctx.fillText(headline, w * 0.5, h * 0.36, w - 56);

      ctx.shadowBlur = 10;
      ctx.fillStyle = accentHex;
      ctx.font = '700 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(subline, w * 0.5, h * 0.62, w - 56);
      ctx.shadowBlur = 0;

      // Subtle LED pixel scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let y = 0; y < h; y += 6) {
        ctx.fillRect(0, y, w, 2);
      }
    },
    1,
    1,
    512,
  );
  tex.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.1,
  });
  mat.userData.pubgSkip = true;
  return { mat, tex };
}

/**
 * Generates high-resolution Tokyo skyscraper glass curtain-wall PBR texture
 * with illuminated twilight office grids and metallic mullions.
 */
function createSkyscraperFacadeMaterial(
  key: string,
  glassTint: string,
  warmWindowHex: string,
  coolWindowHex: string,
  repeatX = 3,
  repeatY = 6,
): THREE.MeshPhysicalMaterial {
  const tex = getTiledCanvasTexture(
    `tokyo_tower_facade_${key}`,
    (ctx, w, h) => {
      ctx.fillStyle = glassTint;
      ctx.fillRect(0, 0, w, h);

      const cols = 8;
      const rows = 12;
      const cw = w / cols;
      const rh = h / rows;
      let s = key.charCodeAt(0) * 811 + 59;
      const rnd = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = rnd();
          if (lit > 0.36) {
            ctx.fillStyle = lit > 0.68 ? warmWindowHex : coolWindowHex;
            ctx.globalAlpha = 0.45 + rnd() * 0.5;
          } else {
            ctx.fillStyle = '#0e1726';
            ctx.globalAlpha = 0.72;
          }
          ctx.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 8);
        }
      }
      ctx.globalAlpha = 1;

      // Crisp aluminum curtain-wall mullions
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, h);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * rh);
        ctx.lineTo(w, r * rh);
        ctx.stroke();
      }
    },
    repeatX,
    repeatY,
    512,
  );
  tex.anisotropy = 8;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.58,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.7,
  });
  mat.userData.pubgSkip = true;
  return mat;
}

// Reusable scratch objects (zero-GC in animation loops)
const _tmpObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();

// ============================================================================
// LEVEL 29: VENICE GRAND CANAL – ITALY (RIALTO BRIDGE, GONDOLAS & PALAZZI)
// ============================================================================
export function buildVeniceGrandCanalMap(_textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#7b828d');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Authentic Venetian Warm-vs-Cool 60-30-10 PBR Palette: cool grey basalt masegni & bright Istrian marble vs terracotta palazzi & emerald canal
  const cobbleGroundMat = createVenetianCobbleMaterial('#7b828d', '#4e5560', 18);
  const istrianMarbleMat = createMarbleTileMaterial('#f5f3ee', '#d8d5ce', 12);
  const bridgeStepMarbleMat = createArchitecturalStoneMaterial('#f2efe8', '#d4d0c7', 8);
  const canalWaterMat = createCinematicCanalWaterMaterial();
  const terracottaRoofMat = createArchitecturalStoneMaterial('#a8462c', '#7c2e1b', 6);
  const stuccoOchreMat = createVenetianPlasterMaterial('#e2a854', '#7a562a', 4);
  const stuccoCoralMat = createVenetianPlasterMaterial('#d46a4e', '#6e3628', 4);
  const stuccoRoseMat = createVenetianPlasterMaterial('#cf747e', '#69363e', 4);
  const stuccoCreamMat = createVenetianPlasterMaterial('#f0e8d8', '#8a806f', 4);
  const darkWalnutWoodMat = createArchitecturalWoodMaterial('#5c3922', '#3d2414', 4);
  const greenShutterMat = new THREE.MeshStandardMaterial({
    color: 0x1b543f,
    roughness: 0.56,
    metalness: 0.06,
  });
  const wroughtIronMat = createArchitecturalMetalMaterial('#1f2630', 0.84, 0.28);
  const brassGoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b64c,
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.55,
    envMapIntensity: 1.65,
  });
  brassGoldMat.userData.pubgSkip = true;
  const gondolaLacquerMat = new THREE.MeshPhysicalMaterial({
    color: 0x141820,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.65,
  });
  const velvetCrimsonMat = new THREE.MeshPhysicalMaterial({
    color: 0xb81d33,
    roughness: 0.8,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xff7d8a),
    sheenRoughness: 0.45,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: 0xffc04d,
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  lanternGlowMat.userData.pubgSkip = true;
  const gardenLawnMat = createNaturalLawnMaterial('#2e6e3e', '#1e4d2b', 10);
  const hedgeMat = createNaturalLawnMaterial('#1c522c', '#12381d', 6);
  const flowerRedMat = new THREE.MeshStandardMaterial({ color: 0xd9384a, roughness: 0.58 });
  const flowerGoldMat = new THREE.MeshStandardMaterial({ color: 0xf4b63d, roughness: 0.58 });

  // Ground Piazza Cobblestones
  addGroundPlane(ctx, 138, cobbleGroundMat);

  // ---- GRAND CANAL WATERWAY CUTTING EAST-WEST (z = -24.5 .. -15.5) ----
  const canalCenterZ = -20.0;
  const canalWater = new THREE.Mesh(new THREE.PlaneGeometry(148, 10.6), canalWaterMat);
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(0, 0.08, canalCenterZ);
  ctx.group.add(canalWater);
  ctx.minimapLayout.waterRects = [
    { x: 0, z: canalCenterZ, width: 136, length: 9.4, rotY: 0 },
  ];

  // Ground-level canal water blocker (y = 0..1.95m): blocks walking into water,
  // while players crossing Rialto Bridge (y = 3.2m) & West Footbridge (y = 2.4m) glide freely above!
  ctx.boxes.push({
    minX: -60,
    maxX: 60,
    minZ: -24.6,
    maxZ: -15.4,
    minY: 0,
    topY: 1.95,
    blocksSight: false,
  });

  // Istrian Marble Quayside Embankments & Carved Stone Balustrades on Both Canal Banks
  // Openings cleanly left ONLY at Rialto Bridge (x = -3.8..+3.8) and West Footbridge (x = -26.4..-21.6)
  const bankSegments: Array<[number, number, number]> = [
    // [centerX, width, z]
    [-36.2, 19.2, -15.1], // South bank far-west
    [-12.7, 17.6, -15.1], // South bank mid-west
    [24.4, 41.2, -15.1],  // South bank east
    [-36.2, 19.2, -24.9], // North bank far-west
    [-12.7, 17.6, -24.9], // North bank mid-west
    [24.4, 41.2, -24.9],  // North bank east
  ];
  for (const [bx, bw, bz] of bankSegments) {
    addSolidBox(ctx, bx, 0.54, bz, bw, 1.08, 0.55, istrianMarbleMat, {
      minY: 0,
      topY: 1.08,
      blocksSight: false,
    });
    // Sculpted bronze coping rail on marble embankment
    const rail = markLodDetail(
      new THREE.Mesh(getBoxGeo(bw, 0.08, 0.16), brassGoldMat),
      56,
    );
    rail.position.set(bx, 1.12, bz);
    ctx.group.add(rail);
  }

  // Striped Venetian Barber-Pole Mooring Pali rising from the Grand Canal
  const paliStripeTex = getTiledCanvasTexture(
    'venice_pali_stripe',
    (c2d, w, h) => {
      c2d.fillStyle = '#f8f4ea';
      c2d.fillRect(0, 0, w, h);
      c2d.fillStyle = '#b91c1c';
      for (let i = -h; i < w + h; i += 48) {
        c2d.beginPath();
        c2d.moveTo(i, 0);
        c2d.lineTo(i + 22, 0);
        c2d.lineTo(i + 22 - h, h);
        c2d.lineTo(i - h, h);
        c2d.closePath();
        c2d.fill();
      }
    },
    1,
    2,
    256,
  );
  const paliMat = new THREE.MeshStandardMaterial({
    map: paliStripeTex,
    roughness: 0.45,
    metalness: 0.08,
  });
  const paliGeo = new THREE.CylinderGeometry(0.16, 0.19, 3.0, 10);
  const finialGeo = new THREE.SphereGeometry(0.22, 10, 8);
  for (const [px, pz] of [
    [-14.5, -16.4],
    [-11.2, -16.4],
    [10.8, -16.4],
    [15.6, -16.4],
    [24.2, -16.4],
    [-15.2, -23.6],
    [12.4, -23.6],
    [22.5, -23.6],
    [-33.5, -16.4],
    [-33.5, -23.6],
  ] as Array<[number, number]>) {
    const post = new THREE.Mesh(paliGeo, paliMat);
    post.position.set(px, 1.2, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(finialGeo, brassGoldMat);
    cap.position.set(px, 2.75, pz);
    ctx.group.add(post, cap);
  }

  // ---- COMPOSITE ANIMATED VENETIAN GONDOLAS (3 handcrafted gondolas gliding on the canal) ----
  const buildGondola = (startX: number, z: number, facingEast: boolean): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(startX, 0.14, z);
    if (!facingEast) g.rotation.y = Math.PI;

    // Tapered sleek lacquered hull (3-part curved profile)
    const midHull = new THREE.Mesh(getBoxGeo(4.4, 0.52, 1.38), gondolaLacquerMat);
    midHull.position.set(0, 0.28, 0);
    midHull.castShadow = true;
    const bowHull = new THREE.Mesh(getBoxGeo(1.75, 0.44, 0.96), gondolaLacquerMat);
    bowHull.position.set(2.75, 0.42, 0);
    bowHull.rotation.z = 0.16;
    const sternHull = new THREE.Mesh(getBoxGeo(1.65, 0.44, 0.96), gondolaLacquerMat);
    sternHull.position.set(-2.7, 0.42, 0);
    sternHull.rotation.z = -0.15;

    // Gold gunwale trim & velvet passenger armchairs
    const trimL = new THREE.Mesh(getBoxGeo(4.3, 0.08, 0.08), brassGoldMat);
    trimL.position.set(0, 0.56, 0.68);
    const trimR = new THREE.Mesh(getBoxGeo(4.3, 0.08, 0.08), brassGoldMat);
    trimR.position.set(0, 0.56, -0.68);

    const seatBase = new THREE.Mesh(getBoxGeo(1.45, 0.36, 1.05), velvetCrimsonMat);
    seatBase.position.set(-0.2, 0.48, 0);
    const seatBack = new THREE.Mesh(getBoxGeo(0.24, 0.72, 1.08), velvetCrimsonMat);
    seatBack.position.set(-0.85, 0.78, 0);
    const carpet = new THREE.Mesh(getBoxGeo(1.9, 0.05, 0.92), velvetCrimsonMat);
    carpet.position.set(0.9, 0.54, 0);

    // Ornate silver ferro prow ornament & warm brass bow lantern
    const ferroPost = new THREE.Mesh(getBoxGeo(0.12, 1.15, 0.18), createArchitecturalMetalMaterial('#e2e8f0', 0.94, 0.14));
    ferroPost.position.set(3.52, 0.95, 0);
    ferroPost.rotation.z = -0.2;
    const ferroBlade = new THREE.Mesh(getBoxGeo(0.45, 0.24, 0.08), createArchitecturalMetalMaterial('#f1f5f9', 0.95, 0.12));
    ferroBlade.position.set(3.7, 1.44, 0);
    const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), brassGoldMat);
    lanternPole.position.set(2.3, 0.95, 0.48);
    const lanternGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lanternGlowMat);
    lanternGlobe.position.set(2.3, 1.42, 0.48);

    g.add(
      midHull,
      bowHull,
      sternHull,
      trimL,
      trimR,
      seatBase,
      seatBack,
      carpet,
      ferroPost,
      ferroBlade,
      lanternPole,
      lanternGlobe,
    );
    ctx.group.add(g);
    return g;
  };

  const gondolaMain = buildGondola(14, -18.4, true);
  const gondolaWest = buildGondola(-12, -21.8, false);
  const gondolaEast = buildGondola(31, -21.4, false);

  // ---- HERO LANDMARK 1: WALKABLE MARBLE RIALTO BRIDGE (x = 0, z = -20, floorY = 3.2m) ----
  const rialtoY = 3.2;
  const rialtoDeckW = 7.6;
  const rialtoDeckD = 10.6;

  // Walkable Rialto Marble Bridge Deck spanning over the Grand Canal
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: canalCenterZ,
    w: rialtoDeckW,
    d: rialtoDeckD,
    floorY: rialtoY,
    thickness: 0.38,
    mat: istrianMarbleMat,
  });

  // Sculpted Graceful Marble Bridge Arch Ribs underneath the deck (spanning East-West view!)
  for (const side of [-1, 1]) {
    const archRibbon = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.42, 10, 26, Math.PI),
      istrianMarbleMat,
    );
    archRibbon.position.set(side * (rialtoDeckW * 0.5 - 0.35), 0.1, canalCenterZ);
    archRibbon.rotation.y = Math.PI / 2;
    archRibbon.scale.set(1.06, 0.58, 1);
    archRibbon.castShadow = true;
    ctx.group.add(archRibbon);

    // Ornate carved marble side parapet walls on the Rialto Bridge (prevent falling off sides!)
    addSolidBox(
      ctx,
      side * (rialtoDeckW * 0.5 - 0.22),
      rialtoY + 0.58,
      canalCenterZ,
      0.44,
      1.16,
      rialtoDeckD,
      istrianMarbleMat,
      { minY: rialtoY, topY: rialtoY + 1.16, blocksSight: false },
    );

    // Classical Rialto Double-Portico Colonnade Pillars & Pediment Crown on both sides!
    for (const pz of [-23.4, -21.2, -18.8, -16.6]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.21, 3.1, 10),
        istrianMarbleMat,
      );
      col.position.set(side * (rialtoDeckW * 0.5 - 0.34), rialtoY + 1.55, pz);
      col.castShadow = true;
      ctx.group.add(col);
    }
    const entablature = new THREE.Mesh(
      getBoxGeo(0.7, 0.48, 8.2),
      istrianMarbleMat,
    );
    entablature.position.set(side * (rialtoDeckW * 0.5 - 0.34), rialtoY + 3.28, canalCenterZ);
    entablature.castShadow = true;
    const pediment = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 1.25, 4),
      terracottaRoofMat,
    );
    pediment.position.set(side * (rialtoDeckW * 0.5 - 0.34), rialtoY + 4.05, canalCenterZ);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(0.55, 1, 2.2);
    ctx.group.add(entablature, pediment);

    // Glowing Venetian Brass Bridge Lanterns crowning all 4 bridge corners
    for (const lz of [-24.6, -15.4]) {
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 8), wroughtIronMat);
      lPost.position.set(side * (rialtoDeckW * 0.5 - 0.26), rialtoY + 1.85, lz);
      const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lanternGlowMat);
      lBulb.position.set(side * (rialtoDeckW * 0.5 - 0.26), rialtoY + 2.68, lz);
      ctx.group.add(lPost, lBulb);
    }
  }

  // Twin Grand Marble Stairways climbing cleanly up to Rialto Bridge from South & North banks
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -9.3,
    startY: 0,
    endY: rialtoY,
    width: 6.4,
    runLength: 5.4,
    axis: '-z',
    steps: 14,
    stepMat: bridgeStepMarbleMat,
    railMat: istrianMarbleMat,
  });
  buildWalkableStairs(ctx, {
    startX: 0,
    startZ: -30.7,
    startY: 0,
    endY: rialtoY,
    width: 6.4,
    runLength: 5.4,
    axis: '+z',
    steps: 14,
    stepMat: bridgeStepMarbleMat,
    railMat: istrianMarbleMat,
  });
  ctx.buildings.push({ x: 0, z: canalCenterZ, width: rialtoDeckW, depth: 18, rotY: 0, kind: 'bridge' });

  // ---- SECONDARY WALKABLE VENETIAN FOOTBRIDGE (West, x = -24, z = -20, floorY = 2.4m) ----
  const westBridgeX = -24;
  const westBridgeY = 2.4;
  buildElevatedFloorSlab(ctx, {
    x: westBridgeX,
    z: canalCenterZ,
    w: 4.4,
    d: 10.6,
    floorY: westBridgeY,
    thickness: 0.34,
    mat: darkWalnutWoodMat,
  });
  for (const side of [-1, 1]) {
    const wArch = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.24, 8, 22, Math.PI),
      wroughtIronMat,
    );
    wArch.position.set(westBridgeX + side * 2.0, 0.1, canalCenterZ);
    wArch.rotation.y = Math.PI / 2;
    wArch.scale.set(1.04, 0.44, 1);
    ctx.group.add(wArch);

    addSolidBox(
      ctx,
      westBridgeX + side * 2.05,
      westBridgeY + 0.54,
      canalCenterZ,
      0.26,
      1.08,
      10.6,
      wroughtIronMat,
      { minY: westBridgeY, topY: westBridgeY + 1.08, blocksSight: false },
    );
  }
  buildWalkableStairs(ctx, {
    startX: westBridgeX,
    startZ: -10.5,
    startY: 0,
    endY: westBridgeY,
    width: 3.8,
    runLength: 4.2,
    axis: '-z',
    steps: 11,
    stepMat: bridgeStepMarbleMat,
    railMat: wroughtIronMat,
  });
  buildWalkableStairs(ctx, {
    startX: westBridgeX,
    startZ: -29.5,
    startY: 0,
    endY: westBridgeY,
    width: 3.8,
    runLength: 4.2,
    axis: '+z',
    steps: 11,
    stepMat: bridgeStepMarbleMat,
    railMat: wroughtIronMat,
  });
  ctx.buildings.push({ x: westBridgeX, z: canalCenterZ, width: 4.6, depth: 16, rotY: 0, kind: 'bridge' });

  // ---- PIAZZA PROMENADES & MARBLE COURTYARD PAVING ----
  addRoadSegment(ctx, 0, 10, 26, 36, 0, istrianMarbleMat, 0.028);
  addRoadSegment(ctx, 0, -11.5, 76, 6.4, 0, istrianMarbleMat, 0.026);
  addRoadSegment(ctx, 0, -28.5, 76, 6.4, 0, istrianMarbleMat, 0.026);
  addRoadSegment(ctx, 0, 14, 72, 7.2, 0, istrianMarbleMat, 0.024);

  // ---- HERO LANDMARK 2: CIVIC VENETIAN ASTRONOMICAL CLOCK TOWER (Torre dell'Orologio, NO temple!) ----
  const towerX = 22;
  const towerZ = -6;
  const towerGroup = new THREE.Group();
  towerGroup.position.set(towerX, 0, towerZ);

  // Solid brick & Istrian stone base collider
  addSolidBox(ctx, towerX, 3.6, towerZ, 6.4, 7.2, 6.4, stuccoCreamMat, { blocksSight: true });
  const towerShaft = new THREE.Mesh(getBoxGeo(5.4, 17.5, 5.4), stuccoCoralMat);
  towerShaft.position.set(0, 15.6, 0);
  towerShaft.castShadow = true;
  const towerCornice = new THREE.Mesh(getBoxGeo(6.4, 0.7, 6.4), istrianMarbleMat);
  towerCornice.position.set(0, 24.4, 0);
  const belfryCore = new THREE.Mesh(getBoxGeo(4.4, 4.2, 4.4), istrianMarbleMat);
  belfryCore.position.set(0, 26.8, 0);
  const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6.8, 4), terracottaRoofMat);
  towerSpire.position.set(0, 32.2, 0);
  towerSpire.rotation.y = Math.PI / 4;
  const weatherVane = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), brassGoldMat);
  weatherVane.position.set(0, 35.8, 0);

  // Astronomical Blue-and-Gold Clock Dial on South & West tower faces
  const clockTex = getTiledCanvasTexture(
    'venice_astro_clock_512',
    (c2d, w, h) => {
      c2d.fillStyle = '#0f2952';
      c2d.fillRect(0, 0, w, h);
      c2d.strokeStyle = '#f5c542';
      c2d.lineWidth = 18;
      c2d.beginPath();
      c2d.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
      c2d.stroke();
      c2d.lineWidth = 8;
      c2d.beginPath();
      c2d.arc(w / 2, h / 2, w * 0.28, 0, Math.PI * 2);
      c2d.stroke();
      // 12 golden Roman radial spokes
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c2d.beginPath();
        c2d.moveTo(w / 2 + Math.cos(a) * w * 0.3, h / 2 + Math.sin(a) * h * 0.3);
        c2d.lineTo(w / 2 + Math.cos(a) * w * 0.4, h / 2 + Math.sin(a) * h * 0.4);
        c2d.stroke();
      }
      // Golden sun emblem & clock hands
      c2d.fillStyle = '#fbbf24';
      c2d.beginPath();
      c2d.arc(w / 2, h / 2, 24, 0, Math.PI * 2);
      c2d.fill();
      c2d.lineWidth = 12;
      c2d.beginPath();
      c2d.moveTo(w / 2, h / 2);
      c2d.lineTo(w / 2 + 120, h / 2 - 80);
      c2d.moveTo(w / 2, h / 2);
      c2d.lineTo(w / 2 - 70, h / 2 - 110);
      c2d.stroke();
    },
    1,
    1,
    512,
  );
  const clockDialMat = new THREE.MeshStandardMaterial({
    map: clockTex,
    emissiveMap: clockTex,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.45,
  });
  const dialS = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), clockDialMat);
  dialS.position.set(0, 19.2, 2.75);
  const dialW = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), clockDialMat);
  dialW.position.set(-2.75, 19.2, 0);
  dialW.rotation.y = -Math.PI / 2;

  towerGroup.add(towerShaft, towerCornice, belfryCore, towerSpire, weatherVane, dialS, dialW);
  ctx.group.add(towerGroup);

  // Helper to embellish Venetian Palazzi with terracotta pitched cornice, shuttered windows, flower boxes & signs
  const dressVenetianPalazzo = (
    room: THREE.Group,
    w: number,
    d: number,
    h: number,
    title: string,
    subtitle: string,
    signBg: string,
    doorSide: 'north' | 'south' | 'east' | 'west',
  ) => {
    // Terracotta hipped parapet cap
    const roofCap = new THREE.Mesh(getBoxGeo(w + 0.72, 0.45, d + 0.72), terracottaRoofMat);
    roofCap.position.set(0, h + 0.48, 0);
    roofCap.castShadow = true;
    room.add(roofCap);

    // Ornate Venetian sign plaque above doorway
    const signMat = new THREE.MeshStandardMaterial({
      map: makeSignTexture(title, subtitle, signBg, '#fff8eb', '#f5c542'),
      roughness: 0.35,
    });
    const signBoard = new THREE.Mesh(getBoxGeo(Math.min(4.8, w * 0.52), 1.05, 0.14), signMat);
    if (doorSide === 'east') {
      signBoard.position.set(w * 0.5 + 0.14, h - 0.55, 0);
      signBoard.rotation.y = Math.PI / 2;
    } else if (doorSide === 'west') {
      signBoard.position.set(-w * 0.5 - 0.14, h - 0.55, 0);
      signBoard.rotation.y = -Math.PI / 2;
    } else if (doorSide === 'north') {
      signBoard.position.set(0, h - 0.55, -d * 0.5 - 0.14);
      signBoard.rotation.y = Math.PI;
    } else {
      signBoard.position.set(0, h - 0.55, d * 0.5 + 0.14);
    }
    room.add(signBoard);

    // Venetian shuttered upper windows + wrought-iron flower boxes (LOD detail)
    const facadeDetail = markLodDetail(new THREE.Group(), 58);
    const faces: Array<[number, number, number]> = [
      [0, d * 0.5 + 0.14, 0],
      [0, -d * 0.5 - 0.14, Math.PI],
    ];
    for (const [fx, fz, ry] of faces) {
      for (const ox of [-w * 0.27, w * 0.27]) {
        const box = new THREE.Mesh(getBoxGeo(1.15, 0.28, 0.32), wroughtIronMat);
        box.position.set(fx + ox, 2.35, fz);
        const blooms = new THREE.Mesh(
          getBoxGeo(1.05, 0.24, 0.26),
          ox > 0 ? flowerRedMat : flowerGoldMat,
        );
        blooms.position.set(fx + ox, 2.58, fz);
        const shutterL = new THREE.Mesh(getBoxGeo(0.28, 1.35, 0.08), greenShutterMat);
        shutterL.position.set(fx + ox - 0.68, 3.35, fz);
        shutterL.rotation.y = ry;
        const shutterR = new THREE.Mesh(getBoxGeo(0.28, 1.35, 0.08), greenShutterMat);
        shutterR.position.set(fx + ox + 0.68, 3.35, fz);
        shutterR.rotation.y = ry;
        facadeDetail.add(box, blooms, shutterL, shutterR);
      }
    }
    room.add(facadeDetail);
  };

  // ---- 4 ENTERABLE VENETIAN PALAZZI ----

  // 1. Caffè Florian Colonnade (South-West Piazza, x = -22, z = 4)
  const cafeRoom = buildEnterableRoom(ctx, {
    id: 'venice_caffe_florian',
    label: 'Caffè Florian Venezia',
    x: -22,
    z: 4,
    w: 11,
    d: 10,
    h: 5.4,
    doorSide: 'east',
    doorWidth: 2.8,
    wallMat: stuccoOchreMat,
    roofMat: terracottaRoofMat,
    floorMat: istrianMarbleMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const counter = new THREE.Mesh(getBoxGeo(1.6, 1.08, 6.0), darkWalnutWoodMat);
      counter.position.set(-3.4, 0.54, 0);
      const espresso = new THREE.Mesh(getBoxGeo(0.8, 0.72, 1.4), brassGoldMat);
      espresso.position.set(-3.4, 1.44, -0.8);
      room.add(counter, espresso);
    },
  });
  dressVenetianPalazzo(cafeRoom, 11, 10, 5.4, 'CAFFÈ VENEZIA', 'Espresso • Tiramisu', '#5a2328', 'east');
  ctx.boxes.push({ minX: -26.2, maxX: -24.5, minZ: 1.0, maxZ: 7.0, blocksSight: false });

  // Outdoor Marble Bistro Tables & Chairs beside Caffè Florian
  for (const [bx, bz] of [
    [-14.5, 1.8],
    [-14.5, 6.4],
  ] as Array<[number, number]>) {
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12), istrianMarbleMat);
    tableTop.position.set(bx, 0.82, bz);
    const tableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.82, 8), wroughtIronMat);
    tableStem.position.set(bx, 0.41, bz);
    ctx.group.add(tableTop, tableStem);
    ctx.circles.push({ x: bx, z: bz, radius: 0.78, blocksSight: false });

    buildInteractiveSeat(ctx, extras, {
      id: `venice_cafe_chair_${bz > 4 ? 's' : 'n'}`,
      x: bx + 1.15,
      z: bz,
      rotY: -Math.PI / 2,
      kind: 'chair',
      color: 0x9e1b2d,
      frameColor: 0x232931,
      label: 'Piazza Café Chair',
    });
  }

  // 2. Atelier Carnevale Masks (South-East Piazza, x = 22, z = 12)
  const maskRoom = buildEnterableRoom(ctx, {
    id: 'venice_mask_atelier',
    label: 'Atelier Carnevale',
    x: 22,
    z: 12,
    w: 11,
    d: 10,
    h: 5.4,
    doorSide: 'west',
    doorWidth: 2.8,
    wallMat: stuccoRoseMat,
    roofMat: terracottaRoofMat,
    floorMat: istrianMarbleMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const display = new THREE.Mesh(getBoxGeo(1.5, 1.0, 5.4), darkWalnutWoodMat);
      display.position.set(3.2, 0.5, 0);
      for (const mz of [-1.6, 0, 1.6]) {
        const mask = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), brassGoldMat);
        mask.position.set(3.2, 1.35, mz);
        mask.scale.set(0.55, 1.15, 0.9);
        room.add(mask);
      }
      room.add(display);
    },
  });
  dressVenetianPalazzo(maskRoom, 11, 10, 5.4, 'ATELIER MASCHERE', 'Venetian Artisan Masks', '#1e293b', 'west');
  ctx.boxes.push({ minX: 24.4, maxX: 26.0, minZ: 9.2, maxZ: 14.8, blocksSight: false });
  buildInteractiveSeat(ctx, extras, {
    id: 'venice_artisan_chair',
    x: 21.8,
    z: 12.0,
    rotY: -Math.PI / 2,
    kind: 'spin_chair',
    color: 0xb91c1c,
    frameColor: 0xdca944,
    label: 'Artisan Mask Studio Chair',
  });

  // 3. Gelateria Rialto (North-West Bank across the Grand Canal, x = -14, z = -37)
  const gelatoRoom = buildEnterableRoom(ctx, {
    id: 'venice_gelateria',
    label: 'Gelateria Rialto',
    x: -14,
    z: -37,
    w: 11,
    d: 9,
    h: 5.0,
    doorSide: 'south',
    doorWidth: 2.8,
    wallMat: stuccoCoralMat,
    roofMat: terracottaRoofMat,
    floorMat: istrianMarbleMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const counter = new THREE.Mesh(getBoxGeo(5.8, 1.05, 1.4), istrianMarbleMat);
      counter.position.set(0, 0.52, -2.5);
      const canopy = new THREE.Mesh(getBoxGeo(5.9, 0.35, 1.48), createModernGlassMaterial(0xb4e7ff, 0.45));
      canopy.position.set(0, 1.25, -2.5);
      room.add(counter, canopy);
    },
  });
  dressVenetianPalazzo(gelatoRoom, 11, 9, 5.0, 'GELATERIA RIALTO', 'Artisan Italian Gelato', '#0f4c5c', 'south');
  ctx.boxes.push({ minX: -17.0, maxX: -11.0, minZ: -40.2, maxZ: -38.7, blocksSight: false });

  // 4. Galleria Venezia (North-East Bank across the Grand Canal, x = 16, z = -37)
  const galleryRoom = buildEnterableRoom(ctx, {
    id: 'venice_galleria',
    label: 'Galleria Venezia',
    x: 16,
    z: -37,
    w: 12,
    d: 9,
    h: 5.2,
    doorSide: 'south',
    doorWidth: 2.8,
    wallMat: stuccoCreamMat,
    roofMat: terracottaRoofMat,
    floorMat: istrianMarbleMat,
    minimapKind: 'haveli',
    addInteriorProps: (room) => {
      for (const gx of [-3.2, 3.2]) {
        const frame = new THREE.Mesh(getBoxGeo(2.2, 1.6, 0.14), brassGoldMat);
        frame.position.set(gx, 2.2, -4.15);
        room.add(frame);
      }
    },
  });
  dressVenetianPalazzo(galleryRoom, 12, 9, 5.2, 'GALLERIA VENEZIA', 'Fine Arts & Prints', '#312e81', 'south');
  buildInteractiveSeat(ctx, extras, {
    id: 'venice_gallery_sofa',
    x: 16.0,
    z: -37.2,
    rotY: 0,
    kind: 'sofa',
    color: 0x9e1b2d,
    frameColor: 0xdca944,
    label: 'Gallery Velvet Sofa',
  });

  // ---- ORNATE CENTRAL PIAZZA FOUNTAIN (x = 0, z = 12) ----
  buildDecorativeFountain(ctx, animator, 0, 12, 2.75);

  // ---- PLAYABLE VENETIAN CYPRESS GARDEN & SWINGS (South Piazza, x = -18 & +18, z = 28) ----
  for (const side of [-1, 1]) {
    const gx = side * 18;
    const gz = 28;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), gardenLawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.03, gz);
    lawn.receiveShadow = true;
    ctx.group.add(lawn);

    addSolidBox(ctx, gx - 5.2, 0.72, gz, 1.2, 1.44, 7.6, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 5.2, 0.72, gz, 1.2, 1.44, 7.6, hedgeMat, { blocksSight: true });

    buildInteractiveSeat(ctx, extras, {
      id: `venice_garden_swing_${side < 0 ? 'w' : 'e'}`,
      x: gx,
      z: gz,
      rotY: Math.PI,
      kind: 'swing',
      color: 0x9e1b2d,
      frameColor: 0x232931,
      label: 'Venetian Garden Swing',
    });
  }

  // Waterfront & Piazza Benches
  buildInteractiveSeat(ctx, extras, {
    id: 'venice_canal_bench_w',
    x: -12.0,
    z: -12.6,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x6e4228,
    frameColor: 0x232931,
    label: 'Grand Canal Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'venice_canal_bench_e',
    x: 12.0,
    z: -12.6,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x6e4228,
    frameColor: 0x232931,
    label: 'Rialto Overlook Bench',
  });

  // ---- INSTANCED WARM FAIRY-LIGHT CATENARIES DRAPED ACROSS THE CANAL & PIAZZA (1 draw call!) ----
  const bulbCount = 96;
  const bulbGeo = new THREE.SphereGeometry(0.11, 7, 6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf8e });
  const fairyBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  fairyBulbs.frustumCulled = false;

  const catenarySpans: Array<[number, number, number, number, number]> = [
    [-16, -15.5, -16, -24.5, 5.4],
    [13, -15.5, 13, -24.5, 5.6],
    [26, -15.5, 26, -24.5, 5.4],
    [-16, 2.0, 16, 2.0, 6.2],
    [-16, 12.0, 16, 12.0, 6.2],
    [-16, -32.0, 16, -32.0, 5.8],
  ];
  const bulbsPerSpan = Math.floor(bulbCount / catenarySpans.length);
  const bulbCoords: Array<[number, number, number]> = [];
  for (let s = 0; s < catenarySpans.length; s++) {
    const [x1, z1, x2, z2, topY] = catenarySpans[s];
    for (let b = 0; b < bulbsPerSpan; b++) {
      const t = (b + 0.5) / bulbsPerSpan;
      const bx = x1 + (x2 - x1) * t;
      const bz = z1 + (z2 - z1) * t;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const by = topY - sag;
      const idx = s * bulbsPerSpan + b;
      bulbCoords.push([bx, by, bz]);
      _tmpObj.position.set(bx, by, bz);
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      fairyBulbs.setMatrixAt(idx, _tmpObj.matrix);
      _tmpColor.setHSL(0.1 + (idx % 3) * 0.015, 0.95, 0.72);
      fairyBulbs.setColorAt(idx, _tmpColor);
    }
  }
  fairyBulbs.instanceMatrix.needsUpdate = true;
  if (fairyBulbs.instanceColor) fairyBulbs.instanceColor.needsUpdate = true;
  ctx.group.add(fairyBulbs);

  // Venetian Street Lamps & Mediterranean Trees
  for (const [lx, lz] of [
    [-8.5, -13.5],
    [8.5, -13.5],
    [-8.5, -26.5],
    [8.5, -26.5],
    [-8.0, 6.5],
    [8.0, 6.5],
    [-8.0, 21.0],
    [8.0, 21.0],
  ] as Array<[number, number]>) {
    addModernLamp(ctx, lx, lz, 4.9, false);
  }
  for (const [tx, tz, sc] of [
    [-34, 18, 1.15],
    [34, 18, 1.15],
    [-34, -4, 1.1],
    [34, -4, 1.1],
    [-32, -36, 1.12],
    [32, -36, 1.12],
    [-8, 35, 1.08],
    [8, 35, 1.08],
  ] as Array<[number, number, number]>) {
    addModernTree(ctx, tx, tz, { scale: sc, tropical: false });
  }

  // Ornate Perimeter Venetian Arcade Walls
  addSolidBox(ctx, -43.5, 1.05, 0, 0.9, 2.1, 86, istrianMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 43.5, 1.05, 0, 0.9, 2.1, 86, istrianMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 0, 1.05, -43.5, 88, 2.1, 0.9, istrianMarbleMat, { blocksSight: false });
  addSolidBox(ctx, 0, 1.05, 41.5, 88, 2.1, 0.9, istrianMarbleMat, { blocksSight: false });

  // Animate Canal Water Shimmer, Gliding Gondolas & Twinkling Fairy Lights (zero-GC)
  animator.add((elapsed, dt) => {
    if (canalWaterMat.map) {
      canalWaterMat.map.offset.x = (canalWaterMat.map.offset.x + dt * 0.035) % 1;
    }
    if (canalWaterMat.bumpMap) {
      canalWaterMat.bumpMap.offset.x = (canalWaterMat.bumpMap.offset.x - dt * 0.05) % 1;
      canalWaterMat.bumpMap.offset.y = (canalWaterMat.bumpMap.offset.y + dt * 0.025) % 1;
    }

    // Smooth gondolas gliding along the Grand Canal
    gondolaMain.position.x = 18 + Math.sin(elapsed * 0.22) * 11;
    gondolaMain.position.y = 0.14 + Math.sin(elapsed * 2.2) * 0.05;
    gondolaMain.rotation.z = Math.sin(elapsed * 1.7) * 0.025;
    gondolaMain.rotation.y = Math.cos(elapsed * 0.22) >= 0 ? 0 : Math.PI;

    gondolaWest.position.x = -12 + Math.sin(elapsed * 0.19 + 1.2) * 7.5;
    gondolaWest.position.y = 0.14 + Math.sin(elapsed * 2.0 + 1.1) * 0.05;
    gondolaWest.rotation.y = Math.cos(elapsed * 0.19 + 1.2) >= 0 ? 0 : Math.PI;

    gondolaEast.position.x = 29 + Math.cos(elapsed * 0.17) * 7.5;
    gondolaEast.position.y = 0.14 + Math.sin(elapsed * 2.3 + 2.4) * 0.045;
    gondolaEast.rotation.y = -Math.sin(elapsed * 0.17) >= 0 ? 0 : Math.PI;

    // Gentle golden fairy-light twinkle pulse
    for (let i = 0; i < bulbCoords.length; i++) {
      const [bx, by, bz] = bulbCoords[i];
      const pulse = 0.88 + Math.sin(elapsed * 3.1 + i * 0.7) * 0.22;
      _tmpObj.position.set(bx, by, bz);
      _tmpObj.scale.setScalar(pulse);
      _tmpObj.updateMatrix();
      fairyBulbs.setMatrixAt(i, _tmpObj.matrix);
    }
    fairyBulbs.instanceMatrix.needsUpdate = true;
  });

  ctx.landmarks.push(
    { x: 0, z: canalCenterZ, radius: 5.5, kind: 'courtyard' },
    { x: 0, z: 12, radius: 2.8, kind: 'well' },
    { x: -18, z: 28, radius: 6.5, kind: 'garden' },
    { x: 18, z: 28, radius: 6.5, kind: 'garden' },
  );

  ctx.hidingSpots.push(
    { x: -13.0, z: -11.0, label: 'South-West Canal Quay', kind: 'wall' },
    { x: 13.0, z: -11.0, label: 'Rialto South Promenade', kind: 'wall' },
    { x: -12.0, z: -29.0, label: 'North-West Canal Quay', kind: 'gully' },
    { x: 12.0, z: -29.0, label: 'North-East Canal Quay', kind: 'gully' },
    { x: 26.5, z: -6.0, label: 'Clock Tower Shadow', kind: 'wall' },
    { x: -24.0, z: 28.0, label: 'West Cypress Garden', kind: 'tree' },
    { x: 24.0, z: 28.0, label: 'East Cypress Garden', kind: 'tree' },
    { x: 0.0, z: 22.0, label: 'Piazza Fountain Plaza', kind: 'wall' },
  );

  ctx.patrolPoints.push(
    new THREE.Vector3(0, 0, 2),
    new THREE.Vector3(0, 0, 20),
    new THREE.Vector3(-12, 0, -11),
    new THREE.Vector3(12, 0, -11),
    new THREE.Vector3(-12, 0, 12),
    new THREE.Vector3(12, 0, 12),
    new THREE.Vector3(-12, 0, -29),
    new THREE.Vector3(12, 0, -29),
    new THREE.Vector3(-24, 0, -32),
    new THREE.Vector3(24, 0, -29),
    new THREE.Vector3(-10, 0, 35),
    new THREE.Vector3(10, 0, 35),
  );

  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    pondWater: canalWater,
    minimapLayout: ctx.minimapLayout,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 0, 8],
      previewCamPos: [18, 13, 24],
      previewLookAt: [0, 6, -18],
      seeker: [0, 4.0, Math.PI],
      hiders: [
        [-11.0, -11.0, 0.5],
        [11.0, -11.0, -0.5],
        [-12.0, -29.0, 2.2],
        [12.0, -29.0, -2.2],
        [-11.0, 14.0, 1.57],
        [11.0, 14.0, -1.57],
        [-10.0, 35.0, 0.4],
        [10.0, 35.0, -0.4],
        [-28.0, -30.0, 0.0],
        [28.0, -29.0, Math.PI],
      ],
    },
  };
}

// ============================================================================
// LEVEL 30: SHIBUYA CROSSING – TOKYO (NEON TWILIGHT, SKYWALK & SAKURA PLAZA)
// ============================================================================
export function buildShibuyaTokyoMap(_textures: VillageTextureSet): VillageBuildResult {
  const ctx = createMapContext(54, '#2a3446');
  const animator = new PixarAnimator();
  const extras = createModernExtras();

  // Cohesive Electric Blue-Hour Tokyo 60-30-10 Palette: crisp wet slate & bright silver granite vs sapphire glass & cyan/sakura/amber accents
  const wetAsphaltMat = createWetTokyoAsphaltMaterial(12);
  const scrambleTex = createShibuyaScrambleTexture();
  const scrambleMat = new THREE.MeshPhysicalMaterial({
    map: scrambleTex,
    roughness: 0.34,
    metalness: 0.14,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  scrambleMat.userData.pubgSkip = true;

  const sidewalkGraniteMat = createArchitecturalStoneMaterial('#aeb9c8', '#8592a4', 14);
  const darkSteelMat = createArchitecturalMetalMaterial('#263244', 0.85, 0.24);
  const brushedSilverMat = createArchitecturalMetalMaterial('#dce4ee', 0.9, 0.18);
  const skywalkFloorMat = createMarbleTileMaterial('#e2e8f0', '#bcc8d8', 10);
  const woodRamenMat = createArchitecturalWoodMaterial('#9b6036', '#693c1e', 5);
  const modernShopWallMat = createArchitecturalWallMaterial('#2e3b4e', '#1f2938', 5);
  const warmShopWallMat = createArchitecturalWallMaterial('#ece4d8', '#cfc5b5', 5);
  const parkLawnMat = createNaturalLawnMaterial('#2e6e48', '#1d4d32', 8);
  const hedgeMat = createNaturalLawnMaterial('#1f5436', '#133824', 6);
  const concretePierMat = createArchitecturalStoneMaterial('#7c8899', '#5a6575', 6);

  // Curated 3-Accent Tokyo Neon Harmony (Electric Cyan, Sakura Pink, Izakaya Amber-Gold + JR Yamanote Green for train only)
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0xe6fbff,
    emissive: 0x00d4ff,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: 0xffe6f2,
    emissive: 0xff4d94,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });
  const neonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfff8db,
    emissive: 0xffb703,
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  const neonLimeMat = new THREE.MeshStandardMaterial({
    color: 0xeaffd6,
    emissive: 0x7cc92c,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  neonCyanMat.userData.pubgSkip = true;
  neonPinkMat.userData.pubgSkip = true;
  neonGoldMat.userData.pubgSkip = true;
  neonLimeMat.userData.pubgSkip = true;

  // Rain-Slicked Tokyo Asphalt Ground
  addGroundPlane(ctx, 138, wetAsphaltMat);

  // ---- ICONIC SHIBUYA SCRAMBLE CROSSING CENTERPIECE (x = 0, z = 4, 24m x 24m) ----
  const scramblePlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), scrambleMat);
  scramblePlane.rotation.x = -Math.PI / 2;
  scramblePlane.position.set(0, 0.032, 4);
  scramblePlane.receiveShadow = true;
  ctx.group.add(scramblePlane);
  ctx.roads.push(
    { x: 0, z: 4, width: 22, length: 76, rotY: 0 },
    { x: 0, z: 4, width: 76, length: 22, rotY: 0 },
  );

  // Crisp Raised Granite Sidewalk Aprons framing the 4 Scramble Corners
  addRoadSegment(ctx, -26, -12, 24, 24, 0, sidewalkGraniteMat, 0.026);
  addRoadSegment(ctx, 26, -12, 24, 24, 0, sidewalkGraniteMat, 0.026);
  addRoadSegment(ctx, -26, 26, 24, 24, 0, sidewalkGraniteMat, 0.026);
  addRoadSegment(ctx, 26, 26, 24, 24, 0, sidewalkGraniteMat, 0.026);

  // ---- HERO LANDMARK 1: ELEVATED GLASS SHIBUYA SKYWALK FOOTBRIDGE (z = -14, y = 3.6m) ----
  // Players walk freely UNDERNEATH at y = 0, or climb either East/West stair to walk OVER the intersection!
  const skywalkZ = -14;
  const skywalkY = 3.6;
  const skywalkSpan = 26;
  buildElevatedFloorSlab(ctx, {
    x: 0,
    z: skywalkZ,
    w: skywalkSpan,
    d: 4.8,
    floorY: skywalkY,
    thickness: 0.36,
    mat: skywalkFloorMat,
    supportPillars: true,
    pillarMat: darkSteelMat,
  });

  // Sleek Glowing Cyan Neon Trim Rails along North & South edges of the Skywalk
  addGlassRailing(ctx, 0, skywalkZ - 2.32, skywalkSpan, 0.14, skywalkY, 0x38bdf8);
  addGlassRailing(ctx, 0, skywalkZ + 2.32, skywalkSpan, 0.14, skywalkY, 0xec4899);

  const skyGlowN = new THREE.Mesh(getBoxGeo(skywalkSpan, 0.14, 0.16), neonCyanMat);
  skyGlowN.position.set(0, skywalkY - 0.18, skywalkZ - 2.42);
  const skyGlowS = new THREE.Mesh(getBoxGeo(skywalkSpan, 0.14, 0.16), neonPinkMat);
  skyGlowS.position.set(0, skywalkY - 0.18, skywalkZ + 2.42);
  ctx.group.add(skyGlowN, skyGlowS);

  // Curved Steel Skywalk Arch Ribs overhead
  for (const ax of [-8, 0, 8]) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.12, 8, 18, Math.PI),
      brushedSilverMat,
    );
    rib.position.set(ax, skywalkY + 0.1, skywalkZ);
    rib.rotation.y = Math.PI / 2;
    ctx.group.add(rib);
  }

  // Smooth Walkable Twin Staircases ascending from West (-18.4 -> -13.0) & East (+18.4 -> +13.0)
  buildWalkableStairs(ctx, {
    startX: -18.6,
    startZ: skywalkZ,
    startY: 0,
    endY: skywalkY,
    width: 4.0,
    runLength: 5.6,
    axis: '+x',
    steps: 15,
    stepMat: skywalkFloorMat,
    railMat: brushedSilverMat,
  });
  buildWalkableStairs(ctx, {
    startX: 18.6,
    startZ: skywalkZ,
    startY: 0,
    endY: skywalkY,
    width: 4.0,
    runLength: 5.6,
    axis: '-x',
    steps: 15,
    stepMat: skywalkFloorMat,
    railMat: brushedSilverMat,
  });
  ctx.buildings.push({ x: 0, z: skywalkZ, width: skywalkSpan + 8, depth: 5.0, rotY: 0, kind: 'bridge' });

  // ---- HERO LANDMARK 2: ELEVATED YAMANOTE COMMUTER TRAIN VIADUCT (z = -31, y = 6.2m) ----
  const viaductZ = -31;
  const viaductY = 6.2;
  const viaductDeck = new THREE.Mesh(getBoxGeo(88, 1.1, 5.2), concretePierMat);
  viaductDeck.position.set(0, viaductY, viaductZ);
  viaductDeck.castShadow = true;
  ctx.group.add(viaductDeck);

  // Solid Concrete Viaduct Support Piers (great street-level hiding pillars!)
  for (const px of [-32, -16, 0, 16, 32]) {
    addSolidBox(ctx, px, 2.9, viaductZ, 2.1, 5.8, 2.1, concretePierMat, { blocksSight: true });
    const collar = new THREE.Mesh(getBoxGeo(2.5, 0.45, 2.5), darkSteelMat);
    collar.position.set(px, 5.5, viaductZ);
    ctx.group.add(collar);
  }

  // Composite Multi-Car Silver & Lime-Green Yamanote Express Train gliding overhead
  const trainGroup = new THREE.Group();
  trainGroup.position.set(0, viaductY + 0.55, viaductZ);
  const windowLitMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffe09a,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  windowLitMat.userData.pubgSkip = true;
  for (let car = -1; car <= 1; car++) {
    const cx = car * 9.8;
    const body = new THREE.Mesh(getBoxGeo(9.2, 2.65, 2.75), brushedSilverMat);
    body.position.set(cx, 1.45, 0);
    body.castShadow = true;
    const limeBand = new THREE.Mesh(getBoxGeo(9.26, 0.46, 2.8), neonLimeMat);
    limeBand.position.set(cx, 1.05, 0);
    const windows = new THREE.Mesh(getBoxGeo(8.2, 0.85, 2.82), windowLitMat);
    windows.position.set(cx, 1.85, 0);
    const roof = new THREE.Mesh(getBoxGeo(8.6, 0.28, 2.2), darkSteelMat);
    roof.position.set(cx, 2.88, 0);
    trainGroup.add(body, limeBand, windows, roof);
  }
  const headlight = new THREE.Mesh(getBoxGeo(0.18, 0.42, 1.6), neonGoldMat);
  headlight.position.set(14.48, 0.95, 0);
  trainGroup.add(headlight);
  ctx.group.add(trainGroup);

  // ---- HERO LANDMARK 3: 4 TOWERING NEON SHIBUYA SKYSCRAPERS & GIANT ANIMATED BILLBOARDS ----
  const towerFacadeA = createSkyscraperFacadeMaterial('qfront', '#132a4c', '#ffe6b3', '#7dd3fc', 3, 7);
  const towerFacadeB = createSkyscraperFacadeMaterial('s109', '#1a2b4c', '#fbcfe8', '#93c5fd', 3, 7);
  const billboardA = createTokyoBillboardMaterial(
    'shibuya_live',
    'SHIBUYA 109',
    'TOKYO NEON NIGHTS • LIVE',
    '#141f4a',
    '#5c1658',
    '#ffd166',
    '#ff4d94',
  );
  const billboardB = createTokyoBillboardMaterial(
    'cyber_ramen',
    'TOKYO BEAT',
    'SCRAMBLE FESTIVAL 2026',
    '#0b2948',
    '#1b4978',
    '#7dd3fc',
    '#00d4ff',
  );
  const billboardC = createTokyoBillboardMaterial(
    'sakura_expo',
    'SAKURA SKY',
    'HACHIKO PLAZA • SHIBUYA',
    '#24184a',
    '#7a1c54',
    '#ffd6e7',
    '#ff4d94',
  );
  const billboardD = createTokyoBillboardMaterial(
    'arcade_max',
    'ARCADE NEO',
    '24H GAME CENTER • FLOOR 1',
    '#0f2447',
    '#1d3b72',
    '#ffd166',
    '#00d4ff',
  );

  // 4 Perimeter Landmark Skyscrapers framing the skyline (non-blocking outer silhouette + ground bases)
  const buildSkyscraper = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    facadeMat: THREE.Material,
    billboardMat: THREE.Material,
    faceDir: 'south' | 'north' | 'east' | 'west',
    cylindrical = false,
  ) => {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    if (cylindrical) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.52, h, 18), facadeMat);
      cyl.position.y = h * 0.5;
      cyl.castShadow = true;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.54, w * 0.54, 1.2, 18), neonPinkMat);
      crown.position.y = h + 0.5;
      grp.add(cyl, crown);
    } else {
      const shaft = new THREE.Mesh(getBoxGeo(w, h, d), facadeMat);
      shaft.position.y = h * 0.5;
      shaft.castShadow = true;
      const crown = new THREE.Mesh(getBoxGeo(w + 0.4, 0.9, d + 0.4), neonCyanMat);
      crown.position.y = h + 0.4;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 6.5, 8), brushedSilverMat);
      spire.position.y = h + 3.6;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), neonPinkMat);
      beacon.position.y = h + 6.9;
      grp.add(shaft, crown, spire, beacon);
    }

    // Giant Glowing LED Billboard Screen facing the Scramble Intersection!
    const bw = Math.min(11.5, (faceDir === 'east' || faceDir === 'west' ? d : w) * 0.92);
    const bh = 6.8;
    const screen = new THREE.Mesh(getBoxGeo(bw, bh, 0.35), billboardMat);
    const screenFrame = new THREE.Mesh(getBoxGeo(bw + 0.5, bh + 0.5, 0.24), darkSteelMat);
    const screenY = 12.2;
    if (faceDir === 'south') {
      screen.position.set(0, screenY, d * 0.5 + 0.22);
      screenFrame.position.set(0, screenY, d * 0.5 + 0.14);
    } else if (faceDir === 'north') {
      screen.position.set(0, screenY, -d * 0.5 - 0.22);
      screen.rotation.y = Math.PI;
      screenFrame.position.set(0, screenY, -d * 0.5 - 0.14);
    } else if (faceDir === 'east') {
      screen.position.set(w * 0.5 + 0.22, screenY, 0);
      screen.rotation.y = Math.PI / 2;
      screenFrame.position.set(w * 0.5 + 0.14, screenY, 0);
      screenFrame.rotation.y = Math.PI / 2;
    } else {
      screen.position.set(-w * 0.5 - 0.22, screenY, 0);
      screen.rotation.y = -Math.PI / 2;
      screenFrame.position.set(-w * 0.5 - 0.14, screenY, 0);
      screenFrame.rotation.y = -Math.PI / 2;
    }
    grp.add(screenFrame, screen);
    ctx.group.add(grp);
    addSolidBox(ctx, x, 4, z, w, 8, d, darkSteelMat, { blocksSight: true });
  };

  // Iconic Cylindrical Shibuya 109 Tower (North-West Skyline) & QFRONT Mega-Screen Tower (North-East)
  buildSkyscraper(-36, -35, 11.5, 11.5, 34, towerFacadeB, billboardA.mat, 'south', true);
  buildSkyscraper(36, -35, 12.5, 10.5, 38, towerFacadeA, billboardB.mat, 'south', false);
  buildSkyscraper(-37, 34, 11.0, 11.0, 30, towerFacadeA, billboardC.mat, 'east', false);
  buildSkyscraper(37, 34, 11.0, 11.0, 32, towerFacadeB, billboardD.mat, 'west', false);

  // ---- 4 ENTERABLE STREET-LEVEL TOKYO VENUES ----

  // 1. Ichiban Ramen Bar (West, x = -25, z = 4)
  const ramenRoom = buildEnterableRoom(ctx, {
    id: 'shibuya_ramen_bar',
    label: 'Ichiban Ramen Bar',
    x: -25,
    z: 4,
    w: 11,
    d: 10,
    h: 4.8,
    doorSide: 'east',
    doorWidth: 2.8,
    wallMat: warmShopWallMat,
    roofMat: darkSteelMat,
    floorMat: woodRamenMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const bar = new THREE.Mesh(getBoxGeo(1.5, 1.02, 6.2), woodRamenMat);
      bar.position.set(-3.2, 0.51, 0);
      const noren = new THREE.Mesh(getBoxGeo(0.12, 0.72, 2.7), neonPinkMat);
      noren.position.set(5.4, 2.25, 0);
      room.add(bar, noren);
    },
  });
  const ramenSign = new THREE.Mesh(
    getBoxGeo(4.8, 1.15, 0.2),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('ICHIBAN RAMEN', 'Tonkotsu • Gyoza • 24H', '#7f1d1d', '#fff8eb', '#facc15'),
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4,
    }),
  );
  ramenSign.position.set(5.62, 4.1, 0);
  ramenSign.rotation.y = Math.PI / 2;
  ramenRoom.add(ramenSign);
  ctx.boxes.push({ minX: -29.1, maxX: -27.4, minZ: 0.8, maxZ: 7.2, blocksSight: false });

  // 2. Shibuya Neon Arcade (East, x = 25, z = 4)
  const arcadeRoom = buildEnterableRoom(ctx, {
    id: 'shibuya_neon_arcade',
    label: 'Shibuya Neon Arcade',
    x: 25,
    z: 4,
    w: 11,
    d: 10,
    h: 5.0,
    doorSide: 'west',
    doorWidth: 2.8,
    wallMat: modernShopWallMat,
    roofMat: darkSteelMat,
    floorMat: skywalkFloorMat,
    minimapKind: 'haveli',
    addInteriorProps: (room) => {
      for (let i = 0; i < 3; i++) {
        const cab = new THREE.Mesh(getBoxGeo(1.1, 1.95, 1.15), darkSteelMat);
        cab.position.set(3.4, 0.98, -2.4 + i * 2.4);
        const crt = new THREE.Mesh(
          getBoxGeo(0.1, 0.78, 0.86),
          i % 2 === 0 ? neonCyanMat : neonPinkMat,
        );
        crt.position.set(2.82, 1.32, -2.4 + i * 2.4);
        room.add(cab, crt);
      }
    },
  });
  const arcadeSign = new THREE.Mesh(
    getBoxGeo(5.0, 1.15, 0.2),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('SHIBUYA ARCADE', 'Retro Games • Claw Prizes', '#1e1b4b', '#e0f7ff', '#22d3ee'),
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
    }),
  );
  arcadeSign.position.set(-5.62, 4.2, 0);
  arcadeSign.rotation.y = -Math.PI / 2;
  arcadeRoom.add(arcadeSign);
  ctx.boxes.push({ minX: 27.6, maxX: 29.2, minZ: 0.8, maxZ: 7.2, blocksSight: false });
  buildInteractiveSeat(ctx, extras, {
    id: 'tokyo_arcade_chair',
    x: 24.5,
    z: 4.0,
    rotY: Math.PI / 2,
    kind: 'spin_chair',
    color: 0xec4899,
    frameColor: 0x1e293b,
    label: 'Pro-Gamer Arcade Chair',
  });

  // 3. Sakura Manga & Books (North-West, x = -22, z = -22)
  const mangaRoom = buildEnterableRoom(ctx, {
    id: 'shibuya_manga_books',
    label: 'Sakura Manga & Books',
    x: -22,
    z: -22,
    w: 11,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.8,
    wallMat: warmShopWallMat,
    roofMat: darkSteelMat,
    floorMat: woodRamenMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const shelf = new THREE.Mesh(getBoxGeo(6.4, 2.2, 0.8), woodRamenMat);
      shelf.position.set(0, 1.1, -3.4);
      room.add(shelf);
    },
  });
  const mangaSign = new THREE.Mesh(
    getBoxGeo(4.8, 1.1, 0.2),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('SAKURA MANGA', 'Comics • Artbooks • Café', '#831843', '#fff5f9', '#f472b6'),
      emissive: 0xec4899,
      emissiveIntensity: 0.4,
    }),
  );
  mangaSign.position.set(0, 4.05, 4.62);
  mangaRoom.add(mangaSign);
  ctx.boxes.push({ minX: -25.4, maxX: -18.6, minZ: -25.9, maxZ: -24.7, blocksSight: false });
  buildInteractiveSeat(ctx, extras, {
    id: 'tokyo_manga_sofa',
    x: -22.0,
    z: -22.2,
    rotY: 0,
    kind: 'sofa',
    color: 0xdb2777,
    frameColor: 0x334155,
    label: 'Manga Reading Sofa',
  });

  // 4. Kissa Tokyo Tech Café (North-East, x = 22, z = -22)
  const kissaRoom = buildEnterableRoom(ctx, {
    id: 'shibuya_kissa_cafe',
    label: 'Kissa Tokyo Café',
    x: 22,
    z: -22,
    w: 11,
    d: 9,
    h: 4.8,
    doorSide: 'south',
    doorWidth: 2.8,
    wallMat: modernShopWallMat,
    roofMat: darkSteelMat,
    floorMat: skywalkFloorMat,
    minimapKind: 'market',
    addInteriorProps: (room) => {
      const counter = new THREE.Mesh(getBoxGeo(5.8, 1.04, 1.3), skywalkFloorMat);
      counter.position.set(0, 0.52, -2.7);
      const neonStrip = new THREE.Mesh(getBoxGeo(5.8, 0.14, 1.34), neonCyanMat);
      neonStrip.position.set(0, 1.06, -2.7);
      room.add(counter, neonStrip);
    },
  });
  const kissaSign = new THREE.Mesh(
    getBoxGeo(4.8, 1.1, 0.2),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture('KISSA TOKYO', 'Matcha Latte • Espresso', '#0f766e', '#ecfeff', '#5eead4'),
      emissive: 0x14b8a6,
      emissiveIntensity: 0.42,
    }),
  );
  kissaSign.position.set(0, 4.05, 4.62);
  kissaRoom.add(kissaSign);
  ctx.boxes.push({ minX: 19.0, maxX: 25.0, minZ: -25.4, maxZ: -24.0, blocksSight: false });

  // ---- HACHIKO PLAZA, BRONZE STATUE & SAKURA CHERRY-BLOSSOM PARK (South, z = 22..36) ----
  // Composite Bronze Hachiko Statue on Granite Pedestal (x = 0, z = 24)
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c5b3b,
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.4,
    envMapIntensity: 1.55,
  });
  addSolidBox(ctx, 0, 0.65, 24, 2.4, 1.3, 2.4, concretePierMat, { blocksSight: true });
  const hachiko = new THREE.Group();
  hachiko.position.set(0, 1.3, 24);
  const dogBody = new THREE.Mesh(getBoxGeo(0.68, 0.72, 1.05), bronzeMat);
  dogBody.position.set(0, 0.45, 0);
  dogBody.rotation.x = -0.22;
  const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bronzeMat);
  dogHead.position.set(0, 1.08, -0.34);
  const dogSnout = new THREE.Mesh(getBoxGeo(0.22, 0.18, 0.34), bronzeMat);
  dogSnout.position.set(0, 1.02, -0.62);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), bronzeMat);
  earL.position.set(-0.18, 1.36, -0.28);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), bronzeMat);
  earR.position.set(0.18, 1.36, -0.28);
  const curledTail = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 6, 12, Math.PI * 1.4), bronzeMat);
  curledTail.position.set(0, 0.66, 0.52);
  curledTail.rotation.y = Math.PI / 2;
  hachiko.add(dogBody, dogHead, dogSnout, earL, earR, curledTail);
  ctx.group.add(hachiko);

  // Sakura Blossom Park Gardens & Playable Swings (South-West & South-East)
  const sakuraCrownMat = new THREE.MeshStandardMaterial({
    color: 0xffc2dc,
    emissive: 0xf472b6,
    emissiveIntensity: 0.18,
    roughness: 0.64,
  });
  sakuraCrownMat.userData.pubgSkip = true;
  const sakuraTrunkMat = createArchitecturalWoodMaterial('#4a342a', '#2e1e18', 3);
  const addSakuraTree = (tx: number, tz: number, sc = 1.0) => {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.36 * sc, 3.1 * sc, 8), sakuraTrunkMat);
    trunk.position.y = 1.55 * sc;
    trunk.castShadow = true;
    t.add(trunk);
    const crownOffsets: Array<[number, number, number, number]> = [
      [0, 3.8, 0, 1.75],
      [-1.15, 3.35, 0.55, 1.32],
      [1.15, 3.4, -0.45, 1.36],
      [0.2, 3.25, 1.1, 1.22],
    ];
    for (const [ox, oy, oz, r] of crownOffsets) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * sc, 1), sakuraCrownMat);
      puff.position.set(ox * sc, oy * sc, oz * sc);
      puff.castShadow = true;
      t.add(puff);
    }
    ctx.group.add(t);
    ctx.circles.push({ x: tx, z: tz, radius: 0.45 * sc, blocksSight: true });
    ctx.swayFoliage.push(t);
  };

  for (const side of [-1, 1]) {
    const gx = side * 17;
    const gz = 27;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(13, 10), parkLawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(gx, 0.032, gz);
    lawn.receiveShadow = true;
    ctx.group.add(lawn);

    addSolidBox(ctx, gx - 5.2, 0.72, gz, 1.1, 1.44, 7.6, hedgeMat, { blocksSight: true });
    addSolidBox(ctx, gx + 5.2, 0.72, gz, 1.1, 1.44, 7.6, hedgeMat, { blocksSight: true });

    buildInteractiveSeat(ctx, extras, {
      id: `shibuya_sakura_swing_${side < 0 ? 'w' : 'e'}`,
      x: gx,
      z: gz,
      rotY: Math.PI,
      kind: 'swing',
      color: 0xec4899,
      frameColor: 0x334155,
      label: 'Sakura Park Swing',
    });
  }

  for (const [tx, tz, sc] of [
    [-9.5, 24.5, 1.12],
    [9.5, 24.5, 1.12],
    [-25, 21, 1.05],
    [25, 21, 1.05],
    [-11, 35, 1.08],
    [11, 35, 1.08],
    [-33, -10, 1.0],
    [33, -10, 1.0],
  ] as Array<[number, number, number]>) {
    addSakuraTree(tx, tz, sc);
  }

  // ---- GLOWING JAPANESE VENDING MACHINES & STREET BENCHES ----
  const buildVendingMachine = (vx: number, vz: number, rotY: number, accentMat: THREE.Material) => {
    const vm = new THREE.Group();
    vm.position.set(vx, 0, vz);
    vm.rotation.y = rotY;
    const body = new THREE.Mesh(getBoxGeo(1.18, 2.05, 0.82), brushedSilverMat);
    body.position.y = 1.025;
    body.castShadow = true;
    const display = new THREE.Mesh(getBoxGeo(0.96, 1.1, 0.08), accentMat);
    display.position.set(0, 1.32, 0.42);
    const slot = new THREE.Mesh(getBoxGeo(0.84, 0.34, 0.1), darkSteelMat);
    slot.position.set(0, 0.38, 0.41);
    vm.add(body, display, slot);
    ctx.group.add(vm);
    ctx.boxes.push({
      minX: vx - 0.65,
      maxX: vx + 0.65,
      minZ: vz - 0.65,
      maxZ: vz + 0.65,
      minY: 0,
      topY: 2.05,
      blocksSight: true,
    });
  };
  buildVendingMachine(-16.5, -4.5, Math.PI / 2, neonCyanMat);
  buildVendingMachine(-16.5, -2.8, Math.PI / 2, neonPinkMat);
  buildVendingMachine(16.5, -4.5, -Math.PI / 2, neonGoldMat);
  buildVendingMachine(16.5, -2.8, -Math.PI / 2, neonLimeMat);

  buildInteractiveSeat(ctx, extras, {
    id: 'shibuya_hachiko_bench_w',
    x: -4.8,
    z: 24.0,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x334155,
    frameColor: 0x94a3b8,
    label: 'Hachiko Plaza Bench',
  });
  buildInteractiveSeat(ctx, extras, {
    id: 'shibuya_hachiko_bench_e',
    x: 4.8,
    z: 24.0,
    rotY: Math.PI,
    kind: 'bench',
    color: 0x334155,
    frameColor: 0x94a3b8,
    label: 'Scramble Overlook Bench',
  });

  // ---- ANIMATED SHIBUYA TRAFFIC SIGNAL GANTRIES (4 corners around the Scramble!) ----
  const signalGreenMat = new THREE.MeshStandardMaterial({
    color: 0xdcfce7,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
  });
  const signalRedMat = new THREE.MeshStandardMaterial({
    color: 0xfee2e2,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
  });
  signalGreenMat.userData.pubgSkip = true;
  signalRedMat.userData.pubgSkip = true;

  const signalLights: Array<{ green: THREE.Mesh; red: THREE.Mesh }> = [];
  for (const [sx, sz, rotY] of [
    [-12.2, -7.8, Math.PI * 0.25],
    [12.2, -7.8, -Math.PI * 0.25],
    [-12.2, 15.8, Math.PI * 0.75],
    [12.2, 15.8, -Math.PI * 0.75],
  ] as Array<[number, number, number]>) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.8, 8), darkSteelMat);
    pole.position.set(sx, 2.9, sz);
    const arm = new THREE.Mesh(getBoxGeo(2.8, 0.18, 0.18), darkSteelMat);
    arm.position.set(sx, 5.4, sz);
    arm.rotation.y = rotY;
    const housing = new THREE.Mesh(getBoxGeo(1.15, 0.52, 0.36), darkSteelMat);
    housing.position.set(sx, 5.2, sz);
    housing.rotation.y = rotY;
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), signalGreenMat);
    gBulb.position.set(sx, 5.2, sz);
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), signalRedMat);
    rBulb.position.set(sx, 5.48, sz);
    ctx.group.add(pole, arm, housing, gBulb, rBulb);
    ctx.circles.push({ x: sx, z: sz, radius: 0.32, blocksSight: false });
    signalLights.push({ green: gBulb, red: rBulb });
  }

  // ---- INSTANCED DRIFTING PINK SAKURA PETALS SWIRLING IN THE TWILIGHT BREEZE (1 draw call!) ----
  const petalCount = 120;
  const petalGeo = new THREE.PlaneGeometry(0.26, 0.18);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xffb8d9,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const sakuraPetals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  sakuraPetals.frustumCulled = false;

  const petalSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }> = [];
  for (let i = 0; i < petalCount; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 3 + ((i * 7.3) % 34);
    const px = Math.cos(ang) * rad;
    const pz = 12 + Math.sin(ang) * rad * 0.85;
    const py = 1.2 + ((i * 1.73) % 10.5);
    petalSeeds.push({
      x: px,
      y: py,
      z: pz,
      speed: 0.48 + (i % 5) * 0.12,
      phase: i * 0.61,
    });
    _tmpObj.position.set(px, py, pz);
    _tmpObj.updateMatrix();
    sakuraPetals.setMatrixAt(i, _tmpObj.matrix);
    _tmpColor.setHSL(0.93 + (i % 3) * 0.015, 0.88, 0.82);
    sakuraPetals.setColorAt(i, _tmpColor);
  }
  sakuraPetals.instanceMatrix.needsUpdate = true;
  if (sakuraPetals.instanceColor) sakuraPetals.instanceColor.needsUpdate = true;
  ctx.group.add(sakuraPetals);

  // ---- INSTANCED RED & GOLD TOKYO IZAKAYA LANTERN STRINGS (1 draw call!) ----
  const lanternCount = 32;
  const chochinGeo = new THREE.SphereGeometry(0.24, 9, 8);
  chochinGeo.scale(0.85, 1.32, 0.85);
  const chochinMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const chochinMesh = new THREE.InstancedMesh(chochinGeo, chochinMat, lanternCount);
  chochinMesh.frustumCulled = false;
  for (let i = 0; i < lanternCount; i++) {
    const onWest = i < 16;
    const idx = i % 16;
    const lx = onWest ? -18.2 : 18.2;
    const lz = -7.0 + idx * 1.65;
    const ly = 4.2 + Math.sin((idx / 16) * Math.PI) * 0.35;
    _tmpObj.position.set(lx, ly, lz);
    _tmpObj.rotation.set(0, 0, 0);
    _tmpObj.scale.setScalar(1);
    _tmpObj.updateMatrix();
    chochinMesh.setMatrixAt(i, _tmpObj.matrix);
    _tmpColor.setHex(idx % 2 === 0 ? 0xff4d6d : 0xffd166);
    chochinMesh.setColorAt(i, _tmpColor);
  }
  chochinMesh.instanceMatrix.needsUpdate = true;
  if (chochinMesh.instanceColor) chochinMesh.instanceColor.needsUpdate = true;
  ctx.group.add(chochinMesh);

  // Sleek Tokyo Street Lamps
  for (const [lx, lz] of [
    [-14.5, 16.5],
    [14.5, 16.5],
    [-14.5, -24.5],
    [14.5, -24.5],
    [-33.0, 12.0],
    [33.0, 12.0],
  ] as Array<[number, number]>) {
    addModernLamp(ctx, lx, lz, 5.2, false);
  }

  // Sleek Illuminated Perimeter Guardrails framing Shibuya District
  addSolidBox(ctx, -43.5, 1.0, 2, 0.8, 2.0, 82, darkSteelMat, { blocksSight: false });
  addSolidBox(ctx, 43.5, 1.0, 2, 0.8, 2.0, 82, darkSteelMat, { blocksSight: false });
  addSolidBox(ctx, 0, 1.0, -39.5, 88, 2.0, 0.8, darkSteelMat, { blocksSight: false });
  addSolidBox(ctx, 0, 1.0, 41.5, 88, 2.0, 0.8, darkSteelMat, { blocksSight: false });

  // Animate Yamanote Train, Drifting Sakura Petals, Neon Billboards & Scramble Signals (zero-GC)
  animator.add((elapsed, dt) => {
    // Yamanote Express Train gliding along the elevated viaduct
    const trainCycle = ((elapsed * 7.5 + 48) % 96) - 48;
    trainGroup.position.x = trainCycle;

    // Subtle neon billboard emissive breathe
    billboardA.mat.emissiveIntensity = 1.28 + Math.sin(elapsed * 2.2) * 0.2;
    billboardB.mat.emissiveIntensity = 1.28 + Math.cos(elapsed * 1.9) * 0.2;
    billboardC.mat.emissiveIntensity = 1.28 + Math.sin(elapsed * 2.5 + 1.1) * 0.2;
    billboardD.mat.emissiveIntensity = 1.28 + Math.cos(elapsed * 2.1 + 2.0) * 0.2;

    // Scramble Crossing Pedestrian Walk / Wait Signal Cycle (alternates every 7s)
    const walkActive = Math.floor(elapsed / 7) % 2 === 0;
    for (let i = 0; i < signalLights.length; i++) {
      signalLights[i].green.visible = walkActive;
      signalLights[i].red.visible = !walkActive;
    }

    // Gently swirling pink sakura petals
    for (let i = 0; i < petalSeeds.length; i++) {
      const p = petalSeeds[i];
      p.y -= p.speed * dt;
      if (p.y < 0.18) {
        p.y = 10.5 + (i % 4) * 0.6;
      }
      const driftX = p.x + Math.sin(elapsed * 0.9 + p.phase) * 1.45;
      const driftZ = p.z + Math.cos(elapsed * 0.75 + p.phase) * 1.15;
      _tmpObj.position.set(driftX, p.y, driftZ);
      _tmpObj.rotation.set(
        elapsed * 1.6 + p.phase,
        elapsed * 1.1 + p.phase,
        Math.sin(elapsed * 2.0 + p.phase) * 0.6,
      );
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      sakuraPetals.setMatrixAt(i, _tmpObj.matrix);
    }
    sakuraPetals.instanceMatrix.needsUpdate = true;
  });

  ctx.landmarks.push(
    { x: 0, z: 4, radius: 11.5, kind: 'courtyard' },
    { x: 0, z: 24, radius: 2.5, kind: 'well' },
    { x: -17, z: 27, radius: 6.5, kind: 'garden' },
    { x: 17, z: 27, radius: 6.5, kind: 'garden' },
  );

  ctx.hidingSpots.push(
    { x: -16.0, z: -29.0, label: 'West Viaduct Pier', kind: 'wall' },
    { x: 16.0, z: -29.0, label: 'East Viaduct Pier', kind: 'wall' },
    { x: -18.0, z: -6.0, label: 'Ramen Vending Alley', kind: 'gully' },
    { x: 18.0, z: -6.0, label: 'Arcade Neon Corner', kind: 'gully' },
    { x: -17.0, z: 21.0, label: 'West Sakura Grove', kind: 'tree' },
    { x: 17.0, z: 21.0, label: 'East Sakura Grove', kind: 'tree' },
    { x: 0.0, z: 27.5, label: 'Behind Hachiko Pedestal', kind: 'wall' },
    { x: 0.0, z: -27.0, label: 'Center Viaduct Pillar', kind: 'wall' },
  );

  ctx.patrolPoints.push(
    new THREE.Vector3(0, 0, 4),
    new THREE.Vector3(-12, 0, 4),
    new THREE.Vector3(12, 0, 4),
    new THREE.Vector3(0, 0, -6),
    new THREE.Vector3(0, 0, 16),
    new THREE.Vector3(-14, 0, -24),
    new THREE.Vector3(14, 0, -24),
    new THREE.Vector3(-24, 0, -8),
    new THREE.Vector3(24, 0, -8),
    new THREE.Vector3(-8, 0, 34),
    new THREE.Vector3(8, 0, 34),
    new THREE.Vector3(0, 0, -26),
  );

  return {
    group: ctx.group,
    colliders: { boxes: ctx.boxes, circles: ctx.circles, worldRadius: ctx.worldRadius },
    swayFoliage: ctx.swayFoliage,
    patrolPoints: ctx.patrolPoints,
    hidingSpots: ctx.hidingSpots,
    houseInteriors: ctx.houseInteriors,
    minimapLayout: ctx.minimapLayout,
    pondWater: null,
    seats: extras.seats,
    escalators: extras.escalators,
    interactiveDoors: extras.interactiveDoors,
    animate: (elapsed, dt) => animator.update(elapsed, dt),
    spawnPoints: {
      previewPos: [0, 0, 14],
      previewCamPos: [18, 12, 26],
      previewLookAt: [0, 9, -18],
      seeker: [0, 4.0, Math.PI],
      hiders: [
        [-11.0, 4.0, 1.57],
        [11.0, 4.0, -1.57],
        [-12.0, -24.0, 2.2],
        [12.0, -24.0, -2.2],
        [-22.0, -8.0, 0.8],
        [22.0, -8.0, -0.8],
        [-8.0, 34.0, 0.3],
        [8.0, 34.0, -0.3],
        [-10.0, 17.0, 2.5],
        [10.0, 17.0, -2.5],
      ],
    },
  };
}
