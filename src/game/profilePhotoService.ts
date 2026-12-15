/**
 * Client-side custom profile picture validation, square crop/compression,
 * and per-account scoped persistence.
 *
 * Security & Firestore hygiene:
 * - Strictly accepts raster JPEG, PNG, and WebP files only (blocks SVG/HTML/scripts).
 * - Re-encodes uploaded images through an offscreen canvas into a compact square
 *   JPEG thumbnail (256x256, ~12–30 KB), stripping EXIF metadata and any embedded payloads.
 * - Stores custom photos in scoped localStorage rather than bloating Firestore documents.
 */

const PHOTO_STORAGE_PREFIX = 'gully_1995_profile_photo_v1_';
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // Strictly under 2 MB source file cap
const MAX_STORED_DATA_URL_LENGTH = 110_000; // ~80 KB base64 ceiling
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export interface ProfilePhotoCropOptions {
  /** Zoom factor between 1.0 and 2.5 */
  zoom?: number;
  /** Output square dimension in px (default 256) */
  outputSize?: number;
}

/**
 * Validates that a profile photo src is safe to pass into an <img> tag.
 * Permits only strictly validated raster data URLs (jpeg/png/webp) or https URLs.
 */
export function isSafeProfilePhotoSrc(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed.length > MAX_STORED_DATA_URL_LENGTH) {
    return false;
  }

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return true;
  }

  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' && parsed.hostname.length > 0;
    } catch {
      return false;
    }
  }

  return false;
}

export function validateProfilePhotoFile(file: File): string | null {
  if (!file) {
    return 'Please choose an image file.';
  }
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return 'Please choose a JPG, PNG, or WebP photo.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty. Please choose another photo.';
  }
  if (file.size >= MAX_UPLOAD_BYTES) {
    return 'Photo must be less than 2 MB. Please choose a smaller image.';
  }
  return null;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Could not read this image. Please try another photo.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected photo.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Renders a square center-cropped, zoom-adjusted JPEG thumbnail from an image source.
 */
export async function renderCroppedProfilePhoto(
  sourceDataUrl: string,
  options?: ProfilePhotoCropOptions,
): Promise<string> {
  const zoom = Math.max(1, Math.min(2.5, options?.zoom ?? 1));
  const outputSize = Math.max(128, Math.min(320, options?.outputSize ?? 256));

  const img = await loadImageElement(sourceDataUrl);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error('Selected photo has invalid dimensions.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is unavailable in this browser.');
  }

  // Fill warm dark backdrop in case source PNG has transparency
  ctx.fillStyle = '#231710';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const minSide = Math.min(naturalWidth, naturalHeight);
  const cropSide = minSide / zoom;
  const sx = (naturalWidth - cropSide) / 2;
  const sy = (naturalHeight - cropSide) / 2;

  ctx.drawImage(
    img,
    sx,
    sy,
    cropSide,
    cropSide,
    0,
    0,
    outputSize,
    outputSize,
  );

  // Compress smoothly so the stored thumbnail stays compact and fast
  const qualitySteps = [0.84, 0.72, 0.6];
  for (const quality of qualitySteps) {
    const encoded = canvas.toDataURL('image/jpeg', quality);
    if (
      encoded.length <= MAX_STORED_DATA_URL_LENGTH &&
      isSafeProfilePhotoSrc(encoded)
    ) {
      return encoded;
    }
  }

  // Fallback smaller canvas if an extremely noisy image still exceeded budget
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = 160;
  smallCanvas.height = 160;
  const smallCtx = smallCanvas.getContext('2d');
  if (!smallCtx) {
    throw new Error('Could not compress the selected photo.');
  }
  smallCtx.drawImage(canvas, 0, 0, 160, 160);
  const compact = smallCanvas.toDataURL('image/jpeg', 0.68);
  if (!isSafeProfilePhotoSrc(compact)) {
    throw new Error('Could not process this photo safely.');
  }
  return compact;
}

/**
 * Validates and reads a user-chosen File into a safe preview/cropped JPEG data URL.
 */
export async function prepareProfilePhotoPreview(file: File): Promise<string> {
  const error = validateProfilePhotoFile(file);
  if (error) {
    throw new Error(error);
  }
  const rawUrl = await readFileAsDataUrl(file);
  // Immediately re-encode to a clean 512px preview JPEG so untrusted file bytes never hit DOM
  const img = await loadImageElement(rawUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= 0 || h <= 0) {
    throw new Error('Could not decode this photo. Try a JPG or PNG image.');
  }
  const maxPreview = 512;
  const scale = Math.min(1, maxPreview / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is unavailable in this browser.');
  }
  ctx.fillStyle = '#231710';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}

function getPhotoStorageKey(scopeId: string): string {
  const cleanScope = (scopeId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '');
  return `${PHOTO_STORAGE_PREFIX}${cleanScope || 'guest'}`;
}

export function loadCustomProfilePhoto(scopeId = 'guest'): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(getPhotoStorageKey(scopeId));
    if (!raw) return null;
    return isSafeProfilePhotoSrc(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveCustomProfilePhoto(
  scopeId: string,
  photoSrc: string | null,
): string | null {
  const key = getPhotoStorageKey(scopeId);
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return photoSrc && isSafeProfilePhotoSrc(photoSrc) ? photoSrc : null;
    }
    if (!photoSrc) {
      window.localStorage.removeItem(key);
      return null;
    }
    if (!isSafeProfilePhotoSrc(photoSrc)) {
      throw new Error('Invalid profile picture format.');
    }
    window.localStorage.setItem(key, photoSrc);
    return photoSrc;
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid profile picture format.') {
      throw err;
    }
    throw new Error(
      'Could not save profile picture in browser storage. Try a smaller photo.',
    );
  }
}

export function clearCustomProfilePhoto(scopeId = 'guest'): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(getPhotoStorageKey(scopeId));
  } catch {
    // Ignore storage cleanup errors
  }
}
