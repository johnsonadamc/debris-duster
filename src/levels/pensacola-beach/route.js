// Fort Pickens Rd from the Casino Beach lot (the beach ball water tower) west along Santa Rosa Island,
// through the Gulf Islands National Seashore gate, to Fort Pickens: Adam's Street View drive
// (117 shots, notes.csv in pensacola_beach_streetview.zip). Each stop: route mile, then meters east /
// north of the start (from the photo's lat / long). The real drive is 14.8 km; the game keeps the
// featured places near real size and squeezes the long stretches of dunes between them (SCALE).
import { W } from '../../state.js';

const EN = [[0,0,0],[.3,-414,-127],[.43,-567,-253],[.53,-726,-299],[.9,-1313,-401],[1,-1466,-421],[1.15,-1704,-476],[1.2,-1779,-497],[1.25,-1873,-522],[1.35,-2031,-541],[1.4,-2164,-559],[1.49,-2254,-568],[1.58,-2386,-581],[1.76,-2682,-611],[1.8,-2742,-616],[1.89,-2883,-631],[1.99,-3041,-656],[2.1,-3217,-686],[2.4,-3694,-773],[2.7,-4172,-779],[2.8,-4357,-764],[2.85,-4423,-757],[3,-4655,-737],[3.1,-4976,-745],[3.2,-5067,-749],[3.24,-5102,-757],[3.5,-5456,-824],[4,-6225,-1038],[4.5,-7014,-1200],[5,-7810,-1186],[5.5,-8529,-1368],[6,-9300,-1428],[6.3,-9746,-1523],[6.5,-10057,-1615],[6.7,-10371,-1646],[7,-10861,-1641],[7.3,-11286,-1625],[7.5,-11683,-1632],[8,-12433,-1479],[8.16,-12625,-1385],[8.3,-12851,-1251],[8.5,-13147,-1142],[8.55,-13215,-1095],[8.66,-13367,-1014],
  // the last stretch, stop by stop from the detail drive (fort_pickens_detail_stretch.zip): pine flatwoods, the marsh,
  // the gate in the fort's outer wall, along the south wall and the seawall, the batteries, then north to the bay pier
  [8.944,-13803,-875],[8.976,-13851,-855],[9.014,-13907,-831],[9.046,-13954,-811],[9.078,-14001,-790],[9.117,-14058,-766],[9.149,-14106,-749],[9.18,-14157,-739],[9.219,-14218,-736],[9.251,-14268,-747],[9.282,-14318,-757],[9.314,-14369,-754],[9.345,-14418,-744],[9.377,-14464,-723],[9.402,-14495,-696],[9.434,-14526,-656],[9.446,-14536,-638],[9.459,-14545,-620],[9.523,-14523,-519],[9.587,-14501,-418],[9.641,-14482,-334],[9.657,-14476,-308]];
export const END = 9.657;
// Route mile of each stop of the detail drive (stop k = photos 3k+1..3k+3 in that zip); 34-36 are the north road and the pier lot.
export const STOPS = [8.944,8.964,8.976,8.995,9.014,9.034,9.046,9.065,9.078,9.097,9.117,9.13,9.149,9.168,9.18,9.2,9.219,9.238,9.251,9.27,9.282,9.301,9.314,9.333,9.345,9.358,9.377,9.39,9.402,9.421,9.434,9.446,9.459,9.465,9.523,9.587,9.657];
export const stopS = k => { const i = Math.max(0, Math.min(STOPS.length - 2, Math.floor(k))); return sAt(STOPS[i] + (STOPS[i + 1] - STOPS[i]) * (k - i)); };
// [from mile, game m per real m]
const SCALE = [[0,.55],[.15,.2],[.38,.6],[.5,.16],[1.13,.6],[1.45,.17],[1.8,.5],[1.95,.14],[2.35,.5],[2.45,.1],[2.7,.6],[2.8,.1],[3.15,.7],[3.28,.05],[6.2,.25],[6.8,.07],[6.95,.4],[7.05,.08],[7.3,.42],[7.5,.07],[8.1,.4],[8.35,.12],[8.45,.45],[8.7,.1],[8.93,.5],[9.14,.75],[9.29,.5],[9.395,.75],[9.47,.4],[9.6,.8]];
// Tables by route mile. Gulf = left of travel (south), Santa Rosa Sound / Pensacola Bay = right (north).
export const TAB = {
  elev:  [[0,2.6],[2.4,2.4],[6.2,2.2],[6.5,1.8],[6.9,2.4],[8,3],[8.94,2.5],[9.1,2.5],[9.18,3.1],[9.4,2.9],[9.52,2.4],[9.657,1.9]],                       // road height above the water
  landL: [[0,120],[.3,110],[.6,100],[2.3,90],[2.5,60],[2.8,55],[3.3,50],[4,45],[5,40],[6,34],[6.3,13],[6.5,8],[6.75,11],[6.9,45],[7.4,60],[7.6,110],[9.1,130],[9.3,170],[9.657,200]],   // dry land beside the road before the beach
  landR: [[0,120],[2.3,110],[2.45,42],[2.75,34],[3.2,38],[4,30],[5,22],[5.5,45],[6,30],[6.6,40],[7,60],[7.4,95],[8,150],[8.84,150],[8.93,92],[9.657,92]],
  duneL: [[0,0],[.15,0],[.25,1.5],[.36,.3],[.55,1.1],[.62,.2],[.95,.3],[1,1.6],[1.1,.4],[1.9,.4],[2.1,2],[2.33,2],[2.38,.3],[2.5,2.2],[3.2,2.2],[4,1.2],[5,.7],[5.5,2.8],[6,2.4],[6.3,.5],[6.5,.2],[6.8,.8],[7,3.6],[7.4,2.4],[7.6,1.2],[8,.8],[8.5,1],[8.94,.5],[9.03,.1],[9.657,.1]],
  duneR: [[0,0],[2.4,0],[2.5,.8],[3,1],[3.15,.2],[3.3,.3],[4,.5],[5,1],[5.5,2.5],[6,1],[7,1.6],[7.3,1.5],[8,2],[8.1,.3],[8.4,.3],[8.94,.2],[9.657,.1]],
  vegL:  [[0,.16],[2.5,.14],[3.2,.2],[3.5,.9],[4.5,.7],[5,.1],[5.5,.95],[6,.25],[6.3,.05],[6.7,.05],[7,.6],[8,.9],[9.02,.9],[9.1,1],[9.2,.85],[9.26,.5],[9.4,.5],[9.46,.75],[9.657,.7]],   // 0 = bare white sand, 1 = green
  vegR:  [[0,.2],[3,.22],[3.5,.9],[5,.35],[5.5,.95],[6,.3],[6.5,.25],[7,.6],[8,.9],[9,.75],[9.15,.95],[9.657,.8]],
  farL:  [[0,-1],[9.22,-1],[9.25,.12],[9.39,.12],[9.42,-1]],                                   // Gulf side beyond the first dunes, where it differs (-1 = same as vegL): white sand flats past the seawall
  inR:   [[0,0],[8.84,0],[8.93,1],[9.657,1]],                                                     // 1 = the right side is the inside of the bend around the fort: land, no shore
};
const lerpT = (T, m) => { if (m <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (m <= T[i][0]){ const a = T[i - 1], b = T[i], t = (m - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return T[T.length - 1][1]; };
export const tab = (name, m) => lerpT(TAB[name], m);
const scaleAt = m => { let f = SCALE[0][1]; for (const [a, k] of SCALE) if (m >= a) f = k; return f; };
export const LEAD = 34, TAIL = 30;

const GP = (() => {
  const out = [[0, 0]];
  for (let i = 1; i < EN.length; i++){
    const [m0, e0, n0] = EN[i - 1], [m1, e1, n1] = EN[i], q = out[i - 1];
    let f = 0; for (let k = 0; k < 8; k++) f += scaleAt(m0 + (m1 - m0) * (k + .5) / 8) / 8;
    out.push([q[0] + (e1 - e0) * f, q[1] - (n1 - n0) * f]);
  }
  return out;
})();
export function trackPoints(){
  const p = GP, n = p.length - 1, nm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const d0 = nm(p[1][0] - p[0][0], p[1][1] - p[0][1]), d1 = nm(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
  const out = [[p[0][0] - d0[0] * LEAD, p[0][1] - d0[1] * LEAD, tab('elev', 0)]];
  p.forEach((q, i) => out.push([q[0], q[1], tab('elev', EN[i][0])]));
  out.push([p[n][0] + d1[0] * TAIL, p[n][1] + d1[1] * TAIL, tab('elev', 99)]);
  return out.map(([x, z, y]) => [+x.toFixed(2), +z.toFixed(2), +y.toFixed(2)]);
}

// Mile <-> distance along the built track. initRoute() runs once the track exists.
let MS = [];
export function initRoute(){
  const T = W.T; MS = []; let k0 = 0;
  GP.forEach((g, i) => { let best = k0, bd = 1e9; for (let k = k0; k <= T.N; k++){ const q = T.P[k], d = (q.x - g[0]) ** 2 + (q.z - g[1]) ** 2; if (d < bd){ bd = d; best = k; } } k0 = best; MS.push([EN[i][0], best * T.len / T.N]); });
}
export function sAt(m){ if (m <= 0) return MS[0][1] + m * 400; for (let i = 1; i < MS.length; i++) if (m <= MS[i][0]){ const a = MS[i - 1], b = MS[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); } return MS[MS.length - 1][1] + (m - END) * 500; }
export function miAt(s){ if (s <= MS[0][1]) return 0; for (let i = 1; i < MS.length; i++) if (s <= MS[i][1]){ const a = MS[i - 1], b = MS[i]; return a[0] + (b[0] - a[0]) * (s - a[1]) / Math.max(.01, b[1] - a[1]); } return END; }
