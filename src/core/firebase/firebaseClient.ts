import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  type Auth,
  type User,
} from 'firebase/auth';
import { getDatabase, onValue, ref, type Database } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL?.trim() ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.databaseURL &&
    firebaseConfig.projectId &&
    firebaseConfig.storageBucket &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId
);

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firebaseDb: Database | null = null;

if (isFirebaseConfigured) {
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
  firebaseDb = getDatabase(firebaseApp);
}

export { firebaseApp, firebaseAuth, firebaseDb };

export function isPermissionDeniedError(err: unknown): boolean {
  const msg =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  return (
    /permission_denied/i.test(msg) ||
    /permission-denied/i.test(code) ||
    /permission denied/i.test(msg)
  );
}

export function formatFirebaseError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';

  if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
    return 'Anonymous Auth is disabled in Firebase Console. Enable it under Authentication → Sign-in method → Anonymous.';
  }
  if (code === 'auth/invalid-api-key' || msg.includes('invalid-api-key')) {
    return 'Invalid Firebase API key. Verify VITE_FIREBASE_API_KEY in .env.local or Vercel Environment Variables.';
  }
  if (isPermissionDeniedError(err)) {
    return 'Firebase RTDB PERMISSION_DENIED. Update Realtime Database Security Rules to allow authenticated (auth != null) access to servers/ and users/.';
  }
  return msg || 'Unexpected Firebase error.';
}

let pendingAuthPromise: Promise<User | null> | null = null;

/**
 * Ensures the player is signed in silently via Firebase Anonymous Auth,
 * returning their persistent User (with uid), or null if Firebase is not configured.
 */
export async function ensureAnonymousAuth(): Promise<User | null> {
  if (!isFirebaseConfigured || !firebaseAuth) {
    return null;
  }

  if (firebaseAuth.currentUser) {
    return firebaseAuth.currentUser;
  }

  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = (async () => {
    try {
      const auth = firebaseAuth!;
      const restored = await new Promise<User | null>((resolve) => {
        const unsub = onAuthStateChanged(
          auth,
          (user) => {
            unsub();
            resolve(user);
          },
          () => {
            unsub();
            resolve(null);
          }
        );
      });

      if (restored) {
        return restored;
      }

      const credential = await signInAnonymously(auth);
      return credential.user;
    } catch (err) {
      console.error('[Firebase Auth]', formatFirebaseError(err), err);
      throw err;
    } finally {
      pendingAuthPromise = null;
    }
  })();

  return pendingAuthPromise;
}

/**
 * Subscribes to Firebase RTDB `.info/connected` to report live connection state.
 */
export function subscribeRtdbConnection(
  onConnected: (connected: boolean) => void
): () => void {
  if (!isFirebaseConfigured || !firebaseDb) {
    onConnected(false);
    return () => {};
  }
  const connectedRef = ref(firebaseDb, '.info/connected');
  return onValue(connectedRef, (snap) => {
    onConnected(Boolean(snap.val()));
  });
}
