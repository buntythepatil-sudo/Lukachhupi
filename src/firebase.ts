import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  type Auth,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Verified Google OAuth allowlisted hosts where our Express /__/auth/* reverse proxy
// can serve Firebase Auth first-party (avoiding Chrome third-party cookie/storage blocks)
const SAME_ORIGIN_AUTH_HOSTS = new Set<string>([
  'ais-dev-znwaipozs5lobsiosz2vrf-635366119837.asia-southeast1.run.app',
  'ais-pre-znwaipozs5lobsiosz2vrf-635366119837.asia-southeast1.run.app',
  'ais-mob-znwaipozs5lobsiosz2vrf-635366119837.asia-southeast1.run.app',
]);

export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat|; wv\)/i.test(ua);
}

export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function canUseRedirectSignIn(): boolean {
  return !isRunningInIframe() && !isEmbeddedInAppBrowser();
}

function resolveEffectiveAuthDomain(): string {
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    !isRunningInIframe() &&
    SAME_ORIGIN_AUTH_HOSTS.has(window.location.hostname.toLowerCase())
  ) {
    return window.location.host;
  }
  return firebaseConfig.authDomain;
}

const app = initializeApp({
  ...firebaseConfig,
  authDomain: resolveEffectiveAuthDomain(),
});

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

function createResilientAuth(): Auth {
  try {
    return initializeAuth(app, {
      popupRedirectResolver: browserPopupRedirectResolver,
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createResilientAuth();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function formatFirebaseAuthError(
  err: unknown,
  elapsedMs = 99999,
): string | null {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/cancelled-popup-request') {
    return null;
  }

  if (code === 'auth/popup-closed-by-user') {
    // Firebase Auth waits 8,000ms after window.closed === true before rejecting with
    // popup-closed-by-user. An elapsed time under ~10.5s means the popup closed within
    // ~2.5s of opening (auto-closed by Chrome, cookie/popup blocker, or iframe restriction).
    if (elapsedMs < 10_500) {
      if (isEmbeddedInAppBrowser()) {
        return 'Google sign-in cannot run inside an in-app browser. Tap the menu and choose "Open in Chrome" or "Open in Safari".';
      }
      return canUseRedirectSignIn()
        ? 'The sign-in popup closed immediately in Chrome. Allow popups for this site or tap "Sign in without popup" below.'
        : 'The sign-in popup closed immediately. Allow popups & third-party cookies for this site, or open the game in a full Chrome tab.';
    }
    return null;
  }

  if (code === 'auth/popup-blocked') {
    return isRunningInIframe()
      ? 'Sign-in popup was blocked. Please allow popups for this site or open the game in a new Chrome tab.'
      : 'Sign-in popup was blocked by Chrome. Allow popups or tap "Sign in without popup" below.';
  }

  if (code === 'auth/unauthorized-domain') {
    const host =
      typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google sign-in is not enabled for "${host}". Use the Firestore Username & Password account above (works on any domain), or add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
  }

  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google Sign-In. Check your internet connection and try again.';
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return isEmbeddedInAppBrowser()
      ? 'Google sign-in is blocked inside this in-app browser. Tap the menu and choose "Open in Chrome" or "Open in Safari".'
      : 'Google sign-in is not supported in this browser mode. Try standard Chrome or Safari with cookies enabled.';
  }

  if (code === 'auth/web-storage-unsupported') {
    return isRunningInIframe()
      ? 'Chrome blocked third-party storage inside the embedded preview. Open the game in a full Chrome tab or allow third-party cookies to sign in.'
      : 'Chrome storage/cookies are blocked (Incognito or strict cookie settings). Enable cookies or tap "Sign in without popup" below.';
  }

  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with a different sign-in method for this email.';
  }

  if (code) {
    return `Google sign-in failed (${code.replace('auth/', '')}). Please try again.`;
  }

  return 'Google sign-in could not complete. Please allow popups or open in a full Chrome tab and try again.';
}

export interface GoogleSignInOutcome {
  ok: boolean;
  redirecting?: boolean;
  offerRedirectFallback?: boolean;
  errorMessage?: string | null;
}

async function ensurePersistentFirebaseAuth(): Promise<void> {
  try {
    await setPersistence(auth, indexedDBLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      // Keep existing resilient persistence fallback if storage is restricted
    }
  }
}

export async function signInWithGoogleRedirect(): Promise<GoogleSignInOutcome> {
  if (isEmbeddedInAppBrowser()) {
    return {
      ok: false,
      offerRedirectFallback: false,
      errorMessage:
        'Google blocks sign-in inside in-app browsers (like WhatsApp). Tap the top menu (⋮) and choose "Open in Chrome" or "Open in Safari" to sign in.',
    };
  }
  if (isRunningInIframe()) {
    return {
      ok: false,
      offerRedirectFallback: false,
      errorMessage:
        'Full-page redirect sign-in requires a standalone browser tab. Open the game in a new Chrome tab and try again.',
    };
  }
  try {
    await ensurePersistentFirebaseAuth();
    await signInWithRedirect(auth, googleProvider);
    return { ok: true, redirecting: true };
  } catch (err) {
    console.error('Google redirect sign-in failed:', err);
    return {
      ok: false,
      offerRedirectFallback: false,
      errorMessage: formatFirebaseAuthError(err),
    };
  }
}

export async function signInWithGoogleResilient(): Promise<GoogleSignInOutcome> {
  if (isEmbeddedInAppBrowser()) {
    return {
      ok: false,
      offerRedirectFallback: false,
      errorMessage:
        'Google blocks sign-in inside in-app browsers (like WhatsApp). Tap the top menu (⋮) and choose "Open in Chrome" or "Open in Safari" to sign in.',
    };
  }

  const startedAt = Date.now();
  try {
    await ensurePersistentFirebaseAuth();
    await signInWithPopup(auth, googleProvider);
    return { ok: true };
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    // In top-level Chrome (not inside an iframe), automatically fall back to full-page
    // redirect whenever Chrome blocks or rejects popup-based OAuth
    const shouldAutoRedirect =
      canUseRedirectSignIn() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/internal-error' ||
        code === 'auth/web-storage-unsupported');

    if (shouldAutoRedirect) {
      try {
        await signInWithRedirect(auth, googleProvider);
        return { ok: true, redirecting: true };
      } catch (redirectErr) {
        console.error('Google sign-in redirect fallback failed:', redirectErr);
        return {
          ok: false,
          offerRedirectFallback: false,
          errorMessage: formatFirebaseAuthError(redirectErr, Date.now() - startedAt),
        };
      }
    }

    console.error('Google sign-in failed:', code || err);
    const errorMessage = formatFirebaseAuthError(err, elapsedMs);
    return {
      ok: false,
      offerRedirectFallback:
        canUseRedirectSignIn() &&
        code !== 'auth/unauthorized-domain' &&
        Boolean(errorMessage),
      errorMessage,
    };
  }
}

export async function checkGoogleRedirectResult(): Promise<string | null> {
  try {
    await getRedirectResult(auth);
    return null;
  } catch (err) {
    console.error('Google redirect sign-in result error:', err);
    return formatFirebaseAuthError(err);
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
