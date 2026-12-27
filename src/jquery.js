// Optional convenience entry. Wait for ready before calling jQuery widgets.
import { install } from './index.js';
export const ready = typeof window === 'undefined' ? null : install();
export default ready;
export * from './index.js';
