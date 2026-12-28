export type Code = 'login' | 'not_found' | 'not_allowed' | 'bad_input' | 'ai_busy' | 'suspended' | 'too_many';
export const HTTP: Record<Code, 400 | 401 | 403 | 404 | 409 | 429 | 503> = { login: 401, not_found: 404, not_allowed: 409, bad_input: 400, ai_busy: 503, suspended: 403, too_many: 429 };
export class Fail extends Error { constructor(public code: Code, message?: string) { super(message ?? code); } }
