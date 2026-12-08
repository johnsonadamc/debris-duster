// W Jackson St, Pensacola, riding WEST from N A St to just past New Warrington Rd: Adam's Street View drive
// (jackson_st_streetview_part1/2 zips, stops.csv). Stops 1 to 112 of his 147 are used; the quieter western
// tail to Fairfield Dr is left out. Each stop: meters east / north of stop 1.
// The real stretch is 5 km; the game is about 1.6 km (half of Scenic Hwy, Adam's ask). Places are positioned by
// STOP NUMBER (sAt(k), k may be fractional), and each stretch has its own squeeze (SCALE, game m per real m):
// the Flock camera blocks (E to I St) and the run from Wiggins Ave over the tracks to New Warrington Rd
// (Adam: "render this in particular detail") are kept closest to real size.
import { W } from '../../state.js';

const EN = [[0,0],[-52,-2],[-113,5],[-158,7],[-224,8],[-263,10],[-332,13],[-371,15],[-432,22],[-484,24],[-541,25],[-590,26],[-651,33],[-702,35],[-761,35],[-801,37],[-869,43],[-910,46],[-972,46],[-1020,49],[-1077,55],[-1128,57],[-1185,57],[-1230,59],[-1299,63],[-1355,69],[-1402,68],[-1452,70],[-1516,71],[-1561,76],[-1611,78],[-1661,81],[-1721,84],[-1771,86],[-1831,89],[-1882,92],[-1942,95],[-1982,97],[-2043,100],[-2094,103],[-2154,106],[-2204,109],[-2264,111],[-2305,114],[-2364,116],[-2398,118],[-2427,120],[-2476,122],[-2506,123],[-2536,125],[-2581,130],[-2611,132],[-2651,134],[-2691,136],[-2721,137],[-2751,139],[-2802,142],[-2832,143],[-2861,145],[-2908,144],[-2938,146],[-2968,147],[-3010,153],[-3049,155],[-3079,153],[-3128,159],[-3159,160],[-3199,162],[-3241,166],[-3273,165],[-3303,166],[-3334,167],[-3364,167],[-3414,166],[-3454,165],[-3506,158],[-3536,156],[-3586,155],[-3616,152],[-3665,146],[-3705,141],[-3743,133],[-3791,129],[-3822,125],[-3878,116],[-3910,112],[-3940,108],[-3980,102],[-4020,97],[-4064,90],[-4094,86],[-4124,82],[-4170,75],[-4201,71],[-4232,67],[-4262,63],[-4301,57],[-4341,52],[-4379,46],[-4416,43],[-4454,36],[-4496,32],[-4537,24],[-4567,19],[-4607,13],[-4637,9],[-4676,3],[-4716,-2],[-4745,-6],[-4791,-19],[-4896,-33],[-5000,-48]];

// [from stop, game m per real m]
const SCALE = [[1, .32], [9, .5], [17, .3], [29, .2], [45, .14], [92, .8]];
const scaleAt = k => { let f = SCALE[0][1]; for (const [a, v] of SCALE) if (k >= a) f = v; return f; };
export const LEAD = 30, TAIL = 34, LAST = 111.6;     // the ride ends in the oak tunnel past New Warrington

// Game-space position of each stop (index k - 1): walk the real polyline, scaling each step by its stretch's factor.
const GP = (() => { const out = [[0, 0]]; for (let i = 1; i < EN.length; i++){ const [e0, n0] = EN[i - 1], [e1, n1] = EN[i], f = scaleAt(i + .5), q = out[i - 1]; out.push([q[0] + (e1 - e0) * f, q[1] - (n1 - n0) * f]); } return out; })();
const gp = k => { const i = Math.min(EN.length - 2, Math.max(0, Math.floor(k - 1))), t = k - 1 - i, a = GP[i], b = GP[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
// Control points: fewer where the street is squeezed hard, so GPS jitter does not turn into wiggles.
const CTRL = (() => { const out = []; for (let k = 1; k < 45; k += 4) out.push(k); for (let k = 45; k < 92; k += 8) out.push(k); for (let k = 93; k < LAST; k += 3) out.push(k); out.push(LAST); return out; })();
export function trackPoints(){
  const p = CTRL.map(gp), n = p.length - 1, nm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const d0 = nm(p[1][0] - p[0][0], p[1][1] - p[0][1]), d1 = nm(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
  return [[p[0][0] - d0[0] * LEAD, p[0][1] - d0[1] * LEAD], ...p, [p[n][0] + d1[0] * TAIL, p[n][1] + d1[1] * TAIL]].map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]);
}

// Stop number <-> distance along the built track. initRoute() runs once the track exists.
let KS = [];                                     // [stop, s] for every whole stop
export function initRoute(){
  const T = W.T; KS = []; let k0 = 0;
  for (let k = 1; k <= EN.length; k++){ const g = GP[k - 1]; let best = k0, bd = 1e9; for (let i = k0; i <= T.N; i++){ const q = T.P[i], d = (q.x - g[0]) ** 2 + (q.z - g[1]) ** 2; if (d < bd){ bd = d; best = i; } } k0 = best; KS.push([k, best * T.len / T.N]); }
}
export function sAt(k){ if (k <= 1) return KS[0][1] + (k - 1) * 16; for (let i = 1; i < KS.length; i++) if (k <= KS[i][0]){ const a = KS[i - 1], b = KS[i]; return a[1] + (b[1] - a[1]) * (k - a[0]); } return KS[KS.length - 1][1]; }
export function stopAt(s){ if (s <= KS[0][1]) return 1; for (let i = 1; i < KS.length; i++) if (s <= KS[i][1]){ const a = KS[i - 1], b = KS[i]; return a[0] + (s - a[1]) / Math.max(.01, b[1] - a[1]); } return KS[KS.length - 1][0]; }

// Cross streets: [stop, name, half-width, signal?, side (0 both, -1 south only, 1 north only), s offset]
// A to N St is the real grid, every block. West of Pace the street is squeezed, so only the streets a rider would
// remember are kept. "Just W of" stops sit a little past their cross street (the offset).
export const CROSS = [
  [1, 'N A ST', 3.6, 0, 0, 0], [3, 'N B ST', 3.4, 0, 0, -5], [5, 'N C ST', 3.4, 0, 0, -5], [7, 'N D ST', 3.4, 0, 0, -5], [9, 'N E ST', 3.6, 0, 0, 0], [11, 'N F ST', 3.6, 0, 0, 0],
  [13, 'N G ST', 3.6, 0, 0, 0], [15, 'N H ST', 3.6, 0, 0, 0], [17, 'N I ST', 3.6, 0, 0, 0], [19, 'N J ST', 3.6, 0, 0, 0], [21, 'N K ST', 3.4, 0, 0, 0], [23, 'N L ST', 3.4, 0, 0, 0],
  [25, 'N M ST', 3.4, 0, 0, 0], [27, 'NORTH ST', 3.4, 0, 0, 0], [29, 'N PACE BLVD', 9, 1, 0, -13], [33, 'N Q ST', 3.4, 0, 0, 0], [39, 'N T ST', 3.4, 0, 0, 0], [45, 'N W ST', 7.5, 1, 0, 0],
  [54, 'N Z ST', 3.2, 0, 0, 0], [63, 'GRANDVIEW ST', 3.2, 0, 0, 0], [69, 'N GREEN ST', 3.2, 0, 0, 0], [90, 'TREVILLIAN ST', 3.2, 0, -1, 0], [93, 'WIGGINS AVE', 3.4, 0, -1, 0], [98, 'CITRUS ST', 3.2, 0, -1, 0],
  [102, 'N OLD CORRY FIELD RD', 5.5, 1, 0, 0], [110, 'N NEW WARRINGTON RD', 10, 1, 0, 0],
];
export const crossings = () => CROSS.map(([k, name, hw, signal, side, d]) => ({k, name, hw, signal:!!signal, big:hw > 5, side, jog:0, s:sAt(k) + d}));
export const RAIL = 99;                          // the railroad crossing (single track, NW to SE)
