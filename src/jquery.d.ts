import type { Runtime } from './index.js';
/** Convenience entry; null on SSR where no DOM exists. */
export const ready: Promise<Runtime> | null;
export default ready;
export * from './index.js';
