// Food and drink pickups. Adam (Dec 2026) found a street full of them "way too much": they are rare
// landmark bonuses now, ONE item right as you pass the place it comes from (level.treats), worth
// BONUS points. They are never in a street's random pool. makeTreat() builds the model.
// Generic labels only, no real brands. Models are about 1.2 m tall so they read at the game's low resolution.
import * as THREE from 'three';
import { mk, matOf, ctex, texMat, SPECIAL } from '../render/materials.js';

export const BONUS = 500;
export const TREATS = {
  ipa:        { name:'COLD IPA',        col:'#ffd23a', notes:[784, 988, 1175] },
  ale:        { name:'AMBER ALE',       col:'#ffb066', notes:[698, 880, 1047] },
  taco:       { name:'TACO',            col:'#ffd23a', notes:[659, 523, 880] },
  peanuts:    { name:'BOILED PEANUTS',  col:'#e8c89a', notes:[523, 659, 880] },
  softserve:  { name:'SOFT SERVE',      col:'#fff4e0', notes:[880, 1047, 1319] },
  bushwacker: { name:'BUSHWACKER',      col:'#f2dcb8', notes:[659, 880, 1175] },
  snapper:    { name:'BLACKENED SNAPPER', col:'#ff8a7a', notes:[659, 523, 880] },
  mullet:     { name:'MULLET',          col:'#cfe9ef', notes:[659, 523, 880], pts:250 },   // shelved streets
  waffle:     { name:'WAFFLES',         col:'#ffd23a', notes:[659, 784, 659], pts:200 }
};

// Extra shapes the shared primitives don't have: open tube (labels), tapered cup, half sphere, half disc.
const G = {
  tube: new THREE.CylinderGeometry(1, 1, 1, 12, 1, true),
  cup: new THREE.CylinderGeometry(1, .72, 1, 10),
  cupTube: new THREE.CylinderGeometry(1, .72, 1, 12, 1, true),
  dome: new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  half: new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2),   // half disc in the xy plane, round side down
  round: new THREE.CylinderGeometry(1, 1, 1, 12)
};
function add(geo, col, sx, sy, sz, x, y, z, parent){ const m = new THREE.Mesh(G[geo], matOf(col)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; }

// Wrap-around label: the words are drawn twice so they read from both sides as the pickup turns.
function label(key, bg, fg, text, deco, once){
  const k = 'treat_' + key;
  if (!SPECIAL[k]) texMat(k, ctex(128, 32, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (deco) deco(g, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let px = 24; g.font = `bold ${px}px "Arial Black", Impact, sans-serif`; while (g.measureText(text).width > (once ? 118 : 58) && px > 8){ px--; g.font = `bold ${px}px "Arial Black", Impact, sans-serif`; }
    for (const x of once ? [64] : [32, 96]) g.fillText(text, x, h / 2 + 1);
  }));
  return k;
}
const stripes = (c, ys) => (g, w) => { g.fillStyle = c; for (const y of ys) g.fillRect(0, y, w, 3); };

const BUILD = {
  // tall craft can, green label
  ipa(g){
    add('round', '#c9ccd2', .21, .64, .21, 0, 0, 0, g); add('tube', label('ipa', '#1f7a3c', '#fff6c8', 'IPA', stripes('#f2c21a', [1, 28])), .215, .46, .215, 0, -.02, 0, g);
    add('round', '#e4e6ea', .17, .05, .17, 0, .34, 0, g); add('round', '#9a9da4', .15, .02, .15, 0, .375, 0, g); mk('box', '#c9ccd2', .07, .02, .12, 0, .39, .03, g);
  },
  // brown longneck, cream label, gold cap
  ale(g){
    add('round', '#5a2f12', .19, .44, .19, 0, -.14, 0, g); mk('cone', '#5a2f12', .19, .2, .19, 0, .18, 0, g); add('round', '#5a2f12', .07, .26, .07, 0, .28, 0, g);
    add('round', '#e8b020', .085, .05, .085, 0, .43, 0, g); add('tube', label('ale', '#f2e6c4', '#8a2a1a', 'ALE', stripes('#8a2a1a', [1, 28])), .195, .26, .195, 0, -.14, 0, g);
    add('tube', '#e8b020', .075, .06, .075, 0, .33, 0, g);
  },
  // hard shell, meat, lettuce, tomato, cheese
  taco(g){
    const t = new THREE.Group(); t.rotation.z = .12; g.add(t);
    for (const s of [-1, 1]){ const sh = add('half', '#e8b23a', .42, .42, .035, 0, .14, s * .1, t); sh.rotation.z = Math.PI; sh.rotation.x = s * .2; }
    mk('box', '#d09a2a', .4, .05, .14, 0, -.25, 0, t);
    mk('box', '#6a3a1e', .7, .14, .15, 0, .06, 0, t);
    for (const [x, y, c, r] of [[-.3, .2, '#4fae3a', .1], [-.14, .24, '#6cc84a', .11], [.03, .22, '#4fae3a', .1], [.2, .25, '#6cc84a', .11], [.33, .2, '#4fae3a', .09]]) mk('ico', c, r, r * .8, .11, x, y, 0, t);
    for (const [x, z] of [[-.22, .03], [.1, -.03], [.28, .02]]) mk('box', '#e0342a', .08, .08, .08, x, .3, z, t).rotation.y = x * 5;
    for (const [x, z] of [[-.08, -.02], [.18, .03], [-.3, 0]]) mk('box', '#ffd23a', .12, .03, .03, x, .32, z, t).rotation.y = x * 9;
  },
  // foam cup of boiled peanuts
  peanuts(g){
    add('cup', '#f4f2ea', .25, .5, .25, 0, -.08, 0, g); add('tube', label('peanuts', '#f8e9c0', '#b02a1a', 'PEANUTS', stripes('#b02a1a', [2, 27])), .252, .24, .252, 0, .02, 0, g);
    add('round', '#6a4a2a', .23, .03, .23, 0, .17, 0, g);
    for (const [x, y, z, r] of [[-.1, .22, .04, 0], [.09, .23, -.05, 1.1], [0, .29, .02, 2.1], [.02, .22, .13, .6], [-.05, .23, -.12, 2.6], [.13, .21, .09, 1.7]]){ const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = r; g.add(p); mk('sph', '#c9a26a', .055, .05, .06, 0, 0, -.045, p); mk('sph', '#c9a26a', .055, .05, .06, 0, 0, .045, p); mk('sph', '#b89058', .042, .04, .05, 0, 0, 0, p); }
  },
  // generic soft-serve cone with a swirl
  softserve(g){
    const c = mk('cone', '#d9a55a', .17, .44, .17, 0, -.22, 0, g); c.rotation.x = Math.PI; add('round', '#e3b46a', .19, .08, .19, 0, .02, 0, g);
    for (const [y, c2] of [[-.12, '#b98a44'], [-.22, '#b98a44']]) add('tube', c2, .13 + (y + .22) * .35, .015, .13 + (y + .22) * .35, 0, y, 0, g);
    let y = .1; for (const [r, h] of [[.24, .1], [.2, .09], [.155, .085], [.11, .08]]){ add('round', '#fff8ea', r, h, r, 0, y, 0, g).rotation.y = y * 9; add('round', '#e9dfc8', r * .8, .02, r * .8, 0, y + h / 2, 0, g); y += h + .012; }
    mk('cone', '#fff8ea', .07, .16, .07, .02, y + .04, 0, g).rotation.z = -.35;
  },
  // frozen bushwacker: creamy, dark rum floater, whipped top, cherry, straw
  bushwacker(g){
    add('cup', '#d9b98c', .22, .5, .22, 0, -.1, 0, g); add('tube', '#5a2e14', .222, .08, .222, 0, .1, 0, g); add('tube', '#f6ead2', .2, .05, .2, 0, -.2, 0, g).scale.set(.185, .05, .185);
    add('tube', '#f6ead2', .2, .04, .2, 0, -.06, 0, g).scale.set(.2, .04, .2);
    add('round', '#fffaf0', .2, .06, .2, 0, .18, 0, g); add('dome', '#fffaf0', .16, .14, .16, 0, .2, 0, g); mk('sph', '#d81e2c', .07, .07, .07, .03, .36, .02, g); mk('box', '#3a7a2a', .012, .1, .012, .05, .44, .02, g).rotation.z = -.4;
    add('round', '#1a1a1a', .024, .46, .024, -.11, .34, 0, g).rotation.z = .2; for (const [x, z] of [[.08, -.07], [-.04, .09], [.1, .08]]) mk('box', '#7a4a22', .02, .02, .02, x, .29, z, g);
  },
  // whole red snapper, blackened, on a plate with lemon (plate tipped up so it reads from the saddle)
  snapper(g){
    // the fish is on both faces of the plate, so it never turns a blank back to the rider
    const pl = new THREE.Group(); pl.rotation.x = -1.05; g.add(pl);
    add('round', '#f4f2ec', .5, .03, .36, 0, 0, 0, pl); add('round', '#dcd8cc', .4, .034, .27, 0, 0, 0, pl);
    for (const side of [0, 1]){ const p = new THREE.Group(); p.rotation.x = side * Math.PI; pl.add(p);
      mk('sph', '#d8473a', .34, .06, .14, -.02, .04, 0, p); mk('sph', '#f0a090', .3, .05, .08, -.02, .035, .07, p);
      const tl = mk('cone', '#c23a30', .13, .2, .04, .39, .04, 0, p); tl.rotation.z = Math.PI / 2; tl.scale.set(.13, .2, .04); tl.rotation.x = Math.PI / 2;
      mk('box', '#c23a30', .22, .03, .06, -.03, .05, -.14, p); mk('sph', '#ffffff', .035, .03, .035, -.26, .08, .03, p); mk('sph', '#111111', .018, .03, .018, -.262, .09, .03, p);
      for (const x of [-.12, -.02, .08, .18]) mk('box', '#2a1a14', .035, .02, .2, x, .095, 0, p).rotation.y = .5;
      const l = add('round', '#ffe14a', .09, .03, .09, .28, .035, .2, p); l.rotation.z = .3; add('round', '#fff3a0', .06, .034, .06, .28, .037, .2, p).rotation.z = .3;
      for (const [x, z] of [[-.3, -.2], [-.36, .16]]) mk('ico', '#3f9a3a', .05, .03, .05, x, .03, z, p);
    }
  },
  // kept for the shelved streets (Gadsden, Bayview)
  mullet(g){ mk('ico', '#8c96a0', .5, .16, .16, 0, 0, 0, g); mk('cone', '#6f7983', .14, .25, .05, .55, 0, 0, g).rotation.z = Math.PI / 2; },
  waffle(g){ mk('cyl', '#e0a83a', .32, .08, .32, 0, 0, 0, g).rotation.x = Math.PI / 2; mk('box', '#b07820', .5, .04, .04, 0, .1, .06, g); mk('box', '#b07820', .5, .04, .04, 0, -.1, .06, g); }
};

export function makeTreat(t){ const g = new THREE.Group(), b = new THREE.Group(); b.scale.setScalar(1.6); g.add(b); BUILD[t](b); return g; }
