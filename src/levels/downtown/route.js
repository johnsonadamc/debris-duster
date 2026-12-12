// Downtown Pensacola and the bayfront: Adam's Street View drive (palafox_bayfront_17th_streetview_part1 to 7 zips,
// stops.csv, 336 stops). Riding SOUTH from Cervantes St (US 90) down Palafox over Gage Hill to the bay, round the plaza at
// the foot of Palafox (the drive went out onto the pier and back; the game loops round the plaza instead), north up
// S Jefferson St beside the ship slip to Main St, right there onto Bayfront Pkwy beside the bay, round the roundabout at
// Gregory St and north up 17th Ave under the Graffiti Bridge to Cervantes again (where Scenic Hwy starts).
// Each stop: meters east / north of stop 1. Places are positioned by STOP NUMBER (sAt(k), k may be fractional) and each
// stretch has its own squeeze (SCALE, game m per real m).
import { W } from '../../state.js';

// Stops 1 to 336. Stops the camera car snapped into lots (45 to 49, 108, 157 to 161, 204 to 206, 319, 320) are put back
// on the line between their neighbors, and 139 to 146 are the loop round the plaza.
const RAW = [[0,0],[-16,-25],[-10,-39],[-8,-50],[-4,-70],[-1,-80],[2,-99],[-2,-111],[0,-133],[-2,-143],[-1,-163],[1,-173],[9,-191],[14,-200],[24,-218],[27,-227],[38,-242],[41,-262],[43,-273],[45,-283],[49,-303],[50,-313],[50,-333],[52,-343],[56,-364],[58,-374],[61,-393],[63,-412],[64,-422],[76,-440],[78,-450],[81,-469],[83,-479],[89,-499],[86,-520],[87,-530],[80,-543],[85,-562],[87,-572],[91,-592],[93,-602],[95,-621],[95,-630],[97,-656],[101,-670],[104,-683],[108,-696],[112,-710],[115,-724],[119,-737],[121,-747],[127,-766],[129,-776],[135,-794],[133,-813],[135,-823],[139,-843],[140,-853],[143,-873],[144,-883],[148,-903],[150,-912],[159,-932],[158,-947],[172,-959],[181,-967],[182,-977],[184,-986],[186,-996],[190,-1015],[192,-1025],[196,-1044],[200,-1064],[202,-1074],[204,-1084],[208,-1104],[204,-1115],[214,-1134],[218,-1153],[220,-1163],[222,-1173],[233,-1223],[235,-1234],[240,-1258],[241,-1267],[245,-1287],[248,-1297],[250,-1306],[254,-1327],[258,-1347],[261,-1358],[264,-1377],[266,-1386],[270,-1405],[272,-1415],[276,-1435],[278,-1445],[280,-1456],[285,-1477],[287,-1490],[293,-1510],[295,-1519],[299,-1539],[301,-1550],[304,-1569],[305,-1579],[306,-1589],[310,-1609],[313,-1628],[317,-1648],[321,-1667],[323,-1677],[324,-1697],[327,-1717],[330,-1728],[332,-1739],[336,-1759],[338,-1769],[342,-1789],[344,-1798],[348,-1818],[351,-1837],[353,-1846],[355,-1856],[359,-1876],[360,-1886],[364,-1907],[365,-1917],[367,-1937],[369,-1947],[372,-1967],[374,-1977],[378,-1996],[380,-2006],[384,-2026],[386,-2036],[390,-2056],[402,-2060],[406,-2084],[414,-2093],[426,-2095],[436,-2090],[442,-2079],[443,-2068],[443,-2062],[444,-2056],[444,-2050],[452,-2032],[460,-2014],[465,-2005],[472,-1986],[473,-1977],[470,-1957],[468,-1946],[464,-1926],[462,-1916],[459,-1901],[456,-1886],[454,-1872],[451,-1857],[448,-1842],[445,-1827],[441,-1807],[441,-1794],[434,-1782],[431,-1763],[429,-1753],[425,-1733],[423,-1723],[419,-1703],[416,-1689],[414,-1679],[410,-1659],[408,-1649],[404,-1629],[402,-1619],[405,-1608],[395,-1585],[393,-1575],[389,-1555],[387,-1544],[383,-1524],[395,-1506],[414,-1502],[424,-1500],[434,-1498],[454,-1494],[475,-1490],[484,-1488],[502,-1493],[512,-1490],[532,-1487],[547,-1486],[557,-1484],[576,-1481],[587,-1467],[604,-1479],[623,-1469],[633,-1466],[643,-1464],[663,-1460],[673,-1458],[694,-1454],[710,-1453],[726,-1452],[743,-1452],[759,-1451],[766,-1456],[784,-1452],[804,-1452],[814,-1453],[834,-1453],[844,-1453],[854,-1453],[874,-1452],[884,-1451],[904,-1449],[919,-1446],[931,-1444],[942,-1440],[947,-1429],[957,-1426],[975,-1418],[983,-1410],[1006,-1413],[1014,-1407],[1031,-1394],[1043,-1382],[1050,-1375],[1056,-1367],[1069,-1352],[1075,-1344],[1087,-1327],[1093,-1319],[1106,-1303],[1104,-1283],[1118,-1287],[1132,-1272],[1139,-1265],[1153,-1251],[1160,-1244],[1175,-1230],[1179,-1223],[1195,-1214],[1203,-1208],[1219,-1196],[1243,-1178],[1260,-1166],[1284,-1148],[1307,-1129],[1328,-1107],[1348,-1084],[1364,-1058],[1382,-1023],[1393,-995],[1406,-967],[1419,-940],[1433,-913],[1452,-892],[1466,-863],[1484,-840],[1504,-817],[1523,-793],[1542,-770],[1560,-745],[1576,-720],[1592,-694],[1605,-667],[1618,-639],[1626,-621],[1639,-594],[1657,-559],[1672,-535],[1686,-517],[1706,-493],[1721,-462],[1745,-443],[1768,-428],[1795,-413],[1827,-393],[1853,-388],[1883,-377],[1903,-370],[1944,-359],[1964,-354],[1995,-347],[2024,-356],[2039,-343],[2050,-357],[2070,-359],[2085,-362],[2098,-375],[2108,-379],[2120,-383],[2137,-390],[2161,-394],[2163,-405],[2181,-394],[2196,-371],[2192,-362],[2198,-351],[2193,-331],[2191,-321],[2189,-301],[2188,-290],[2189,-271],[2190,-261],[2196,-242],[2200,-232],[2204,-224],[2214,-206],[2222,-192],[2228,-176],[2224,-161],[2228,-151],[2233,-132],[2234,-122],[2235,-112],[2223,-81],[2210,-51],[2198,-20],[2184,7],[2176,36],[2172,56],[2166,88],[2161,118],[2156,147],[2149,177],[2158,207],[2142,239],[2136,269],[2128,300],[2121,324],[2115,353],[2109,384],[2104,403]];
const EN = RAW.map(p => [...p]);
const mend = (a, b) => { for (let k = a + 1; k < b; k++){ const t = (k - a) / (b - a); EN[k - 1] = [RAW[a - 1][0] + (RAW[b - 1][0] - RAW[a - 1][0]) * t, RAW[a - 1][1] + (RAW[b - 1][1] - RAW[a - 1][1]) * t]; } };
mend(44, 50); mend(107, 110); mend(156, 162); mend(203, 207); mend(318, 321);
// The turn onto Bayfront: a T at the top of S Jefferson St (Adam, after his second ride: "continue going straight and then
// just hit a T intersection... you see the road continue to the left, but you turn to the right. At that point, you are
// on Bayfront Parkway"; and after his third: no gradual right curve off the pier, "directly from returning off of the
// pier with the ship on your right-hand side to a brief straightaway... into the intersection where you turn right onto
// Bayfront Parkway immediately"). The drive turned right off Jefferson onto E Main St at stop 182 and ran east to the
// parkway; the ride goes straight on up Jefferson instead (stops 183 to 195 are put on its line, so the stretch of E Main
// St is gone) to Main St, TJ.lead m past stop 195, where it turns: a quarter circle of TJ.r m to the right (stop 197 at
// its end) puts it on Main St heading east, which is the parkway from there, and E Main St runs on to the left (west) to
// Palafox (corner.js builds the junction and that leg, which meets Palafox's own end of W Main St). TJ.d is how far up
// Jefferson past stop 182 the turn starts, in real meters, set so that the leg to the left lines up with Palafox's
// crossing at stop 102.3 (one block over: about 24 m of game track from stop 182 to the turn).
// The parkway runs TJ.run m straight (stop 198), and everything after keeps its own shape, moved to follow: the turn
// leaves Jefferson at the parkway's own heading, so there is no swing back. The curve is drawn by extra control points
// (TJ.pts) between the stops, at full scale.
export const TJ = {lead:12, r:12, run:14, d:23.2, h0:0, pts:{}};
(() => { const nm = v => { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }, add = (p, v, d) => [p[0] + v[0] * d, p[1] + v[1] * d];
  const p0 = RAW[181], u = nm([p0[0] - RAW[151][0], p0[1] - RAW[151][1]]), rv = [u[1], -u[0]];   // Jefferson's line (stops 152 to 182: east, north) and its right
  const B = add(p0, u, TJ.d), A0 = add(B, u, TJ.lead);                                                   // stop 195, and where the turn starts (stop 196)
  for (let k = 183; k <= 195; k++) EN[k - 1] = add(p0, u, TJ.d * (k - 182) / 13);
  EN[195] = A0; TJ.h0 = Math.atan2(u[0], u[1]);
  const C = add(A0, rv, TJ.r), arc = f => add(add(C, rv, -TJ.r * Math.cos(f)), u, TJ.r * Math.sin(f));        // the turn: f = 0 at A0, PI/2 onto Main St
  const A1 = arc(Math.PI / 2), S0 = add(A1, rv, TJ.run), old = RAW[197];
  EN[196] = A1; EN[197] = S0;
  TJ.en = {195:[add(A0, u, -4)], 196:[1, 2, 3].map(i => arc(Math.PI / 2 * i / 4)), 197:[add(A1, rv, 3), add(A1, rv, TJ.run - 3)]};
  const dx = S0[0] - old[0], dy = S0[1] - old[1]; for (let i = 198; i < EN.length; i++) EN[i] = [EN[i][0] + dx, EN[i][1] + dy]; })();
// The roundabout under the bay bridge's approach (photos 294 to 302; Adam asked for the overpass and the roundabout under
// it): the camera car's line round it was ragged, so stops 297 to 301 are put on a true circle (RING.r m round its
// center, entered at the south heading the way Bayfront runs, left at the east heading north up 17th Ave); stop 302
// is 10 m up 17th Ave and everything after keeps its own shape, moved to follow.
export const RING = {k0:297, k1:301, r:20};
(() => { const p = EN[295], a0 = 100 * Math.PI / 180, e = [p[0] + Math.sin(a0) * 10, p[1] + Math.cos(a0) * 10];   // the entry, 10 m on from stop 296
  const C = [e[0] + Math.sin(a0 - Math.PI / 2) * RING.r, e[1] + Math.cos(a0 - Math.PI / 2) * RING.r], old = [...EN[301]];      // the center, to the left
  for (let i = 0; i <= 4; i++){ const be = (190 - 25 * i) * Math.PI / 180; EN[296 + i] = [C[0] + Math.sin(be) * RING.r, C[1] + Math.cos(be) * RING.r]; }
  EN[301] = [EN[300][0], EN[300][1] + 10];
  const dx = EN[301][0] - old[0], dy = EN[301][1] - old[1]; for (let i = 302; i < EN.length; i++) EN[i] = [EN[i][0] + dx, EN[i][1] + dy]; })();
export const CORNER = 196;                        // the stop at the corner onto Bayfront
// Past the corner the parkway is two-way with a double yellow (photos 197 to 201); its median opens from med0 to med1
// (photo 202 has the curb and the grasses). The bay comes up on the right from `bay` (the porch house and its lawn first).
export const BAYF = {med0:202, med1:204, bay:203.6};

// [from stop, game m per real m]: the square, the plaza loop and the T onto Bayfront at full size (a real street corner
// needs room to turn in), the rest squeezed, Bayfront the most.
const SCALE = [[1, .8], [7, 1], [15, .75], [37, .7], [63, 1], [68, .65], [102, .5], [137, 1], [147, .45], [182, .5], [195, 1], [200, .33], [286, .7], [296, 1], [302, .8], [319, .34], [331.6, .46]];
export const scaleAt = k => { let f = SCALE[0][1]; for (const [a, v] of SCALE) if (k >= a) f = v; return f; };
// Road height (m) by stop: Gage Hill tops out by the square at about 70 ft and Palafox runs down to the bay; the drive
// stays low along the water, dips under the rail bridge on 17th Ave and climbs East Hill to Cervantes.
const ELEV = [[1, 19.2], [7, 20.6], [11, 21], [16, 20.8], [19, 20.2], [22, 18.8], [25, 16.8], [30, 13.2], [33, 11.2], [37, 9], [42, 7.2], [50, 5.8], [57, 5], [63, 4.1], [77, 3.5], [90, 3], [102, 2.5], [120, 2], [137, 1.8], [141, 1.6],
  [150, 1.8], [165, 2.3], [182, 2.5], [196, 2.5], [202, 3.2], [212, 2.6], [230, 2.2], [260, 2.4], [286, 3.1], [302, 3.1], [312, 3.8], [318, 3.2], [323, 5.6], [327, 9.4], [331, 12.6], [336, 14.6]];
export const elevAt = k => { if (k <= ELEV[0][0]) return ELEV[0][1]; for (let i = 1; i < ELEV.length; i++) if (k <= ELEV[i][0]){ const a = ELEV[i - 1], b = ELEV[i], t = (k - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return ELEV[ELEV.length - 1][1]; };
export const LEAD = 22, TAIL = 34, LAST = 336;

// Game-space position of each stop (index k - 1): walk the real polyline, scaling each step by its stretch's factor.
const GP = (() => { const out = [[0, 0]]; for (let i = 1; i < EN.length; i++){ const [e0, n0] = EN[i - 1], [e1, n1] = EN[i], f = scaleAt(i + .5), q = out[i - 1]; out.push([q[0] + (e1 - e0) * f, q[1] - (n1 - n0) * f]); } return out; })();
// The T's curves in game space: the extra control points after stops 195 to 197 (TJ.en, real meters: they hold the
// straights straight and the curves round) put on the same footing as their stop.
for (const k in TJ.en){ const b = GP[k - 1], e = EN[k - 1], f = scaleAt(+k + .5); TJ.pts[k] = TJ.en[k].map(p => [b[0] + (p[0] - e[0]) * f, b[1] - (p[1] - e[1]) * f]); }
export const gp = k => { const i = Math.min(EN.length - 2, Math.max(0, Math.floor(k - 1))), t = k - 1 - i, a = GP[i], b = GP[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
// Control points. The car changed lanes and stopped at odd places, so the line is smoothed: every few stops on the
// straights, closer at the split and the rejoin, round the plaza loop, the Main St corner and the roundabout.
const CTRL = [1, 3, 5, 7, 8.5, 10, 11.5, 13, 14.5, 16, 18, 21, 24, 27, 30, 33, 36, 39, 42, 46, 50, 54, 58, 61, 63, 65, 67, 70, 73, 76, 79, 82, 85, 88,
  91, 94, 97, 100, 102, 104, 106, 110, 113, 116, 119, 122, 125, 128, 131, 134, 137, 139, 140, 141, 142, 143, 144.5, 147, 150, 153, 157, 163, 167,
  171, 175, 178, 180.5, 182.6, 184.5, 187, 191, 194, 195, 196, 197, 198, 199, 200, 202, 204, 208, 212, 216, 219, 222, 225, 228, 232, 236, 240, 244, 248, 252, 256, 260, 264,
  268, 272, 276, 279, 282, 285, 288, 291, 294, 296, 297, 298, 299, 300, 301, 302, 304, 306, 309, 312, 315, 318, 321, 324, 327, 330, 333, LAST];
export function trackPoints(){
  const ks = [], p = [];
  for (const k of CTRL){ ks.push(k); p.push(gp(k)); const ex = TJ.pts[k] || []; ex.forEach((q, i) => { ks.push(k + (i + 1) / (ex.length + 1)); p.push(q); }); }
  const n = p.length - 1, nm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const d0 = nm(p[1][0] - p[0][0], p[1][1] - p[0][1]), d1 = nm(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]);
  const y = [elevAt(1), ...ks.map(elevAt), elevAt(LAST + .5)];
  return [[p[0][0] - d0[0] * LEAD, p[0][1] - d0[1] * LEAD], ...p, [p[n][0] + d1[0] * TAIL, p[n][1] + d1[1] * TAIL]].map(([x, z], i) => [+x.toFixed(2), +z.toFixed(2), +y[i].toFixed(2)]);
}

// Stop number <-> distance along the built track. initRoute() runs once the track exists.
let KS = [];                                     // [stop, s] for every whole stop the track reaches
export function initRoute(){
  const T = W.T; KS = []; let k0 = 0;
  for (let k = 1; k <= Math.ceil(LAST); k++){ const g = GP[k - 1]; let best = k0, bd = 1e9; for (let i = k0; i <= Math.min(T.N, k0 + 240); i++){ const q = T.P[i], d = (q.x - g[0]) ** 2 + (q.z - g[1]) ** 2; if (d < bd){ bd = d; best = i; } } k0 = best; KS.push([k, best * T.len / T.N]); }
}
export function sAt(k){ if (k <= 1) return KS[0][1] + (k - 1) * 18; for (let i = 1; i < KS.length; i++) if (k <= KS[i][0]){ const a = KS[i - 1], b = KS[i]; return a[1] + (b[1] - a[1]) * (k - a[0]); } const a = KS[KS.length - 1]; return a[1] + (k - a[0]) * 20 * scaleAt(k); }
export function stopAt(s){ if (s <= KS[0][1]) return 1 + (s - KS[0][1]) / 18; for (let i = 1; i < KS.length; i++) if (s <= KS[i][1]){ const a = KS[i - 1], b = KS[i]; return a[0] + (s - a[1]) / Math.max(.01, b[1] - a[1]); } const a = KS[KS.length - 1]; return a[0] + (s - a[1]) / (20 * scaleAt(a[0])); }

// Cross streets: [stop, name, half-width, signal?, side (0 both, -1 left only, 1 right only)]. W Gadsden and W Jackson
// meet the west fork from the right only (the square is on the left there); Wright St is the big signal at the foot of
// the hill. Past Wright, Gregory and Chase cross the median and the far roadway too (both with signals in the photos).
export const CROSS = [
  [1, 'E CERVANTES ST', 11, 1, 0], [8.1, 'W GADSDEN ST', 4.2, 0, 1], [15.1, 'W JACKSON ST', 4.4, 0, 1], [21.8, 'LA RUA ST', 4.6, 0, 0],
  [29.5, 'BELMONT ST', 4.6, 0, 0], [36.6, 'WRIGHT ST', 7.5, 1, 0], [44.45, 'W GREGORY ST', 4.2, 1, 0], [54.0, 'W CHASE ST', 4.2, 1, 0],
  [64.6, 'GARDEN ST', 9, 1, 0], [76.8, 'W ROMANA ST', 4.2, 0, 0], [82.62, 'W INTENDENCIA ST', 4, 0, 0], [90, 'W GOVERNMENT ST', 4.8, 1, 0],
  [98.4, 'W ZARAGOZA ST', 4, 0, 0], [102.3, 'W MAIN ST', 6, 1, 0],
  [108.7, 'W CEDAR ST', 4.4, 0, 0], [120.8, 'W PINE ST', 4.4, 0, 0],
  [161, 'E PINE ST', 4.2, 0, -1], [176.6, 'E CEDAR ST', 4.2, 0, -1],
  [246, 'S 9TH AVE', 5.5, 1, -1], [269, 'S 12TH AVE', 4.6, 0, -1], [280, 'N 14TH AVE', 4.6, 0, -1],
  [312, 'HEINBERG ST', 4.4, 0, 0], [319.5, 'E WRIGHT ST', 4.4, 0, 0], [325.15, 'E LA RUA ST', 4.2, 0, 0], [329, 'E JACKSON ST', 4.6, 0, 0],
  [332, 'E GADSDEN ST', 4.2, 0, 0], [336, 'E CERVANTES ST', 10, 1, 0],
];
export const crossings = () => CROSS.map(([k, name, hw, signal, side]) => ({k, name, hw, signal:!!signal, big:hw > 6, side, s:sAt(k)}));
