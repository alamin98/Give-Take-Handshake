/** Google login through Firebase. Metro picks session.native.ts on Android and iOS; this file is the web version. */
import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, browserPopupRedirectResolver, deleteUser, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth, signInWithPopup, signOut as out } from 'firebase/auth';
import { config } from '@/config';
import { fakeSession } from './fake';
import type { Session } from './types';

function web(): Session {
  const auth = initializeAuth(initializeApp(config.firebase), { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  return {
    async signIn() { const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); await signInWithPopup(auth, g); },
    signOut: () => out(auth),
    async token() { await auth.authStateReady(); return auth.currentUser ? auth.currentUser.getIdToken() : null; },
    async forget() { if (auth.currentUser) await deleteUser(auth.currentUser).catch(() => out(auth)); },
  };
}
export const makeSession = (): Session => (config.fakeLogin ? fakeSession() : web());
