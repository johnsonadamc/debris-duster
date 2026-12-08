// Painted ground and plant textures for the three rebuilt streets: asphalt with wear, cracks and tar
// seams, sand with ripples, lawn, leaf and bark detail, and the soft-edged scatter used for leaves and
// sand lying on the pavement. Everything is drawn per pixel from a seeded noise, so it is the same on
// every load and nothing depends on Math.random.
// Each painter returns a canvas; kit.js turns them into textures.

const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (d, w) => Math.exp(-d * d / (w * w));
// Smooth value noise over the unit square that wraps (nx by ny cells), so tiles have no seams.
function vnoise(nx, ny, R){
  const g = new Float32Array(nx * ny); for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    const x = (u % 1 + 1) % 1 * nx, y = (v % 1 + 1) % 1 * ny, x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny, a = g[y0 * nx + x0], b = g[y0 * nx + x1], c = g[y1 * nx + x0], d = g[y1 * nx + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
// Fill a canvas pixel by pixel: fn(u, v, out) writes r, g, b (0-255) and a (0-1) into out.
function paint(w, h, fn){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, o = [0, 0, 0, 1];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4){ o[3] = 1; fn((x + .5) / w, (y + .5) / h, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3] * 255; }
  g.putImageData(im, 0, 0); return c;
}
// A wandering crack from (x, y), drawn three times so it wraps top to bottom.
function crack(g, R, w, h, x, y, len, along, col, lw){
  const pts = [[x, y]]; let a = along ? Math.PI / 2 : 0;
  for (let k = 0; k < len; k += 6){ a += (R() - .5) * .9; a += ((along ? Math.PI / 2 : 0) - a) * .25; x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); }
  g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round';
  for (const dy of [-h, 0, h]){ g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py + dy) : g.moveTo(px, py + dy)); g.stroke(); }
  return pts;
}

// A whole two-lane road, curb to curb across the canvas and about 24 m along it: fine aggregate, soft
// mottling, lighter wheel paths, a darker oil strip down each lane, grit in the gutters, the paving
// seam under the center line, cracks, tar-sealed cracks and a couple of patches.
// o.sand: white beach sand feathered in from both edges, lying in the cracks and veiling the lanes.
export function roadCanvas(w, h, o = {}){
  const R = rnd(o.seed || 11), big = vnoise(5, 12, R), mid = vnoise(20, 48, R), fine = vnoise(64, 128, R), edge = vnoise(3, 30, R), veil = vnoise(6, 40, R);
  const B = o.base || [124, 126, 131], S = [244, 240, 228];
  const c = paint(w, h, (u, v, p) => {
    let k = (big(u, v) - .5) * 16 + (mid(u, v) - .5) * 9 + (fine(u, v) - .5) * 6;
    const lane = u < .5 ? u * 2 : (u - .5) * 2, ed = Math.abs(u - .5) * 2;
    k += 5 * (gauss(lane - .27, .09) + gauss(lane - .73, .09));                     // wheel paths, polished a little lighter
    k -= 6 * gauss(lane - .5, .05) * (.4 + mid(u + .3, v));                         // oil and drips between them
    const gut = sstep(.9, 1, ed + (edge(u, v) - .5) * .06); k -= 12 * gut;          // grit along the curb
    if (Math.abs(u - .5) < .003) k -= 16;                                            // paving seam
    const n = R(); k += n < .06 ? 12 + R() * 16 : n < .12 ? -(10 + R() * 12) : (R() - .5) * 9;   // stones in the mix
    let r = B[0] + k + gut * 5, g = B[1] + k + gut * 2, b = B[2] + k - gut * 4;
    if (o.sand){
      const reach = .05 + .13 * edge(u * .5, v), s = Math.max(sstep(reach, reach * .35, 1 - ed), sstep(.62, .9, veil(u, v) * (.55 + .5 * mid(u, v + .5))) * .55);
      const t = Math.min(1, s * (.75 + .5 * fine(u, v))), rip = (fine(u * .5, v * 3) - .5) * 14;
      r += (S[0] + rip - r) * t; g += (S[1] + rip - g) * t; b += (S[2] + rip - b) * t;
    }
    p[0] = r; p[1] = g; p[2] = b;
  });
  const g = c.getContext('2d'), dark = o.sand ? 'rgba(236,231,216,.75)' : 'rgba(52,53,58,.6)';
  for (let i = 0; i < 2; i++){                                                       // patches of newer, darker asphalt
    const pw = w * (.1 + R() * .12), ph = h * (.03 + R() * .05), px = w * (.08 + R() * .7), py = h * R();
    g.fillStyle = 'rgba(70,71,76,.2)'; g.fillRect(px, py, pw, ph); g.strokeStyle = 'rgba(40,40,44,.4)'; g.lineWidth = 1.2; g.strokeRect(px, py, pw, ph);
  }
  for (let i = 0; i < 7; i++) crack(g, R, w, h, w * (.06 + R() * .88), h * R(), h * (.08 + R() * .2), true, dark, 1);
  for (let i = 0; i < 5; i++) crack(g, R, w, h, w * R() * .6, h * R(), w * (.2 + R() * .5), false, dark, 1);
  if (!o.sand) for (let i = 0; i < 3; i++) crack(g, R, w, h, w * (.15 + R() * .7), h * R(), h * (.1 + R() * .15), i < 2, 'rgba(28,28,32,.8)', 2.6);   // tar snakes
  return c;
}
// Plain asphalt for side streets, shoulders and lots (no lanes): the same mix as the road.
export function asphCanvas(w, h, base = [124, 126, 131], seed = 5){
  const R = rnd(seed), big = vnoise(3, 3, R), mid = vnoise(12, 12, R);
  const c = paint(w, h, (u, v, p) => { const n = R(), k = (big(u, v) - .5) * 14 + (mid(u, v) - .5) * 9 + (n < .06 ? 12 + R() * 16 : n < .12 ? -(10 + R() * 12) : (R() - .5) * 9); p[0] = base[0] + k; p[1] = base[1] + k; p[2] = base[2] + k; });
  const g = c.getContext('2d'); for (let i = 0; i < 3; i++) crack(g, R, w, h, w * R(), h * R(), h * (.2 + R() * .3), i % 2 === 0, 'rgba(52,53,58,.55)', 1);
  return c;
}
// Sand: grains, soft light and dark drifts and wind ripples running across it.
export function sandCanvas(w, h, base, seed = 9, amp = 1){
  const R = rnd(seed), big = vnoise(3, 3, R), mid = vnoise(10, 10, R), warp = vnoise(4, 4, R);
  return paint(w, h, (u, v, p) => {
    const rip = Math.sin((v * 14 + warp(u, v) * 1.6 + u * .6) * 6.2832) * 5 * (.3 + mid(u, v));
    const n = R(), k = ((big(u, v) - .5) * 16 + (mid(u, v) - .5) * 8 + rip + (n < .03 ? -(14 + R() * 20) : n < .06 ? 10 : (R() - .5) * 8)) * amp;
    p[0] = base[0] + k; p[1] = base[1] + k; p[2] = base[2] + k * 1.1;
  });
}
// Lawn after a storm: blades, darker clover and thatch, a few dry patches.
export function grassCanvas(w, h){
  const R = rnd(21), big = vnoise(3, 3, R), mid = vnoise(9, 9, R), dry = vnoise(5, 5, R);
  return paint(w, h, (u, v, p) => {
    const d = sstep(.62, .85, dry(u, v)), m = (big(u, v) - .5) * 26 + (mid(u, v) - .5) * 22, n = R(), k = m + (n < .1 ? -22 : n < .2 ? 18 : (R() - .5) * 20);
    p[0] = 122 + k * .8 + d * 34; p[1] = 150 + k + d * 4; p[2] = 76 + k * .5 + d * 12;
  });
}
// Concrete sidewalk slab: broom finish, stains, an expansion joint every quarter of the tile.
export function walkCanvas(w, h){
  const R = rnd(33), big = vnoise(2, 4, R), mid = vnoise(8, 16, R);
  const c = paint(w, h, (u, v, p) => { const j = (v * 4) % 1, k = (big(u, v) - .5) * 16 + (mid(u, v) - .5) * 8 + (R() - .5) * 9 - (j < .02 || j > .985 ? 44 : 0) - (u < .03 || u > .97 ? 10 : 0); p[0] = 202 + k; p[1] = 199 + k; p[2] = 190 + k; });
  const g = c.getContext('2d'); crack(g, R, w, h, w * .3, h * .1, w * .5, false, 'rgba(110,108,100,.6)', 1); return c;
}
// Leaves seen from a distance: light and dark flecks that break up a canopy's flat faces.
export function leafCanvas(w, h){
  const R = rnd(41), big = vnoise(4, 4, R), mid = vnoise(14, 14, R);
  return paint(w, h, (u, v, p) => { const n = R(), k = 205 + (big(u, v) - .5) * 50 + (mid(u, v) - .5) * 60 + (n < .16 ? -70 : n < .3 ? 45 : (R() - .5) * 30); p[0] = k * .97; p[1] = k; p[2] = k * .9; });
}
// Bark: vertical furrows and plates.
export function barkCanvas(w, h){
  const R = rnd(51), col = new Float32Array(w); for (let i = 0; i < w; i++) col[i] = R();
  const mid = vnoise(8, 6, R);
  return paint(w, h, (u, v, p) => { const x = (u * w) | 0, f = col[(x + ((mid(u, v) * 3) | 0)) % w], k = 200 + (f < .28 ? -80 : f > .8 ? 40 : 0) + (mid(u, v * 3) - .5) * 50 + (R() - .5) * 26; p[0] = k; p[1] = k * .98; p[2] = k * .94; });
}
// Leaf litter: a scatter of small leaves and twigs, thick in the middle and thinning out, on a clear ground.
export function litterCanvas(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = rnd(61);
  for (let i = 0; i < 230; i++){
    const a = R() * 6.2832, d = Math.pow(R(), .8) * w * .47, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d, v = 150 + R() * 105 | 0, twig = R() < .12;
    g.save(); g.translate(x, y); g.rotate(R() * 6.2832); g.globalAlpha = (1 - d / (w * .5)) * .5 + .5; g.fillStyle = `rgb(${v},${v},${v * .92 | 0})`;
    if (twig) g.fillRect(-5, -.5, 10, 1.2); else { g.beginPath(); g.ellipse(0, 0, 1.6 + R() * 2.2, .9 + R() * 1.1, 0, 0, 6.2832); g.fill(); }
    g.restore();
  }
  return c;
}
// A drift of sand lying on pavement: solid in the middle, grainy and thin at a ragged edge.
export function driftCanvas(w, h){
  const R = rnd(71), big = vnoise(4, 4, R), mid = vnoise(12, 12, R);
  return paint(w, h, (u, v, p) => {
    const x = u * 2 - 1, y = v * 2 - 1, d = Math.hypot(x, y) + (big(u, v) - .5) * .5 + (mid(u, v) - .5) * .18;
    const k = 236 + (mid(u, v) - .5) * 26 + Math.sin((v * 9 + big(u, v) * 1.5) * 6.2832) * 6;
    p[0] = p[1] = k; p[2] = k * .97; p[3] = sstep(.92, .5, d) * (d > .62 ? (R() < 1.7 - d * 1.6 ? 1 : 0) : 1);
  });
}
// A spray of live oak leaves for one card of a canopy cluster: hundreds of small leaves, thick in the middle and
// breaking up into single leaves and bare twigs toward a ragged edge, on a clear ground (cut out by alpha).
export function sprayCanvas(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = rnd(81);
  g.strokeStyle = 'rgb(96,88,70)'; g.lineWidth = 1.4;
  for (let i = 0; i < 9; i++){ const a = R() * 6.2832, l = w * (.3 + R() * .18); g.beginPath(); g.moveTo(w / 2, h / 2); g.quadraticCurveTo(w / 2 + Math.cos(a + .5) * l * .5, h / 2 + Math.sin(a + .5) * l * .5, w / 2 + Math.cos(a) * l, h / 2 + Math.sin(a) * l); g.stroke(); }   // twigs
  for (let i = 0; i < 820; i++){
    const a = R() * 6.2832, d = Math.pow(R(), .62) * w * .49 * (.78 + .22 * Math.sin(a * 5 + 1)), x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d;
    const v = 120 + R() * 135 | 0, lit = R() < .2;
    g.save(); g.translate(x, y); g.rotate(R() * 6.2832); g.fillStyle = lit ? `rgb(${Math.min(255, v + 40)},255,${v * .8 | 0})` : `rgb(${v * .9 | 0},${v},${v * .78 | 0})`;
    g.beginPath(); g.ellipse(0, 0, 2.2 + R() * 2.6, 1.1 + R() * 1.3, 0, 0, 6.2832); g.fill(); g.restore();
  }
  return c;
}
// Spanish moss: a hank of thin grey strands hanging from the top edge, ragged at the bottom.
export function mossCanvas(w, h){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = rnd(91);
  for (let i = 0; i < 26; i++){
    let x = w * (.2 + R() * .6), y = 0; const len = h * (.45 + R() * .55), v = 170 + R() * 85 | 0; g.strokeStyle = `rgb(${v},${v},${v * .95 | 0})`; g.lineWidth = 1.6 + R() * 2.2; g.beginPath(); g.moveTo(x, y);
    while (y < len){ y += 5; x += (R() - .5) * 3.4 + (w / 2 - x) * .02; g.lineTo(x, y); } g.stroke();
  }
  return c;
}
