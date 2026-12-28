import './env.ts';
import { gemini } from './ai.ts';
import { createApp } from './app.ts';
import { verifyFirebase } from './auth.ts';
import { pgDb } from './db.ts';
import { s3Storage } from './storage.ts';

export default createApp({ db: pgDb(process.env.DATABASE_URL ?? ''), storage: s3Storage(), ai: gemini, now: Date.now }, verifyFirebase);
