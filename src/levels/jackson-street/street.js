// W Jackson St itself: a cracked two-lane with a double yellow line, curbs, patchy sidewalks, the lettered
// cross streets, dark signals at the big roads, wood power poles with the tall concrete transmission poles
// of the east end, and the railroad crossing by Citrus St.
import * as THREE from 'three';
import { rng, rr } from '../../rng.js';
import { frame } from '../../world/track.js';
import { FR } from '../../render/batch.js';
import { P, seg, fr, strip, TX, ROADV, signMat } from '../12th-avenue/kit.js';
import { quad, texMat, spans, edge } from '../12th-avenue/street.js';
import { sAt, stopAt, RAIL } from './route.js';

// Sidewalks as the drive saw them: both sides in the old grid, the south one gives out past Marlboro St,
// the north one at the tracks.
export const hasWalk = (k, sd) => sd < 0 ? k < 77 : k < 99;
// Frontage spans between intersections for one side (a street that only goes south leaves the north side whole).
export function sideSpans(XS, len, sd){ return spans(XS.filter(x => !x.side || x.side === sd), len); }

const blade = name => signMat('blade:' + name, 256, 40, (g, w, h) => { g.fillStyle = '#16703a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = `bold ${name.length > 14 ? 18 : 24}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 1); });

export function buildStreet({rh, len, XS}){
  const E = edge(rh), asph = texMat('asph');
  strip(-40, len + 60, -rh, rh, 0, '#ffffff', TX.road, 1, ROADV);                        // the road: one mesh, curb to curb
  for (const sd of [-1, 1]){
    strip(-40, len + 60, sd * E.walk1, sd * 80, .05, '#ffffff', TX.grass, 10, 10);       // lawns under everything
    for (const sp of sideSpans(XS, len, sd)){
      // each span is cut where the sidewalk starts or stops
      let a = sp.a; const cut = [77, 99].map(k => sAt(k)).filter(s => s > sp.a + 1 && s < sp.b - 1);
      for (const b of [...cut, sp.b]){
        const walk = hasWalk(stopAt((a + b) / 2), sd);
        strip(a, b, sd * rh, sd * E.curb, .14, '#b3b1a8');
        strip(a, b, sd * E.curb, sd * E.walk0, .1, '#ffffff', walk ? TX.grass : TX.sand, 1, 4);     // no walk: a sandy shoulder
        strip(a, b, sd * E.walk0, sd * E.walk1, walk ? .12 : .09, '#ffffff', walk ? TX.walk : TX.grass, 1, 4);
        a = b;
      }
    }
  }
  // double yellow down the middle, worn white edge lines
  for (const sp of spans(XS.filter(x => !x.side), len)){
    const a = Math.max(0, sp.a), b = Math.min(len + 40, sp.b); if (b <= a) continue;
    strip(a, b, -.2, -.08, .013, '#cfa838'); strip(a, b, .08, .2, .013, '#cfa838');
    strip(a, b, -rh + .3, -rh + .42, .013, '#cfcfc6'); strip(a, b, rh - .42, rh - .3, .013, '#cfcfc6');
  }
  for (const x of XS){
    for (const sd of [-1, 1]){
      if (x.side && x.side !== sd) continue;
      quad(x.s, sd * rh, sd * 80, -x.hw, x.hw, .075, asph, 6);
      fr(x.s, 0);
      for (const zz of [-1, 1]){ P('box', '#b3b1a8', sd * (rh + 40), .1, zz * (x.hw + .1), 80, .12, .2); P('box', '#c9c6bd', sd * (E.walk0 + 38), .11, zz * (x.hw + 2.6), 76, .04, 1.4); }
      if (!x.signal){ P('box', '#dcdad0', sd * (rh + 1.2), .09, (sd > 0 ? -1 : 1) * x.hw / 2, .45, .01, x.hw * .9); P('box', '#cfa838', sd * (rh + 30), .085, 0, 50, .01, .12); }
      // street-name blades and the side street's stop sign (a few bent by the wind)
      const s = x.s - sd * (x.hw + 1.4); fr(s, sd * (rh + 1.1));
      P('cyl', '#9ea2a6', 0, 1.6, 0, .04, 3.2, .04); P('box', blade(x.name), 0, 3.05, 0, 1.7, .26, .03); P('box', blade('W JACKSON ST'), 0, 3.32, 0, .03, .26, 1.7);
      if (!x.big) P('cyl', 'stop', sd * .05, 2.2, 0, .38, .03, .38, 0, 0, sd * Math.PI / 2 + (rng() < .25 ? rr(-.3, .3) : 0));
    }
    if (x.signal){
      fr(x.s, 0);
      for (const zz of [-1, 1]) for (let k = -rh + .4; k < rh; k += 1.1) P('box', '#dcdad0', k, .016, zz * (x.hw + 1.6), .55, .01, 2.6);
      P('box', '#dcdad0', rh / 2, .016, x.hw + 3.3, rh, .01, .45); P('box', '#dcdad0', -rh / 2, .016, -x.hw - 3.3, rh, .01, .45);
      signal(x, rh);
    }
  }
  poles(rh, len, E, XS);
  railCrossing(sAt(RAIL), rh, E);
  for (const [k, sd, t] of [[19, 1, 'spd30'], [46, 1, 'spd30'], [111, 1, 'spd30'], [23, 1, 'ped'], [33, -1, 'school']]){ fr(sAt(k) + 3, sd * (rh + 1.4)); P('cyl', '#9ea2a6', 0, 1.2, 0, .035, 2.4, .035); P('box', t, 0, 2.2, 0, .62, t === 'spd30' ? .75 : .62, .03, 0, 0, t === 'spd30' ? 0 : Math.PI / 4); }
}

// Mast-arm signals, dark since the storm, with a temporary stop sign on a tripod in each approach lane.
function signal(x, rh){
  for (const [sd, zz] of [[1, 1], [-1, -1]]){
    fr(x.s + zz * (x.hw + 2.2), sd * (rh + 1.6));
    P('cyl', '#8f9396', 0, 3.6, 0, .17, 7.2, .17); P('cyl', '#8f9396', -sd * 4.2, 6.9, 0, .09, 8.4, .09, 0, 0, Math.PI / 2);
    for (const k of [1.8, 4.8, 7.4]){ const tw = rng() < .3 ? rr(.3, .7) : 0, ry = zz > 0 ? 0 : Math.PI; P('box', '#d4a62a', -sd * k, 6.2, 0, .38, 1.15, .32, tw, ry, 0); for (const j of [-.36, 0, .36]) P('cyl', '#2a2a2a', -sd * k, 6.2 + j, (ry ? -1 : 1) * .17, .11, .06, .11, Math.PI / 2, ry, 0); }
    P('box', blade(x.name), -sd * 6, 7.25, 0, 2.6, .4, .04);
    P('cyl', '#8f9396', 0, 8.6, 0, .1, 2.8, .1); P('cyl', '#8f9396', -sd * 1.4, 9.9, 0, .06, 2.8, .06, 0, 0, Math.PI / 2); P('box', '#c8ccd0', -sd * 2.8, 9.85, 0, .9, .14, .4);   // street light on the mast
  }
  for (const sd of [1, -1]){ fr(x.s + sd * (x.hw + 4.6), sd * 1.7); P('cyl', '#333333', 0, .55, 0, .03, 1.1, .03); P('box', '#e8742a', 0, .05, 0, .9, .1, .9, 0, .8, 0); P('cyl', 'stop', 0, 1.35, 0, .38, .03, .38, Math.PI / 2, sd > 0 ? 0 : Math.PI, 0); }
}

// Wood poles both sides in the old grid, south side only west of Pace; some lean, as they did after the storm.
// The east end also carries a line of tall concrete transmission poles along the south curb (stops 3 to 20).
const IDM = new THREE.Matrix4();
function wire(a, b, sag, r){ FR.copy(IDM); let p0 = a; for (let i = 1; i <= 4; i++){ const t = i / 4, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; seg('#1b1b1b', p0.x, p0.y, p0.z, p.x, p.y, p.z, r, r, 'cyl5'); p0 = p; } }
function poles(rh, len, E, XS){
  const both = sAt(29);
  for (const sd of [-1, 1]){
    let prev = null;
    for (const sp of sideSpans(XS, len, sd)) for (let s = Math.max(4, sp.a + 2); s < Math.min(len + 30, sp.b - 1); s += 15){
      if (sd > 0 && s > both){ prev = null; continue; }
      if (Math.abs(s - sAt(RAIL)) < 9){ prev = null; continue; }
      const lean = rng() < .28 ? rr(-.26, .26) : rr(-.03, .03); fr(s, sd * (E.walk1 + .5));
      P('taper', '#6a5a46', 0, 5, 0, .17, 10, .17, lean, 0, 0);
      const ty = 9.4 * Math.cos(lean), tz = -9.4 * Math.sin(lean);
      P('box', '#5e4e3a', 0, ty, tz, 2.4, .12, .12, lean); for (const k of [-1.05, 0, 1.05]) P('cyl', '#cfd6d8', k, ty + .15, tz, .05, .18, .05);
      if (rng() < .35) P('cyl', '#8e9497', sd * -.35, ty - 1.4, tz, .28, .9, .28);
      if (rng() < .3){ P('cyl', '#9ea2a6', -sd * 1.2, ty - 2.2, tz, .04, 2.6, .04, 0, 0, Math.PI / 2); P('box', '#55585c', -sd * 2.5, ty - 2.3, tz, .6, .12, .3); }
      const tops = [-1.05, 0, 1.05].map(k => new THREE.Vector3(k, ty + .22, tz).applyMatrix4(FR)), low = new THREE.Vector3(0, ty - 2.8, tz).applyMatrix4(FR), low2 = new THREE.Vector3(0, ty - 3.4, tz).applyMatrix4(FR);
      const cur = [...tops, low, low2];
      if (prev) for (let k = 0; k < 5; k++) wire(prev[k], cur[k], k < 3 ? .45 : .8, k >= 3 ? .03 : .018);
      prev = cur;
    }
  }
  let prev = null;
  for (let s = sAt(3) + 4; s < sAt(20); s += 46){
    fr(s, -(E.curb + .9)); P('taper', '#b9b6ac', 0, 9, 0, .34, 18, .34);
    const arms = [15.2, 16.4, 17.6].map((y, i) => { P('box', '#8f9396', (i % 2 ? .7 : -.7), y, 0, 1.4, .1, .1); P('cyl', '#5a6a70', (i % 2 ? 1.3 : -1.3), y - .3, 0, .07, .6, .07); return new THREE.Vector3((i % 2 ? 1.3 : -1.3), y - .6, 0).applyMatrix4(FR); });
    if (prev) arms.forEach((a, i) => wire(prev[i], a, 1.2, .03));
    prev = arms;
  }
}

// The railroad crossing: one track running across at an angle, concrete panels between the rails, ballast to
// either side, crossbucks, and a cantilever signal on the south side (dark, gates up: the power is out).
function railCrossing(s, rh, E){
  const A = .62;                                 // the track's angle to the road
  fr(s, 0, 0, A);
  P('box', '#9a968c', 0, .03, 0, (rh * 2 + 3) / Math.cos(A), .1, 2.7);                                // crossing panels: a solid slab, slightly proud of the asphalt
  for (const sd of [-1, 1]) P('box', '#7c776c', sd * (60 + rh / Math.cos(A) + 1.5), .06, 0, 120, .2, 3.4);     // ballast beyond the road
  for (const z of [-.72, .72]) P('box', '#6a625a', 0, .13, z, 260, .12, .08);
  for (const sd of [-1, 1]) for (let x = rh / Math.cos(A) + 2; x < 120; x += .9) P('box', '#4a3e34', sd * x, .12, 0, .24, .1, 2.5);
  // stop bars and the big X on the pavement, before the tracks in each direction
  for (const [d, x] of [[-9, rh / 2], [9, -rh / 2]]){ fr(s + d, x); P('box', '#dcdad0', 0, .016, 0, rh - .6, .01, .5); fr(s + d * 2.4, x); for (const r of [.5, -.5]) P('box', '#dcdad0', 0, .016, 0, .3, .01, 4.4, 0, r, 0); }
  for (const sd of [-1, 1]){
    fr(s - sd * 6.5, sd * (rh + 1.6));
    P('cyl', '#c8ccd0', 0, 2.1, 0, .09, 4.2, .09);
    for (const r of [.8, -.8]) P('box', '#f2f2ee', 0, 3.7, 0, 1.9, .26, .05, 0, 0, r);
    for (const k of [-1, 1]){ P('cyl', '#1a1a1c', k * .45, 2.7, .08, .2, .1, .2, Math.PI / 2); P('cyl', '#5a1414', k * .45, 2.7, .14, .13, .04, .13, Math.PI / 2); }
    P('box', '#1a1a1c', 0, 2.7, 0, 1.1, .08, .08);
    P('box', '#c8282a', -sd * .2, 4.3, .2, .1, 5.6, .14, 0, 0, sd * .06); for (let k = 0; k < 4; k++) P('box', '#f2f2ee', -sd * (.2 + k * .02), 2.4 + k * 1.3, .2, .11, .5, .15, 0, 0, sd * .06);   // gate arm, raised
    P('box', '#8f9396', sd * 1.3, .7, 1.2, .9, 1.4, .7);                                             // equipment cabinet
  }
  fr(s + 6.5, -(rh + 1.6)); P('cyl', '#c8ccd0', 0, 3.4, 0, .12, 6.8, .12); P('box', '#c8ccd0', rh * .5 + .8, 6.6, 0, rh + 1.6, .16, .16);
  for (const x of [rh * .5, rh + .6]) for (const k of [-1, 1]){ P('cyl', '#1a1a1c', x + k * .4, 6.1, .08, .2, .1, .2, Math.PI / 2); P('cyl', '#5a1414', x + k * .4, 6.1, .14, .13, .04, .13, Math.PI / 2); }
}
