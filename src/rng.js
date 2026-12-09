// Level generation is seeded per level (see world/level.js) so streets look the
// same every run. Keep the ORDER of rng() calls stable when editing builders,
// or every later pile/hazard on that street moves.
let cur = Math.random;
export function seeded(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const setSeed = s => { cur = seeded(s); };
export const rng = () => cur();
// Swap the stream (returns the one that was running), or draw n numbers and throw them away: how a rebuilt stretch of a
// street keeps its own random numbers without moving the piles and hazards that are dealt after it.
export const useRng = f => { const o = cur; cur = f; return o; };
export const burn = n => { for (let i = 0; i < n; i++) cur(); };
export const rr = (a, b) => a + rng() * (b - a);
export const pickW = tab => { let tot = 0; for (const k in tab) tot += tab[k]; let x = rng() * tot; for (const k in tab){ x -= tab[k]; if (x < 0) return k; } return Object.keys(tab)[0]; };
export const pickA = a => a[rng() * a.length | 0];
