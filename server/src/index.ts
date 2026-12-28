import './env.ts';
import { gemini } from './ai.ts';
import { createApp } from './app.ts';
import { verifyFirebase } from './auth.ts';
import { pgDb } from './db.ts';
import { checkStorage, s3Storage } from './storage.ts';

const storage = s3Storage();
export default createApp({ db: pgDb(process.env.DATABASE_URL ?? ''), storage, checkStorage: () => checkStorage(storage), ai: gemini, now: Date.now }, verifyFirebase);
