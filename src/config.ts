/**
 * Public settings of the live app. None of these are secrets: they ship inside every copy of the app.
 * EXPO_PUBLIC_DEMO=1 builds the demo instead, with made-up data and no server.
 */
const demo = process.env.EXPO_PUBLIC_DEMO === '1';
export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://br-lucky-meadow-bs0qcd4b-api.compute.c-7.ap-southeast-1.aws.neon.tech',
  firebase: { apiKey: 'AIzaSyDsvR1I_OTUc1tiL0kQ8GPUH7aYywuwxqo', authDomain: 'handshake-givetake.firebaseapp.com', projectId: 'handshake-givetake', appId: '1:174395959671:web:885697744b332de6cd5972' },
  /** The "Web client" ID that Firebase made when Google login was turned on. Android needs it. */
  googleWebClientId: '174395959671-l6h0gfbckhh0th1p3ca469lsd3j03ufo.apps.googleusercontent.com',
  /** Tests only. The real server refuses these logins. */
  fakeLogin: process.env.EXPO_PUBLIC_FAKE_LOGIN === '1',
};
export const isLive = !demo;
