// E Cervantes St from N 17th Ave east over the Bayou Texar bridge, then Scenic Hwy (US 90) north along
// the bluffs, over I-10, to where it meets US 90 Alt: Adam's Street View drive (99 shots, notes.csv
// in scenic_hwy_streetview.zip). Each stop: route mile, then meters east / north of the start.
// The real drive is 17 km. The game keeps the featured places near real size and squeezes the long
// stretches of woods between them (SCALE: game meters per real meter, by route mile).
import { W } from '../../state.js';

const EN = [[0,0,0],[.19,292,62],[.3,479,104],[.4,637,94],[.53,827,56],[.6,948,54],[.77,1220,31],[.85,1358,18],[.92,1483,13],[.97,1542,25],[1.2,1755,331],[1.4,1851,513],[1.5,1888,679],[1.53,1896,767],[1.8,2040,1120],[2.07,2052,1561],[2.12,2050,1638],[2.31,2069,1940],[2.4,2081,2086],[2.57,2119,2356],[3.07,2369,3117],[3.14,2428,3219],[3.3,2544,3431],[3.37,2592,3517],[3.57,2805,3791],[3.6,2834,3829],[3.9,3073,4239],[4.07,3168,4499],[4.2,3231,4694],[4.48,3242,5137],[4.58,3198,5280],[4.69,3151,5458],[4.81,3104,5637],[4.9,3068,5778],[5.08,3066,6001],[5.15,3087,6105],[5.19,3113,6169],[5.32,3153,6271],[5.41,3247,6486],[5.57,3379,6713],[5.71,3542,6861],[5.76,3601,6921],[6,3803,7242],[6.3,3602,7651],[6.57,3367,8012],[6.61,3361,8062],[6.9,3334,8540],[6.99,3314,8682],[7.1,3248,8837],[7.16,3172,8924],[7.22,3146,8959],[7.26,3113,9009],[7.32,3063,9096],[7.44,2981,9261],[7.5,2949,9358],[7.8,2929,9844],[8.07,2752,10214],[8.19,2622,10289],[8.29,2484,10355],[8.41,2305,10434],[8.71,1857,10613],[9.01,1428,10834],[9.07,1339,10898],[9.3,1044,11111],[9.48,855,11326],[9.61,743,11493],[9.72,648,11646],[9.76,628,11681],[9.9,492,11899],[10.07,346,12132],[10.2,236,12308],[10.5,-16,12720],[10.61,-101,12871],[10.68,-159,12952]];

// [from mile, game m per real m]
const SCALE = [[0,.26],[.3,.5],[.55,.2],[.77,.45],[.97,.1],[1.45,.5],[1.6,.06],[2,.2],[2.16,.06],[3.05,.22],[3.4,.06],[3.85,.25],[4.25,.08],[4.55,.16],[5.05,.32],[5.35,.08],[5.7,.26],[6.1,.06],[6.9,.6],[6.95,.8],[7.34,.5],[7.5,.25],[7.97,.3],[8.2,.05],[9.55,.5],[9.8,.07],[10.45,.35]];
// [mile, road height above the bay (m)]
const ELEV = [[0,9],[.19,8],[.3,5.6],[.4,6.2],[.53,5.6],[.6,7],[.85,10],[.97,11],[1.2,14],[1.5,16],[2.07,20],[3.1,22],[3.9,22],[4.2,20],[4.48,9],[4.69,3.6],[4.9,3.4],[5.08,5],[5.19,6.5],[5.41,12],[5.71,18],[6,17],[6.6,14],[6.99,11],[7.14,10.8],[7.2,14.5],[7.24,17],[7.28,14.5],[7.34,10.8],[7.5,10.5],[7.62,9],[7.76,6.6],[7.9,6.8],[8.07,9],[9.3,8],[9.61,4.2],[9.76,3.8],[9.9,6],[10.2,9],[10.68,10]];
// [mile, flat ground right of the road before the bluff drops to the bay (m)] and the same on the left (inland)
const LANDR = [[0,110],[1.9,110],[2,16],[2.2,11],[2.5,16],[3.1,22],[3.2,40],[3.3,34],[3.45,12],[3.85,7.5],[4.1,7.5],[4.2,13],[4.3,16],[4.6,30],[4.8,15],[5.05,40],[5.2,80],[5.4,40],[5.6,14],[5.66,34],[5.72,34],[5.745,8],[5.8,8],[5.9,9],[6.1,12],[6.9,12],[7,70],[7.12,85],[7.5,85],[7.6,110],[7.78,110],[7.9,40],[8.07,22],[8.2,16],[8.45,16],[8.7,40],[9,14],[9.4,12],[9.6,54],[9.8,46],[9.95,70],[10.2,110],[10.7,110]];
const LANDL = [[0,110],[.85,110],[.92,70],[1.15,70],[1.3,110],[7.05,110],[7.14,330],[7.35,330],[7.42,110],[10.7,110]];
const lerpT = (T, m) => { if (m <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (m <= T[i][0]){ const a = T[i - 1], b = T[i], t = (m - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return T[T.length - 1][1]; };
const scaleAt = m => { let f = SCALE[0][1]; for (const [a, k] of SCALE) if (m >= a) f = k; return f; };
export const LEAD = 30, TAIL = 26;

// Control points: the stops plus a few in-between miles where the road profile needs them (the I-10 overpass).
const EXTRA = [.34, .46, 7.19, 7.24, 7.29];
const STOPS = (() => {
  const out = EN.map(r => r.slice());
  for (const m of EXTRA){ const i = out.findIndex(r => r[0] > m), a = out[i - 1], b = out[i], t = (m - a[0]) / (b[0] - a[0]); out.splice(i, 0, [m, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
  return out;
})();
// Game-space position of each control point: walk the real polyline, scaling each step by its stretch's factor.
const GP = (() => {
  const out = [[0, 0]];
  for (let i = 1; i < STOPS.length; i++){
    const [m0, e0, n0] = STOPS[i - 1], [m1, e1, n1] = STOPS[i], q = out[i - 1];
    let f = 0; for (let k = 0; k < 8; k++) f += scaleAt(m0 + (m1 - m0) * (k + .5) / 8) / 8;
    out.push([q[0] + (e1 - e0) * f, q[1] - (n1 - n0) * f]);
  }
  return out;
})();
export function trackPoints(){
  const p = GP, n = p.length - 1, nm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const d0 = nm(p[1][0] - p[0][0], p[1][1] - p[0][1]), d1 = nm(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
  const out = [[p[0][0] - d0[0] * LEAD, p[0][1] - d0[1] * LEAD, lerpT(ELEV, 0)]];
  p.forEach((q, i) => out.push([q[0], q[1], lerpT(ELEV, STOPS[i][0])]));
  out.push([p[n][0] + d1[0] * TAIL, p[n][1] + d1[1] * TAIL, lerpT(ELEV, 99)]);
  return out.map(([x, z, y]) => [+x.toFixed(2), +z.toFixed(2), +y.toFixed(2)]);
}

// Mile <-> distance along the built track. initRoute() runs once the track exists.
let MS = [];                                    // [mile, s] per control point
export function initRoute(){
  const T = W.T; MS = []; let k0 = 0;
  GP.forEach((g, i) => { let best = k0, bd = 1e9; for (let k = k0; k <= T.N; k++){ const q = T.P[k], d = (q.x - g[0]) ** 2 + (q.z - g[1]) ** 2; if (d < bd){ bd = d; best = k; } } k0 = best; MS.push([STOPS[i][0], best * T.len / T.N]); });
}
export function sAt(m){ if (m <= 0) return MS[0][1] + m * 400; for (let i = 1; i < MS.length; i++) if (m <= MS[i][0]){ const a = MS[i - 1], b = MS[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); } return MS[MS.length - 1][1] + (m - 10.68) * 500; }
export function miAt(s){ if (s <= MS[0][1]) return 0; for (let i = 1; i < MS.length; i++) if (s <= MS[i][1]){ const a = MS[i - 1], b = MS[i]; return a[0] + (b[0] - a[0]) * (s - a[1]) / Math.max(.01, b[1] - a[1]); } return 10.68; }
export const landR = s => lerpT(LANDR, miAt(s)), landL = s => lerpT(LANDL, miAt(s));
// The two bridges, as mile ranges: the Bayou Texar bridge (water under it) and the I-10 overpass (interstate under it).
export const BAYOU = [.335, .5], I10 = 7.24;
// Adam's second set of photos (i10_focus_streetview.zip): 40 stops about 48 m apart from just south of the park and
// ride lot, over I-10, to the white wall past the townhouses. Stop k's route mile, and its place on the track.
export const ptMi = k => 6.925 + (k - 1) * .02987, pt = k => sAt(ptMi(k));
