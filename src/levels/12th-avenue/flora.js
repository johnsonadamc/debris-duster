// Trees and plants of East Hill: sprawling live oaks with Spanish moss (the canopy over 12th Ave),
// crape myrtles, sabal palms, southern magnolias, slash pines, cedars, hedges.
// Each takes a track position (s, x); x sign says which side, so limbs can reach over the road.
// dmg (0..1): storm damage: broken limbs with bare splintered ends, thinned canopy, brown fronds.
import { rng, rr, pickA } from '../../rng.js';
import { P, seg as kseg, fr } from './kit.js';

// Limbs here are wood: they get the bark shapes ('trunk' tapers, 'bough' does not) unless a shape is named.
const seg = (col, ax, ay, az, bx, by, bz, r0, r1 = r0, g) => kseg(col, ax, ay, az, bx, by, bz, r0, r1, g || (r1 < r0 * .9 ? 'trunk' : 'bough'));

const BARK = ['#4a4038', '#55493f', '#3f3731'], OAK = ['#46682e', '#527636', '#3d5c2c', '#5a7a3a', '#365228'], DRY = ['#7a7442', '#8a7a48'];
const CORE = '#26381f', MOSS = '#9aa292', WOOD = '#d8c49a', SHADE = '#2a4222', OAK_LOW = ['#3d5c2c', '#365228', '#46682e'], OAK_SUN = ['#5f8240', '#6a8c46', '#587a3a'];

// Live oak. sz ~1 is a big yard oak (crown ~20 m); reach (0..1) is how far it leans over the road.
export function liveOak(s, x, sz = 1, reach = .5, dmg = 0){
  const road = -Math.sign(x) || -1; fr(s, x, 0, rr(-.4, .4));
  const h = rr(2.4, 3.2) * sz, r = rr(.42, .55) * sz, bark = pickA(BARK);
  P('trunk', bark, 0, h / 2, 0, r, h, r);
  P('cyl5', bark, 0, .15, 0, r * 1.5, .3, r * 1.5);                       // root flare
  const n = 4 + (rng() * 3 | 0);
  for (let i = 0; i < n; i++){
    let a = i / n * 6.283 + rr(-.3, .3);
    if (i === 0) a = road > 0 ? rr(-.35, .35) : Math.PI + rr(-.35, .35);  // the limb that reaches the road
    const L = (i === 0 ? 4 + reach * 7 : rr(3.5, 6.5)) * sz, ex = Math.cos(a) * L, ez = Math.sin(a) * L, ey = h + (i === 0 ? rr(3, 4.2) : rr(1.2, 3.2)) * sz;
    const broken = dmg > 0 && rng() < dmg * .45;
    const k = broken ? rr(.4, .65) : 1;
    // limbs leave the trunk low and nearly level, then curve up: two segments with a kink
    const mx = ex * .5 * k, mz = ez * .5 * k, my = h + (ey - h) * .25 * k;
    seg(bark, 0, h * .9, 0, mx, my, mz, r * .55, r * .4); seg(bark, mx, my, mz, ex * k, h + (ey - h) * k, ez * k, r * .4, r * .25);
    if (broken){ P('ico', WOOD, ex * k, h + (ey - h) * k, ez * k, .2 * sz, .2 * sz, .2 * sz); continue; }
    // secondary limb sweeping out and up, then canopy clumps
    const fx = ex * 1.35 + rr(-1, 1), fz = ez * 1.35 + rr(-1, 1), fy = ey + rr(.5, 1.8) * sz;
    seg(bark, ex, ey, ez, fx, fy, fz, r * .3, r * .15);
    const thin = dmg > 0 && rng() < dmg * .5;
    // the crown: full, lumpy masses along each limb that merge into one broad dome, darker underneath where the sun doesn't reach
    for (const [t, cx, cy, cz, k2] of [[0, ex * .55, (h + ey) / 2 + 1.3 * sz, ez * .55, .9], [1, ex, ey + 1, ez, 1.05], [2, fx, fy + .5, fz, .95]]){
      if (thin && t === 1) continue;
      const rad = rr(2.2, 3.1) * sz * k2, ry = rad * rr(.62, .78);
      // each mass is a cluster of leaf sprays around a small dark core (the shade inside the crown), with moss hanging under it
      P('spray', thin ? pickA(DRY) : pickA(t === 2 ? OAK_LOW : OAK), cx, cy, cz, rad * 1.18, ry * 1.2, rad * 1.18, rr(-.2, .2), rng() * 3, rr(-.2, .2));
      if (!thin){ P('ico', CORE, cx * .96, cy - ry * .1, cz * .96, rad * .7, ry * .55, rad * .7, 0, rng() * 3, 0); P('spray', SHADE, cx * .92, cy - ry * .5, cz * .92, rad * .95, ry * .6, rad * .95, 0, 1.3, 0); }
      const m = rng() < .5 ? 2 : 1; for (let j = 0; j < m; j++){ const len = rr(1, 2.2) * 1.5; P('moss', MOSS, cx + rr(-1, 1) * rad * .6, cy - ry * .75 - len / 2, cz + rr(-1, 1) * rad * .6, 1, len, 1, 0, j * 1.1 + t, 0); }
    }
  }
  // the top of the dome: one big mass with two sunlit lumps on it
  const tr = rr(3, 3.9) * sz, ty = h + rr(4, 5) * sz; P('spray', pickA(OAK), 0, ty, 0, tr * 1.15, tr * .8, tr * 1.15, 0, rng() * 3, 0); P('ico', CORE, 0, ty - tr * .1, 0, tr * .62, tr * .4, tr * .62);
  for (let j = 0; j < 2; j++){ const a = rng() * 6.283, d = tr * rr(.45, .7), r2 = tr * rr(.5, .65); P('spray', pickA(OAK_SUN), Math.cos(a) * d, ty + tr * .3, Math.sin(a) * d, r2 * 1.15, r2 * .8, r2 * 1.15, 0, rng() * 3, 0); }
}
// A live oak the storm pulled out of the ground: trunk on its side, root plate up, crater.
export function uprooted(s, x, sz = 1){
  const road = -Math.sign(x) || -1; fr(s, x, 0, rr(-.6, .6)); const fall = road * rr(.2, .6), bark = pickA(BARK);
  P('disc', '#3b2f24', 0, .07, 0, 1.6 * sz, 1, 1.6 * sz);
  P('cyl', '#4a3a2a', 0, 1.3 * sz, 0, 1.5 * sz, .5, 1.5 * sz, 0, 0, Math.PI / 2);   // root plate, standing up
  for (let i = 0; i < 6; i++){ const a = i / 6 * 6.28; seg('#5a4834', 0, 1.3 * sz, 0, -.4, 1.3 * sz + Math.cos(a) * 1.6 * sz, Math.sin(a) * 1.6 * sz, .08, .03); }
  const L = 3.2 * sz, dx = Math.cos(fall) * L, dz = Math.sin(fall) * L * 2;
  seg(bark, .3, .6 * sz, 0, .3 + Math.abs(dx) + 1, .5 * sz, dz, .45 * sz, .3 * sz);
  for (let i = 0; i < 5; i++){ const t = .5 + i * .25, cx = .3 + (Math.abs(dx) + 1) * t, cz = dz * t + rr(-2, 2); const rad = rr(1.6, 2.4) * sz; P('blob', pickA(OAK), cx, rad * .45, cz, rad, rad * .5, rad); }
}
// Crape myrtle: several slim, pale, smooth trunks fanning out to a rounded head of small leaf masses (some in bloom).
export function crape(s, x, dmg = 0){
  fr(s, x, 0, rng() * 6); const n = 4 + (rng() * 3 | 0), h = rr(2.6, 3.8), bloom = rng() < .25, fl = pickA(['#d88aa8', '#e8e0e4', '#c8689a']);
  if (dmg > 0 && rng() < dmg * .4){ for (let i = 0; i < n; i++) seg('#b69c7c', 0, .1, 0, rr(1.5, 3), .3, rr(-1, 1), .08, .05); P('blob', '#55703a', 2.5, .5, 0, 1, .5, 1); return; }
  for (let i = 0; i < n; i++){
    const a = i / n * 6.28 + rr(-.3, .3), sp = rr(.7, 1.2), ex = Math.cos(a) * sp, ez = Math.sin(a) * sp, mx = ex * .35, mz = ez * .35;
    seg('#b69c7c', 0, 0, 0, mx, h * .55, mz, .075, .06); seg('#b69c7c', mx, h * .55, mz, ex, h, ez, .06, .035);
    const r = rr(.75, 1.05); P('spray', pickA(['#5a7a3a', '#4f6e34', '#628440']), ex * 1.15, h + r * .45, ez * 1.15, r, r * .8, r, 0, rng() * 3, 0);
    if (bloom) P('blob', fl, ex * 1.3, h + r * .95, ez * 1.3, r * .5, r * .32, r * .5, 0, rng() * 3, 0);
  }
  const r = rr(.9, 1.2); P('spray', pickA(['#5a7a3a', '#628440']), 0, h + r * .9, 0, r, r * .8, r, 0, rng() * 3, 0); if (bloom) P('blob', fl, .2, h + r * 1.5, .1, r * .55, r * .3, r * .55);
}
export function sabal(s, x, dmg = 0){
  fr(s, x, 0, rng() * 6); const h = rr(5, 8), lean = rr(-.12, .12);
  seg('#7d7262', 0, 0, 0, Math.sin(lean) * h, h, 0, .24, .2, 'bough');
  const tx = Math.sin(lean) * h;
  P('ico', '#5d6a3a', tx, h + .2, 0, .5, .6, .5);
  const n = 11;
  for (let i = 0; i < n; i++){
    const a = i / n * 6.283 + rr(-.2, .2), dead = rng() < .15 + dmg * .4, droop = dead ? rr(.9, 1.5) : rr(-.1, .6);
    P('frond', dead ? '#a08a54' : pickA(['#4d6e3a', '#587a40', '#46663a']), tx + Math.cos(a) * 1.2, h + .4 - droop * .8, Math.sin(a) * 1.2, 1.05, 2.5, .22, Math.PI / 2 + droop, Math.PI / 2 - a, 0);
  }
}
export function magnolia(s, x){
  fr(s, x); const h = rr(7, 10);
  P('cyl5', '#5a5650', 0, 1, 0, .25, 2, .25);
  for (let i = 0; i < 4; i++){ const t = i / 4, r = (1 - t) * 2.6 + .8; P('spray', pickA(['#2b4a26', '#2f5228', '#284522']), rr(-.3, .3), 1.8 + t * (h - 2), rr(-.3, .3), r, 1.7, r, 0, rng() * 3, 0); }
}
export function pine(s, x){
  fr(s, x); const h = rr(13, 18);
  seg('#6a5040', 0, 0, 0, rr(-.4, .4), h, rr(-.4, .4), .22, .14, 'trunk');
  for (let i = 0; i < 4; i++) P('spray', pickA(['#3f5a30', '#46622f']), rr(-1.5, 1.5), h + rr(-1.5, .8), rr(-1.5, 1.5), rr(1.2, 2), rr(.6, .9), rr(1.2, 2));
}
export function cedar(s, x, r = 1.6){ fr(s, x); P('blob', pickA(['#2f4628', '#35502c']), 0, r * .9, 0, r, r, r, 0, rng() * 3, 0); }
export function shrub(x, y, z, r = .6){ P('blob', pickA(['#3c5a2c', '#47682f', '#34502a', '#55703a']), x, y + r * .5, z, r, r * .75, r, 0, rng() * 3, 0); }
// Hedge along local z from z0 to z1 at local x (call after fr()).
export function hedge(x, z0, z1, h = 1.2, w = .9){ P('box', '#34502a', x, h / 2, (z0 + z1) / 2, w, h, Math.abs(z1 - z0)); for (let z = Math.min(z0, z1) + .6; z < Math.max(z0, z1); z += 1.3) P('blob', '#3c5a2c', x + rr(-.1, .1), h, z, w * .6, .35, .8); }
// Distant tree line so the neighborhood doesn't end at the last lot.
export function backdrop(s, x){ fr(s, x); const r = rr(3, 6), c = pickA(['#3d5530', '#36502c', '#455e34', '#4b6438']); const y = r * .9 + rr(1, 4); P('spray', c, 0, y, 0, r, r * .8, r, 0, rng() * 3, 0); P('spray', '#587240', rr(-1, 1) * r * .4, y + r * .45, rr(-1, 1) * r * .4, r * .6, r * .45, r * .6, 0, rng() * 3, 0); if (rng() < .3) P('cyl5', '#4a4038', 0, 1.5, 0, .3, 3, .3); }
