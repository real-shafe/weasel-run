// Small math helpers with no dependencies.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

// cheap stable hash of a number to [0, 1)
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// seeded PRNG
export function mulberry(a){
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const rng = (r, a, b) => a + r() * (b - a);
export const rngInt = (r, a, b) => Math.floor(rng(r, a, b + 1));
export function pickWeighted(r, w){
  let s = 0; for (const x of w) s += x;
  let v = r() * s;
  for (let i = 0; i < w.length; i++){ v -= w[i]; if (v <= 0) return i; }
  return w.length - 1;
}

// Math.random helpers for purely cosmetic things
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];

// colours
const hexCache = new Map();
export function rgb(h){
  let v = hexCache.get(h);
  if (!v){ v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; hexCache.set(h, v); }
  return v;
}
export function mix(a, b, t){
  const A = rgb(a), B = rgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
export function rgba(h, a){ const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
