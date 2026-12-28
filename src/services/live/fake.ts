import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from './types';

/** For tests against tests/live-server. A test sets "fake-user" first; the real server never accepts these tokens. */
export const fakeSession = (): Session => ({
  async signIn() { await AsyncStorage.setItem('fake-in', '1'); }, async signOut() { await AsyncStorage.removeItem('fake-in'); }, async forget() { await AsyncStorage.removeItem('fake-in'); },
  async token() { return (await AsyncStorage.getItem('fake-in')) ? `ok:${await AsyncStorage.getItem('fake-user')}` : null; },
});
