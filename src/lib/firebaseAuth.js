import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence,
} from 'firebase/auth';

const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || '').trim();
const projectId = (
  import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0191681049'
).trim();
const authDomain = (
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`
).trim();

export const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

export const isFirebaseAuthConfigured = Boolean(apiKey);

let authInstance = null;
let googleProvider = null;

if (isFirebaseAuthConfigured) {
  const firebaseApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey,
          authDomain,
          projectId,
        });
  authInstance = getAuth(firebaseApp);
  // Session persistence clears credentials automatically when the browser closes
  setPersistence(authInstance, browserSessionPersistence).catch(() => {});

  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export async function signInWithGoogle() {
  if (!authInstance || !googleProvider) {
    throw new Error('Firebase Authentication is not configured.');
  }
  const cred = await signInWithPopup(authInstance, googleProvider);
  return cred.user;
}

export async function signOutUser() {
  if (authInstance) {
    await signOut(authInstance);
  }
}

export function subscribeAuthState(callback) {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
}

export async function getFirebaseIdToken(forceRefresh = false) {
  if (!authInstance || !authInstance.currentUser) {
    return null;
  }
  try {
    return await authInstance.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}
