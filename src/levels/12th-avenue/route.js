// N 12th Avenue, Pensacola, from E Cervantes St (US 90) north to E Fairfield Dr, from Adam's
// Street View walk (63 stops, May 2025 imagery, stops.csv in the screenshot zip).
// Each stop: east/north meters from stop 1, then what the walk saw there.
//   x: cross street just south of this stop ('' = mid-block)
//   L / R: west / east side land use (see buildings.js ZONES); lm: one-off landmarks
//   oak: 0 open sky, 1 scattered oaks, 2 big oaks, 3 continuous canopy over the road
//   pw: which side carries the power line ('L', 'R', 'B')
// The real street is 3.76 km; the game compresses distance along the street but keeps buildings,
// setbacks and road widths at real size, so each block keeps its frontage but fewer lots.
// Cervantes to Moreno (the first 870 m, rebuilt block by block) is compressed least (NEAR);
// the rest by FAR.
export const NEAR = .66, FAR = .34, NEAR_N = 870;
export const scaleAt = n => n < NEAR_N ? NEAR : FAR;

const EN = [[0,0],[-4.5,39],[-11.5,97.7],[-19.7,138.4],[-36.8,206.7],[-44.5,245],[-54.6,314.2],[-60.4,344.5],[-77.3,412.7],[-84.9,451.5],[-93.9,515.9],[-102.1,556.6],[-120.2,631.2],[-125.9,660.4],[-135.6,726.2],[-143.5,766.5],[-159.9,833.1],[-163.6,870.9],[-176.4,935.2],[-184.2,975.1],[-199.4,1050.9],[-205.1,1080.9],[-217.9,1148.1],[-226.3,1189.5],[-241.7,1249.5],[-249.1,1287.5],[-259.2,1359.2],[-267,1399.5],[-284.9,1465.9],[-292.5,1504],[-301.2,1569],[-308.6,1609.6],[-325.1,1669.4],[-332.1,1707.7],[-341.8,1772.3],[-349.2,1813.1],[-366.4,1880.9],[-373.8,1919.6],[-382.7,1984.4],[-390.7,2025.3],[-408.3,2093.5],[-416.2,2133.2],[-424.9,2196.7],[-432.6,2237],[-450.3,2306.7],[-456,2335.9],[-466,2406.8],[-473.1,2443.1],[-486.5,2510],[-493.9,2549.6],[-507.3,2618.9],[-514.7,2658.7],[-528.5,2727.8],[-555.2,2865.9],[-589.3,3038.6],[-607.4,3128.7],[-630.6,3246.7],[-650.2,3346.7],[-675.5,3475],[-688.8,3544.1],[-706.7,3652.2],[-714,3672.7],[-723.9,3688.9]];

// x, L, R, oak, pw, lm
const S = [
  ['E CERVANTES ST','pubcorner','cornerOff',1,'B','cervantes'],
  ['','grocery','craft2',2,'R',''],
  ['E STRONG ST','stripRed','civic',2,'R',''],
  ['','lotOffices','brickoff2',2,'B',''],
  ['E DE SOTO ST','desotoW','castle',1,'L',''],
  ['','desotoW','castle',1,'B',''],
  ['E GONZALEZ ST','parkG','strip',1,'B',''],
  ['','parkG','bung',1,'B',''],
  ['E BRAINERD ST','brickbung','cottBlue',2,'B','bigoakR'],
  ['','aptsBig','bung',1,'B',''],
  ['E LLOYD ST','bungcolor','school',2,'L','bigoakL'],
  ['','bungcolor','school',1,'L',''],
  ['E LEE ST','palmyard','cedarlot',3,'L',''],
  ['','cottHedge','overgrown',3,'L',''],
  ['E BLOUNT ST','picket','gallery',3,'L','bigoakR'],
  ['','gazebo','gallery',3,'L',''],
  ['E MORENO ST','cathschool','cathedral',2,'L','bigoakR'],
  ['','cathschool','cathedral',1,'L',''],
  ['E MALLORY ST','wrap','park',1,'L',''],
  ['','gal','bung',2,'R',''],
  ['E AVERY ST','bung','bung',2,'L',''],
  ['','ranch','vict',1,'B',''],
  ['E LAKEVIEW AVE','estate','cott',2,'L','marker'],
  ['','estate','bb',2,'L',''],
  ['E HERNANDEZ ST','cott','bb',3,'B','bigoakL'],
  ['','cott','pizza',2,'R',''],
  ['E JORDAN ST','cott','shop',1,'R',''],
  ['','ranch','ranch',0,'B',''],
  ['E MAXWELL ST','stmark','bb',1,'B',''],
  ['','stmark','cott',2,'R',''],
  ['E BOBE ST','bb','ballfield',1,'R',''],
  ['','bb','ballfield',0,'B',''],
  ['E YONGE ST','bbmod','thicket',1,'B',''],
  ['','office','gal',1,'B',''],
  ['E SCOTT ST','mural','office',1,'B','xwalk'],
  ['','mural','strip',1,'B',''],            // the brewery takes the whole half block (the street is squeezed here)
  ['E HATTON ST','equip','office',2,'B',''],
  ['','artcot','shop',2,'B',''],
  ['E CROSS ST','apts','stripgreen',1,'B','signal'],
  ['','brickoff','stripgreen',3,'R','bigoakL'],
  ['E FISHER ST','vacant','vacant',0,'B','gates'],
  ['','shop','gas',0,'B',''],
  ['E LEONARD ST','daycare','salon',1,'L',''],
  ['','metal','mansard',1,'L',''],
  ['E BAARS ST','office','patio',1,'L',''],
  ['','woods','office',1,'L',''],
  ['E HAYES ST','brickoff','parkE',1,'L',''],
  ['','metal','parkE',0,'L',''],
  ['E ANDERSON ST','brickoff','stchris',2,'L',''],
  ['','brickoff','stchris',2,'L',''],
  ['E MAURA ST','brickoff','carts',1,'B',''],
  ['','brickoff','thicket',1,'L',''],
  ['TUNIS DR','ranch','ranch',3,'L',''],
  ['','ranch','ranch',2,'L','boat'],
  ['E 34TH ST','ranch','ranch',1,'L',''],
  ['','ranch','ranch',3,'L',''],
  ['BARCIA DR','ranch','ranch',3,'L',''],
  ['','ranch','cafe',3,'L',''],
  ['STOW AVE','farmiron','ranch',3,'R',''],
  ['','farmiron','ranch',3,'R',''],
  ['DRIFTWOOD DR','picket','wall',2,'B',''],
  ['','bung','wall',1,'B',''],
  ['E FAIRFIELD DR','bung','thicket',1,'B','fairfield'],
];

// Cross street half-widths (m). Cervantes (US 90) and Fairfield are four-lane; Cross St has turn lanes.
const WIDE = {'E CERVANTES ST':10, 'E FAIRFIELD DR':8.5, 'E CROSS ST':6};
export const LEAD = 34, TAIL = 16;            // track before stop 1 / after the last stop (game m)

// Game-space position of each stop: walk the real polyline, scaling each step by its stretch's factor.
const GP = (() => { const out = [[0, 0]]; for (let i = 1; i < EN.length; i++){ const [e0, n0] = EN[i - 1], [e1, n1] = EN[i], f = scaleAt((n0 + n1) / 2), q = out[i - 1]; out.push([q[0] + (e1 - e0) * f, q[1] - (n1 - n0) * f]); } return out; })();
// Track control points (every other stop smooths GPS jitter) in game coords: x east, z = -north.
export function trackPoints(){
  const p = GP;
  const d0 = norm(p[2][0] - p[0][0], p[2][1] - p[0][1]), d1 = norm(p[62][0] - p[60][0], p[62][1] - p[60][1]);
  const out = [[p[0][0] - d0[0] * LEAD, p[0][1] - d0[1] * LEAD]];
  for (let i = 0; i < p.length; i += 2) out.push(p[i]);
  if ((p.length - 1) % 2) out.push(p[p.length - 1]);
  out.push([p[62][0] + d1[0] * TAIL, p[62][1] + d1[1] * TAIL]);
  return out.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]);
}
const norm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };

// Stop list with s (distance along the track) filled in once the track exists.
export function stops(T){
  const p = GP;
  return S.map((r, i) => {
    // nearest track sample
    let best = 0, bd = 1e9; for (let k = 0; k <= T.N; k++){ const q = T.P[k], d = (q.x - p[i][0]) ** 2 + (q.z - p[i][1]) ** 2; if (d < bd){ bd = d; best = k; } }
    const s = best * T.len / T.N;
    return {i, s, x:r[0], L:r[1], R:r[2], oak:r[3], pw:r[4], lm:r[5]};
  });
}
// Intersections: "just N of X St" stops sit ~20 m (real) past the cross street; the Fairfield stop is in it.
export function crossings(ST){
  const out = [];
  for (const st of ST){
    if (!st.x) continue;
    const hw = WIDE[st.x] || 3.6, back = st.i === 62 ? 0 : st.i === 0 ? hw + 4 : 20 * scaleAt(EN[st.i][1]) + hw * .5;
    out.push({name:st.x, s:st.s - back, hw, jog:st.x === 'E LAKEVIEW AVE' ? 3 : 0, big:!!WIDE[st.x], signal:['E CERVANTES ST', 'E CROSS ST', 'E FAIRFIELD DR'].includes(st.x), stop:st});
  }
  return out;
}
