import { isLive } from '@/config';
import { liveServices } from './live';
import { mockServices } from './mock';
import type { Services } from './types';

/** The real backend when it is configured (src/config.ts), otherwise the demo with made-up data. */
export const services: Services = isLive ? liveServices : mockServices;
export * from './types';
