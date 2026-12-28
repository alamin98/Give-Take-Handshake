import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from './env.ts';

export interface Identity { uid: string; email: string; name: string }
export type Verify = (token: string) => Promise<Identity>;

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
/** Checks a Firebase login token: signature, project, expiry, and that it is a confirmed Google account. */
export const verifyFirebase: Verify = async (token) => {
  if (!env.firebaseProject) throw new Error('FIREBASE_PROJECT_ID is not set');
  const { payload } = await jwtVerify(token, keys, { audience: env.firebaseProject, issuer: `https://securetoken.google.com/${env.firebaseProject}`, algorithms: ['RS256'] });
  const p = payload as { sub?: string; email?: string; email_verified?: boolean; name?: string; firebase?: { sign_in_provider?: string } };
  if (!p.sub || !p.email || !p.email_verified || p.firebase?.sign_in_provider !== 'google.com') throw new Error('not a confirmed Google account');
  return { uid: p.sub, email: p.email.toLowerCase(), name: (p.name ?? p.email.split('@')[0]).slice(0, 60) };
};
