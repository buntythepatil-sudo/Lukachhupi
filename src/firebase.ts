import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /WhatsApp|FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat|; wv\)/i.test(ua);
}

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatFirebaseAuthError(
  err: unknown,
  elapsedMs = 9999,
): string | null {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/cancelled-popup-request') {
    return null;
  }

  if (code === 'auth/popup-closed-by-user') {
    // If closed almost instantly (< 1.2s), a browser/iframe/popup blocker likely killed it
    if (elapsedMs < 1200) {
      return isEmbeddedInAppBrowser()
        ? 'Google sign-in cannot run inside an in-app browser. Tap the menu and choose "Open in Chrome" or "Open in Safari".'
        : 'Sign-in window closed immediately. Please allow popups for this site or open in a full browser tab.';
    }
    return null;
  }

  if (code === 'auth/popup-blocked') {
    return isRunningInIframe()
      ? 'Sign-in popup was blocked. Please allow popups for this site or open the game in a new browser tab.'
      : 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }

  if (code === 'auth/unauthorized-domain') {
    const host =
      typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google sign-in is not enabled for "${host}". Open the app from its authorized URL or add this domain in Firebase Auth settings.`;
  }

  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google Sign-In. Check your internet connection and try again.';
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return isEmbeddedInAppBrowser()
      ? 'Google sign-in is blocked inside this in-app browser. Tap the menu and choose "Open in Chrome" or "Open in Safari".'
      : 'Google sign-in is not supported in this browser mode. Try Chrome or Safari with cookies enabled.';
  }

  if (code === 'auth/web-storage-unsupported') {
    return 'Browser storage is blocked (private/incognito or strict cookie settings). Enable cookies/storage or open in a standard browser tab.';
  }

  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with a different sign-in method for this email.';
  }

  if (code) {
    return `Google sign-in failed (${code.replace('auth/', '')}). Please try again.`;
  }

  return 'Google sign-in could not complete. Please allow popups or open in Chrome/Safari and try again.';
}

export async function signInWithGoogleResilient(): Promise<{
  ok: boolean;
  redirecting?: boolean;
  errorMessage?: string | null;
}> {
  if (isEmbeddedInAppBrowser()) {
    return {
      ok: false,
      errorMessage:
        'Google blocks sign-in inside in-app browsers (like WhatsApp). Tap the top menu (⋮) and choose "Open in Chrome" or "Open in Safari" to sign in.',
    };
  }

  const startedAt = Date.now();
  try {
    await signInWithPopup(auth, googleProvider);
    return { ok: true };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    // Retry once with in-memory persistence if browser/iframe blocks IndexedDB/localStorage
    if (code === 'auth/web-storage-unsupported') {
      try {
        await setPersistence(auth, inMemoryPersistence);
        await signInWithPopup(auth, googleProvider);
        return { ok: true };
      } catch (retryErr) {
        console.error('Google sign-in retry failed:', retryErr);
        return {
          ok: false,
          errorMessage: formatFirebaseAuthError(retryErr, Date.now() - startedAt),
        };
      }
    }

    // Top-level mobile/desktop browser with blocked popup: fall back cleanly to redirect flow
    if (
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment') &&
      !isRunningInIframe()
    ) {
      try {
        await signInWithRedirect(auth, googleProvider);
        return { ok: true, redirecting: true };
      } catch (redirectErr) {
        console.error('Google sign-in redirect fallback failed:', redirectErr);
        return {
          ok: false,
          errorMessage: formatFirebaseAuthError(
            redirectErr,
            Date.now() - startedAt,
          ),
        };
      }
    }

    console.error('Google sign-in failed:', err);
    return {
      ok: false,
      errorMessage: formatFirebaseAuthError(err, Date.now() - startedAt),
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
