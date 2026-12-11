import { qrPath } from './qr.js';
/** Cached QR paths — share codes are re-rendered often. */
const cache = new Map();
export function qrPathApi(value) {
  const key = String(value || ' ');
  if (!cache.has(key)) cache.set(key, qrPath(key, 'M'));
  return cache.get(key);
}
