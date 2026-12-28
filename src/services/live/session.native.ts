import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { initializeApp } from 'firebase/app';
import * as fb from 'firebase/auth';
import { config } from '@/config';
import { ServiceError } from '../types';
import { fakeSession } from './fake';
import type { Session } from './types';

// Exported by Firebase for React Native, but missing from its web type definitions.
const { getReactNativePersistence } = fb as unknown as { getReactNativePersistence(s: typeof AsyncStorage): fb.Persistence };

function native(): Session {
  const auth = fb.initializeAuth(initializeApp(config.firebase), { persistence: getReactNativePersistence(AsyncStorage) });
  GoogleSignin.configure({ webClientId: config.googleWebClientId });
  return {
    async signIn() {
      try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const r = await GoogleSignin.signIn();
        if (r.type !== 'success' || !r.data.idToken) throw new ServiceError('cancelled');
        await fb.signInWithCredential(auth, fb.GoogleAuthProvider.credential(r.data.idToken));
      } catch (e) { if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) throw new ServiceError('cancelled'); throw e; }
    },
    async signOut() { await GoogleSignin.signOut().catch(() => {}); await fb.signOut(auth); },
    async token() { await auth.authStateReady(); return auth.currentUser ? auth.currentUser.getIdToken() : null; },
    async forget() { if (auth.currentUser) await fb.deleteUser(auth.currentUser).catch(() => fb.signOut(auth)); await GoogleSignin.signOut().catch(() => {}); },
  };
}
export const makeSession = (): Session => (config.fakeLogin ? fakeSession() : native());
