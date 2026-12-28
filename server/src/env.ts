// Dates in messages and the monthly limit follow Bangladesh time, wherever the server runs.
process.env.TZ = 'Asia/Dhaka';
export const env = {
  firebaseProject: process.env.FIREBASE_PROJECT_ID ?? '',
  origins: (process.env.ALLOWED_ORIGINS ?? 'https://alamin98.github.io').split(','),
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite',
};
