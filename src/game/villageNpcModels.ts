import * as THREE from 'three';
import { VillageTextureSet } from './textures';

export type VillagerArchetype =
  | 'elder'
  | 'woman'
  | 'man'
  | 'vendor'
  | 'child_boy'
  | 'child_girl'
  | 'tourist'
  | 'security'
  | 'pilot'
  | 'student'
  | 'professor'
  | 'bride'
  | 'groom'
  | 'shopper'
  | 'cashier'
  | 'beachgoer'
  | 'cricketer_blue'
  | 'cricketer_gold'
  | 'umpire';

export type VillagerAnimMode =
  | 'walk'
  | 'idle'
  | 'talk'
  | 'sit_charpai'
  | 'sell'
  | 'buy'
  | 'cycle'
  | 'cricket_bat'
  | 'cricket_bowl'
  | 'cricket_field'
  | 'cricket_keep'
  | 'cricket_umpire_idle'
  | 'cricket_umpire_four'
  | 'cricket_umpire_six'
  | 'teach'
  | 'sit_bench'
  | 'slapped'
  | 'slapped_seated'
  | 'dance'
  | 'selfie'
  | 'laugh'
  | 'slip'
  | 'wave'
  | 'chicken'
  | 'nagin'
  | 'robot'
  | 'tease';

export type AnimalSpecies = 'cow' | 'buffalo' | 'goat' | 'dog' | 'cat' | 'chicken';
export type AnimalAnimMode =
  | 'walk'
  | 'graze'
  | 'idle'
  | 'rest'
  | 'sniff'
  | 'alert'
  | 'peck'
  | 'groom'
  | 'scurry'
  | 'chase_tail'
  | 'eat_plant';

export interface VillagerBikeParts {
  root: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  crank: THREE.Group;
  handlebar: THREE.Group;
}

export interface VillagerRig {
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
  bike: VillagerBikeParts | null;
  shadowPlane: THREE.Mesh;
  walkPhase: number;
  idlePhase: number;
  archetype: VillagerArchetype;
  updatePose: (
    mode: VillagerAnimMode,
    dt: number,
    speed: number,
    actionPhase?: number,
    steerAngle?: number,
  ) => void;
}

export interface AnimalRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  neckHead: THREE.Group;
  headGroup: THREE.Group;
  jaw: THREE.Group;
  tail: THREE.Group;
  tailLower: THREE.Group | null;
  bellPivot: THREE.Group | null;
  legs: [THREE.Group, THREE.Group, THREE.Group, THREE.Group]; // FL, FR, BL, BR hip/shoulder pivots
  lowerLegs: [THREE.Group, THREE.Group, THREE.Group, THREE.Group]; // FL, FR, BL, BR knee/hock pivots
  ears: [THREE.Object3D, THREE.Object3D];
  wings?: [THREE.Object3D, THREE.Object3D];
  eyelids?: [THREE.Object3D, THREE.Object3D];
  species: AnimalSpecies;
  walkPhase: number;
  idlePhase: number;
  baseBodyY: number;
  updatePose: (
    mode: AnimalAnimMode,
    dt: number,
    speed: number,
    lookYawOffset?: number,
    excited?: boolean,
  ) => void;
}

export interface NpcAssetPool {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  // Shared villager geometries
  headGeo: THREE.SphereGeometry;
  neckGeo: THREE.CylinderGeometry;
  torsoGeo: THREE.BoxGeometry;
  hipsGeo: THREE.BoxGeometry;
  upperArmGeo: THREE.CylinderGeometry;
  forearmGeo: THREE.CylinderGeometry;
  handGeo: THREE.SphereGeometry;
  thighGeo: THREE.CylinderGeometry;
  shinGeo: THREE.CylinderGeometry;
  footGeo: THREE.BoxGeometry;
  dhotiGeo: THREE.CylinderGeometry;
  sareeSkirtGeo: THREE.CylinderGeometry;
  kurtaHemGeo: THREE.CylinderGeometry;
  hairCapGeo: THREE.SphereGeometry;
  bunGeo: THREE.SphereGeometry;
  turbanGeo: THREE.TorusGeometry;
  turbanTopGeo: THREE.SphereGeometry;
  // Shared bicycle geometries
  bikeTireGeo: THREE.TorusGeometry;
  bikeRimGeo: THREE.TorusGeometry;
  bikeSpokeGeo: THREE.CylinderGeometry;
  bikeSeatGeo: THREE.BoxGeometry;
  // Face textures keyed by archetype+skinIdx
  faceMats: Map<string, THREE.MeshStandardMaterial>;
  animalCoatMats: Map<string, THREE.MeshStandardMaterial>;
  skinMats: THREE.MeshStandardMaterial[];
  hairDarkMat: THREE.MeshStandardMaterial;
  hairGreyMat: THREE.MeshStandardMaterial;
  sandalMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  charpaiWeaveMat: THREE.MeshStandardMaterial;
  bikeTireMat: THREE.MeshStandardMaterial;
  bikeChromeMat: THREE.MeshStandardMaterial;
  bikeLeatherMat: THREE.MeshStandardMaterial;
  fabricWeaveTex: THREE.CanvasTexture;
  // Shared funny facial expression & selfie prop assets
  browGeo: THREE.BoxGeometry;
  mouthGeo: THREE.SphereGeometry;
  phoneGeo: THREE.BoxGeometry;
  flashGeo: THREE.CircleGeometry;
  mouthDarkMat: THREE.MeshBasicMaterial;
  phoneMat: THREE.MeshStandardMaterial;
  flashMat: THREE.MeshBasicMaterial;
  schoolNavyMat: THREE.MeshStandardMaterial;
  schoolTieMat: THREE.MeshStandardMaterial;
  zariGoldMat: THREE.MeshStandardMaterial;
  ribbonRedMat: THREE.MeshStandardMaterial;
  sockWhiteMat: THREE.MeshStandardMaterial;
  blackShoeMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

const NATURAL_SKIN_HEXES = [0xdcb08a, 0xd19f78, 0xe2bc9a, 0xc9946d, 0xd8a882];

const SAREE_PALETTE = [
  { main: 0xb93730, border: 0xe6b447 }, // Vermilion & gold
  { main: 0x246b68, border: 0xdf9e3a }, // Peacock teal & mustard
  { main: 0xbf5c28, border: 0xf0d27a }, // Marigold saffron
  { main: 0x9c2f5d, border: 0xe8be56 }, // Rani pink & zari
  { main: 0x355c92, border: 0xd99b43 }, // Indigo blue & gold
  { main: 0x4f7836, border: 0xdfa83c }, // Parrot green & gold
];

const KURTA_PALETTE = [
  0xf2ead9, // Khadi cream
  0xdfcfb2, // Warm beige
  0xc8d7e3, // Sky cotton
  0xe3c398, // Mustard khadi
  0xd4e0c8, // Sage kurta
  0xd8b49e, // Terracotta cotton
];

const CHILD_TOP_PALETTE = [
  0xd65138,
  0x2f6fa3,
  0x3b8656,
  0xdca030,
  0x8e4c8f,
  0x2e8286,
];

function createFabricWeaveTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, 128, 2);
    }
    for (let x = 0; x < 128; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, 0, 2, 128);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createVillagerFaceTexture(
  skinHex: number,
  options: {
    mustache?: 'dark' | 'white' | 'none';
    bindi?: boolean;
    child?: boolean;
    seed: number;
  },
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const c = new THREE.Color(skinHex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);

  // Soft warm subsurface-like facial skin gradient (lit forehead/cheeks, gently shaded temples/jaw)
  const grad = ctx.createRadialGradient(128, 112, 22, 128, 128, 148);
  grad.addColorStop(0, `rgb(${Math.min(255, r + 18)}, ${Math.min(255, g + 14)}, ${Math.min(255, b + 10)})`);
  grad.addColorStop(0.65, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(1, `rgb(${Math.max(0, r - 26)}, ${Math.max(0, g - 22)}, ${Math.max(0, b - 19)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle natural skin micro-tone & cheek warmth
  ctx.fillStyle = 'rgba(212, 114, 92, 0.19)';
  ctx.beginPath();
  ctx.ellipse(76, 144, 24, 15, -0.1, 0, Math.PI * 2);
  ctx.ellipse(180, 144, 24, 15, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Gentle orbital eye-socket & under-brow depth shading
  ctx.fillStyle = `rgba(${Math.max(0, r - 42)}, ${Math.max(0, g - 36)}, ${Math.max(0, b - 32)}, 0.22)`;
  ctx.beginPath();
  ctx.ellipse(92, 114, 22, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(164, 114, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Natural sculpted eyebrows
  ctx.strokeStyle = options.mustache === 'white' ? '#706b66' : '#261812';
  ctx.lineWidth = options.child ? 5.5 : 6.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(68, 97);
  ctx.quadraticCurveTo(92, 88, 112, 95);
  ctx.moveTo(144, 95);
  ctx.quadraticCurveTo(164, 88, 188, 97);
  ctx.stroke();

  // Lifelike human eyes (almond sclera, shaded iris + dark limbal ring, pupil, dual catchlights, lid crease)
  const irisColors = ['#351f12', '#472a18', '#29170e', '#52341d', '#3a2b1d'];
  const irisHex = irisColors[options.seed % irisColors.length];
  const drawEye = (ex: number, ey: number, flip: number) => {
    // Upper eyelid crease
    ctx.strokeStyle = `rgba(${Math.max(0, r - 52)}, ${Math.max(0, g - 45)}, ${Math.max(0, b - 40)}, 0.45)`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ex, ey + 6, 19, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Almond sclera
    ctx.fillStyle = '#f8f3ee';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 16.5, options.child ? 11.8 : 10.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle top sclera shadow from upper lid
    ctx.fillStyle = 'rgba(55, 42, 38, 0.14)';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 5, 15.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Limbal ring & detailed iris
    const irisR = options.child ? 8.8 : 7.8;
    ctx.fillStyle = '#190e09';
    ctx.beginPath();
    ctx.arc(ex + flip * 0.4, ey, irisR + 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = irisHex;
    ctx.beginPath();
    ctx.arc(ex + flip * 0.4, ey, irisR - 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0d0806';
    ctx.beginPath();
    ctx.arc(ex + flip * 0.4, ey, irisR * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Crisp primary + secondary corneal catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.6, ey - 2.6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.arc(ex + 2.4, ey + 2.0, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Natural upper lash line
    ctx.strokeStyle = '#1f130d';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(ex, ey + 3.2, 16.5, Math.PI * 1.14, Math.PI * 1.86);
    ctx.stroke();
  };
  drawEye(92, 116, 1);
  drawEye(164, 116, -1);

  // Sculpted nose bridge highlight + tip shadow + subtle nostrils
  ctx.fillStyle = `rgba(${Math.min(255, r + 24)}, ${Math.min(255, g + 20)}, ${Math.min(255, b + 16)}, 0.35)`;
  ctx.beginPath();
  ctx.ellipse(128, 128, 4.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(${Math.max(0, r - 48)}, ${Math.max(0, g - 44)}, ${Math.max(0, b - 40)}, 0.52)`;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(126, 110);
  ctx.lineTo(123, 141);
  ctx.quadraticCurveTo(128, 147, 134, 141);
  ctx.stroke();

  ctx.fillStyle = `rgba(${Math.max(0, r - 64)}, ${Math.max(0, g - 58)}, ${Math.max(0, b - 52)}, 0.45)`;
  ctx.beginPath();
  ctx.ellipse(121, 143, 3.2, 2.0, 0, 0, Math.PI * 2);
  ctx.ellipse(135, 143, 3.2, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Traditional bindi for village women & brides
  if (options.bindi) {
    ctx.fillStyle = options.seed % 2 === 0 ? '#b81f24' : '#8f1722';
    ctx.beginPath();
    ctx.arc(128, 88, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted natural lips with subtle expression variation (warm smile / calm expression)
  const smileCurve = options.seed % 3 === 0 ? 182 : 178;
  ctx.fillStyle = options.bindi ? 'rgba(176, 62, 64, 0.78)' : 'rgba(154, 86, 76, 0.65)';
  ctx.beginPath();
  ctx.moveTo(104, 170);
  ctx.quadraticCurveTo(128, 164, 152, 170);
  ctx.quadraticCurveTo(128, smileCurve + 4, 104, 170);
  ctx.fill();

  ctx.strokeStyle = options.bindi ? '#8f2d32' : '#7b4137';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(104, 170);
  ctx.quadraticCurveTo(128, smileCurve - 2, 152, 170);
  ctx.stroke();

  // Classic trimmed mustache for elders/men/vendors
  if (options.mustache && options.mustache !== 'none') {
    ctx.fillStyle = options.mustache === 'white' ? '#dcd8d2' : '#241a15';
    ctx.beginPath();
    ctx.moveTo(128, 153);
    ctx.quadraticCurveTo(108, 150, 90, 162);
    ctx.quadraticCurveTo(108, 167, 128, 160);
    ctx.quadraticCurveTo(148, 167, 166, 162);
    ctx.quadraticCurveTo(148, 150, 128, 153);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNpcAssetPool(textures: VillageTextureSet): NpcAssetPool {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const createdTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.12, 1.12));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );

  // Shared villager primitive geometries (low-poly clean silhouettes for Android speed)
  const headGeo = trackGeo(new THREE.SphereGeometry(0.185, 12, 10));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.1, 8));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.41, 0.47, 0.24));
  const hipsGeo = trackGeo(new THREE.BoxGeometry(0.39, 0.16, 0.23));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 7));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.044, 0.25, 7));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.05, 7, 6));
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.084, 0.072, 0.34, 7));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.052, 0.32, 7));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.068, 0.21));
  const dhotiGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.25, 0.56, 10));
  const sareeSkirtGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.31, 0.62, 10));
  const kurtaHemGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.38, 10));
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.194, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const bunGeo = trackGeo(new THREE.SphereGeometry(0.085, 8, 8));
  const turbanGeo = trackGeo(new THREE.TorusGeometry(0.175, 0.055, 7, 14));
  const turbanTopGeo = trackGeo(
    new THREE.SphereGeometry(0.195, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52),
  );

  // Shared bicycle geometries
  const bikeTireGeo = trackGeo(new THREE.TorusGeometry(0.33, 0.028, 7, 16));
  const bikeRimGeo = trackGeo(new THREE.TorusGeometry(0.3, 0.011, 5, 14));
  const bikeSpokeGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.6, 4));
  const bikeSeatGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.22));

  const skinMats = NATURAL_SKIN_HEXES.map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.64,
        metalness: 0.0,
      }),
    ),
  );

  const hairDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.78 }),
  );
  const hairGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbcb8b0, roughness: 0.82 }),
  );
  const sandalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4f3422, roughness: 0.78 }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.82 }),
  );
  const charpaiWeaveMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.charpaiWeave,
      roughness: 0.92,
    }),
  );
  const bikeTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.88 }),
  );
  const bikeChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d5da,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );
  const bikeLeatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57331d, roughness: 0.68 }),
  );

  // Shared funny expression & selfie prop geometries/materials (1 GPU allocation per pool)
  const browGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.012, 0.012));
  const mouthGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 6));
  const phoneGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.135, 0.014));
  const flashGeo = trackGeo(new THREE.CircleGeometry(0.095, 10));
  const mouthDarkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x451614 }));
  const phoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.25,
      metalness: 0.65,
    }),
  );
  const flashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfffce0,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const schoolNavyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b2848, roughness: 0.78 }),
  );
  const schoolTieMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9e1b2c, roughness: 0.62 }),
  );
  const zariGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe7b642,
      roughness: 0.36,
      metalness: 0.48,
    }),
  );
  const ribbonRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc82333, roughness: 0.52 }),
  );
  const sockWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.82 }),
  );
  const blackShoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.34 }),
  );

  const fabricWeaveTex = createFabricWeaveTexture();
  createdTextures.push(fabricWeaveTex);

  const faceMats = new Map<string, THREE.MeshStandardMaterial>();
  const animalCoatMats = new Map<string, THREE.MeshStandardMaterial>();

  return {
    geometries,
    materials,
    textures: createdTextures,
    shadowGeo,
    shadowMat,
    headGeo,
    neckGeo,
    torsoGeo,
    hipsGeo,
    upperArmGeo,
    forearmGeo,
    handGeo,
    thighGeo,
    shinGeo,
    footGeo,
    dhotiGeo,
    sareeSkirtGeo,
    kurtaHemGeo,
    hairCapGeo,
    bunGeo,
    turbanGeo,
    turbanTopGeo,
    bikeTireGeo,
    bikeRimGeo,
    bikeSpokeGeo,
    bikeSeatGeo,
    faceMats,
    animalCoatMats,
    skinMats,
    hairDarkMat,
    hairGreyMat,
    sandalMat,
    woodMat,
    charpaiWeaveMat,
    bikeTireMat,
    bikeChromeMat,
    bikeLeatherMat,
    fabricWeaveTex,
    browGeo,
    mouthGeo,
    phoneGeo,
    flashGeo,
    mouthDarkMat,
    phoneMat,
    flashMat,
    schoolNavyMat,
    schoolTieMat,
    zariGoldMat,
    ribbonRedMat,
    sockWhiteMat,
    blackShoeMat,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of createdTextures) t.dispose();
      geometries.length = 0;
      materials.length = 0;
      createdTextures.length = 0;
      faceMats.clear();
      animalCoatMats.clear();
    },
  };
}

function getPooledFaceMaterial(
  pool: NpcAssetPool,
  archetype: VillagerArchetype,
  skinIndex: number,
  seed: number,
): THREE.MeshStandardMaterial {
  const mustache =
    archetype === 'elder'
      ? 'white'
      : archetype === 'man' || archetype === 'vendor'
        ? 'dark'
        : 'none';
  const bindi = archetype === 'woman';
  const child = archetype === 'child_boy' || archetype === 'child_girl';
  const key = `${archetype}_${skinIndex}_${seed % 2}`;
  const existing = pool.faceMats.get(key);
  if (existing) return existing;

  const tex = createVillagerFaceTexture(NATURAL_SKIN_HEXES[skinIndex], {
    mustache,
    bindi,
    child,
    seed,
  });
  pool.textures.push(tex);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.64,
    metalness: 0.0,
  });
  pool.materials.push(mat);
  pool.faceMats.set(key, mat);
  return mat;
}

function buildRideableBicycle(
  pool: NpcAssetPool,
  frameColor: number,
): VillagerBikeParts {
  const root = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    roughness: 0.36,
    metalness: 0.72,
  });
  pool.materials.push(frameMat);

  const wheelY = 0.33;
  const makeWheel = (wz: number): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(0, wheelY, wz);

    const spinGroup = new THREE.Group();
    spinGroup.rotation.y = Math.PI / 2;
    const tire = new THREE.Mesh(pool.bikeTireGeo, pool.bikeTireMat);
    const rim = new THREE.Mesh(pool.bikeRimGeo, pool.bikeChromeMat);
    spinGroup.add(tire, rim);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(pool.bikeSpokeGeo, pool.bikeChromeMat);
      spoke.rotation.z = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }
    wg.add(spinGroup);
    root.add(wg);
    return wg;
  };

  const rearWheel = makeWheel(-0.52);
  const frontWheel = makeWheel(0.52);

  const addTube = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    parent: THREE.Object3D = root,
  ) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(radius, radius, len, 6);
    pool.geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
  };

  const rearHub = new THREE.Vector3(0, wheelY, -0.52);
  const crankPos = new THREE.Vector3(0, 0.31, -0.06);
  const seatTop = new THREE.Vector3(0, 0.78, -0.18);
  const headTop = new THREE.Vector3(0, 0.82, 0.38);
  const headBot = new THREE.Vector3(0, 0.65, 0.42);
  const frontHub = new THREE.Vector3(0, wheelY, 0.52);

  addTube(rearHub, crankPos, 0.017, frameMat);
  addTube(rearHub, seatTop, 0.017, frameMat);
  addTube(crankPos, seatTop, 0.02, frameMat);
  addTube(crankPos, headBot, 0.02, frameMat);
  addTube(seatTop, headTop, 0.018, frameMat);
  addTube(headBot, headTop, 0.022, frameMat);
  addTube(headBot, frontHub, 0.016, frameMat);

  // Saddle
  const seat = new THREE.Mesh(pool.bikeSeatGeo, pool.bikeLeatherMat);
  seat.position.set(0, 0.82, -0.19);
  root.add(seat);

  // Handlebar group
  const handlebar = new THREE.Group();
  handlebar.position.set(0, 0.85, 0.37);
  const barGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.5, 6);
  barGeo.rotateZ(Math.PI / 2);
  pool.geometries.push(barGeo);
  const bar = new THREE.Mesh(barGeo, pool.bikeChromeMat);
  handlebar.add(bar);
  root.add(handlebar);

  // Spinning pedal crank
  const crank = new THREE.Group();
  crank.position.copy(crankPos);
  const gearGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.02, 10);
  gearGeo.rotateZ(Math.PI / 2);
  pool.geometries.push(gearGeo);
  const gear = new THREE.Mesh(gearGeo, pool.bikeChromeMat);
  crank.add(gear);

  const pedalGeo = new THREE.BoxGeometry(0.08, 0.024, 0.045);
  pool.geometries.push(pedalGeo);
  const leftPedal = new THREE.Mesh(pedalGeo, pool.bikeTireMat);
  leftPedal.position.set(-0.14, 0.11, 0);
  const rightPedal = new THREE.Mesh(pedalGeo, pool.bikeTireMat);
  rightPedal.position.set(0.14, -0.11, 0);
  crank.add(leftPedal, rightPedal);
  root.add(crank);

  return { root, frontWheel, rearWheel, crank, handlebar };
}

export interface VillagerBuildOptions {
  archetype: VillagerArchetype;
  seed: number;
  withBike?: boolean;
  withCricketBat?: boolean;
  withCricketHelmet?: boolean;
  withCricketPads?: boolean;
  withKeeperGloves?: boolean;
  withCricketCap?: boolean;
  withUmpireHat?: boolean;
  withBasket?: boolean;
  withMatka?: boolean;
  withWalkingStick?: boolean;
  withJhola?: boolean;
  withSpectacles?: boolean;
  withChalkStick?: boolean;
}

export function createVillagerNpc(
  pool: NpcAssetPool,
  opts: VillagerBuildOptions,
): VillagerRig {
  const { archetype, seed } = opts;
  const isChild = archetype === 'child_boy' || archetype === 'child_girl';
  const isWoman = archetype === 'woman';
  const isElder = archetype === 'elder';

  const root = new THREE.Group();
  root.userData.isAmbientNpc = true;

  const heightScale = isChild
    ? 0.78 + (seed % 3) * 0.03
    : isElder
      ? 1.04
      : isWoman
        ? 1.0
        : 1.05;
  root.scale.setScalar(heightScale);

  const shadowPlane = new THREE.Mesh(pool.shadowGeo, pool.shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const skinIdx = seed % pool.skinMats.length;
  const skinMat = pool.skinMats[skinIdx];
  const faceMat = getPooledFaceMaterial(pool, archetype, skinIdx, seed);

  const childVariant = seed % 3;
  const isChildSchoolBoy = archetype === 'child_boy' && childVariant === 0;
  const isChildKurtaBoy = archetype === 'child_boy' && childVariant === 1;
  const isChildSchoolGirl = archetype === 'child_girl' && childVariant === 1;
  const isChildSalwarGirl = archetype === 'child_girl' && childVariant === 2;
  const isChildFrockGirl = archetype === 'child_girl' && childVariant === 0;
  const isStudentFemale = archetype === 'student' && seed % 2 === 1;

  // Outfit materials
  let topColor = KURTA_PALETTE[seed % KURTA_PALETTE.length];
  let bottomColor = 0xf0e7d6;
  let accentColor = 0xc94228;

  if (isWoman) {
    const sp = SAREE_PALETTE[seed % SAREE_PALETTE.length];
    topColor = sp.main;
    bottomColor = sp.main;
    accentColor = sp.border;
  } else if (archetype === 'bride') {
    topColor = 0xb91c1c; // Rich crimson bridal lehenga
    bottomColor = 0x991b1b;
    accentColor = 0xfacc15; // Gold zari embroidery
  } else if (archetype === 'groom') {
    topColor = 0xfdf4e3; // Royal ivory sherwani
    bottomColor = 0xf5e8cc;
    accentColor = 0xb91c1c; // Crimson royal safa & stole
  } else if (archetype === 'security') {
    topColor = 0x1e3a5f; // Crisp navy security uniform
    bottomColor = 0x172554;
    accentColor = 0xeab308; // Gold badge & belt
  } else if (archetype === 'pilot') {
    topColor = 0xf8fafc; // Airline captain crisp white shirt
    bottomColor = 0x1e293b;
    accentColor = 0xeab308; // Gold captain stripes
  } else if (archetype === 'cashier') {
    topColor = 0x166534; // ValueMart staff polo/apron
    bottomColor = 0x262f3b;
    accentColor = 0xfacc15;
  } else if (archetype === 'professor') {
    topColor = seed % 2 === 0 ? 0x475569 : 0x5c4a3e; // Smart blazer
    bottomColor = 0x2c3440;
    accentColor = 0xe2e8f0;
  } else if (archetype === 'student') {
    topColor = seed % 2 === 0 ? 0xf4f1e6 : 0xcce2f5; // Crisp Indian school shirt
    bottomColor = 0x1b2848; // Indian school navy shorts/pinafore
    accentColor = 0x9e1b2c; // Maroon school tie & ribbon
  } else if (archetype === 'tourist' || archetype === 'shopper' || archetype === 'beachgoer') {
    // Festive & everyday Indian kids/youth kurtas & pattu colors
    const desiTops = [0xd45234, 0x2f8c86, 0xc7365e, 0xe6a832, 0x3f915c, 0x3869a6, 0xd96284];
    topColor = desiTops[seed % desiTops.length];
    bottomColor = seed % 2 === 0 ? 0xf3ead7 : 0x1b2848;
    accentColor = 0xe7b642;
  } else if (archetype === 'cricketer_blue') {
    topColor = 0x1b56b8; // Royal international blue ODI jersey
    bottomColor = 0x154393; // Matching athletic track pants
    accentColor = 0xf59e0b; // Saffron-gold collar & jersey stripe
  } else if (archetype === 'cricketer_gold') {
    topColor = 0xeab308; // Visiting team canary-gold ODI jersey
    bottomColor = 0x166534; // Forest green athletic trousers
    accentColor = 0x14532d; // Deep green collar & sleeve stripe
  } else if (archetype === 'umpire') {
    topColor = 0xf8fafc; // Crisp white international match umpire shirt
    bottomColor = 0x1e242e; // Tailored black umpire trousers
    accentColor = 0x1e293b; // Dark blazer collar/tie accent
  } else if (isChildSchoolBoy || isChildSchoolGirl) {
    topColor = seed % 2 === 0 ? 0xf4f1e6 : 0xcce2f5;
    bottomColor = 0x1b2848;
    accentColor = 0x9e1b2c;
  } else if (isChildKurtaBoy || isChildSalwarGirl) {
    topColor = CHILD_TOP_PALETTE[seed % CHILD_TOP_PALETTE.length];
    bottomColor = 0xf3ead7;
    accentColor = 0xe7b642;
  } else if (isChildFrockGirl) {
    topColor = CHILD_TOP_PALETTE[seed % CHILD_TOP_PALETTE.length];
    bottomColor = topColor;
    accentColor = 0xe7b642;
  } else if (isChild) {
    // Madras check half-shirt & khaki half-pants
    topColor = CHILD_TOP_PALETTE[seed % CHILD_TOP_PALETTE.length];
    bottomColor = 0x6b563c;
    accentColor = 0xe8ba48;
  } else if (isElder) {
    topColor = 0xf4eee0;
    bottomColor = 0xefe7d5;
    accentColor = seed % 2 === 0 ? 0xd67c2b : 0xb3382c;
  } else if (archetype === 'vendor') {
    topColor = seed % 2 === 0 ? 0xe5d3b0 : 0xc6d5dc;
    bottomColor = 0x6f5a44;
    accentColor = 0xc43628;
  } else {
    bottomColor = seed % 2 === 0 ? 0xebe2d0 : 0x454a56;
    accentColor = seed % 2 === 0 ? 0xc43628 : 0x2a6658;
  }

  const topMat = new THREE.MeshStandardMaterial({
    color: topColor,
    map: pool.fabricWeaveTex,
    roughness: 0.82,
    metalness: archetype === 'bride' || archetype === 'groom' ? 0.14 : 0.02,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: bottomColor,
    map: pool.fabricWeaveTex,
    roughness: 0.86,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: archetype === 'bride' || archetype === 'security' || archetype === 'pilot' ? 0.42 : 0.74,
    metalness: archetype === 'bride' || archetype === 'security' || archetype === 'pilot' ? 0.35 : 0.04,
  });
  pool.materials.push(topMat, bottomMat, accentMat);

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.66;
  root.add(bodyRoot);

  const hasSchoolSocks =
    isChildSchoolBoy || isChildSchoolGirl || archetype === 'student';
  const hasFullPyjamaLegs = isChildKurtaBoy || isChildSalwarGirl;

  // Legs
  const makeLeg = (xOffset: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0, 0);

    const hasBareThigh =
      isChildFrockGirl || isChildSchoolGirl || isStudentFemale;
    const thighMat = hasBareThigh ? skinMat : bottomMat;
    const thigh = new THREE.Mesh(pool.thighGeo, thighMat);
    thigh.position.y = -0.16;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.32, 0);
    hip.add(knee);

    const shinMat =
      hasFullPyjamaLegs || (!isChild && archetype !== 'student')
        ? bottomMat
        : hasSchoolSocks
          ? pool.sockWhiteMat
          : skinMat;
    const shin = new THREE.Mesh(pool.shinGeo, shinMat);
    shin.position.y = -0.15;
    knee.add(shin);

    // Top bare-knee cap above knee-high socks for school kids
    if (hasSchoolSocks && (isChild || isStudentFemale)) {
      const kneeSkin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.061, 0.095, 7),
        skinMat,
      );
      pool.geometries.push(kneeSkin.geometry);
      kneeSkin.position.y = -0.045;
      knee.add(kneeSkin);
    }

    const footMat =
      hasSchoolSocks
        ? pool.blackShoeMat
        : archetype === 'cricketer_blue' || archetype === 'cricketer_gold'
          ? accentMat
          : pool.sandalMat;
    const foot = new THREE.Mesh(pool.footGeo, footMat);
    foot.position.set(0, -0.31, 0.04);
    knee.add(foot);

    if (opts.withCricketPads) {
      const padGeo = new THREE.BoxGeometry(0.145, 0.36, 0.145);
      pool.geometries.push(padGeo);
      const padMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      pool.materials.push(padMat);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(0, -0.14, 0.035);
      knee.add(pad);
    }

    return { hip, knee };
  };

  const leftLegParts = makeLeg(-0.115);
  const rightLegParts = makeLeg(0.115);
  bodyRoot.add(leftLegParts.hip, rightLegParts.hip);

  // Torso
  const torso = new THREE.Group();
  bodyRoot.add(torso);

  const hipsMesh = new THREE.Mesh(pool.hipsGeo, bottomMat);
  hipsMesh.position.y = 0.04;
  torso.add(hipsMesh);

  const chestMesh = new THREE.Mesh(pool.torsoGeo, topMat);
  chestMesh.position.y = 0.33;
  torso.add(chestMesh);

  // Traditional garment silhouettes
  if (isWoman) {
    // Flowing saree skirt + diagonal draped pallu + zari border
    const sareeSkirt = new THREE.Mesh(pool.sareeSkirtGeo, topMat);
    sareeSkirt.scale.set(1.0, 1.0, 0.76);
    sareeSkirt.position.y = -0.16;
    torso.add(sareeSkirt);

    const borderGeo = new THREE.CylinderGeometry(0.295, 0.315, 0.08, 10);
    pool.geometries.push(borderGeo);
    const border = new THREE.Mesh(borderGeo, accentMat);
    border.scale.set(1.0, 1.0, 0.76);
    border.position.y = -0.43;
    torso.add(border);

    const palluGeo = new THREE.BoxGeometry(0.13, 0.56, 0.27);
    pool.geometries.push(palluGeo);
    const pallu = new THREE.Mesh(palluGeo, accentMat);
    pallu.position.set(-0.04, 0.33, 0.01);
    pallu.rotation.z = 0.54;
    torso.add(pallu);
  } else if (isElder) {
    // Draped traditional dhoti & long white kurta + shoulder shawl/gamcha
    const dhoti = new THREE.Mesh(pool.dhotiGeo, bottomMat);
    dhoti.scale.set(1.0, 1.0, 0.72);
    dhoti.position.y = -0.14;
    torso.add(dhoti);

    const kurtaHem = new THREE.Mesh(pool.kurtaHemGeo, topMat);
    kurtaHem.scale.set(1.0, 1.0, 0.68);
    kurtaHem.position.y = -0.02;
    torso.add(kurtaHem);

    const gamchaGeo = new THREE.BoxGeometry(0.11, 0.42, 0.28);
    pool.geometries.push(gamchaGeo);
    const gamcha = new THREE.Mesh(gamchaGeo, accentMat);
    gamcha.position.set(0.14, 0.36, 0.01);
    torso.add(gamcha);
  } else if (archetype === 'man' || archetype === 'vendor') {
    const kurtaHem = new THREE.Mesh(pool.kurtaHemGeo, topMat);
    kurtaHem.scale.set(1.0, 1.0, 0.68);
    kurtaHem.position.y = -0.04;
    torso.add(kurtaHem);

    // Classic red/cream village gamcha on shoulder
    const gamchaGeo = new THREE.BoxGeometry(0.1, 0.38, 0.27);
    pool.geometries.push(gamchaGeo);
    const gamcha = new THREE.Mesh(gamchaGeo, accentMat);
    gamcha.position.set(-0.14, 0.37, 0.01);
    torso.add(gamcha);
  } else if (archetype === 'bride') {
    // Rich flared bridal lehenga + gold zari border & sheer dupatta drape
    const lehenga = new THREE.Mesh(pool.sareeSkirtGeo, topMat);
    lehenga.scale.set(1.14, 1.04, 0.92);
    lehenga.position.y = -0.16;
    torso.add(lehenga);
    const zariGeo = new THREE.CylinderGeometry(0.34, 0.36, 0.09, 10);
    pool.geometries.push(zariGeo);
    const zari = new THREE.Mesh(zariGeo, accentMat);
    zari.position.y = -0.44;
    torso.add(zari);
  } else if (archetype === 'groom') {
    const sherwani = new THREE.Mesh(pool.kurtaHemGeo, topMat);
    sherwani.scale.set(1.04, 1.15, 0.72);
    sherwani.position.y = -0.05;
    torso.add(sherwani);
    const stoleGeo = new THREE.BoxGeometry(0.11, 0.52, 0.27);
    pool.geometries.push(stoleGeo);
    const stole = new THREE.Mesh(stoleGeo, accentMat);
    stole.position.set(0.14, 0.34, 0.02);
    torso.add(stole);
  } else if (archetype === 'security' || archetype === 'pilot') {
    // Uniform chest badge / tie & shoulder epaulets
    const tieGeo = new THREE.BoxGeometry(0.06, 0.32, 0.03);
    pool.geometries.push(tieGeo);
    const tie = new THREE.Mesh(tieGeo, archetype === 'pilot' ? bottomMat : accentMat);
    tie.position.set(0, 0.32, 0.13);
    torso.add(tie);
    for (const sx of [-0.18, 0.18]) {
      const epGeo = new THREE.BoxGeometry(0.1, 0.03, 0.12);
      pool.geometries.push(epGeo);
      const ep = new THREE.Mesh(epGeo, accentMat);
      ep.position.set(sx, 0.57, 0);
      torso.add(ep);
    }
  } else if (archetype === 'student' || isChildSchoolBoy || isChildSchoolGirl) {
    // Authentic Indian Schoolboy / Schoolgirl Uniform: crisp shirt, maroon school tie, navy skirt/belt & school bag!
    const tieGeo = new THREE.BoxGeometry(0.055, 0.3, 0.025);
    pool.geometries.push(tieGeo);
    const tie = new THREE.Mesh(tieGeo, pool.schoolTieMat);
    tie.position.set(0, 0.38, 0.13);
    torso.add(tie);

    const beltGeo = new THREE.BoxGeometry(0.42, 0.055, 0.25);
    pool.geometries.push(beltGeo);
    const belt = new THREE.Mesh(beltGeo, pool.schoolNavyMat);
    belt.position.y = 0.095;
    torso.add(belt);

    if (isChildSchoolGirl || isStudentFemale) {
      const pinaforeGeo = new THREE.CylinderGeometry(0.19, 0.32, 0.36, 10);
      pool.geometries.push(pinaforeGeo);
      const pinafore = new THREE.Mesh(pinaforeGeo, pool.schoolNavyMat);
      pinafore.scale.set(1.0, 1.0, 0.78);
      pinafore.position.y = -0.06;
      torso.add(pinafore);
    }

    if (archetype === 'student' || seed % 2 === 0) {
      const packGeo = new THREE.BoxGeometry(0.3, 0.34, 0.13);
      pool.geometries.push(packGeo);
      const pack = new THREE.Mesh(packGeo, pool.schoolNavyMat);
      pack.position.set(0, 0.32, -0.18);
      torso.add(pack);
    }
  } else if (
    isChildKurtaBoy ||
    isChildSalwarGirl ||
    archetype === 'tourist' ||
    archetype === 'shopper' ||
    archetype === 'beachgoer'
  ) {
    // Vibrant Indian child/youth Kurta-Pyjama / Salwar Kameez with golden zari border & chest placket
    const kurtaHem = new THREE.Mesh(pool.kurtaHemGeo, topMat);
    kurtaHem.scale.set(1.0, 1.0, 0.68);
    kurtaHem.position.y = -0.04;
    torso.add(kurtaHem);

    const zariHemGeo = new THREE.CylinderGeometry(0.245, 0.262, 0.06, 10);
    pool.geometries.push(zariHemGeo);
    const zariHem = new THREE.Mesh(zariHemGeo, pool.zariGoldMat);
    zariHem.scale.set(1.0, 1.0, 0.68);
    zariHem.position.y = -0.21;
    torso.add(zariHem);

    const placketGeo = new THREE.BoxGeometry(0.055, 0.26, 0.025);
    pool.geometries.push(placketGeo);
    const placket = new THREE.Mesh(placketGeo, pool.zariGoldMat);
    placket.position.set(0, 0.41, 0.125);
    torso.add(placket);

    if (isChildSalwarGirl || seed % 2 === 1) {
      const dupattaGeo = new THREE.BoxGeometry(0.095, 0.54, 0.27);
      pool.geometries.push(dupattaGeo);
      const dupatta = new THREE.Mesh(dupattaGeo, accentMat);
      dupatta.position.set(-0.03, 0.33, 0.01);
      dupatta.rotation.z = -0.54;
      torso.add(dupatta);
    }
  } else if (archetype === 'cricketer_blue' || archetype === 'cricketer_gold') {
    // International jersey chest V-stripe & collar accent
    const stripeGeo = new THREE.BoxGeometry(0.41, 0.09, 0.25);
    pool.geometries.push(stripeGeo);
    const chestStripe = new THREE.Mesh(stripeGeo, accentMat);
    chestStripe.position.set(0, 0.42, 0.01);
    torso.add(chestStripe);
  } else if (isChildFrockGirl) {
    // Traditional Indian Pattu Pavadai / Ghagra Frock with wide golden Zari border & kamarbandh sash
    const frockGeo = new THREE.CylinderGeometry(0.19, 0.35, 0.44, 12);
    pool.geometries.push(frockGeo);
    const frock = new THREE.Mesh(frockGeo, topMat);
    frock.scale.set(1.0, 1.0, 0.82);
    frock.position.y = -0.09;
    torso.add(frock);

    const zariHemGeo = new THREE.CylinderGeometry(0.325, 0.355, 0.085, 12);
    pool.geometries.push(zariHemGeo);
    const zariHem = new THREE.Mesh(zariHemGeo, pool.zariGoldMat);
    zariHem.scale.set(1.0, 1.0, 0.82);
    zariHem.position.y = -0.28;
    torso.add(zariHem);

    const waistGeo = new THREE.CylinderGeometry(0.202, 0.208, 0.065, 10);
    pool.geometries.push(waistGeo);
    const waist = new THREE.Mesh(waistGeo, pool.zariGoldMat);
    waist.scale.set(1.0, 1.0, 0.72);
    waist.position.y = 0.11;
    torso.add(waist);
  } else if (archetype === 'child_boy') {
    // Madras-check Indian boy's bush shirt placket + belt
    const placketGeo = new THREE.BoxGeometry(0.045, 0.38, 0.02);
    pool.geometries.push(placketGeo);
    const placket = new THREE.Mesh(placketGeo, accentMat);
    placket.position.set(0, 0.34, 0.125);
    torso.add(placket);
  }

  // Arms
  const makeArm = (xOffset: number): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.5, 0);

    const upper = new THREE.Mesh(pool.upperArmGeo, topMat);
    upper.position.y = -0.11;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    shoulder.add(elbow);

    const longSleeve =
      isElder ||
      archetype === 'man' ||
      isChildKurtaBoy ||
      isChildSalwarGirl;
    const fore = new THREE.Mesh(pool.forearmGeo, longSleeve ? topMat : skinMat);
    fore.position.y = -0.12;
    elbow.add(fore);

    const handMat = opts.withKeeperGloves
      ? accentMat
      : opts.withCricketBat
        ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
        : skinMat;
    if (handMat !== accentMat && handMat !== skinMat) {
      pool.materials.push(handMat);
    }
    const hand = new THREE.Mesh(pool.handGeo, handMat);
    if (opts.withKeeperGloves) {
      hand.scale.set(1.55, 1.45, 1.35);
    } else if (opts.withCricketBat) {
      hand.scale.set(1.2, 1.15, 1.15);
    }
    hand.position.y = -0.25;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArmParts = makeArm(-0.27);
  const rightArmParts = makeArm(0.27);
  torso.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // Head + clear face sphere oriented so UV center faces +Z
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  torso.add(head);

  const neck = new THREE.Mesh(pool.neckGeo, skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const headMesh = new THREE.Mesh(pool.headGeo, skinMat);
  headMesh.position.y = 0.17;
  head.add(headMesh);

  // Curved face patch on front (+Z) of head so face texture is crisp and undistorted
  const faceGeo = new THREE.SphereGeometry(
    0.188,
    12,
    10,
    -Math.PI * 0.34,
    Math.PI * 0.68,
    Math.PI * 0.22,
    Math.PI * 0.58,
  );
  pool.geometries.push(faceGeo);
  const facePatch = new THREE.Mesh(faceGeo, faceMat);
  facePatch.position.y = 0.17;
  facePatch.rotation.y = Math.PI * 0.5;
  head.add(facePatch);

  // Natural blinking eyelid strip (ultra-lightweight 1-mesh blink animation in updatePose)
  const lidGeo = new THREE.BoxGeometry(0.165, 0.024, 0.015);
  pool.geometries.push(lidGeo);
  const eyelidStrip = new THREE.Mesh(lidGeo, skinMat);
  eyelidStrip.position.set(0, 0.184, 0.186);
  eyelidStrip.scale.y = 0.01;
  eyelidStrip.visible = false;
  head.add(eyelidStrip);

  // Expressive funny facial overlay (hidden when neutral -> zero draw overhead at rest)
  const browMat = isElder || archetype === 'professor' ? pool.hairGreyMat : pool.hairDarkMat;
  const browL = new THREE.Mesh(pool.browGeo, browMat);
  browL.position.set(-0.056, 0.222, 0.185);
  browL.visible = false;
  const browR = new THREE.Mesh(pool.browGeo, browMat);
  browR.position.set(0.056, 0.222, 0.185);
  browR.visible = false;
  const funnyMouth = new THREE.Mesh(pool.mouthGeo, pool.mouthDarkMat);
  funnyMouth.position.set(0, 0.108, 0.185);
  funnyMouth.scale.set(1.1, 0.7, 0.45);
  funnyMouth.visible = false;
  head.add(browL, browR, funnyMouth);

  // Optional handheld smartphone + camera flash (only visible during 'selfie' activity)
  const selfiePhone = new THREE.Mesh(pool.phoneGeo, pool.phoneMat);
  selfiePhone.position.set(0.02, -0.26, 0.06);
  selfiePhone.rotation.set(-0.22, 0.15, 0.08);
  selfiePhone.visible = false;
  const selfieFlash = new THREE.Mesh(pool.flashGeo, pool.flashMat);
  selfieFlash.position.set(0, 0.02, -0.02);
  selfieFlash.visible = false;
  selfiePhone.add(selfieFlash);
  rightArmParts.elbow.add(selfiePhone);

  // Hair / Pagri Turban / Uniform Cap / Bridal Dupatta
  const hairMat = isElder || archetype === 'professor' ? pool.hairGreyMat : pool.hairDarkMat;
  if (isElder || archetype === 'groom') {
    // Traditional Indian pagri / royal wedding safa turban
    const turbanRing = new THREE.Mesh(pool.turbanGeo, accentMat);
    turbanRing.rotation.x = Math.PI / 2 - 0.12;
    turbanRing.position.set(0, 0.25, -0.01);
    head.add(turbanRing);

    const turbanCrown = new THREE.Mesh(pool.turbanTopGeo, accentMat);
    turbanCrown.position.set(0, 0.22, -0.01);
    head.add(turbanCrown);
  } else if (opts.withCricketHelmet) {
    // Protective international batting/keeper helmet with peak & metallic grille
    const helmetMat = new THREE.MeshStandardMaterial({
      color: archetype === 'cricketer_gold' ? 0x14532d : 0x12326b,
      roughness: 0.32,
      metalness: 0.18,
    });
    const grilleMat = new THREE.MeshStandardMaterial({
      color: 0xd1d8e0,
      roughness: 0.3,
      metalness: 0.78,
    });
    const shellGeo = new THREE.SphereGeometry(0.215, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const peakGeo = new THREE.BoxGeometry(0.22, 0.025, 0.15);
    const grilleGeo = new THREE.BoxGeometry(0.21, 0.095, 0.03);
    pool.geometries.push(shellGeo, peakGeo, grilleGeo);
    pool.materials.push(helmetMat, grilleMat);
    const shell = new THREE.Mesh(shellGeo, helmetMat);
    shell.position.set(0, 0.19, -0.01);
    const peak = new THREE.Mesh(peakGeo, helmetMat);
    peak.position.set(0, 0.24, 0.17);
    peak.rotation.x = 0.15;
    const grille = new THREE.Mesh(grilleGeo, grilleMat);
    grille.position.set(0, 0.145, 0.215);
    head.add(shell, peak, grille);
  } else if (opts.withUmpireHat) {
    // Wide-brimmed white international cricket umpire sun hat
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf5, roughness: 0.72 });
    const brimGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.024, 14);
    const crownGeo = new THREE.CylinderGeometry(0.165, 0.195, 0.12, 12);
    pool.geometries.push(brimGeo, crownGeo);
    pool.materials.push(hatMat);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 0.275, 0);
    const crown = new THREE.Mesh(crownGeo, hatMat);
    crown.position.set(0, 0.335, 0);
    head.add(brim, crown);
  } else if (opts.withCricketCap) {
    // Sporty peaked cricket fielding cap in team colors
    const capMat = new THREE.MeshStandardMaterial({
      color: archetype === 'cricketer_gold' ? 0x166534 : 0x1b56b8,
      roughness: 0.65,
    });
    const capDomeGeo = new THREE.SphereGeometry(0.205, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const visorGeo = new THREE.BoxGeometry(0.21, 0.024, 0.14);
    pool.geometries.push(capDomeGeo, visorGeo);
    pool.materials.push(capMat);
    const dome = new THREE.Mesh(capDomeGeo, capMat);
    dome.position.set(0, 0.21, -0.01);
    const visor = new THREE.Mesh(visorGeo, capMat);
    visor.position.set(0, 0.24, 0.16);
    head.add(dome, visor);
  } else if (archetype === 'security' || archetype === 'pilot') {
    const capTopGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.1, 12);
    const visorGeo = new THREE.BoxGeometry(0.24, 0.03, 0.16);
    pool.geometries.push(capTopGeo, visorGeo);
    const capTop = new THREE.Mesh(capTopGeo, bottomMat);
    capTop.position.set(0, 0.31, 0);
    const visor = new THREE.Mesh(visorGeo, pool.hairDarkMat);
    visor.position.set(0, 0.26, 0.15);
    head.add(capTop, visor);
  } else {
    const cap = new THREE.Mesh(pool.hairCapGeo, hairMat);
    cap.position.set(0, 0.175, -0.015);
    cap.rotation.x = -0.18;
    head.add(cap);

    if (isWoman || archetype === 'child_girl' || isStudentFemale || archetype === 'bride') {
      const bun = new THREE.Mesh(pool.bunGeo, hairMat);
      bun.position.set(0, 0.21, -0.17);
      head.add(bun);

      if (archetype === 'child_girl' || isStudentFemale) {
        // Classic bright crimson Indian schoolgirl / child hair ribbon around bun
        const ribbonGeo = new THREE.TorusGeometry(0.072, 0.017, 5, 10);
        pool.geometries.push(ribbonGeo);
        const ribbon = new THREE.Mesh(ribbonGeo, pool.ribbonRedMat);
        ribbon.position.set(0, 0.21, -0.145);
        head.add(ribbon);
      } else if (isWoman || archetype === 'bride') {
        const gajraGeo = new THREE.TorusGeometry(0.072, 0.016, 5, 10);
        pool.geometries.push(gajraGeo);
        const gajraMat = new THREE.MeshStandardMaterial({
          color: archetype === 'bride' ? 0xfacc15 : 0xfbf4e4,
          roughness: 0.52,
        });
        pool.materials.push(gajraMat);
        const gajra = new THREE.Mesh(gajraGeo, gajraMat);
        gajra.position.set(0, 0.21, -0.14);
        head.add(gajra);
      }
    }
  }

  // Optional authentic hand/head props
  if (opts.withCricketBat) {
    const batGroup = new THREE.Group();
    const handleGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.24, 6);
    const bladeGeo = new THREE.BoxGeometry(0.095, 0.52, 0.032);
    pool.geometries.push(handleGeo, bladeGeo);
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x2a292b, roughness: 0.85 });
    const willowMat = new THREE.MeshStandardMaterial({ color: 0xdab27c, roughness: 0.72 });
    pool.materials.push(gripMat, willowMat);
    const handle = new THREE.Mesh(handleGeo, gripMat);
    handle.position.y = -0.08;
    const blade = new THREE.Mesh(bladeGeo, willowMat);
    blade.position.y = -0.44;
    batGroup.add(handle, blade);
    batGroup.position.set(0, -0.24, 0.04);
    batGroup.rotation.x = 0.25;
    rightArmParts.elbow.add(batGroup);
  }

  if (opts.withWalkingStick) {
    const stickGeo = new THREE.CylinderGeometry(0.018, 0.015, 1.05, 6);
    pool.geometries.push(stickGeo);
    const stick = new THREE.Mesh(stickGeo, pool.woodMat);
    stick.position.set(0, -0.58, 0.08);
    stick.rotation.x = 0.15;
    rightArmParts.elbow.add(stick);
  }

  if (opts.withJhola) {
    const jholaGeo = new THREE.BoxGeometry(0.22, 0.26, 0.1);
    pool.geometries.push(jholaGeo);
    const jholaMat = new THREE.MeshStandardMaterial({
      color: seed % 2 === 0 ? 0xc29e68 : 0x9c4832,
      roughness: 0.92,
    });
    pool.materials.push(jholaMat);
    const jhola = new THREE.Mesh(jholaGeo, jholaMat);
    jhola.position.set(0, -0.36, 0.02);
    leftArmParts.elbow.add(jhola);
  }

  if (opts.withBasket) {
    const basketGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.18, 10);
    pool.geometries.push(basketGeo);
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xb3844c, roughness: 0.9 });
    const veggieMat = new THREE.MeshStandardMaterial({ color: 0x4b8736, roughness: 0.8 });
    pool.materials.push(basketMat, veggieMat);
    const basket = new THREE.Mesh(basketGeo, basketMat);
    basket.position.set(0, -0.32, 0.14);
    const veggies = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), veggieMat);
    pool.geometries.push(veggies.geometry);
    veggies.scale.set(1, 0.55, 1);
    veggies.position.set(0, 0.08, 0);
    basket.add(veggies);
    leftArmParts.elbow.add(basket);
  }

  if (opts.withMatka) {
    const matkaGeo = new THREE.SphereGeometry(0.18, 10, 8);
    pool.geometries.push(matkaGeo);
    const matkaMat = new THREE.MeshStandardMaterial({ color: 0xa44d30, roughness: 0.86 });
    pool.materials.push(matkaMat);
    const matka = new THREE.Mesh(matkaGeo, matkaMat);
    matka.scale.set(1.0, 0.9, 1.0);
    matka.position.set(0, 0.52, 0);
    head.add(matka);
  }

  if (opts.withSpectacles) {
    // Classic 1990s village schoolmaster round wire-rim glasses
    const rimGeo = new THREE.TorusGeometry(0.044, 0.006, 6, 12);
    const bridgeGeo = new THREE.BoxGeometry(0.032, 0.008, 0.008);
    pool.geometries.push(rimGeo, bridgeGeo);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x26221e,
      metalness: 0.7,
      roughness: 0.3,
    });
    pool.materials.push(rimMat);
    const leftLens = new THREE.Mesh(rimGeo, rimMat);
    leftLens.position.set(-0.056, 0.18, 0.175);
    const rightLens = new THREE.Mesh(rimGeo, rimMat);
    rightLens.position.set(0.056, 0.18, 0.175);
    const bridge = new THREE.Mesh(bridgeGeo, rimMat);
    bridge.position.set(0, 0.182, 0.178);
    head.add(leftLens, rightLens, bridge);
  }

  if (opts.withChalkStick) {
    // Wooden blackboard pointer / chalk stick in teacher's right hand
    const pointerGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.42, 6);
    const chalkGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.08, 6);
    pool.geometries.push(pointerGeo, chalkGeo);
    const chalkMat = new THREE.MeshStandardMaterial({ color: 0xf8f6ef, roughness: 0.92 });
    pool.materials.push(chalkMat);
    const pointer = new THREE.Mesh(pointerGeo, pool.woodMat);
    pointer.position.set(0, -0.34, 0.16);
    pointer.rotation.x = 1.15;
    rightArmParts.elbow.add(pointer);

    const chalk = new THREE.Mesh(chalkGeo, chalkMat);
    chalk.position.set(0, -0.25, 0.05);
    chalk.rotation.x = Math.PI / 2;
    leftArmParts.elbow.add(chalk);
  }

  let bike: VillagerBikeParts | null = null;
  if (opts.withBike) {
    const bikeColors = [0x1c2428, 0x1d4d3a, 0x203a5e, 0x6b2420];
    bike = buildRideableBicycle(pool, bikeColors[seed % bikeColors.length]);
    // Keep bicycle at natural size relative to child
    bike.root.scale.setScalar(1 / heightScale * 0.92);
    root.add(bike.root);
    shadowPlane.scale.set(1.3, 1.85, 1);
  }

  const rig: VillagerRig = {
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
    bike,
    shadowPlane,
    walkPhase: (seed * 1.37) % (Math.PI * 2),
    idlePhase: (seed * 2.13) % (Math.PI * 2),
    archetype,

    updatePose(mode, dt, speed, actionPhase = 0, steerAngle = 0) {
      rig.idlePhase += dt;
      const t = rig.idlePhase;
      const k = 10;

      // Natural human periodic blinking every ~3.6–5.2s
      const blinkCycle = (t + (seed % 7) * 0.63) % (3.8 + (seed % 4) * 0.45);
      if (blinkCycle < 0.14) {
        eyelidStrip.visible = true;
        eyelidStrip.scale.y = Math.sin((blinkCycle / 0.14) * Math.PI);
      } else if (eyelidStrip.visible) {
        eyelidStrip.visible = false;
      }

      // Reset funny expression overlays & selfie phone unless active in a funny mode
      const isFunnyFaceMode =
        mode === 'laugh' ||
        mode === 'slip' ||
        mode === 'dance' ||
        mode === 'selfie' ||
        mode === 'wave' ||
        mode === 'chicken' ||
        mode === 'nagin' ||
        mode === 'robot' ||
        mode === 'tease' ||
        mode === 'slapped' ||
        mode === 'slapped_seated';
      if (!isFunnyFaceMode) {
        if (browL.visible) browL.visible = false;
        if (browR.visible) browR.visible = false;
        if (funnyMouth.visible) funnyMouth.visible = false;
      }
      if (mode !== 'selfie' && selfiePhone.visible) {
        selfiePhone.visible = false;
        selfieFlash.visible = false;
      }

      if (mode === 'slapped' || mode === 'slapped_seated') {
        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.236;
        browR.position.y = 0.236;
        browL.rotation.z = 0.26;
        browR.rotation.z = -0.26;
        funnyMouth.visible = true;
        funnyMouth.scale.set(0.92, 1.25, 0.45);
        // actionPhase runs 0 -> 1 across the ~1.2s comical slap recoil & indignant reaction
        const p = THREE.MathUtils.clamp(actionPhase, 0, 1);
        const recoil = p < 0.38 ? Math.sin((p / 0.38) * Math.PI) : 0;
        const scold = p >= 0.34 ? Math.sin(((p - 0.34) / 0.66) * Math.PI) : 0;
        const shake = Math.sin(t * 22);

        const baseY = mode === 'slapped_seated' ? 0.52 : bike ? 0.88 : 0.66;
        const hopY = mode === 'slapped_seated' || bike ? recoil * 0.06 : recoil * 0.14;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, baseY + hopY, 18, dt);

        torso.rotation.x = THREE.MathUtils.damp(
          torso.rotation.x,
          -0.28 * recoil + 0.08 * scold,
          16,
          dt,
        );
        torso.rotation.y = THREE.MathUtils.damp(
          torso.rotation.y,
          0.42 * recoil + shake * 0.08 * scold,
          16,
          dt,
        );
        torso.rotation.z = THREE.MathUtils.damp(
          torso.rotation.z,
          -0.22 * recoil + shake * 0.05 * scold,
          16,
          dt,
        );

        // Head whips sideways on impact, then shakes indignantly!
        head.rotation.x = THREE.MathUtils.damp(head.rotation.x, -0.2 * recoil, 18, dt);
        head.rotation.y = THREE.MathUtils.damp(
          head.rotation.y,
          0.62 * recoil + Math.sin(t * 16) * 0.28 * scold,
          18,
          dt,
        );
        head.rotation.z = THREE.MathUtils.damp(head.rotation.z, -0.26 * recoil, 18, dt);

        // Left hand clutches cheek in shock, right hand waves indignantly!
        leftArmParts.shoulder.rotation.set(
          -1.65 * recoil - 1.25 * scold,
          0,
          0.32 * recoil + 0.12 * scold,
        );
        leftArmParts.elbow.rotation.x = -1.65;
        rightArmParts.shoulder.rotation.set(
          -1.85 * recoil - (1.1 + Math.sin(t * 18) * 0.45) * scold,
          0,
          -0.48 * recoil - 0.25 * scold,
        );
        rightArmParts.elbow.rotation.x = -0.55 - 0.55 * scold;

        if (mode === 'slapped_seated') {
          leftLegParts.hip.rotation.set(-1.38, 0, -0.06);
          rightLegParts.hip.rotation.set(-1.38, 0, 0.06);
          leftLegParts.knee.rotation.x = 1.38;
          rightLegParts.knee.rotation.x = 1.38;
        } else if (!bike) {
          leftLegParts.hip.rotation.set(-0.22 * recoil, 0, -0.14 * recoil);
          rightLegParts.hip.rotation.set(0.24 * recoil, 0, 0.14 * recoil);
          leftLegParts.knee.rotation.x = 0.32 * recoil + 0.08;
          rightLegParts.knee.rotation.x = 0.24 * recoil + 0.08;
        }
        return;
      }

      if (mode === 'cycle' && bike) {
        rig.walkPhase += dt * Math.max(2.5, speed * 2.6);
        const wheelSpin = dt * speed * 3.1;
        bike.frontWheel.rotation.x += wheelSpin;
        bike.rearWheel.rotation.x += wheelSpin;
        bike.crank.rotation.x += wheelSpin * 0.95;
        bike.handlebar.rotation.y = THREE.MathUtils.damp(
          bike.handlebar.rotation.y,
          steerAngle * 0.55,
          10,
          dt,
        );

        const pedal = rig.walkPhase;
        bodyRoot.position.set(0, 0.88, -0.18);
        torso.rotation.set(0.32, 0, Math.sin(pedal) * 0.04);
        head.rotation.set(-0.22, steerAngle * 0.35, 0);

        // Hands gripping handlebars forward
        leftArmParts.shoulder.rotation.set(-1.18, 0, 0.14);
        rightArmParts.shoulder.rotation.set(-1.18, 0, -0.14);
        leftArmParts.elbow.rotation.x = -0.35;
        rightArmParts.elbow.rotation.x = -0.35;

        // Pumping pedals smoothly
        const lP = Math.sin(pedal);
        const rP = Math.sin(pedal + Math.PI);
        leftLegParts.hip.rotation.x = -0.78 + lP * 0.44;
        rightLegParts.hip.rotation.x = -0.78 + rP * 0.44;
        leftLegParts.knee.rotation.x = 0.88 - lP * 0.38;
        rightLegParts.knee.rotation.x = 0.88 - rP * 0.38;
        return;
      }

      if (mode === 'sit_charpai') {
        const breathe = Math.sin(t * 2.1) * 0.012;
        const chatGesture = Math.sin(t * 2.7 + seed);
        bodyRoot.position.set(0, 0.52 + breathe, 0);
        torso.rotation.set(
          0.06 + Math.sin(t * 1.4) * 0.03,
          Math.sin(t * 0.85 + seed) * 0.12,
          0,
        );
        head.rotation.set(
          Math.sin(t * 1.8) * 0.07,
          Math.sin(t * 0.95 + seed) * 0.24,
          Math.cos(t * 1.1) * 0.04,
        );
        // Legs bent naturally over the edge of the woven charpai
        leftLegParts.hip.rotation.set(-1.38, 0, -0.06);
        rightLegParts.hip.rotation.set(-1.38, 0, 0.06);
        leftLegParts.knee.rotation.x = 1.38 + Math.sin(t * 1.6) * 0.06;
        rightLegParts.knee.rotation.x = 1.36 - Math.sin(t * 1.6) * 0.06;

        // Relaxed seated hands with occasional conversational gesturing
        leftArmParts.shoulder.rotation.set(-0.35, 0, 0.14);
        leftArmParts.elbow.rotation.x = -0.75;
        rightArmParts.shoulder.rotation.set(
          -0.48 - Math.max(0, chatGesture) * 0.38,
          0,
          -0.16,
        );
        rightArmParts.elbow.rotation.x = -0.82 - Math.max(0, chatGesture) * 0.3;
        return;
      }

      if (mode === 'sit_bench') {
        // Seated student at a 1995 wooden school desk & bench (listening & writing notes)
        const breathe = Math.sin(t * 2.3 + seed) * 0.008;
        const writeCycle = Math.sin(t * 4.8 + seed * 1.7);
        const lookUp = Math.sin(t * 0.72 + seed) > 0.15;

        bodyRoot.position.set(0, 0.48 + breathe, 0);
        torso.rotation.set(lookUp ? 0.08 : 0.22, Math.sin(t * 0.65 + seed) * 0.08, 0);
        head.rotation.set(
          lookUp ? -0.06 + Math.sin(t * 1.9) * 0.05 : 0.22,
          Math.sin(t * 0.85 + seed) * 0.16,
          0,
        );

        // Legs tucked neatly under the school desk
        leftLegParts.hip.rotation.set(-1.42, 0, -0.05);
        rightLegParts.hip.rotation.set(-1.42, 0, 0.05);
        leftLegParts.knee.rotation.x = 1.44;
        rightLegParts.knee.rotation.x = 1.44;

        // Left hand steadying slate/notebook, right hand writing gently on desk
        leftArmParts.shoulder.rotation.set(-0.68, 0, 0.12);
        leftArmParts.elbow.rotation.x = -0.86;
        rightArmParts.shoulder.rotation.set(
          -0.72 + (lookUp ? 0 : writeCycle * 0.05),
          lookUp ? 0 : writeCycle * 0.1,
          -0.12,
        );
        rightArmParts.elbow.rotation.x = -0.88 + (lookUp ? 0.08 : writeCycle * 0.08);
        return;
      }

      if (mode === 'teach') {
        // 1995 village schoolmaster: alternating between explaining to class and pointing at the blackboard
        const phase = (t * 0.26) % 1;
        const turnToBoard = phase > 0.64 && phase < 0.92;
        const boardBlend = turnToBoard
          ? Math.sin(((phase - 0.64) / 0.28) * Math.PI)
          : 0;
        const explainWave = Math.sin(t * 3.1);

        bodyRoot.position.set(0, 0.66 + Math.abs(Math.sin(t * 1.6)) * 0.01, 0);
        torso.rotation.set(
          0.05,
          -boardBlend * 1.05 + Math.sin(t * 0.9) * 0.18 * (1 - boardBlend),
          Math.sin(t * 1.2) * 0.02,
        );
        head.rotation.set(
          -0.06 * boardBlend + Math.sin(t * 2.2) * 0.07,
          -boardBlend * 0.55 + Math.sin(t * 1.1) * 0.28 * (1 - boardBlend),
          0,
        );

        leftLegParts.hip.rotation.set(0.04, 0, -0.06);
        rightLegParts.hip.rotation.set(-0.04, 0, 0.06);
        leftLegParts.knee.rotation.x = 0.05;
        rightLegParts.knee.rotation.x = 0.05;

        // Right arm gestures with wooden pointer / points up at blackboard
        rightArmParts.shoulder.rotation.set(
          -0.68 - boardBlend * 0.95 - Math.max(0, explainWave) * 0.35 * (1 - boardBlend),
          0,
          -0.18 - boardBlend * 0.28,
        );
        rightArmParts.elbow.rotation.x = -0.62 + boardBlend * 0.25;
        // Left arm holds chalk / gestures gently
        leftArmParts.shoulder.rotation.set(
          -0.46 - Math.max(0, -explainWave) * 0.24,
          0,
          0.16,
        );
        leftArmParts.elbow.rotation.x = -0.78;
        return;
      }

      if (mode === 'cricket_bat') {
        // Batting cycle: stance -> backlift -> crisp front-foot drive -> follow-through
        const p = actionPhase % 1;
        const swing =
          p > 0.42 && p < 0.66
            ? Math.sin(((p - 0.42) / 0.24) * Math.PI)
            : 0;
        bodyRoot.position.set(0, 0.61 - swing * 0.04, 0);
        torso.rotation.set(0.24, -0.45 + swing * 1.15, 0.08 * swing);
        head.rotation.set(-0.1, 0.42 - swing * 0.45, 0);

        leftLegParts.hip.rotation.set(-0.28 - swing * 0.28, 0, -0.16);
        rightLegParts.hip.rotation.set(0.18, 0, 0.16);
        leftLegParts.knee.rotation.x = 0.42 + swing * 0.25;
        rightLegParts.knee.rotation.x = 0.25;

        rightArmParts.shoulder.rotation.set(-0.55 - swing * 1.1, 0, -0.22);
        rightArmParts.elbow.rotation.x = -0.58 + swing * 0.3;
        leftArmParts.shoulder.rotation.set(-0.68 - swing * 0.75, 0, 0.35);
        leftArmParts.elbow.rotation.x = -0.7;
        return;
      }

      if (mode === 'cricket_bowl') {
        // Bowler: jogging approach + classic overarm bowling windmill release
        const p = actionPhase % 1;
        const bowlingWindow = p < 0.36;
        if (bowlingWindow) {
          const u = p / 0.36;
          rig.walkPhase += dt * 11;
          const sw = Math.sin(rig.walkPhase);
          bodyRoot.position.set(0, 0.66 + Math.abs(sw) * 0.05, 0);
          torso.rotation.set(0.18, Math.sin(u * Math.PI) * 0.4, 0);
          leftLegParts.hip.rotation.x = sw * 0.55;
          rightLegParts.hip.rotation.x = -sw * 0.55;
          leftLegParts.knee.rotation.x = Math.max(0, -sw) * 0.6;
          rightLegParts.knee.rotation.x = Math.max(0, sw) * 0.6;
          // Full overarm bowling arm rotation at release
          const armSpin = u > 0.5 ? -((u - 0.5) / 0.5) * Math.PI * 1.85 : -0.3;
          rightArmParts.shoulder.rotation.set(armSpin, 0, -0.18);
          rightArmParts.elbow.rotation.x = -0.15;
          leftArmParts.shoulder.rotation.set(-0.85 * Math.sin(u * Math.PI), 0, 0.22);
          leftArmParts.elbow.rotation.x = -0.45;
          head.rotation.set(-0.08, 0, 0);
        } else {
          // Watching the shot & clapping/waiting for fielder return
          const bob = Math.sin(t * 2.4) * 0.015;
          bodyRoot.position.set(0, 0.66 + bob, 0);
          torso.rotation.set(0.06, Math.sin(t * 1.2) * 0.08, 0);
          leftLegParts.hip.rotation.set(0, 0, -0.06);
          rightLegParts.hip.rotation.set(0, 0, 0.06);
          leftLegParts.knee.rotation.x = 0.08;
          rightLegParts.knee.rotation.x = 0.08;
          leftArmParts.shoulder.rotation.set(-0.25, 0, 0.14);
          rightArmParts.shoulder.rotation.set(-0.25, 0, -0.14);
          leftArmParts.elbow.rotation.x = -0.4;
          rightArmParts.elbow.rotation.x = -0.4;
          head.rotation.set(0, Math.sin(t * 1.5) * 0.22, 0);
        }
        return;
      }

      if (mode === 'cricket_field') {
        const p = actionPhase % 1;
        const cheer = p > 0.58 && p < 0.85;
        const hop = cheer ? Math.abs(Math.sin(t * 11)) * 0.08 : 0;
        bodyRoot.position.set(0, (cheer ? 0.66 : 0.57) + hop, 0);
        torso.rotation.set(cheer ? 0.04 : 0.34, Math.sin(t * 1.8) * 0.08, 0);
        leftLegParts.hip.rotation.set(cheer ? 0 : -0.35, 0, -0.14);
        rightLegParts.hip.rotation.set(cheer ? 0 : -0.35, 0, 0.14);
        leftLegParts.knee.rotation.x = cheer ? 0.1 : 0.56;
        rightLegParts.knee.rotation.x = cheer ? 0.1 : 0.56;
        leftArmParts.shoulder.rotation.set(cheer ? -2.2 + Math.sin(t * 12) * 0.3 : -0.55, 0, 0.25);
        rightArmParts.shoulder.rotation.set(cheer ? -2.2 - Math.sin(t * 12) * 0.3 : -0.55, 0, -0.25);
        leftArmParts.elbow.rotation.x = -0.45;
        rightArmParts.elbow.rotation.x = -0.45;
        head.rotation.set(cheer ? -0.1 : -0.2, Math.sin(t * 1.6) * 0.18, 0);
        return;
      }

      if (mode === 'cricket_keep') {
        // Wicketkeeper crouch -> rise cleanly with cupped gloves on delivery
        const p = actionPhase % 1;
        const rise = p > 0.42 && p < 0.72 ? Math.sin(((p - 0.42) / 0.3) * Math.PI) : 0;
        bodyRoot.position.set(0, 0.48 + rise * 0.18, 0);
        torso.rotation.set(0.46 - rise * 0.34, 0, 0);
        leftLegParts.hip.rotation.set(-0.62 + rise * 0.46, 0, -0.2);
        rightLegParts.hip.rotation.set(-0.62 + rise * 0.46, 0, 0.2);
        leftLegParts.knee.rotation.x = 0.96 - rise * 0.7;
        rightLegParts.knee.rotation.x = 0.96 - rise * 0.7;
        leftArmParts.shoulder.rotation.set(-0.68 - rise * 0.48, 0, 0.22);
        rightArmParts.shoulder.rotation.set(-0.68 - rise * 0.48, 0, -0.22);
        leftArmParts.elbow.rotation.x = -0.62;
        rightArmParts.elbow.rotation.x = -0.62;
        head.rotation.set(-0.28 + rise * 0.2, 0, 0);
        return;
      }

      if (
        mode === 'cricket_umpire_idle' ||
        mode === 'cricket_umpire_four' ||
        mode === 'cricket_umpire_six'
      ) {
        const bob = Math.sin(t * 2.0) * 0.012;
        bodyRoot.position.set(0, 0.66 + bob, 0);
        torso.rotation.set(0.02, 0, 0);
        leftLegParts.hip.rotation.set(0, 0, -0.05);
        rightLegParts.hip.rotation.set(0, 0, 0.05);
        leftLegParts.knee.rotation.x = 0.06;
        rightLegParts.knee.rotation.x = 0.06;
        if (mode === 'cricket_umpire_six') {
          // Iconic international cricket SIX signal: both arms raised straight overhead!
          leftArmParts.shoulder.rotation.set(-2.95, 0, 0.14);
          rightArmParts.shoulder.rotation.set(-2.95, 0, -0.14);
          leftArmParts.elbow.rotation.x = -0.08;
          rightArmParts.elbow.rotation.x = -0.08;
          head.rotation.set(-0.18, 0, 0);
        } else if (mode === 'cricket_umpire_four') {
          // Iconic FOUR signal: right arm sweeping horizontally across chest!
          const sweep = Math.sin(t * 10.5) * 0.55;
          rightArmParts.shoulder.rotation.set(-1.42, sweep, -0.45 + sweep * 0.4);
          rightArmParts.elbow.rotation.x = -0.35;
          leftArmParts.shoulder.rotation.set(-0.15, 0, 0.14);
          leftArmParts.elbow.rotation.x = -0.35;
          head.rotation.set(-0.05, sweep * 0.25, 0);
        } else {
          // Poised umpire stance with hands clasped behind back watching the pitch
          leftArmParts.shoulder.rotation.set(0.26, 0, 0.14);
          rightArmParts.shoulder.rotation.set(0.26, 0, -0.14);
          leftArmParts.elbow.rotation.x = -0.42;
          rightArmParts.elbow.rotation.x = -0.42;
          head.rotation.set(0, Math.sin(t * 1.1) * 0.12, 0);
        }
        return;
      }

      if (mode === 'dance') {
        // Joyful Desi Bhangra / festive groove with alternating raised arms & rhythmic knee bounce
        const beat = t * 7.4 + seed;
        const bounce = Math.abs(Math.sin(beat));
        const sway = Math.sin(beat * 0.5);
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.64 + bounce * 0.085, 14, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(
          0.05 + bounce * 0.06,
          sway * 0.28,
          sway * 0.14,
        );
        head.rotation.set(
          -0.06 + bounce * 0.08,
          sway * 0.22,
          -sway * 0.16,
        );
        // Happy bouncing eyebrows & big laughing smile
        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.228 + bounce * 0.008;
        browR.position.y = 0.228 + bounce * 0.008;
        browL.rotation.z = 0.14;
        browR.rotation.z = -0.14;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.35, 0.72 + bounce * 0.35, 0.45);

        const armAlt = Math.sin(beat);
        leftArmParts.shoulder.rotation.set(-2.35 + armAlt * 0.42, 0, 0.34 + sway * 0.14);
        rightArmParts.shoulder.rotation.set(-2.35 - armAlt * 0.42, 0, -0.34 + sway * 0.14);
        leftArmParts.elbow.rotation.x = -0.68 - Math.max(0, armAlt) * 0.35;
        rightArmParts.elbow.rotation.x = -0.68 - Math.max(0, -armAlt) * 0.35;

        leftLegParts.hip.rotation.set(-0.18 * bounce + sway * 0.18, 0, -0.1);
        rightLegParts.hip.rotation.set(-0.18 * bounce - sway * 0.18, 0, 0.1);
        leftLegParts.knee.rotation.x = 0.28 * bounce + 0.06;
        rightLegParts.knee.rotation.x = 0.28 * bounce + 0.06;
        return;
      }

      if (mode === 'selfie') {
        // Cheeky tourist/local selfie pose with extended phone arm & periodic camera flash!
        const p = actionPhase % 1;
        const headTilt = 0.22 + Math.sin(t * 2.1 + seed) * 0.06;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.66 + Math.sin(t * 2.2) * 0.012, 10, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(-0.04, -0.22, 0.07);
        head.rotation.set(-0.08, 0.18, headTilt);

        // Cheeky grin & raised brow for camera
        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.23;
        browR.position.y = 0.224;
        browL.rotation.z = 0.12;
        browR.rotation.z = -0.05;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.25, 0.62, 0.45);

        // Right arm extends phone forward & slightly up; left arm throws cheerful peace/wave pose
        rightArmParts.shoulder.rotation.set(-1.58, -0.22, -0.18);
        rightArmParts.elbow.rotation.x = -0.42;
        leftArmParts.shoulder.rotation.set(-1.32 + Math.sin(t * 3.4) * 0.12, 0.16, 0.32);
        leftArmParts.elbow.rotation.x = -1.15;

        leftLegParts.hip.rotation.set(0.06, 0, -0.08);
        rightLegParts.hip.rotation.set(-0.06, 0, 0.08);
        leftLegParts.knee.rotation.x = 0.12;
        rightLegParts.knee.rotation.x = 0.06;

        selfiePhone.visible = true;
        // Brief bright camera flash pop around mid-pose
        const flashWindow = (p > 0.46 && p < 0.56) || (p > 0.78 && p < 0.85);
        selfieFlash.visible = flashWindow;
        if (flashWindow) {
          selfieFlash.scale.setScalar(1.1 + Math.sin(t * 45) * 0.35);
        }
        return;
      }

      if (mode === 'laugh') {
        // Hearty comedic belly-laugh with shoulder shakes & big open laughing mouth!
        const chortle = Math.sin(t * 16 + seed);
        const rock = Math.sin(t * 4.6 + seed);
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.65 + Math.abs(chortle) * 0.032, 14, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(
          -0.08 + rock * 0.12,
          Math.sin(t * 2.5 + seed) * 0.1,
          chortle * 0.04,
        );
        head.rotation.set(
          -0.22 + chortle * 0.12,
          Math.sin(t * 3.1 + seed) * 0.14,
          rock * 0.08,
        );

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.232 + Math.abs(chortle) * 0.008;
        browR.position.y = 0.232 + Math.abs(chortle) * 0.008;
        browL.rotation.z = 0.18;
        browR.rotation.z = -0.18;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.38, 0.95 + Math.abs(chortle) * 0.55, 0.45);

        // One hand clutches belly, other claps/gestures merrily
        leftArmParts.shoulder.rotation.set(-0.68 + chortle * 0.1, 0.25, 0.22);
        leftArmParts.elbow.rotation.x = -1.25;
        rightArmParts.shoulder.rotation.set(-0.92 - Math.abs(rock) * 0.35, -0.18, -0.22);
        rightArmParts.elbow.rotation.x = -1.15 + chortle * 0.2;

        leftLegParts.hip.rotation.set(0.05, 0, -0.07);
        rightLegParts.hip.rotation.set(-0.05, 0, 0.07);
        leftLegParts.knee.rotation.x = 0.12;
        rightLegParts.knee.rotation.x = 0.12;
        return;
      }

      if (mode === 'slip') {
        // Harmless comedic slip & stumble (actionPhase 0 -> 1): whoa! windmill arms -> funny dust-off!
        const p = THREE.MathUtils.clamp(actionPhase, 0, 1);
        const stumble = p < 0.55 ? Math.sin((p / 0.55) * Math.PI) : 0;
        const recover = p >= 0.5 ? Math.sin(((p - 0.5) / 0.5) * Math.PI) : 0;
        const flail = Math.sin(t * 24);

        const dipY = 0.66 - stumble * 0.18 - recover * 0.06 + Math.abs(flail) * 0.025 * stumble;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, dipY, 18, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, -stumble * 0.14, 14, dt);

        torso.rotation.set(
          -0.46 * stumble + 0.18 * recover,
          flail * 0.14 * stumble,
          flail * 0.22 * stumble,
        );
        head.rotation.set(
          0.22 * stumble - 0.08 * recover,
          Math.sin(t * 10) * 0.24 * recover,
          -flail * 0.18 * stumble,
        );

        // Surprised "O" face & wide eyebrows during stumble, sheepish grin on recovery
        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.238;
        browR.position.y = 0.238;
        browL.rotation.z = stumble > 0.2 ? 0.25 : 0.08;
        browR.rotation.z = stumble > 0.2 ? -0.25 : -0.08;
        funnyMouth.visible = true;
        funnyMouth.scale.set(
          stumble > 0.2 ? 0.85 : 1.15,
          stumble > 0.2 ? 1.32 : 0.55,
          0.45,
        );

        // Windmilling arms trying to keep balance, then dusting trousers off
        leftArmParts.shoulder.rotation.set(
          (-1.75 + flail * 0.75) * stumble - 0.45 * recover,
          0,
          0.62 * stumble + 0.18 * recover,
        );
        rightArmParts.shoulder.rotation.set(
          (-1.75 - flail * 0.75) * stumble - 0.52 * recover,
          0,
          -0.62 * stumble - 0.18 * recover,
        );
        leftArmParts.elbow.rotation.x = -0.35 - 0.5 * recover;
        rightArmParts.elbow.rotation.x = -0.35 - 0.5 * recover;

        // One foot kicks out forward comically on the slip!
        leftLegParts.hip.rotation.set(-0.92 * stumble, 0, -0.14 * stumble);
        rightLegParts.hip.rotation.set(0.32 * stumble - 0.18 * recover, 0, 0.14 * stumble);
        leftLegParts.knee.rotation.x = 0.18 * stumble + 0.22 * recover;
        rightLegParts.knee.rotation.x = 0.65 * stumble + 0.25 * recover;
        return;
      }

      if (mode === 'wave') {
        // Warm friendly greeting wave with side-to-side palm sway & happy grin
        const wv = Math.sin(t * 9.2 + seed);
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.66 + Math.abs(wv) * 0.014, 12, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(0.02, -0.1, -0.05 + wv * 0.03);
        head.rotation.set(-0.04, 0.08, 0.1 + wv * 0.05);

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.228;
        browR.position.y = 0.228;
        browL.rotation.z = 0.1;
        browR.rotation.z = -0.1;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.25, 0.65, 0.45);

        rightArmParts.shoulder.rotation.set(-2.55, 0, -0.38 + wv * 0.34);
        rightArmParts.elbow.rotation.x = -0.38 - Math.max(0, wv) * 0.28;
        leftArmParts.shoulder.rotation.set(-0.14, 0, 0.14);
        leftArmParts.elbow.rotation.x = -0.28;

        leftLegParts.hip.rotation.set(0.02, 0, -0.05);
        rightLegParts.hip.rotation.set(-0.02, 0, 0.05);
        leftLegParts.knee.rotation.x = 0.06;
        rightLegParts.knee.rotation.x = 0.06;
        return;
      }

      if (mode === 'chicken') {
        // Hilarious Murga / Chicken flap with tucked wing elbows & strutting head pecks
        const flap = Math.sin(t * 15.5 + seed);
        const strut = Math.sin(t * 7.75 + seed);
        const peck = Math.abs(Math.sin(t * 7.75 + seed));
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.59 + peck * 0.07, 15, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(0.2 + peck * 0.1, strut * 0.18, strut * 0.12);
        head.rotation.set(-0.15 + peck * 0.28, strut * 0.22, -strut * 0.15);

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.232 + peck * 0.008;
        browR.position.y = 0.232 + peck * 0.008;
        browL.rotation.z = 0.18;
        browR.rotation.z = -0.18;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.18, 0.72 + peck * 0.4, 0.45);

        leftArmParts.shoulder.rotation.set(-0.32 + flap * 0.2, 0, 0.86 + flap * 0.48);
        rightArmParts.shoulder.rotation.set(-0.32 + flap * 0.2, 0, -0.86 - flap * 0.48);
        leftArmParts.elbow.rotation.x = -2.0;
        rightArmParts.elbow.rotation.x = -2.0;

        leftLegParts.hip.rotation.set(-0.2 + Math.max(0, strut) * -0.4, 0, -0.09);
        rightLegParts.hip.rotation.set(-0.2 + Math.max(0, -strut) * -0.4, 0, 0.09);
        leftLegParts.knee.rotation.x = 0.3 + Math.max(0, strut) * 0.48;
        rightLegParts.knee.rotation.x = 0.3 + Math.max(0, -strut) * 0.48;
        return;
      }

      if (mode === 'nagin') {
        // Classic 90s desi Nagin snake-charmer sway with cobra-hood arms overhead!
        const slither = Math.sin(t * 6.4 + seed);
        const hoodBob = Math.sin(t * 12.8 + seed);
        const dip = Math.abs(Math.cos(t * 6.4 + seed));
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.56 + dip * 0.085, 14, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(0.08 + hoodBob * 0.05, slither * 0.34, slither * 0.24);
        head.rotation.set(-0.12 + hoodBob * 0.07, -slither * 0.22, -slither * 0.2);

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.23;
        browR.position.y = 0.23;
        browL.rotation.z = 0.15;
        browR.rotation.z = -0.15;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.3, 0.78 + dip * 0.32, 0.45);

        leftArmParts.shoulder.rotation.set(-2.4 + hoodBob * 0.14, 0, -0.32 + slither * 0.24);
        rightArmParts.shoulder.rotation.set(-2.4 + hoodBob * 0.14, 0, 0.32 + slither * 0.24);
        leftArmParts.elbow.rotation.x = -0.6;
        rightArmParts.elbow.rotation.x = -0.6;

        leftLegParts.hip.rotation.set(-0.24 + slither * 0.14, 0, -0.1);
        rightLegParts.hip.rotation.set(-0.24 - slither * 0.14, 0, 0.1);
        leftLegParts.knee.rotation.x = 0.44 + dip * 0.18;
        rightLegParts.knee.rotation.x = 0.44 + dip * 0.18;
        return;
      }

      if (mode === 'robot') {
        // Retro 90s mechanical robot freeze-steps
        const stepIdx = Math.floor((t + seed * 0.37) * 3.0) % 4;
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, stepIdx % 2 === 1 ? 0.62 : 0.66, 20, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 14, dt);
        torso.rotation.set(
          stepIdx === 2 ? 0.07 : 0,
          stepIdx === 0 ? 0.22 : stepIdx === 2 ? -0.22 : 0,
          stepIdx === 1 ? 0.09 : stepIdx === 3 ? -0.09 : 0,
        );
        head.rotation.set(
          stepIdx === 2 ? -0.12 : 0.03,
          stepIdx === 0 ? -0.28 : stepIdx === 2 ? 0.28 : 0,
          stepIdx === 1 ? 0.18 : stepIdx === 3 ? -0.18 : 0,
        );

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.224;
        browR.position.y = 0.224;
        browL.rotation.z = 0;
        browR.rotation.z = 0;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.05, 0.32, 0.45);

        leftArmParts.shoulder.rotation.set(stepIdx <= 1 ? -1.52 : -0.35, 0, stepIdx === 1 ? 0.4 : 0.14);
        rightArmParts.shoulder.rotation.set(stepIdx >= 2 ? -1.52 : -0.35, 0, stepIdx === 3 ? -0.4 : -0.14);
        leftArmParts.elbow.rotation.x = -1.48;
        rightArmParts.elbow.rotation.x = -1.48;

        leftLegParts.hip.rotation.set(stepIdx === 1 ? -0.18 : 0, 0, -0.06);
        rightLegParts.hip.rotation.set(stepIdx === 3 ? -0.18 : 0, 0, 0.06);
        leftLegParts.knee.rotation.x = stepIdx === 1 ? 0.3 : 0.06;
        rightLegParts.knee.rotation.x = stepIdx === 3 ? 0.3 : 0.06;
        return;
      }

      if (mode === 'tease') {
        // Cheeky playground hands-by-ears wiggle & hip shimmy!
        const wig = Math.sin(t * 13.5 + seed);
        const shimmy = Math.sin(t * 6.8 + seed);
        bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, 0.62 + Math.abs(shimmy) * 0.045, 14, dt);
        bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, 10, dt);
        torso.rotation.set(0.12, shimmy * 0.22, -shimmy * 0.14);
        head.rotation.set(0.05, -shimmy * 0.24, shimmy * 0.22);

        browL.visible = true;
        browR.visible = true;
        browL.position.y = 0.232;
        browR.position.y = 0.232;
        browL.rotation.z = 0.16;
        browR.rotation.z = -0.16;
        funnyMouth.visible = true;
        funnyMouth.scale.set(1.36, 0.9 + Math.abs(wig) * 0.32, 0.45);

        leftArmParts.shoulder.rotation.set(-2.12 + wig * 0.1, 0, 0.58 + wig * 0.22);
        rightArmParts.shoulder.rotation.set(-2.12 - wig * 0.1, 0, -0.58 + wig * 0.22);
        leftArmParts.elbow.rotation.x = -1.62;
        rightArmParts.elbow.rotation.x = -1.62;

        leftLegParts.hip.rotation.set(-0.14 + shimmy * 0.1, 0, -0.08);
        rightLegParts.hip.rotation.set(-0.14 - shimmy * 0.1, 0, 0.08);
        leftLegParts.knee.rotation.x = 0.24;
        rightLegParts.knee.rotation.x = 0.24;
        return;
      }

      if (mode === 'talk' || mode === 'sell' || mode === 'buy') {
        const wave = Math.sin(t * (mode === 'sell' ? 3.4 : 2.6) + seed);
        const wave2 = Math.cos(t * 1.9 + seed);
        const sway = Math.sin(t * 1.4 + seed) * 0.025;
        bodyRoot.position.set(0, 0.66 + Math.abs(sway) * 0.4, 0);
        torso.rotation.set(
          mode === 'sell' ? 0.1 + wave * 0.04 : 0.04,
          wave2 * 0.12,
          sway,
        );
        leftLegParts.hip.rotation.set(0.03, 0, -0.05);
        rightLegParts.hip.rotation.set(-0.03, 0, 0.05);
        leftLegParts.knee.rotation.x = 0.06;
        rightLegParts.knee.rotation.x = 0.06;

        // Expressive bargaining / market / chatting gestures + subtle speaking mouth motion
        funnyMouth.visible = true;
        funnyMouth.scale.set(0.95, 0.35 + Math.abs(Math.sin(t * 7.5 + seed)) * 0.55, 0.45);

        const rightLift =
          mode === 'sell'
            ? -0.72 - Math.max(0, wave) * 0.45
            : mode === 'buy'
              ? -0.52 - Math.max(0, -wave) * 0.36
              : -0.42 - Math.max(0, wave) * 0.48;
        const leftLift =
          opts.withBasket || opts.withJhola
            ? -0.45
            : -0.35 - Math.max(0, -wave2) * 0.38;

        rightArmParts.shoulder.rotation.set(rightLift, 0, -0.18 - Math.abs(wave) * 0.12);
        rightArmParts.elbow.rotation.x = -0.78 - Math.max(0, wave) * 0.3;
        leftArmParts.shoulder.rotation.set(leftLift, 0, 0.18);
        leftArmParts.elbow.rotation.x = -0.72;

        head.rotation.set(
          Math.sin(t * 2.5 + seed) * 0.09,
          Math.sin(t * 1.2 + seed) * 0.22,
          Math.cos(t * 1.4) * 0.05,
        );
        return;
      }

      // Walk or Idle
      const isWalking = mode === 'walk' && speed > 0.12;
      if (isWalking) {
        rig.walkPhase += dt * (4.3 + speed * 1.6);
      }
      const sinW = Math.sin(rig.walkPhase);
      const cosW = Math.cos(rig.walkPhase);

      const stride = isWalking ? Math.min(0.62, 0.24 + speed * 0.17) : 0;
      const targetHipY = isWalking
        ? 0.66 + Math.abs(sinW) * 0.038
        : 0.66 + Math.sin(t * 2.0) * 0.012;

      bodyRoot.position.y = THREE.MathUtils.damp(bodyRoot.position.y, targetHipY, k, dt);
      bodyRoot.position.z = THREE.MathUtils.damp(bodyRoot.position.z, 0, k, dt);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, isWalking ? 0.06 : 0.02, k, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, isWalking ? sinW * 0.09 : 0, k, dt);
      torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, isWalking ? cosW * 0.035 : 0, k, dt);

      const lHipX = isWalking ? sinW * stride : 0.02;
      const rHipX = isWalking ? -sinW * stride : -0.02;
      const lKneeX = isWalking ? Math.max(0, -cosW) * stride * 0.95 + 0.06 : 0.05;
      const rKneeX = isWalking ? Math.max(0, cosW) * stride * 0.95 + 0.06 : 0.05;

      leftLegParts.hip.rotation.x = THREE.MathUtils.damp(leftLegParts.hip.rotation.x, lHipX, k, dt);
      rightLegParts.hip.rotation.x = THREE.MathUtils.damp(rightLegParts.hip.rotation.x, rHipX, k, dt);
      leftLegParts.hip.rotation.z = THREE.MathUtils.damp(leftLegParts.hip.rotation.z, 0, k, dt);
      rightLegParts.hip.rotation.z = THREE.MathUtils.damp(rightLegParts.hip.rotation.z, 0, k, dt);
      leftLegParts.knee.rotation.x = THREE.MathUtils.damp(leftLegParts.knee.rotation.x, lKneeX, k, dt);
      rightLegParts.knee.rotation.x = THREE.MathUtils.damp(rightLegParts.knee.rotation.x, rKneeX, k, dt);

      // If woman carries matka on head, raise right arm gently to steady the pot!
      const lArmX = opts.withBasket
        ? -0.52
        : isWalking
          ? -sinW * stride * 0.78
          : Math.sin(t * 1.4) * 0.04;
      const rArmX = opts.withMatka
        ? -2.35
        : opts.withWalkingStick
          ? -0.35 + (isWalking ? sinW * 0.25 : 0)
          : isWalking
            ? sinW * stride * 0.78
            : -Math.sin(t * 1.4) * 0.04;

      leftArmParts.shoulder.rotation.x = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.x, lArmX, k, dt);
      rightArmParts.shoulder.rotation.x = THREE.MathUtils.damp(rightArmParts.shoulder.rotation.x, rArmX, k, dt);
      leftArmParts.shoulder.rotation.z = THREE.MathUtils.damp(leftArmParts.shoulder.rotation.z, 0.1, k, dt);
      rightArmParts.shoulder.rotation.z = THREE.MathUtils.damp(
        rightArmParts.shoulder.rotation.z,
        opts.withMatka ? -0.32 : -0.1,
        k,
        dt,
      );
      leftArmParts.elbow.rotation.x = THREE.MathUtils.damp(
        leftArmParts.elbow.rotation.x,
        opts.withBasket ? -0.95 : isWalking ? -0.25 - Math.max(0, -sinW) * 0.28 : -0.16,
        k,
        dt,
      );
      rightArmParts.elbow.rotation.x = THREE.MathUtils.damp(
        rightArmParts.elbow.rotation.x,
        opts.withMatka ? -1.45 : isWalking ? -0.25 - Math.max(0, sinW) * 0.28 : -0.16,
        k,
        dt,
      );

      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, Math.sin(t * 1.2) * 0.03, 6, dt);
      head.rotation.y = THREE.MathUtils.damp(
        head.rotation.y,
        isWalking ? Math.sin(t * 0.65 + seed) * 0.16 : Math.sin(t * 0.8 + seed) * 0.28,
        5,
        dt,
      );
      head.rotation.z = THREE.MathUtils.damp(head.rotation.z, 0, 6, dt);
    },
  };

  return rig;
}

/**
 * Generates organic procedural fur / hide textures for Indian village animals
 * with directional bristle grain, natural dappled/piebald markings, and subtle shading.
 */
function createAnimalCoatTexture(
  species: AnimalSpecies,
  variant: number,
  baseHex: number,
  spotHex: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const baseColor = new THREE.Color(baseHex);
  const spotColor = new THREE.Color(spotHex);
  const br = Math.round(baseColor.r * 255);
  const bg = Math.round(baseColor.g * 255);
  const bb = Math.round(baseColor.b * 255);
  const sr = Math.round(spotColor.r * 255);
  const sg = Math.round(spotColor.g * 255);
  const sb = Math.round(spotColor.b * 255);

  // Dorsal-to-ventral coat gradient (slightly darker spine, warmer soft flanks)
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(
    0,
    `rgb(${Math.max(0, br - 18)}, ${Math.max(0, bg - 16)}, ${Math.max(0, bb - 14)})`,
  );
  grad.addColorStop(0.55, `rgb(${br}, ${bg}, ${bb})`);
  grad.addColorStop(
    1,
    `rgb(${Math.min(255, br + 16)}, ${Math.min(255, bg + 14)}, ${Math.min(255, bb + 11)})`,
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Deterministic pseudo-random helper for repeatable organic markings
  let rng = (variant + 1) * 9301 + species.charCodeAt(0) * 497;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng & 0xffff) / 0xffff;
  };

  if (species === 'cow' || species === 'goat') {
    // Organic dappled / piebald hide patches with feathered edges
    const patchCount = species === 'cow' ? 6 : 5;
    for (let i = 0; i < patchCount; i++) {
      const px = rand() * 128;
      const py = 16 + rand() * 96;
      const rx = 14 + rand() * 22;
      const ry = 10 + rand() * 18;
      const pGrad = ctx.createRadialGradient(px, py, rx * 0.22, px, py, Math.max(rx, ry));
      pGrad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.9)`);
      pGrad.addColorStop(0.74, `rgba(${sr}, ${sg}, ${sb}, 0.62)`);
      pGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    if (species === 'cow') {
      // Subtle neck/shoulder skin-fold shading for authentic Gir/Sahiwal hide depth
      ctx.strokeStyle = 'rgba(72, 52, 38, 0.14)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const fx = 18 + i * 28;
        ctx.beginPath();
        ctx.moveTo(fx, 18);
        ctx.quadraticCurveTo(fx + 5, 64, fx - 2, 110);
        ctx.stroke();
      }
    }
  } else if (species === 'buffalo') {
    // Authentic damp slate hide sheen + subtle village mud-dust weathering along lower belly
    const sheenGrad = ctx.createLinearGradient(0, 0, 0, 58);
    sheenGrad.addColorStop(0, 'rgba(130, 140, 155, 0.16)');
    sheenGrad.addColorStop(1, 'rgba(130, 140, 155, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(0, 0, 128, 58);

    const mudGrad = ctx.createLinearGradient(0, 72, 0, 128);
    mudGrad.addColorStop(0, 'rgba(92, 78, 64, 0)');
    mudGrad.addColorStop(1, 'rgba(96, 80, 62, 0.38)');
    ctx.fillStyle = mudGrad;
    ctx.fillRect(0, 72, 128, 56);

    // Subtle skin fold lines along shoulder/neck
    ctx.strokeStyle = 'rgba(12, 13, 16, 0.38)';
    ctx.lineWidth = 2.1;
    for (let i = 0; i < 7; i++) {
      const x = 10 + i * 18;
      ctx.beginPath();
      ctx.moveTo(x, 10);
      ctx.quadraticCurveTo(x + 4, 64, x - 3, 118);
      ctx.stroke();
    }
  } else if (species === 'cat') {
    // Indian village cat (billi) patterns: mackerel tabby, ginger tabby, calico, or tuxedo
    if (variant === 0 || variant === 1) {
      // Curved mackerel tabby stripes along flanks + pale cream belly
      ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, 0.78)`;
      for (let s = 0; s < 9; s++) {
        const sx = 8 + s * 14;
        ctx.lineWidth = 3.2 + (s % 2) * 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, 4);
        ctx.quadraticCurveTo(sx + 5, 58, sx - 3, 108);
        ctx.stroke();
      }
      const bellyGrad = ctx.createLinearGradient(0, 86, 0, 128);
      bellyGrad.addColorStop(0, 'rgba(248, 240, 226, 0)');
      bellyGrad.addColorStop(1, 'rgba(248, 240, 226, 0.72)');
      ctx.fillStyle = bellyGrad;
      ctx.fillRect(0, 86, 128, 42);
    } else if (variant === 2) {
      // Classic Indian village calico patches (ginger + dark charcoal over warm white)
      const patchColors = [
        `rgba(${sr}, ${sg}, ${sb}, 0.88)`,
        'rgba(46, 40, 38, 0.84)',
      ];
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = patchColors[i % 2];
        ctx.beginPath();
        ctx.ellipse(
          rand() * 128,
          14 + rand() * 88,
          14 + rand() * 18,
          11 + rand() * 14,
          rand() * Math.PI,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else {
      // Tuxedo cat: rich charcoal back + crisp white bib & belly
      const whiteBelly = ctx.createLinearGradient(0, 74, 0, 128);
      whiteBelly.addColorStop(0, 'rgba(244, 240, 232, 0)');
      whiteBelly.addColorStop(0.45, 'rgba(244, 240, 232, 0.85)');
      whiteBelly.addColorStop(1, 'rgba(244, 240, 232, 0.95)');
      ctx.fillStyle = whiteBelly;
      ctx.fillRect(0, 74, 128, 54);
    }
  } else if (species === 'chicken') {
    // Layered scalloped Desi poultry feather plumage
    for (let row = 0; row < 10; row++) {
      const fy = 6 + row * 12.5;
      const offset = (row % 2) * 8;
      for (let col = -1; col < 9; col++) {
        const fx = col * 16 + offset;
        const shade = (row + col) % 3 === 0 ? 0.52 : 0.24;
        ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${shade})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 7.2, 0, Math.PI, false);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 245, 224, 0.18)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(fx, fy, 7.0, 0.15, Math.PI - 0.15, false);
        ctx.stroke();
      }
    }
  } else {
    // Indian Indie Pariah dog: warm fawn saddle + lighter cream belly/chest
    const saddleGrad = ctx.createLinearGradient(0, 0, 0, 62);
    saddleGrad.addColorStop(0, `rgba(${Math.max(0, br - 36)}, ${Math.max(0, bg - 30)}, ${Math.max(0, bb - 24)}, 0.72)`);
    saddleGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = saddleGrad;
    ctx.fillRect(0, 0, 128, 62);

    const bellyGrad = ctx.createLinearGradient(0, 78, 0, 128);
    bellyGrad.addColorStop(0, 'rgba(242, 230, 210, 0)');
    bellyGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0.65)`);
    ctx.fillStyle = bellyGrad;
    ctx.fillRect(0, 78, 128, 50);
  }

  // Fine directional fur / hide / feather bristle strokes for crisp close-up texture
  const strokeCount = species === 'buffalo' ? 150 : species === 'chicken' ? 120 : 280;
  ctx.lineWidth = species === 'goat' ? 1.35 : 1.05;
  for (let i = 0; i < strokeCount; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const len = species === 'goat' ? 6 + rand() * 8 : 4 + rand() * 7;
    const light = rand() > 0.5;
    ctx.strokeStyle = light
      ? 'rgba(255, 248, 236, 0.12)'
      : 'rgba(22, 16, 12, 0.13)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.85, y + (rand() - 0.5) * 2.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Pooled procedural keratin ridge texture for realistic cow, buffalo & goat horns.
 */
function getPooledAnimalHornMaterial(
  pool: NpcAssetPool,
  species: AnimalSpecies,
  hornHex: number,
): THREE.MeshStandardMaterial {
  const key = `horn_${species}`;
  const existing = pool.animalCoatMats.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(hornHex);
  const r = Math.round(base.r * 255);
  const g = Math.round(base.g * 255);
  const b = Math.round(base.b * 255);

  // Base-to-tip keratin gradient (weathered paler base to dark polished tip)
  const grad = ctx.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, `rgb(${Math.min(255, r + 26)}, ${Math.min(255, g + 22)}, ${Math.min(255, b + 16)})`);
  grad.addColorStop(0.58, `rgb(${r}, ${g}, ${b})`);
  grad.addColorStop(1, `rgb(${Math.max(0, r - 38)}, ${Math.max(0, g - 34)}, ${Math.max(0, b - 30)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  // Natural transverse growth ridges along base/mid horn
  const ridges = species === 'buffalo' ? 14 : 10;
  for (let i = 0; i < ridges; i++) {
    const x = 3 + i * (44 / ridges);
    ctx.strokeStyle = 'rgba(12, 10, 8, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 1.5, 64);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 246, 230, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 1.4, 0);
    ctx.lineTo(x + 2.8, 64);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  pool.textures.push(tex);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: species === 'buffalo' ? 0.34 : 0.42,
    metalness: 0.08,
  });
  pool.materials.push(mat);
  pool.animalCoatMats.set(key, mat);
  return mat;
}

function getPooledAnimalCoatMaterial(
  pool: NpcAssetPool,
  species: AnimalSpecies,
  variant: number,
  baseHex: number,
  spotHex: number,
  roughness: number,
): THREE.MeshStandardMaterial {
  const key = `${species}_${variant}`;
  const existing = pool.animalCoatMats.get(key);
  if (existing) return existing;

  const tex = createAnimalCoatTexture(species, variant, baseHex, spotHex);
  pool.textures.push(tex);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness,
    metalness: species === 'buffalo' ? 0.08 : 0.02,
  });
  pool.materials.push(mat);
  pool.animalCoatMats.set(key, mat);
  return mat;
}

/**
 * Builds a smoothly tapered organic tube along a 3D CatmullRomCurve3
 * (ideal for authentic curved buffalo/cow/goat horns and curled pariah dog tails).
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth organic taper from thick base to fine tip
    const r = radiusStart + (radiusEnd - radiusStart) * Math.pow(u, 0.82);

    for (let j = 0; j <= radialSegments; j++) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(angle);
      const cos = -Math.cos(angle);
      v.set(
        p.x + r * (cos * N.x + sin * B.x),
        p.y + r * (cos * N.y + sin * B.y),
        p.z + r * (cos * N.z + sin * B.z),
      );
      positions.push(v.x, v.y, v.z);
      uvs.push(u, j / radialSegments);
    }
  }

  const ringStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomical barrel torso using LatheGeometry rotated along +Z
 * (front chest at +Z, muscular shoulders, natural mid-belly, rounded rump at -Z).
 */
function createSculptedTorsoGeometry(
  species: AnimalSpecies,
  bodyW: number,
  bodyH: number,
  bodyL: number,
): THREE.BufferGeometry {
  const halfL = bodyL * 0.5;
  const rBase = bodyH * 0.5;

  // Profile pairs: [normalizedZ from -1 (rump) to +1 (chest), radiusMultiplier]
  const profile: Array<[number, number]> =
    species === 'chicken'
      ? [
          [-1.0, 0.0],
          [-0.86, 0.42], // Tapered tail base
          [-0.45, 0.86],
          [0.05, 1.0], // Plump feathered body
          [0.58, 0.94], // Full rounded breast
          [0.9, 0.58],
          [1.0, 0.0],
        ]
      : species === 'cat'
        ? [
            [-1.0, 0.0],
            [-0.92, 0.44],
            [-0.62, 0.84], // Supple feline haunches
            [-0.18, 0.78], // Sleek flexible waist
            [0.32, 0.92], // Lithe ribcage
            [0.72, 0.88], // Narrow agile shoulders
            [0.93, 0.56],
            [1.0, 0.0],
          ]
        : species === 'dog'
          ? [
              [-1.0, 0.0],
              [-0.92, 0.48],
              [-0.68, 0.78], // Hind haunches
              [-0.25, 0.72], // Athletic tucked waist
              [0.22, 0.94], // Deep ribcage
              [0.68, 1.0], // Muscular chest
              [0.92, 0.62],
              [1.0, 0.0],
            ]
          : species === 'buffalo'
            ? [
                [-1.0, 0.0],
                [-0.92, 0.56],
                [-0.65, 0.94],
                [-0.1, 1.06], // Heavy broad barrel
                [0.45, 1.04], // Massive shoulders
                [0.86, 0.78],
                [1.0, 0.0],
              ]
            : species === 'cow'
              ? [
                  [-1.0, 0.0],
                  [-0.92, 0.52],
                  [-0.62, 0.9], // Rounded rump
                  [-0.08, 1.02], // Full barrel belly
                  [0.42, 0.95], // Shoulder girth
                  [0.86, 0.68],
                  [1.0, 0.0],
                ]
              : [
                  // Slender agile village goat
                  [-1.0, 0.0],
                  [-0.9, 0.48],
                  [-0.58, 0.88],
                  [-0.05, 0.96],
                  [0.48, 0.88],
                  [0.88, 0.58],
                  [1.0, 0.0],
                ];

  const pts = profile.map(([nz, rm]) => new THREE.Vector2(Math.max(0.002, rBase * rm), nz * halfL));
  const geo = new THREE.LatheGeometry(pts, 12);
  // Rotate so Lathe +Y maps to +Z (chest forward), -Y maps to -Z (rump back)
  geo.rotateX(Math.PI / 2);
  // Elliptical cross-section matching species width-to-height ratio
  const xRatio = bodyW / bodyH;
  geo.scale(xRatio, 1, 1);

  // Subtle anatomical ventral tuck on dog/cat waist, avian keel, & dorsal flatness on cattle
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if ((species === 'dog' || species === 'cat') && y < 0 && z < 0.05) {
      const tuck = Math.max(0, 1 - Math.abs(z + halfL * 0.35) / (halfL * 0.55));
      pos.setY(i, y + tuck * bodyH * (species === 'cat' ? 0.11 : 0.14));
    } else if ((species === 'cow' || species === 'buffalo') && y > rBase * 0.55) {
      // Gently flatten upper spine ridge
      pos.setY(i, y - (y - rBase * 0.55) * 0.18);
    } else if (species === 'chicken' && z < 0 && y > 0) {
      // Gently lift rear saddle toward raised tail fan
      pos.setY(i, y + (-z / halfL) * bodyH * 0.18);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an authentic 1995 Indian village chicken (Desi murgi / murga):
 * Plump scalloped-feather teardrop body, twin articulated flapping wings,
 * fanned tail feathers, bright red comb & wattles, tapered golden beak,
 * blinking expressive eyes, and 2 slender 3-toed legs flush at y = 0.
 */
function createVillageChicken(pool: NpcAssetPool, seed: number): AnimalRig {
  const root = new THREE.Group();
  root.userData.isAmbientNpc = true;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    pool.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    pool.materials.push(m);
    return m;
  };

  const variant = Math.abs(seed) % 4;
  const isRooster = variant === 0 || variant === 2;
  const coatHex = [0xa64224, 0x8d6342, 0xc78234, 0xede6d8][variant];
  const spotHex = [0x4c2416, 0x563924, 0x723718, 0xc9b08e][variant];
  const tailHex = isRooster ? 0x1c2824 : spotHex;

  const sizeJitter = 0.92 + ((seed * 29) % 16) * 0.01;
  root.scale.setScalar(sizeJitter);

  const shadowPlane = new THREE.Mesh(pool.shadowGeo, pool.shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  shadowPlane.scale.set(0.36, 0.44, 1);
  root.add(shadowPlane);

  const coatMat = getPooledAnimalCoatMaterial(
    pool,
    'chicken',
    variant,
    coatHex,
    spotHex,
    0.84,
  );
  const tailFeatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: tailHex,
      roughness: isRooster ? 0.42 : 0.78,
      metalness: isRooster ? 0.14 : 0.02,
    }),
  );
  const combMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc9251e, roughness: 0.56 }),
  );
  const beakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a134, roughness: 0.44 }),
  );
  const legMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc99636, roughness: 0.62 }),
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x140e0a, roughness: 0.08, metalness: 0.14 }),
  );
  const eyeGlintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const bodyW = 0.19;
  const bodyH = 0.2;
  const bodyL = 0.3;
  const legH = 0.19;
  const hipOffsetY = -bodyH * 0.36;
  const baseBodyY = legH - hipOffsetY;

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = baseBodyY;
  root.add(bodyGroup);

  // 1. Sculpted plump avian torso
  const torso = new THREE.Mesh(
    trackGeo(createSculptedTorsoGeometry('chicken', bodyW, bodyH, bodyL)),
    coatMat,
  );
  bodyGroup.add(torso);

  // 2. Twin articulated folded wings (flutter cleanly when scurrying!)
  const wings: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];
  const wingGeo = trackGeo(new THREE.SphereGeometry(0.095, 8, 6));
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const wp = wings[i];
    wp.position.set(side * bodyW * 0.46, bodyH * 0.06, 0.01);
    const wingMesh = new THREE.Mesh(wingGeo, coatMat);
    wingMesh.scale.set(0.32, 0.85, 1.48);
    wingMesh.position.set(side * 0.012, -0.02, -0.02);
    wp.add(wingMesh);
    bodyGroup.add(wp);
  }

  // 3. Fanned tail feathers (taller arched sickle plume on roosters!)
  const tail = new THREE.Group();
  tail.position.set(0, bodyH * 0.24, -bodyL * 0.46);
  bodyGroup.add(tail);
  const featherGeo = trackGeo(new THREE.ConeGeometry(0.036, isRooster ? 0.22 : 0.15, 5));
  for (let f = -1; f <= 1; f++) {
    const blade = new THREE.Mesh(featherGeo, tailFeatherMat);
    blade.scale.set(0.42, 1, 1.15);
    blade.position.set(f * 0.022, 0.065, -0.045);
    blade.rotation.x = -0.62 - Math.abs(f) * 0.08;
    blade.rotation.z = -f * 0.24;
    tail.add(blade);
  }

  // 4. Articulated curved neck + avian head + scalloped comb + wattles + beak + blinking eyes
  const neckHead = new THREE.Group();
  neckHead.position.set(0, bodyH * 0.22, bodyL * 0.38);
  bodyGroup.add(neckHead);

  const neckMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.064, 0.13, 8)),
    coatMat,
  );
  neckMesh.position.set(0, 0.06, 0.02);
  neckMesh.rotation.x = 0.2;
  neckHead.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.135, 0.042);
  neckHead.add(headGroup);

  const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 9, 8)), coatMat);
  skull.scale.set(0.92, 0.98, 1.08);
  headGroup.add(skull);

  // Bright red scalloped comb (3 lobes) + twin chin wattles
  const combGeo = trackGeo(new THREE.SphereGeometry(isRooster ? 0.02 : 0.014, 6, 5));
  for (let c = 0; c < 3; c++) {
    const lobe = new THREE.Mesh(combGeo, combMat);
    lobe.scale.set(0.45, 1.25 - c * 0.12, 0.9);
    lobe.position.set(0, 0.056 - c * 0.004, 0.018 - c * 0.02);
    headGroup.add(lobe);
  }
  const wattleGeo = trackGeo(new THREE.SphereGeometry(isRooster ? 0.014 : 0.01, 5, 5));
  for (const side of [-1, 1]) {
    const wattle = new THREE.Mesh(wattleGeo, combMat);
    wattle.scale.set(0.6, 1.35, 0.75);
    wattle.position.set(side * 0.014, -0.036, 0.034);
    headGroup.add(wattle);
  }

  // Tapered golden upper beak + articulated lower beak (jaw)
  const upperBeakGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.062, 6));
  upperBeakGeo.rotateX(Math.PI / 2);
  const upperBeak = new THREE.Mesh(upperBeakGeo, beakMat);
  upperBeak.scale.set(0.85, 0.72, 1);
  upperBeak.position.set(0, -0.002, 0.072);
  headGroup.add(upperBeak);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.015, 0.044);
  headGroup.add(jaw);
  const lowerBeakGeo = trackGeo(new THREE.ConeGeometry(0.014, 0.048, 5));
  lowerBeakGeo.rotateX(Math.PI / 2);
  const lowerBeak = new THREE.Mesh(lowerBeakGeo, beakMat);
  lowerBeak.scale.set(0.78, 0.55, 1);
  lowerBeak.position.set(0, -0.002, 0.022);
  jaw.add(lowerBeak);

  // Expressive side-set avian eyes with catchlight & blinking upper eyelids
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.011, 7, 6));
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.0035, 5, 4));
  const lidGeo = trackGeo(
    new THREE.SphereGeometry(0.0124, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.55),
  );
  const eyelids: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const ex = side * 0.042;
    const ey = 0.012;
    const ez = 0.022;
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, ey, ez);
    headGroup.add(eye);

    const glint = new THREE.Mesh(glintGeo, eyeGlintMat);
    glint.position.set(ex + side * 0.007, ey + 0.004, ez + 0.006);
    headGroup.add(glint);

    const lidPivot = eyelids[i];
    lidPivot.position.set(ex, ey, ez);
    const lid = new THREE.Mesh(lidGeo, coatMat);
    lid.scale.set(1.02, 0.14, 1.02);
    lidPivot.add(lid);
    headGroup.add(lidPivot);
  }

  // 5. Two articulated slender avian legs + 3-toed claws resting exact flush on y = 0
  const upperH = legH * 0.44;
  const lowerH = legH * 0.56;
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.014, upperH, 7));
  const tarsusGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.008, lowerH, 6));
  const toeGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.004, 0.055, 5));
  toeGeo.rotateX(Math.PI / 2);

  const legs: THREE.Group[] = [];
  const lowerLegs: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(side * 0.048, hipOffsetY, 0.005);

    const thigh = new THREE.Mesh(thighGeo, coatMat);
    thigh.position.y = -upperH * 0.5;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -upperH;
    hip.add(knee);

    const tarsus = new THREE.Mesh(tarsusGeo, legMat);
    tarsus.position.y = -lowerH * 0.5;
    knee.add(tarsus);

    // 3 splayed forward toes + 1 rear spur toe resting flush at y = -lowerH + 0.004
    const footY = -lowerH + 0.004;
    for (const ang of [-0.42, 0, 0.42]) {
      const toe = new THREE.Mesh(toeGeo, legMat);
      toe.rotation.y = ang;
      toe.position.set(Math.sin(ang) * 0.022, footY, Math.cos(ang) * 0.024);
      knee.add(toe);
    }
    const backToe = new THREE.Mesh(toeGeo, legMat);
    backToe.scale.set(0.85, 0.85, 0.52);
    backToe.position.set(0, footY, -0.014);
    knee.add(backToe);

    bodyGroup.add(hip);
    legs.push(hip);
    lowerLegs.push(knee);
  }
  // Dummy slots for 4-tuple AnimalRig compatibility (zero geometry cost)
  legs.push(new THREE.Group(), new THREE.Group());
  lowerLegs.push(new THREE.Group(), new THREE.Group());

  const dummyEars: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];
  const typedLegs = legs as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  const typedLowerLegs = lowerLegs as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  const rig: AnimalRig = {
    root,
    bodyGroup,
    neckHead,
    headGroup,
    jaw,
    tail,
    tailLower: null,
    bellPivot: null,
    legs: typedLegs,
    lowerLegs: typedLowerLegs,
    ears: dummyEars,
    wings,
    eyelids,
    species: 'chicken',
    walkPhase: (seed * 1.9) % (Math.PI * 2),
    idlePhase: (seed * 2.7) % (Math.PI * 2),
    baseBodyY,

    updatePose(mode, dt, speed, lookYawOffset = 0, excited = false) {
      rig.idlePhase += dt;
      const t = rig.idlePhase;
      const k = 12;

      // Living breath pulse
      const breath = Math.sin(t * 3.8 + seed) * 0.018;
      bodyGroup.scale.set(1 + breath, 1 + breath * 0.6, 1);

      // Natural blinking eyelids
      const blinkPhase = (t * 0.58 + seed * 0.9) % 3.6;
      const blinkAmt = blinkPhase < 0.14 ? Math.sin((blinkPhase / 0.14) * Math.PI) : 0;
      const lidScaleY = 0.12 + blinkAmt * 0.96;
      eyelids[0].children[0].scale.y = lidScaleY;
      eyelids[1].children[0].scale.y = lidScaleY;

      const clampedLook = THREE.MathUtils.clamp(lookYawOffset, -0.85, 0.85);
      const isPecking = mode === 'peck' || mode === 'graze';
      const isScurrying = mode === 'scurry' || (mode === 'walk' && (excited || speed > 1.75));
      const isMoving = (mode === 'walk' || mode === 'scurry') && speed > 0.06;

      if (mode === 'rest') {
        // Cozy tucked roosting hen settled cleanly on the ground at y = bodyH * 0.5
        bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, bodyH * 0.5, 6, dt);
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0.05, 6, dt);
        bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, 0, 6, dt);
        for (let i = 0; i < 2; i++) {
          typedLegs[i].rotation.x = THREE.MathUtils.damp(typedLegs[i].rotation.x, -1.2, 6, dt);
          typedLowerLegs[i].rotation.x = THREE.MathUtils.damp(typedLowerLegs[i].rotation.x, 2.25, 6, dt);
        }
        neckHead.rotation.x = THREE.MathUtils.damp(neckHead.rotation.x, 0.24, 6, dt);
        neckHead.rotation.y = THREE.MathUtils.damp(neckHead.rotation.y, clampedLook * 0.55 + Math.sin(t * 0.9 + seed) * 0.25, 5, dt);
        headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, -0.14, 6, dt);
        headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, 0, 6, dt);
        wings[0].rotation.z = THREE.MathUtils.damp(wings[0].rotation.z, 0.04, 8, dt);
        wings[1].rotation.z = THREE.MathUtils.damp(wings[1].rotation.z, -0.04, 8, dt);
        jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, 0.02, 10, dt);
        tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, -0.1, 6, dt);
        return;
      }

      if (isMoving) {
        const cadence = isScurrying ? 14.5 + speed * 3.8 : 8.5 + speed * 3.2;
        rig.walkPhase += dt * cadence;
      }

      const stride = isMoving ? (isScurrying ? 0.72 : 0.48) : 0;
      for (let i = 0; i < 2; i++) {
        const ph = rig.walkPhase + i * Math.PI;
        const s = Math.sin(ph);
        const c = Math.cos(ph);
        // Occasional scratching kick with one foot while pecking!
        const scratchKick =
          isPecking && i === 0 && (t + seed) % 3.4 < 0.45
            ? Math.sin(((t + seed) % 3.4) * 20) * 0.48
            : 0;
        const targetHip = isMoving ? s * stride : scratchKick;
        const targetKnee = isMoving ? Math.max(0, c) * stride * 0.95 : Math.abs(scratchKick) * 0.45;
        typedLegs[i].rotation.x = THREE.MathUtils.damp(typedLegs[i].rotation.x, targetHip, k, dt);
        typedLowerLegs[i].rotation.x = THREE.MathUtils.damp(typedLowerLegs[i].rotation.x, targetKnee, k, dt);
      }

      const bob = isMoving ? Math.abs(Math.sin(rig.walkPhase)) * 0.018 : 0;
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, baseBodyY + bob, k, dt);
      bodyGroup.rotation.z = THREE.MathUtils.damp(
        bodyGroup.rotation.z,
        isMoving ? Math.cos(rig.walkPhase) * 0.085 : 0,
        k,
        dt,
      );
      bodyGroup.rotation.x = THREE.MathUtils.damp(
        bodyGroup.rotation.x,
        isPecking ? 0.56 : isScurrying ? 0.22 : 0,
        9,
        dt,
      );

      // Authentic chicken head-bobbing strut, rapid ground pecking, or alert head-cock
      let targetNeckX = 0.02;
      let targetNeckY = clampedLook * 0.72 + Math.sin(t * 1.4 + seed) * 0.28;
      let targetHeadX = 0;
      let targetHeadZ = 0;
      let targetJawX = 0.02;

      if (isPecking) {
        const peckWave = Math.max(0, Math.sin(t * 10.5 + seed));
        targetNeckX = 0.78 + peckWave * 0.42;
        targetNeckY = Math.sin(t * 2.2 + seed) * 0.34;
        targetHeadX = 0.26 + peckWave * 0.22;
        targetJawX = 0.05 + peckWave * 0.26;
      } else if (isScurrying) {
        targetNeckX = 0.32 + Math.sin(rig.walkPhase * 2) * 0.14;
        targetNeckY = clampedLook * 0.25;
        targetHeadX = -0.18;
        targetJawX = 0.16 + Math.abs(Math.sin(t * 14)) * 0.18;
      } else if (mode === 'alert') {
        targetNeckX = -0.24;
        targetNeckY = clampedLook * 0.9;
        targetHeadX = 0.08;
        targetHeadZ = Math.sin(t * 3.5 + seed) > 0 ? 0.28 : -0.24; // Curious bird head-cock!
        targetJawX = 0.08;
      } else if (isMoving) {
        // Signature chicken forward-back head bob synced 1:1 with footsteps
        targetNeckX = 0.12 + Math.sin(rig.walkPhase * 2) * 0.22;
        targetHeadX = -Math.sin(rig.walkPhase * 2) * 0.16;
        targetJawX = 0.04;
      } else {
        targetNeckX = -0.05 + Math.sin(t * 1.8) * 0.04;
        targetHeadZ = Math.sin(t * 0.95 + seed) * 0.14;
        targetJawX = Math.sin(t * 6.5 + seed) > 0.85 ? 0.18 : 0.02;
      }

      neckHead.rotation.x = THREE.MathUtils.damp(neckHead.rotation.x, targetNeckX, 12, dt);
      neckHead.rotation.y = THREE.MathUtils.damp(neckHead.rotation.y, targetNeckY, 10, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadX, 12, dt);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadZ, 10, dt);
      jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, targetJawX, 16, dt);

      // Wing flap when scurrying or occasional quick feather ruffle
      const ruffleCycle = (t * 0.42 + seed * 1.1) % 6.5;
      const ruffle = ruffleCycle < 0.35 ? Math.sin((ruffleCycle / 0.35) * Math.PI * 4) * 0.36 : 0;
      const wingFlap = isScurrying
        ? 0.42 + Math.sin(t * 26) * 0.56
        : Math.abs(ruffle);
      wings[0].rotation.z = THREE.MathUtils.damp(wings[0].rotation.z, -wingFlap, 18, dt);
      wings[1].rotation.z = THREE.MathUtils.damp(wings[1].rotation.z, wingFlap, 18, dt);

      tail.rotation.x = THREE.MathUtils.damp(
        tail.rotation.x,
        isMoving ? Math.sin(rig.walkPhase * 2) * 0.14 : Math.sin(t * 2.4) * 0.05,
        10,
        dt,
      );
    },
  };

  return rig;
}

/**
 * Builds high-craft composite procedural Indian village animals:
 * Desi Zebu Cow (Gaay), Murrah Water Buffalo (Bhains), Village Goat (Bakri),
 * Indian Pariah Street Dog (Indie), Village Cat (Billi), and Village Chicken (Murgi/Murga).
 * Features sculpted LatheGeometry torsos, tapered ridged horns/tails, procedural
 * fur/hide/feather textures, 2-joint articulated legs, chewing jaw, blinking eyelids,
 * expressive ears/wings, and exact bottom-center ground contact at y = 0.
 */
export function createVillageAnimal(
  pool: NpcAssetPool,
  species: AnimalSpecies,
  seed: number,
): AnimalRig {
  if (species === 'chicken') {
    return createVillageChicken(pool, seed);
  }

  const root = new THREE.Group();
  root.userData.isAmbientNpc = true;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    pool.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    pool.materials.push(m);
    return m;
  };

  // Authentic species physical proportions & Indian village coat variants
  const variantCount = species === 'buffalo' ? 3 : 4;
  const variant = Math.abs(seed) % variantCount;

  const spec =
    species === 'cow'
      ? {
          bodyW: 0.66,
          bodyH: 0.64,
          bodyL: 1.54,
          legH: 0.74,
          upperLegR: 0.088,
          lowerLegR: 0.048,
          neckLen: 0.44,
          headW: 0.27,
          headH: 0.26,
          headL: 0.44,
          coatColor: [0xf3ead8, 0xd49b66, 0xe7e1d6, 0xc9884f][variant],
          spotColor: [0x8b522c, 0xf5efe2, 0x6c5a4d, 0xf2e9da][variant],
          muzzleColor: 0x5c4740,
          roughness: 0.84,
          shadowScaleX: 1.42,
          shadowScaleZ: 2.1,
          hornColor: 0x6b5844,
          eyeColor: 0x1a120d,
        }
      : species === 'buffalo'
        ? {
            bodyW: 0.82,
            bodyH: 0.72,
            bodyL: 1.64,
            legH: 0.7,
            upperLegR: 0.105,
            lowerLegR: 0.06,
            neckLen: 0.4,
            headW: 0.34,
            headH: 0.3,
            headL: 0.48,
            coatColor: [0x2c2e34, 0x35373e, 0x24272d][variant],
            spotColor: 0x1d1f24,
            muzzleColor: 0x202226,
            roughness: 0.58, // Authentic damp/oiled water buffalo hide sheen
            shadowScaleX: 1.62,
            shadowScaleZ: 2.24,
            hornColor: 0x1e1e22,
            eyeColor: 0x141212,
          }
        : species === 'goat'
          ? {
              bodyW: 0.33,
              bodyH: 0.35,
              bodyL: 0.8,
              legH: 0.46,
              upperLegR: 0.048,
              lowerLegR: 0.026,
              neckLen: 0.3,
              headW: 0.16,
              headH: 0.16,
              headL: 0.27,
              coatColor: [0xf1ece2, 0xc58e5a, 0x45362c, 0xe5dac6][variant],
              spotColor: [0x5d412d, 0xf4eee2, 0xece4d8, 0x8d5834][variant],
              muzzleColor: 0x4b3a34,
              roughness: 0.88,
              shadowScaleX: 0.76,
              shadowScaleZ: 1.12,
              hornColor: 0x6d5c4c,
              eyeColor: 0x2a2010,
            }
          : species === 'cat'
            ? {
                // Agile Indian Village Cat (Tabby, Ginger, Calico, Tuxedo)
                bodyW: 0.17,
                bodyH: 0.185,
                bodyL: 0.45,
                legH: 0.24,
                upperLegR: 0.026,
                lowerLegR: 0.015,
                neckLen: 0.125,
                headW: 0.135,
                headH: 0.122,
                headL: 0.145,
                coatColor: [0xb4a592, 0xd98a42, 0xf2ece2, 0x2c2b30][variant],
                spotColor: [0x4c4036, 0x9c4e1c, 0xd67b32, 0xf2ede4][variant],
                muzzleColor: 0xd9928d, // Delicate pink feline nose
                roughness: 0.82,
                shadowScaleX: 0.46,
                shadowScaleZ: 0.68,
                hornColor: 0x2c221c,
                eyeColor: [0x7eb84c, 0xd8a02e, 0x62a85a, 0xdcb43c][variant], // Luminous green/amber cat eyes
              }
            : {
                // Authentic Indian Pariah / Indie Street Dog
                bodyW: 0.29,
                bodyH: 0.31,
                bodyL: 0.78,
                legH: 0.4,
                upperLegR: 0.046,
                lowerLegR: 0.025,
                neckLen: 0.24,
                headW: 0.175,
                headH: 0.165,
                headL: 0.29,
                coatColor: [0xd19452, 0xba7539, 0xdbb988, 0x6f4e34][variant],
                spotColor: 0xf4e8d4,
                muzzleColor: 0x2c221d,
                roughness: 0.86,
                shadowScaleX: 0.72,
                shadowScaleZ: 1.08,
                hornColor: 0x2c221c,
                eyeColor: 0x26160c,
              };

  // Subtle natural individual size variation (±7%)
  const sizeJitter = 0.94 + ((seed * 37) % 15) * 0.01;
  root.scale.setScalar(sizeJitter);

  const shadowPlane = new THREE.Mesh(pool.shadowGeo, pool.shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  shadowPlane.scale.set(spec.shadowScaleX, spec.shadowScaleZ, 1);
  root.add(shadowPlane);

  const coatMat = getPooledAnimalCoatMaterial(
    pool,
    species,
    variant,
    spec.coatColor,
    spec.spotColor,
    spec.roughness,
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.spotColor,
      roughness: spec.roughness + 0.04,
      metalness: 0.01,
    }),
  );
  const muzzleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.muzzleColor,
      roughness: 0.32, // Slightly moist muzzle/nose specular contrast!
      metalness: 0.04,
    }),
  );
  const hoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: species === 'dog' || species === 'cat' ? 0x3b2c23 : 0x25201c,
      roughness: species === 'dog' || species === 'cat' ? 0.78 : 0.42,
      metalness: 0.04,
    }),
  );
  const hornMat =
    species === 'cow' || species === 'buffalo' || species === 'goat'
      ? getPooledAnimalHornMaterial(pool, species, spec.hornColor)
      : trackMat(
          new THREE.MeshStandardMaterial({
            color: spec.hornColor,
            roughness: 0.36,
            metalness: 0.08,
          }),
        );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.eyeColor,
      roughness: 0.08,
      metalness: 0.12,
    }),
  );
  const eyeGlintMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  const pinkSoftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9968c,
      roughness: 0.62,
      metalness: 0.0,
    }),
  );

  // Exact ground height: hip pivot at -bodyH * 0.36 + legH => hooves sit flush on y = 0!
  const hipOffsetY = -spec.bodyH * 0.36;
  const baseBodyY = spec.legH - hipOffsetY;
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = baseBodyY;
  root.add(bodyGroup);

  // 1. Sculpted organic barrel torso (LatheGeometry with species contour)
  const torsoMesh = new THREE.Mesh(
    trackGeo(createSculptedTorsoGeometry(species, spec.bodyW, spec.bodyH, spec.bodyL)),
    coatMat,
  );
  bodyGroup.add(torsoMesh);

  // Sculpted muscular shoulder & haunch contours (gives real quadruped silhouette)
  const muscleGeo = trackGeo(new THREE.SphereGeometry(spec.bodyW * 0.32, 9, 8));
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(muscleGeo, coatMat);
    shoulder.scale.set(0.62, 1.05, 0.92);
    shoulder.position.set(
      side * spec.bodyW * 0.34,
      -spec.bodyH * 0.05,
      spec.bodyL * 0.3,
    );
    const haunch = new THREE.Mesh(muscleGeo, coatMat);
    haunch.scale.set(0.64, 1.08, 1.02);
    haunch.position.set(
      side * spec.bodyW * 0.33,
      -spec.bodyH * 0.04,
      -spec.bodyL * 0.31,
    );
    bodyGroup.add(shoulder, haunch);
  }

  let bellPivot: THREE.Group | null = null;

  // 2. Authentic Indian species-defining body traits
  if (species === 'cow') {
    // Prominent Desi Zebu shoulder hump (Gir / Sahiwal silhouette)
    const hump = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 10, 8)),
      coatMat,
    );
    hump.scale.set(0.76, 1.02, 1.24);
    hump.position.set(0, spec.bodyH * 0.48, spec.bodyL * 0.24);
    bodyGroup.add(hump);

    // Sculpted beveled hanging dewlap fold under chest & throat
    const dewShape = new THREE.Shape();
    dewShape.moveTo(0, 0.16);
    dewShape.quadraticCurveTo(0.22, 0.12, 0.28, -0.06);
    dewShape.quadraticCurveTo(0.16, -0.22, -0.06, -0.18);
    dewShape.quadraticCurveTo(-0.22, -0.1, -0.18, 0.08);
    dewShape.closePath();
    const dewGeo = trackGeo(
      new THREE.ExtrudeGeometry(dewShape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 2,
      }),
    );
    dewGeo.center();
    dewGeo.rotateY(Math.PI / 2);
    const dewlap = new THREE.Mesh(dewGeo, coatMat);
    dewlap.position.set(0, -spec.bodyH * 0.36, spec.bodyL * 0.36);
    bodyGroup.add(dewlap);

    // Subtle realistic udder tucked under hind belly
    const udder = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.135, 8, 7)),
      pinkSoftMat,
    );
    udder.scale.set(0.95, 0.72, 1.15);
    udder.position.set(0, -spec.bodyH * 0.48, -spec.bodyL * 0.22);
    bodyGroup.add(udder);

    // Braided vermilion/saffron village neck cord + swinging brass cowbell (ghanti)!
    const ropeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: variant % 2 === 0 ? 0xb53226 : 0xc97b1e,
        roughness: 0.88,
      }),
    );
    const neckRope = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(spec.headW * 0.72, 0.024, 6, 14)),
      ropeMat,
    );
    neckRope.position.set(0, spec.bodyH * 0.14, spec.bodyL * 0.44);
    neckRope.rotation.x = 0.55;
    bodyGroup.add(neckRope);

    bellPivot = new THREE.Group();
    bellPivot.position.set(0, spec.bodyH * 0.14 - 0.2, spec.bodyL * 0.49);
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9a13a,
        roughness: 0.28,
        metalness: 0.82,
      }),
    );
    const bellCone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.052, 0.095, 8)),
      brassMat,
    );
    bellCone.position.y = -0.05;
    const bellClapper = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.018, 6, 5)),
      brassMat,
    );
    bellClapper.position.y = -0.105;
    bellPivot.add(bellCone, bellClapper);
    bodyGroup.add(bellPivot);
  } else if (species === 'buffalo') {
    // Massive muscular Murrah shoulder ridge & broad withers
    const withers = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.28, 9, 7)),
      coatMat,
    );
    withers.scale.set(1.18, 0.72, 1.18);
    withers.position.set(0, spec.bodyH * 0.34, spec.bodyL * 0.22);
    bodyGroup.add(withers);

    // Thick dark neck-chest brisket fold
    const brisket = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 8, 7)),
      coatMat,
    );
    brisket.scale.set(0.92, 0.88, 1.15);
    brisket.position.set(0, -spec.bodyH * 0.28, spec.bodyL * 0.36);
    bodyGroup.add(brisket);
  } else if (species === 'goat') {
    // Colorful village woven tether cord around neck
    const tetherMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: variant % 2 === 0 ? 0x266d78 : 0xb83c2e,
        roughness: 0.9,
      }),
    );
    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(spec.headW * 0.56, 0.014, 6, 12)),
      tetherMat,
    );
    collar.position.set(0, spec.bodyH * 0.2, spec.bodyL * 0.42);
    collar.rotation.x = 0.65;
    bodyGroup.add(collar);
  } else if (species === 'cat') {
    // Soft pale feline chest bib
    const bib = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(spec.bodyW * 0.42, 7, 6)),
      accentMat,
    );
    bib.scale.set(0.76, 0.85, 0.65);
    bib.position.set(0, -spec.bodyH * 0.08, spec.bodyL * 0.4);
    bodyGroup.add(bib);
  } else {
    // Indie Pariah dog soft cream chest ruff
    const chestRuff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(spec.bodyW * 0.44, 8, 7)),
      accentMat,
    );
    chestRuff.scale.set(0.84, 0.92, 0.72);
    chestRuff.position.set(0, -spec.bodyH * 0.08, spec.bodyL * 0.41);
    bodyGroup.add(chestRuff);
  }

  // 3. Articulated Neck + Sculpted Head + Chewing Lower Jaw
  const neckHead = new THREE.Group();
  neckHead.position.set(0, spec.bodyH * 0.16, spec.bodyL * 0.44);
  bodyGroup.add(neckHead);

  const neckGeo = trackGeo(
    new THREE.CylinderGeometry(
      spec.headW * 0.44,
      spec.headW * 0.68,
      spec.neckLen * 1.1,
      10,
    ),
  );
  const neckMesh = new THREE.Mesh(neckGeo, coatMat);
  neckMesh.scale.set(0.9, 1, 1.08);
  const neckTilt =
    species === 'goat' ? 0.35 : species === 'cat' ? 0.32 : species === 'dog' ? 0.44 : 0.64;
  neckMesh.rotation.x = neckTilt;
  neckMesh.position.set(
    0,
    Math.cos(neckTilt) * spec.neckLen * 0.42,
    Math.sin(neckTilt) * spec.neckLen * 0.44,
  );
  neckHead.add(neckMesh);

  // Separate headGroup mounted at top of neck for expressive tilts & look-at
  const headGroup = new THREE.Group();
  headGroup.position.set(
    0,
    Math.cos(neckTilt) * spec.neckLen * 0.84 + spec.headH * 0.06,
    Math.sin(neckTilt) * spec.neckLen * 0.88 + spec.headL * 0.06,
  );
  neckHead.add(headGroup);

  // Sculpted cranium (organic ovoid instead of box)
  const skull = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(spec.headW * 0.54, 11, 9)),
    coatMat,
  );
  skull.scale.set(
    species === 'cat' ? 1.04 : 0.98,
    (spec.headH / spec.headW) * 0.96,
    (spec.headL * (species === 'cat' ? 0.72 : 0.62)) / spec.headW,
  );
  headGroup.add(skull);

  // Forehead saffron tilak on select Desi cows
  if (species === 'cow' && variant % 2 === 0) {
    const tilak = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.026, 0.075, 0.012)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.72 })),
    );
    tilak.position.set(0, spec.headH * 0.22, spec.headL * 0.33);
    tilak.rotation.x = -0.35;
    headGroup.add(tilak);
  }

  // Tapered upper muzzle bridge
  const snoutLen = spec.headL * (species === 'cat' ? 0.32 : 0.56);
  const snoutGeo = trackGeo(
    new THREE.CylinderGeometry(
      spec.headW * (species === 'dog' ? 0.22 : species === 'cat' ? 0.2 : 0.32),
      spec.headW * (species === 'dog' ? 0.36 : species === 'cat' ? 0.32 : 0.44),
      snoutLen,
      9,
    ),
  );
  snoutGeo.rotateX(Math.PI / 2);
  const snout = new THREE.Mesh(snoutGeo, coatMat);
  snout.scale.set(1.0, 0.78, 1.0);
  snout.position.set(
    0,
    -spec.headH * (species === 'cat' ? 0.1 : 0.08),
    spec.headL * (species === 'cat' ? 0.34 : 0.36),
  );
  snout.rotation.x = species === 'cow' || species === 'buffalo' ? 0.24 : 0.08;
  headGroup.add(snout);

  // Soft glossy nose pad / wet muzzle tip + twin nostrils (or whiskers on cat!)
  const nosePad = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(
        species === 'cat' ? 0.015 : species === 'dog' ? 0.036 : spec.headW * 0.34,
        9,
        7,
      ),
    ),
    muzzleMat,
  );
  if (species === 'cat') {
    nosePad.scale.set(1.15, 0.75, 0.72);
    nosePad.position.set(0, -spec.headH * 0.07, spec.headL * 0.54);
    // Fine feline whisker pads & whiskers
    const whiskerMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf4efe6 }),
    );
    const whiskerGeo = trackGeo(new THREE.CylinderGeometry(0.0014, 0.0008, 0.075, 4));
    whiskerGeo.rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      for (let w = -1; w <= 1; w++) {
        const wh = new THREE.Mesh(whiskerGeo, whiskerMat);
        wh.position.set(
          side * 0.048,
          -spec.headH * 0.14 + w * 0.008,
          spec.headL * 0.46,
        );
        wh.rotation.y = -side * (0.14 + w * 0.08);
        wh.rotation.z = side * w * 0.16;
        headGroup.add(wh);
      }
    }
  } else if (species === 'dog') {
    nosePad.scale.set(1.08, 0.82, 0.85);
    nosePad.position.set(0, -spec.headH * 0.06, spec.headL * 0.66);
  } else {
    nosePad.scale.set(1.12, 0.72, 0.64);
    nosePad.position.set(0, -spec.headH * 0.16, spec.headL * 0.58);
  }
  headGroup.add(nosePad);

  if (species !== 'dog' && species !== 'cat') {
    const nostrilGeo = trackGeo(new THREE.SphereGeometry(spec.headW * 0.062, 6, 5));
    const nostrilMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161110, roughness: 0.4 }),
    );
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(nostrilGeo, nostrilMat);
      nostril.position.set(
        side * spec.headW * 0.16,
        -spec.headH * 0.15,
        spec.headL * 0.66,
      );
      headGroup.add(nostril);
    }
  }

  // Articulated lower jaw (chews cud on cow/buffalo/goat; pants gently on dog!)
  const jaw = new THREE.Group();
  jaw.position.set(0, -spec.headH * 0.24, spec.headL * 0.14);
  headGroup.add(jaw);

  const jawMesh = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        spec.headW * (species === 'dog' ? 0.18 : 0.26),
        spec.headW * 0.32,
        snoutLen * 0.82,
        8,
      ),
    ),
    species === 'dog' ? accentMat : coatMat,
  );
  jawMesh.rotation.x = Math.PI / 2;
  jawMesh.scale.set(0.95, 0.52, 1);
  jawMesh.position.set(0, -0.02, snoutLen * 0.36);
  jaw.add(jawMesh);

  if (species === 'dog') {
    // Cute soft pink panting tongue tucked inside lower jaw
    const tongue = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.024, 6, 5)),
      pinkSoftMat,
    );
    tongue.scale.set(0.85, 0.36, 1.75);
    tongue.position.set(0, 0.008, snoutLen * 0.58);
    tongue.rotation.x = 0.28;
    jaw.add(tongue);
  } else if (species === 'goat') {
    // Authentic Village Goat chin beard attached to jaw so it moves when chewing!
    const beard = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.032, 0.11, 6)),
      accentMat,
    );
    beard.rotation.x = Math.PI + 0.18;
    beard.position.set(0, -0.075, snoutLen * 0.52);
    jaw.add(beard);
  }

  // Expressive glossy eyes with subtle brow contour, blinking eyelids & bright specular catchlight
  const eyeRadius =
    species === 'cow' || species === 'buffalo'
      ? 0.032
      : species === 'cat'
        ? 0.019
        : 0.023;
  const eyeGeo = trackGeo(new THREE.SphereGeometry(eyeRadius, 8, 7));
  const glintGeo = trackGeo(new THREE.SphereGeometry(eyeRadius * 0.28, 5, 5));
  const browGeo = trackGeo(new THREE.SphereGeometry(eyeRadius * 1.18, 7, 5));
  const eyelidGeo = trackGeo(
    new THREE.SphereGeometry(eyeRadius * 1.12, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const pupilSlitGeo =
    species === 'cat'
      ? trackGeo(new THREE.BoxGeometry(eyeRadius * 0.26, eyeRadius * 1.25, eyeRadius * 0.24))
      : null;
  const pupilSlitMat =
    species === 'cat'
      ? trackMat(new THREE.MeshBasicMaterial({ color: 0x0c0b0a }))
      : null;

  const eyelids: [THREE.Object3D, THREE.Object3D] = [new THREE.Group(), new THREE.Group()];

  for (let ei = 0; ei < 2; ei++) {
    const side = ei === 0 ? -1 : 1;
    const ex = side * (spec.headW * (species === 'cat' ? 0.34 : 0.45));
    const ey = spec.headH * (species === 'cat' ? 0.14 : 0.12);
    const ez = spec.headL * (species === 'cat' ? 0.34 : 0.16);

    const brow = new THREE.Mesh(browGeo, coatMat);
    brow.scale.set(0.65, 0.45, 1.35);
    brow.position.set(ex * 0.96, ey + eyeRadius * 0.82, ez);
    headGroup.add(brow);

    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, ey, ez);
    headGroup.add(eye);

    if (pupilSlitGeo && pupilSlitMat) {
      const slit = new THREE.Mesh(pupilSlitGeo, pupilSlitMat);
      slit.position.set(ex + side * eyeRadius * 0.28, ey, ez + eyeRadius * 0.88);
      headGroup.add(slit);
    }

    const glint = new THREE.Mesh(glintGeo, eyeGlintMat);
    glint.position.set(
      ex + side * eyeRadius * (species === 'cat' ? 0.45 : 0.72),
      ey + eyeRadius * 0.35,
      ez + eyeRadius * (species === 'cat' ? 0.82 : 0.52),
    );
    headGroup.add(glint);

    const lidPivot = eyelids[ei];
    lidPivot.position.set(ex, ey, ez);
    const lidMesh = new THREE.Mesh(eyelidGeo, coatMat);
    lidMesh.scale.set(1.02, 0.14, 1.02);
    lidPivot.add(lidMesh);
    headGroup.add(lidPivot);
  }

  // 4. Sculpted Species-Accurate Ears (pivoted cleanly at base for independent flicks!)
  const ears: [THREE.Object3D, THREE.Object3D] = [
    new THREE.Group(),
    new THREE.Group(),
  ];
  const earBaseGeo = trackGeo(
    species === 'dog'
      ? new THREE.ConeGeometry(0.044, 0.135, 6)
      : species === 'cat'
        ? new THREE.ConeGeometry(0.032, 0.088, 5)
        : new THREE.SphereGeometry(0.078, 8, 6),
  );
  const innerEarGeo =
    species === 'dog'
      ? trackGeo(new THREE.ConeGeometry(0.026, 0.095, 5))
      : species === 'cat'
        ? trackGeo(new THREE.ConeGeometry(0.019, 0.062, 5))
        : null;

  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const earPivot = ears[i];
    if (species === 'dog' || species === 'cat') {
      // Alert triangular ears with soft pink inner lining
      earPivot.position.set(
        side * spec.headW * (species === 'cat' ? 0.38 : 0.36),
        spec.headH * (species === 'cat' ? 0.42 : 0.46),
        -spec.headL * 0.05,
      );
      const outer = new THREE.Mesh(earBaseGeo, coatMat);
      outer.scale.set(0.82, 1.0, 0.56);
      outer.position.y = species === 'cat' ? 0.04 : 0.062;
      earPivot.add(outer);

      if (innerEarGeo) {
        const inner = new THREE.Mesh(innerEarGeo, pinkSoftMat);
        inner.scale.set(0.76, 0.92, 0.32);
        inner.position.set(0, species === 'cat' ? 0.036 : 0.056, 0.011);
        earPivot.add(inner);
      }
      earPivot.rotation.z = -side * (species === 'cat' ? 0.28 : 0.22);
      earPivot.rotation.x = species === 'cat' ? 0.1 : 0.16;
    } else if (species === 'goat') {
      // Iconic long droopy velvety Indian village goat ears!
      earPivot.position.set(
        side * spec.headW * 0.48,
        spec.headH * 0.24,
        -spec.headL * 0.06,
      );
      const flap = new THREE.Mesh(earBaseGeo, coatMat);
      flap.scale.set(0.45, 1.48, 0.72);
      flap.position.set(side * 0.04, -0.085, 0.01);
      flap.rotation.z = side * 0.28;
      earPivot.add(flap);
    } else {
      // Leaf-shaped broad cattle/buffalo ears extending naturally from skull
      earPivot.position.set(
        side * spec.headW * 0.48,
        spec.headH * 0.2,
        -spec.headL * 0.1,
      );
      const leaf = new THREE.Mesh(earBaseGeo, coatMat);
      const earScale = species === 'buffalo' ? 1.18 : 1.05;
      leaf.scale.set(1.42 * earScale, 0.54 * earScale, 0.82 * earScale);
      leaf.position.set(side * 0.1 * earScale, -0.02, 0);
      earPivot.add(leaf);
      earPivot.rotation.z = -side * 0.26;
      earPivot.rotation.y = -side * 0.18;
    }
    headGroup.add(earPivot);
  }

  // 5. Authentic Curved Tapered Horns (Murrah Buffalo crescents, Desi Cow lyre, Goat sweep)
  if (species === 'cow' || species === 'buffalo' || species === 'goat') {
    for (const side of [-1, 1]) {
      let curve: THREE.CatmullRomCurve3;
      let rStart: number;
      let rEnd: number;

      if (species === 'buffalo') {
        // Iconic wide swept-back crescent Murrah Water Buffalo horns
        curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * spec.headW * 0.34, spec.headH * 0.34, -spec.headL * 0.06),
          new THREE.Vector3(side * 0.33, spec.headH * 0.38, -spec.headL * 0.14),
          new THREE.Vector3(side * 0.44, spec.headH * 0.52, -spec.headL * 0.48),
          new THREE.Vector3(side * 0.31, spec.headH * 0.78, -spec.headL * 0.68),
        ]);
        rStart = 0.048;
        rEnd = 0.012;
      } else if (species === 'cow') {
        // Graceful curved Desi Zebu horns sweeping outward and gently upward
        curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * spec.headW * 0.32, spec.headH * 0.36, -spec.headL * 0.04),
          new THREE.Vector3(side * 0.22, spec.headH * 0.54, spec.headL * 0.02),
          new THREE.Vector3(side * 0.26, spec.headH * 0.92, spec.headL * 0.12),
          new THREE.Vector3(side * 0.21, spec.headH * 1.18, spec.headL * 0.14),
        ]);
        rStart = 0.032;
        rEnd = 0.008;
      } else {
        // Agile village goat backward-curved horns
        curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * spec.headW * 0.28, spec.headH * 0.38, -spec.headL * 0.04),
          new THREE.Vector3(side * 0.09, spec.headH * 0.82, -spec.headL * 0.14),
          new THREE.Vector3(side * 0.11, spec.headH * 1.04, -spec.headL * 0.4),
        ]);
        rStart = 0.019;
        rEnd = 0.005;
      }

      const hornMesh = new THREE.Mesh(
        trackGeo(createTaperedTubeGeometry(curve, 9, rStart, rEnd, 6)),
        hornMat,
      );
      headGroup.add(hornMesh);
    }
  }

  // 6. Sculpted Tail (2-segment whip tail for cattle, graceful S-tail for cat, curled sickle tail for dog)
  const tail = new THREE.Group();
  tail.position.set(0, spec.bodyH * 0.22, -spec.bodyL * 0.48);
  bodyGroup.add(tail);
  let tailLower: THREE.Group | null = null;

  if (species === 'cat') {
    // Graceful upright 2-segment feline tail with expressive curling tip
    const baseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.09, -0.09),
      new THREE.Vector3(0, 0.2, -0.11),
    ]);
    const tailBaseMesh = new THREE.Mesh(
      trackGeo(createTaperedTubeGeometry(baseCurve, 7, 0.018, 0.015, 6)),
      coatMat,
    );
    tail.add(tailBaseMesh);

    tailLower = new THREE.Group();
    tailLower.position.set(0, 0.2, -0.11);
    tail.add(tailLower);

    const tipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.09, 0.01),
      new THREE.Vector3(0, 0.14, 0.055),
    ]);
    const tailTipMesh = new THREE.Mesh(
      trackGeo(createTaperedTubeGeometry(tipCurve, 6, 0.015, 0.009, 5)),
      coatMat,
    );
    tailLower.add(tailTipMesh);
  } else if (species === 'dog') {
    // Classic curled upward sickle tail of an Indian Pariah Street Dog
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.14),
      new THREE.Vector3(0, 0.24, -0.19),
      new THREE.Vector3(0, 0.34, -0.09),
    ]);
    const tailMesh = new THREE.Mesh(
      trackGeo(createTaperedTubeGeometry(tailCurve, 9, 0.032, 0.012, 6)),
      coatMat,
    );
    tail.add(tailMesh);
  } else if (species === 'goat') {
    // Cute tufted upturned goat tail
    const stub = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.036, 0.16, 6)),
      coatMat,
    );
    stub.position.set(0, 0.06, -0.06);
    stub.rotation.x = -0.78;
    tail.add(stub);
  } else {
    // Articulated 2-segment swishing cattle tail with dark brush tuft
    const upperLen = species === 'buffalo' ? 0.36 : 0.4;
    const lowerLen = species === 'buffalo' ? 0.36 : 0.4;
    const upperShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.02, upperLen, 6)),
      coatMat,
    );
    upperShaft.position.set(0, -upperLen * 0.5, -0.025);
    tail.add(upperShaft);

    tailLower = new THREE.Group();
    tailLower.position.set(0, -upperLen, -0.03);
    tail.add(tailLower);

    const lowerShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.014, lowerLen, 6)),
      coatMat,
    );
    lowerShaft.position.set(0, -lowerLen * 0.5, 0);
    const tuft = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.056, 7, 6)),
      hoofMat,
    );
    tuft.scale.set(0.82, 1.95, 0.82);
    tuft.position.set(0, -lowerLen - 0.05, 0);
    tailLower.add(lowerShaft, tuft);
  }

  // 7. 4 Two-Joint Articulated Legs (Hip/Shoulder + Knee/Hock + Cloven Hoof / Cushioned Paw)
  const upperH = spec.legH * 0.52;
  const lowerH = spec.legH * 0.48;
  const hoofH = species === 'cat' ? 0.028 : species === 'dog' ? 0.048 : 0.072;

  const upperLegGeo = trackGeo(
    new THREE.CylinderGeometry(spec.upperLegR, spec.lowerLegR * 1.15, upperH, 8),
  );
  const kneeCapGeo = trackGeo(
    new THREE.SphereGeometry(spec.lowerLegR * 1.12, 7, 6),
  );
  const lowerLegGeo = trackGeo(
    new THREE.CylinderGeometry(spec.lowerLegR * 1.06, spec.lowerLegR * 0.86, lowerH - hoofH * 0.45, 7),
  );
  const hoofGeo = trackGeo(
    species === 'dog' || species === 'cat'
      ? new THREE.SphereGeometry(spec.lowerLegR * 1.48, 7, 6)
      : new THREE.CylinderGeometry(spec.lowerLegR * 0.96, spec.lowerLegR * 1.24, hoofH, 8),
  );

  const legOffsets: Array<[number, number]> = [
    [-spec.bodyW * 0.34, spec.bodyL * 0.32], // 0: FL
    [spec.bodyW * 0.34, spec.bodyL * 0.32], // 1: FR
    [-spec.bodyW * 0.34, -spec.bodyL * 0.33], // 2: BL
    [spec.bodyW * 0.34, -spec.bodyL * 0.33], // 3: BR
  ];

  const legs: THREE.Group[] = [];
  const lowerLegs: THREE.Group[] = [];

  for (let i = 0; i < 4; i++) {
    const [lx, lz] = legOffsets[i];
    const isHind = i >= 2;

    const hipPivot = new THREE.Group();
    hipPivot.position.set(lx, hipOffsetY, lz);

    const upperMesh = new THREE.Mesh(upperLegGeo, coatMat);
    upperMesh.scale.set(1, 1, isHind ? 1.18 : 1.05);
    upperMesh.position.y = -upperH * 0.5;
    hipPivot.add(upperMesh);

    const kneeCap = new THREE.Mesh(kneeCapGeo, coatMat);
    kneeCap.position.y = -upperH;
    hipPivot.add(kneeCap);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -upperH;
    hipPivot.add(kneePivot);

    const lowerMesh = new THREE.Mesh(lowerLegGeo, coatMat);
    lowerMesh.position.y = -(lowerH - hoofH * 0.45) * 0.5;
    kneePivot.add(lowerMesh);

    const footMesh = new THREE.Mesh(
      hoofGeo,
      species === 'dog' || species === 'cat' ? accentMat : hoofMat,
    );
    if (species === 'dog' || species === 'cat') {
      footMesh.scale.set(0.95, 0.62, 1.38);
      footMesh.position.set(0, -lowerH + hoofH * 0.45, species === 'cat' ? 0.011 : 0.018);
    } else {
      footMesh.position.set(0, -lowerH + hoofH * 0.5, 0.008);
    }
    kneePivot.add(footMesh);

    bodyGroup.add(hipPivot);
    legs.push(hipPivot);
    lowerLegs.push(kneePivot);
  }

  const typedLegs = legs as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
  const typedLowerLegs = lowerLegs as [THREE.Group, THREE.Group, THREE.Group, THREE.Group];

  // Store base ear rotations so independent ear flicks return cleanly to neutral
  const baseEarRotZ: [number, number] = [ears[0].rotation.z, ears[1].rotation.z];
  const baseEarRotX: [number, number] = [ears[0].rotation.x, ears[1].rotation.x];

  const rig: AnimalRig = {
    root,
    bodyGroup,
    neckHead,
    headGroup,
    jaw,
    tail,
    tailLower,
    bellPivot,
    legs: typedLegs,
    lowerLegs: typedLowerLegs,
    ears,
    eyelids,
    species,
    walkPhase: (seed * 1.9) % (Math.PI * 2),
    idlePhase: (seed * 2.7) % (Math.PI * 2),
    baseBodyY,

    updatePose(mode, dt, speed, lookYawOffset = 0, excited = false) {
      rig.idlePhase += dt;
      const t = rig.idlePhase;
      const k = 9;

      // Subtle living ribcage breathing pulse
      const breathRate =
        species === 'dog'
          ? excited
            ? 4.4
            : 2.8
          : species === 'cat'
            ? 2.2
            : 1.45;
      const breath = Math.sin(t * breathRate + seed) * 0.018;
      bodyGroup.scale.set(1 + breath, 1 + breath * 0.5, 1);

      // Natural periodic blinking on upper eyelids (slow peaceful blinks during rest!)
      const blinkPeriod = mode === 'rest' ? 5.2 : 3.9;
      const blinkPhase = (t * 0.62 + seed * 1.1) % blinkPeriod;
      const blinkDur = mode === 'rest' ? 0.34 : 0.16;
      const blinkAmt =
        blinkPhase < blinkDur ? Math.sin((blinkPhase / blinkDur) * Math.PI) : 0;
      const lidScaleY = 0.14 + blinkAmt * 0.94;
      eyelids[0].children[0].scale.y = lidScaleY;
      eyelids[1].children[0].scale.y = lidScaleY;

      // Periodic natural independent ear flicks (shooing flies / listening to footsteps)
      const flickCycleL = (t * 0.55 + seed * 0.7) % 4.2;
      const flickCycleR = (t * 0.48 + seed * 1.3 + 2.1) % 4.6;
      const flickL = flickCycleL < 0.28 ? Math.sin((flickCycleL / 0.28) * Math.PI * 2) * 0.34 : 0;
      const flickR = flickCycleR < 0.28 ? Math.sin((flickCycleR / 0.28) * Math.PI * 2) * 0.34 : 0;
      const alertEarTilt = mode === 'alert' || excited ? 0.2 : 0;
      ears[0].rotation.z = THREE.MathUtils.damp(
        ears[0].rotation.z,
        baseEarRotZ[0] + flickL - alertEarTilt * 0.5,
        14,
        dt,
      );
      ears[1].rotation.z = THREE.MathUtils.damp(
        ears[1].rotation.z,
        baseEarRotZ[1] - flickR + alertEarTilt * 0.5,
        14,
        dt,
      );
      ears[0].rotation.x = THREE.MathUtils.damp(
        ears[0].rotation.x,
        baseEarRotX[0] + alertEarTilt + (species === 'goat' && speed > 0.2 ? Math.sin(rig.walkPhase * 2) * 0.16 : 0),
        12,
        dt,
      );
      ears[1].rotation.x = THREE.MathUtils.damp(
        ears[1].rotation.x,
        baseEarRotX[1] + alertEarTilt + (species === 'goat' && speed > 0.2 ? Math.sin(rig.walkPhase * 2) * 0.16 : 0),
        12,
        dt,
      );

      // Clamped look-at head yaw toward nearby player or natural village curiosity
      const clampedLook = THREE.MathUtils.clamp(lookYawOffset, -0.78, 0.78);

      // --- RESTING POSE (Natural folded knees for cattle/goats, sphinx/loaf nap for dogs & cats) ---
      if (mode === 'rest') {
        // Exact ground-flush rest height: belly bottom touches y = 0 cleanly with zero sinking!
        const restY = spec.bodyH * 0.5;
        bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, restY, 5, dt);
        bodyGroup.rotation.z = THREE.MathUtils.damp(bodyGroup.rotation.z, species === 'cat' ? 0.04 : 0.05, 5, dt);
        bodyGroup.rotation.x = THREE.MathUtils.damp(bodyGroup.rotation.x, 0, 5, dt);

        if (species === 'dog' || species === 'cat') {
          const isCat = species === 'cat';
          typedLegs[0].rotation.x = THREE.MathUtils.damp(typedLegs[0].rotation.x, isCat ? -1.54 : -1.54, 6, dt);
          typedLegs[1].rotation.x = THREE.MathUtils.damp(typedLegs[1].rotation.x, isCat ? -1.54 : -1.54, 6, dt);
          typedLegs[0].rotation.z = THREE.MathUtils.damp(typedLegs[0].rotation.z, isCat ? -0.18 : 0.12, 6, dt);
          typedLegs[1].rotation.z = THREE.MathUtils.damp(typedLegs[1].rotation.z, isCat ? 0.18 : -0.12, 6, dt);
          typedLowerLegs[0].rotation.x = THREE.MathUtils.damp(typedLowerLegs[0].rotation.x, isCat ? 2.9 : 0.04, 6, dt);
          typedLowerLegs[1].rotation.x = THREE.MathUtils.damp(typedLowerLegs[1].rotation.x, isCat ? 2.9 : 0.04, 6, dt);

          typedLegs[2].rotation.x = THREE.MathUtils.damp(typedLegs[2].rotation.x, -1.52, 6, dt);
          typedLegs[3].rotation.x = THREE.MathUtils.damp(typedLegs[3].rotation.x, -1.52, 6, dt);
          typedLegs[2].rotation.z = THREE.MathUtils.damp(typedLegs[2].rotation.z, 0.24, 6, dt);
          typedLegs[3].rotation.z = THREE.MathUtils.damp(typedLegs[3].rotation.z, -0.24, 6, dt);
          typedLowerLegs[2].rotation.x = THREE.MathUtils.damp(typedLowerLegs[2].rotation.x, 2.86, 6, dt);
          typedLowerLegs[3].rotation.x = THREE.MathUtils.damp(typedLowerLegs[3].rotation.x, 2.86, 6, dt);

          neckHead.rotation.x = THREE.MathUtils.damp(neckHead.rotation.x, isCat ? 0.22 : 0.44 + Math.sin(t * 2.2) * 0.03, 5, dt);
          neckHead.rotation.y = THREE.MathUtils.damp(neckHead.rotation.y, clampedLook * 0.7 + Math.sin(t * 0.45 + seed) * 0.18, 4, dt);
          headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, isCat ? -0.08 : -0.22, 5, dt);
          headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, 0.06, 4, dt);
          jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, isCat ? 0.02 : 0.08 + Math.max(0, Math.sin(t * 5.2)) * 0.08, 10, dt);
          if (isCat) {
            // Tail curled gracefully beside resting cat above ground
            tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, -0.52, 5, dt);
            tail.rotation.z = THREE.MathUtils.damp(tail.rotation.z, 0.88 + Math.sin(t * 1.4) * 0.08, 5, dt);
            if (tailLower) {
              tailLower.rotation.x = THREE.MathUtils.damp(tailLower.rotation.x, 0, 5, dt);
              tailLower.rotation.z = THREE.MathUtils.damp(tailLower.rotation.z, 0.55 + Math.sin(t * 1.9) * 0.14, 5, dt);
            }
          } else {
            tail.rotation.z = Math.sin(t * (excited ? 9.5 : 2.8)) * (excited ? 0.42 : 0.14);
          }
        } else {
          // Cattle / goat comfortable tucked-knee rest while chewing cud, with tail swept along the ground!
          for (let i = 0; i < 4; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            typedLegs[i].rotation.x = THREE.MathUtils.damp(typedLegs[i].rotation.x, -1.54, 6, dt);
            typedLegs[i].rotation.z = THREE.MathUtils.damp(
              typedLegs[i].rotation.z,
              side * (i >= 2 ? 0.24 : 0.14),
              6,
              dt,
            );
            typedLowerLegs[i].rotation.x = THREE.MathUtils.damp(
              typedLowerLegs[i].rotation.x,
              i < 2 ? 2.96 : 2.88,
              6,
              dt,
            );
          }
          neckHead.rotation.x = THREE.MathUtils.damp(neckHead.rotation.x, 0.08 + Math.sin(t * 2.0) * 0.03, 5, dt);
          neckHead.rotation.y = THREE.MathUtils.damp(
            neckHead.rotation.y,
            clampedLook * 0.6 + Math.sin(t * 0.55 + seed) * 0.25,
            4,
            dt,
          );
          headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.04, 5, dt);
          headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, Math.sin(t * 3.8) * 0.03, 6, dt);
          // Rhythmic cud chewing
          jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, 0.06 + Math.abs(Math.sin(t * 3.8)) * 0.14, 12, dt);
          jaw.rotation.y = Math.sin(t * 3.8) * 0.06;
          // Sweep cattle tail backward/sideways along the dirt so tuft never sinks below y = 0
          const tailSway = Math.sin(t * 2.1 + seed) * 0.16;
          if (species === 'cow' || species === 'buffalo') {
            tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, 1.32, 6, dt);
            tail.rotation.z = THREE.MathUtils.damp(tail.rotation.z, 0.42 + tailSway, 6, dt);
            if (tailLower) {
              tailLower.rotation.x = THREE.MathUtils.damp(tailLower.rotation.x, 0.24, 6, dt);
              tailLower.rotation.z = THREE.MathUtils.damp(tailLower.rotation.z, 0.22 + tailSway * 1.1, 6, dt);
            }
          } else {
            tail.rotation.z = tailSway;
          }
        }
        if (bellPivot) {
          bellPivot.rotation.z = THREE.MathUtils.damp(bellPivot.rotation.z, 0, 5, dt);
        }
        return;
      }

      // --- STANDING / WALKING / GRAZING / SNIFFING / GROOMING / ALERT / CHASE_TAIL / EAT_PLANT ---
      const isChasingTail = mode === 'chase_tail';
      const isEatingPlant = mode === 'eat_plant';
      const isWalking = (mode === 'walk' || mode === 'scurry' || isChasingTail) && (speed > 0.08 || isChasingTail);
      if (isWalking) {
        const cadence = isChasingTail
          ? 14.5
          : species === 'cat'
            ? 6.8 + speed * 2.8
            : species === 'dog'
              ? 6.4 + speed * 2.5
              : species === 'goat'
                ? 5.6 + speed * 2.2
                : 3.3 + speed * 1.55;
        rig.walkPhase += dt * cadence;
      }

      const stride = isWalking
        ? isChasingTail
          ? 0.68
          : species === 'cat'
            ? 0.58
            : species === 'dog'
              ? 0.62
              : species === 'goat'
                ? 0.54
                : 0.36
        : 0;

      // Realistic quadruped gait phases:
      // 4-beat heavy cattle walk (FL=0, BR=PI/2, FR=PI, BL=3PI/2) vs lively diagonal trot for dog/goat/cat
      const phaseOffsets =
        species === 'cow' || species === 'buffalo'
          ? [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5]
          : [0, Math.PI, Math.PI, 0];

      const catCrouch = species === 'cat' && mode === 'alert' ? 0.032 : 0;

      for (let i = 0; i < 4; i++) {
        const isHind = i >= 2;
        const ph = rig.walkPhase + phaseOffsets[i];
        const s = Math.sin(ph);
        const c = Math.cos(ph);

        const targetHipX = isWalking
          ? s * stride
          : catCrouch > 0
            ? isHind
              ? 0.24
              : -0.22
            : 0;
        // Front knees bend backward (+X) on swing forward; hind hocks flex cleanly (-X)
        const swingLift = isWalking ? Math.max(0, c) : 0;
        const targetKneeX = isWalking
          ? isHind
            ? -swingLift * stride * 0.92
            : swingLift * stride * 1.12
          : catCrouch > 0
            ? isHind
              ? -0.44
              : 0.38
            : isHind
              ? -0.06
              : 0.04;

        typedLegs[i].rotation.x = THREE.MathUtils.damp(typedLegs[i].rotation.x, targetHipX, k, dt);
        typedLegs[i].rotation.z = THREE.MathUtils.damp(typedLegs[i].rotation.z, 0, k, dt);
        typedLowerLegs[i].rotation.x = THREE.MathUtils.damp(typedLowerLegs[i].rotation.x, targetKneeX, k, dt);
      }

      const sw = Math.sin(rig.walkPhase);
      const cw = Math.cos(rig.walkPhase);
      const bob = isWalking
        ? Math.abs(sw) *
          (isChasingTail ? 0.052 : species === 'cat' ? 0.018 : species === 'dog' ? 0.036 : species === 'goat' ? 0.032 : 0.022)
        : Math.sin(t * 1.7) * 0.005;

      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, baseBodyY + bob - catCrouch, k, dt);
      // Subtle living weight-shift during idle & grazing (or playful banking lean while dog chases tail!)
      const idleShift = !isWalking ? Math.sin(t * 0.65 + seed) * 0.012 : 0;
      bodyGroup.rotation.z = THREE.MathUtils.damp(
        bodyGroup.rotation.z,
        isChasingTail
          ? 0.16 + cw * 0.06
          : isWalking
            ? cw * (species === 'buffalo' ? 0.04 : 0.028)
            : idleShift,
        k,
        dt,
      );
      bodyGroup.rotation.x = THREE.MathUtils.damp(
        bodyGroup.rotation.x,
        isEatingPlant
          ? 0.14
          : mode === 'graze' || mode === 'sniff'
            ? 0.06
            : mode === 'groom'
              ? 0.14
              : 0,
        6,
        dt,
      );

      // Expressive neck, head, and jaw choreography per behavioral state
      let targetNeckX = 0.04;
      let targetNeckY = clampedLook * 0.55 + Math.sin(t * 0.72 + seed) * 0.22;
      let targetHeadX = 0.02;
      let targetHeadZ = 0;
      let targetJawX = 0.02;
      let targetJawY = 0;

      if (isChasingTail) {
        // Goofy dog twisting neck sharply toward its own wagging tail while spinning!
        targetNeckX = 0.24 + Math.sin(t * 12) * 0.08;
        targetNeckY = 0.92;
        targetHeadX = 0.12;
        targetHeadZ = -0.24;
        targetJawX = 0.22 + Math.abs(Math.sin(t * 15)) * 0.18;
      } else if (isEatingPlant) {
        // Goat eagerly munching bushes/plants with happy rapid chomping & head tugs!
        const tug = Math.sin(t * 5.8 + seed);
        targetNeckX = 0.48 + tug * 0.18;
        targetNeckY = Math.sin(t * 2.4 + seed) * 0.28;
        targetHeadX = 0.16 - tug * 0.14;
        targetHeadZ = Math.sin(t * 4.2) * 0.12;
        targetJawX = 0.12 + Math.abs(Math.sin(t * 9.2)) * 0.22;
        targetJawY = Math.sin(t * 9.2) * 0.1;
      } else if (mode === 'graze') {
        targetNeckX = (species === 'goat' ? 0.86 : 0.78) + Math.sin(t * 3.2) * 0.07;
        targetNeckY = Math.sin(t * 1.15 + seed) * 0.26;
        targetHeadX = 0.22 + Math.sin(t * 4.5) * 0.06;
        targetJawX = 0.08 + Math.abs(Math.sin(t * 4.8)) * 0.16;
        targetJawY = Math.sin(t * 4.8) * 0.07;
      } else if (mode === 'groom') {
        // Cat lowering head to groom shoulder/paw rhythmically
        targetNeckX = 0.62 + Math.sin(t * 4.4) * 0.12;
        targetNeckY = 0.42 + Math.sin(t * 2.2) * 0.12;
        targetHeadX = 0.26 + Math.sin(t * 4.4) * 0.1;
        targetHeadZ = -0.18;
        targetJawX = 0.04 + Math.max(0, Math.sin(t * 4.4)) * 0.1;
      } else if (mode === 'sniff') {
        // Dog nose lowered sniffing the village lane left and right!
        targetNeckX = 0.74 + Math.sin(t * 6.5) * 0.05;
        targetNeckY = Math.sin(t * 2.6 + seed) * 0.36;
        targetHeadX = 0.18 + Math.sin(t * 8.2) * 0.04;
        targetJawX = 0.04;
      } else if (mode === 'alert') {
        // Curious attentive look toward player with adorable slight head tilt
        targetNeckX = species === 'cat' ? -0.1 : -0.14;
        targetNeckY = clampedLook * 0.85;
        targetHeadX = -0.06;
        targetHeadZ = species === 'dog' ? Math.sin(t * 1.4 + seed) * 0.18 : 0.05;
        targetJawX = species === 'dog' ? 0.14 + Math.max(0, Math.sin(t * 7.5)) * 0.1 : 0.04;
      } else if (isWalking) {
        targetNeckX = (species === 'cat' ? 0.06 : 0.12) + Math.sin(rig.walkPhase * 2) * 0.05;
        targetNeckY = clampedLook * 0.45 + Math.sin(t * 0.8 + seed) * 0.12;
        targetHeadX = -0.04;
        targetJawX = species === 'dog' ? 0.1 + Math.max(0, Math.sin(t * 6.8)) * 0.09 : 0.03;
      } else {
        // Relaxed idle with subtle cud chewing / dog panting
        targetNeckX = 0.04 + Math.sin(t * 1.3) * 0.03;
        targetJawX =
          species === 'dog'
            ? 0.1 + Math.max(0, Math.sin(t * 5.8)) * 0.09
            : species === 'cat'
              ? 0.02
              : 0.04 + Math.abs(Math.sin(t * 3.1)) * 0.11;
      }

      neckHead.rotation.x = THREE.MathUtils.damp(neckHead.rotation.x, targetNeckX, 6, dt);
      neckHead.rotation.y = THREE.MathUtils.damp(neckHead.rotation.y, targetNeckY, 6, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadX, 7, dt);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadZ, 6, dt);
      jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, targetJawX, 12, dt);
      jaw.rotation.y = THREE.MathUtils.damp(jaw.rotation.y, targetJawY, 10, dt);

      // Swinging brass cowbell synced to cow's steps!
      if (bellPivot) {
        const bellTarget = isWalking
          ? cw * 0.42
          : Math.sin(t * 1.8 + seed) * 0.07;
        bellPivot.rotation.z = THREE.MathUtils.damp(bellPivot.rotation.z, bellTarget, 8, dt);
      }

      // Multi-segment expressive tail motion
      if (species === 'cat') {
        const tailLift = mode === 'alert' ? -0.35 : isWalking ? 0.05 : -0.18;
        const swishFreq = mode === 'alert' ? 6.2 : isWalking ? 3.2 : 2.1;
        const swishAmp = mode === 'alert' ? 0.42 : 0.24;
        tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, tailLift, 7, dt);
        tail.rotation.z = THREE.MathUtils.damp(tail.rotation.z, Math.sin(t * swishFreq + seed) * swishAmp, 9, dt);
        if (tailLower) {
          tailLower.rotation.z = THREE.MathUtils.damp(
            tailLower.rotation.z,
            Math.sin(t * swishFreq + seed - 0.9) * (swishAmp * 1.35),
            9,
            dt,
          );
        }
      } else if (species === 'dog') {
        const wagFreq = isChasingTail ? 19.0 : excited ? 14.5 : isWalking ? 10.5 : mode === 'sniff' ? 9.0 : 6.8;
        const wagAmp = isChasingTail ? 0.72 : excited ? 0.56 : isWalking ? 0.44 : 0.34;
        tail.rotation.z = Math.sin(t * wagFreq) * wagAmp;
        tail.rotation.x = isChasingTail ? -0.28 : excited ? -0.18 : 0;
      } else if (species === 'goat') {
        tail.rotation.z = Math.sin(t * (isEatingPlant ? 12.5 : isWalking ? 8.5 : 5.5)) * (isEatingPlant ? 0.46 : 0.34);
      } else {
        // Periodic energetic fly-swat whip on cow & buffalo tails
        const swatPhase = (t * 0.35 + seed) % 5.0;
        const swatBoost = swatPhase < 0.85 ? 2.4 : 1.0;
        const sway = Math.sin(t * 2.6 * swatBoost + seed) * (swatBoost > 1 ? 0.58 : 0.28);
        tail.rotation.z = THREE.MathUtils.damp(tail.rotation.z, sway, 9, dt);
        tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, Math.cos(t * 1.6) * 0.1, 8, dt);
        if (tailLower) {
          const lagSway = Math.sin(t * 2.6 * swatBoost + seed - 0.85) * (swatBoost > 1 ? 0.68 : 0.32);
          tailLower.rotation.x = THREE.MathUtils.damp(tailLower.rotation.x, 0, 8, dt);
          tailLower.rotation.z = THREE.MathUtils.damp(tailLower.rotation.z, lagSway, 9, dt);
        }
      }
    },
  };

  return rig;
}

/**
 * Purely visual (zero-collider) ambient 1995 woven charpai for maps 2-8
 */
export function createAmbientCharpaiMesh(pool: NpcAssetPool): THREE.Group {
  const group = new THREE.Group();
  const length = 1.85;
  const width = 1.02;
  const legH = 0.48;

  const legGeo = new THREE.CylinderGeometry(0.038, 0.032, legH, 6);
  const railSideGeo = new THREE.CylinderGeometry(0.032, 0.032, length, 6);
  railSideGeo.rotateX(Math.PI / 2);
  const railEndGeo = new THREE.CylinderGeometry(0.032, 0.032, width, 6);
  railEndGeo.rotateZ(Math.PI / 2);
  const bedGeo = new THREE.BoxGeometry(width - 0.08, 0.05, length - 0.08);
  pool.geometries.push(legGeo, railSideGeo, railEndGeo, bedGeo);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, pool.woodMat);
      leg.position.set(sx * width * 0.45, legH * 0.5, sz * length * 0.45);
      group.add(leg);
    }
  }
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(railSideGeo, pool.woodMat);
    rail.position.set(sx * width * 0.45, legH - 0.04, 0);
    group.add(rail);
  }
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(railEndGeo, pool.woodMat);
    rail.position.set(0, legH - 0.04, sz * length * 0.45);
    group.add(rail);
  }
  const bed = new THREE.Mesh(bedGeo, pool.charpaiWeaveMat);
  bed.position.y = legH - 0.02;
  group.add(bed);

  return group;
}

/**
 * Purely visual wooden gully-cricket stumps + bails + animated tennis ball
 */
export function createCricketSetProps(pool: NpcAssetPool): {
  stumps: THREE.Group;
  ball: THREE.Mesh;
} {
  const stumps = new THREE.Group();
  const stumpGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6);
  const bailGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5);
  bailGeo.rotateZ(Math.PI / 2);
  const ballGeo = new THREE.SphereGeometry(0.055, 8, 7);
  pool.geometries.push(stumpGeo, bailGeo, ballGeo);

  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.76 });
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xd8eb3c,
    roughness: 0.6,
  });
  pool.materials.push(stumpMat, ballMat);

  for (const sx of [-0.11, 0, 0.11]) {
    const s = new THREE.Mesh(stumpGeo, stumpMat);
    s.position.set(sx, 0.36, 0);
    stumps.add(s);
  }
  for (const bx of [-0.055, 0.055]) {
    const b = new THREE.Mesh(bailGeo, stumpMat);
    b.position.set(bx, 0.73, 0);
    stumps.add(b);
  }

  const ball = new THREE.Mesh(ballGeo, ballMat);
  return { stumps, ball };
}

/**
 * High-visibility international crimson leather cricket ball with stitched white seam band
 */
export function createMatchCricketBall(pool: NpcAssetPool): THREE.Group {
  const ballGroup = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const seamGeo = new THREE.TorusGeometry(0.096, 0.011, 5, 16);
  pool.geometries.push(sphereGeo, seamGeo);

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.12,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.6,
  });
  pool.materials.push(leatherMat, seamMat);

  const core = new THREE.Mesh(sphereGeo, leatherMat);
  core.castShadow = true;
  const seam = new THREE.Mesh(seamGeo, seamMat);
  ballGroup.add(core, seam);
  return ballGroup;
}

/**
 * Compact purely-visual village vendor basket/thela mat for maps without stalls
 */
export function createAmbientVendorDisplay(pool: NpcAssetPool): THREE.Group {
  const g = new THREE.Group();
  const matGeo = new THREE.BoxGeometry(1.5, 0.04, 1.0);
  const basketGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.22, 9);
  const moundGeo = new THREE.SphereGeometry(0.23, 8, 6);
  pool.geometries.push(matGeo, basketGeo, moundGeo);

  const clothMat = new THREE.MeshStandardMaterial({ color: 0xbf4d32, roughness: 0.92 });
  const wickerMat = new THREE.MeshStandardMaterial({ color: 0xb6884e, roughness: 0.9 });
  const colors = [0xd67c2b, 0x4c8736, 0xc93a2b];
  pool.materials.push(clothMat, wickerMat);

  const cloth = new THREE.Mesh(matGeo, clothMat);
  cloth.position.y = 0.02;
  g.add(cloth);

  for (let i = 0; i < 3; i++) {
    const basket = new THREE.Mesh(basketGeo, wickerMat);
    basket.position.set(-0.46 + i * 0.46, 0.14, 0);
    const pMat = new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.78 });
    pool.materials.push(pMat);
    const mound = new THREE.Mesh(moundGeo, pMat);
    mound.scale.set(1, 0.55, 1);
    mound.position.y = 0.12;
    basket.add(mound);
    g.add(basket);
  }

  return g;
}
