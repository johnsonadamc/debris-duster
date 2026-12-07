// The ride into Fort Pickens ends in a sunset (Adam: "riding into a beautiful sunset... right to the end of the level").
// A second sky dome fades in over the day sky as the rider nears the fort, the light turns low and gold and comes from
// ahead, the haze warms, and the sun lays a path of light on the water. The sun keeps to the rider's heading, so it is
// still ahead after the road turns north to the bay.
import * as THREE from 'three';
import { W, G } from '../../state.js';
import { cam, scene } from '../../render/renderer.js';
import { at, tp, tf } from '../../world/track.js';
import { tex } from '../12th-avenue/kit.js';
import { sAt } from './route.js';

const EL = .2;                                  // sun height above the horizon at full sunset (radians)
let dome = null, path = null, s0 = 0, s1 = 1, base = null;
const az = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _c = new THREE.Color();
const COL = { fog:new THREE.Color('#efb288'), sky:new THREE.Color('#ffd4b0'), gnd:new THREE.Color('#9a8488'), sun:new THREE.Color('#ffb066'), sea:new THREE.Color('#3c5c84'), glow:new THREE.Color('#5c3226') };

export function makeSunset(day, daySun){
  const t = tex(1024, 512, (g, w, h) => {
    const H = h / 2, gr = g.createLinearGradient(0, 0, 0, H);
    for (const [k, c] of [[0, '#1b2350'], [.3, '#3f3874'], [.55, '#8a4a80'], [.72, '#d8607a'], [.86, '#f58e4c'], [.95, '#ffc56a'], [1, '#ffe3a2']]) gr.addColorStop(k, c);
    g.fillStyle = gr; g.fillRect(0, 0, w, H);
    const side = g.createLinearGradient(0, 0, w, 0);                                      // away from the sun the sky stays cool
    for (const [k, a] of [[0, .62], [.24, .3], [.4, 0], [.6, 0], [.76, .3], [1, .62]]) side.addColorStop(k, `rgba(34,40,92,${a})`);
    g.fillStyle = side; g.fillRect(0, 0, w, H);
    const sy = H - 21, glow = g.createRadialGradient(w / 2, sy, 4, w / 2, sy, 190);
    for (const [k, c] of [[0, 'rgba(255,250,220,1)'], [.12, 'rgba(255,224,150,.85)'], [.4, 'rgba(255,170,90,.42)'], [1, 'rgba(255,140,90,0)']]) glow.addColorStop(k, c);
    g.fillStyle = glow; g.fillRect(w / 2 - 200, sy - 190, 400, 380);
    // long flat clouds: plum on top, lit rose and gold from underneath, brighter toward the sun
    for (let i = 0; i < 150; i++){
      const cx = Math.random() * w, cy = H * (.34 + Math.random() * .6), s = (2 + Math.random() * 4.5) * (1.5 - cy / H), near = Math.max(0, 1 - Math.abs(cx - w / 2) / (w * .34));
      for (let k = 0; k < 6; k++){ const x = cx + (Math.random() - .5) * s * 11, y = cy + (Math.random() - .5) * s * .7, rx = s * (2.6 + Math.random() * 3), ry = s * .42;
        g.fillStyle = near > .5 ? 'rgba(150,84,112,.5)' : 'rgba(84,70,124,.5)'; g.beginPath(); g.ellipse(x, y - ry * .35, rx, ry, 0, 0, 7); g.fill();
        g.fillStyle = `rgba(255,${150 + near * 70 | 0},${96 + near * 50 | 0},${.5 + near * .4})`; g.beginPath(); g.ellipse(x, y + ry * .45, rx * .92, ry * .5, 0, 0, 7); g.fill(); }
    }
    g.fillStyle = '#fff8dc'; g.beginPath(); g.ellipse(w / 2, sy, 11, 8, 0, 0, 7); g.fill();
    const low = g.createLinearGradient(0, H, 0, h); low.addColorStop(0, '#eeb088'); low.addColorStop(.25, '#a8809a'); low.addColorStop(1, '#4a4c72'); g.fillStyle = low; g.fillRect(0, H, w, H);
  });
  t.wrapS = THREE.RepeatWrapping;
  dome = new THREE.Mesh(new THREE.SphereGeometry(372, 32, 16), new THREE.MeshBasicMaterial({map:t, side:THREE.BackSide, fog:false, depthWrite:false, transparent:true, opacity:0}));
  dome.renderOrder = -.5; dome.frustumCulled = false; dome.userData.noShadow = true; dome.visible = false; W.LG.add(dome);
  const pt = tex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 2){ const k = y / h, n = 5 + k * 8; for (let i = 0; i < n; i++){ const half = w * (.07 + (1 - k) * .4), x = w / 2 + (Math.random() - .5) * 2 * half; g.fillStyle = `rgba(255,${205 + Math.random() * 40 | 0},150,${(.16 + k * .6) * Math.random()})`; g.fillRect(x, y, 2 + Math.random() * 7, 1.5); } } });
  path = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:pt, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  path.scale.set(46, 1, 400); path.renderOrder = 2; path.frustumCulled = false; path.userData.noShadow = true; path.visible = false; W.LG.add(path);
  s0 = sAt(8.72); s1 = sAt(9.14); az.set(0, 0, 0);
  const sea = W.pbWater && W.pbWater.material;
  base = { fog:new THREE.Color(day.fog), sky:new THREE.Color(day.hemi[0]), gnd:new THREE.Color(day.hemi[1]), hi:day.hemi[2], sun:new THREE.Color(day.sun[0]), si:day.sun[1], dir:daySun.clone(), sea:sea && sea.color.clone(), glow:sea && sea.emissive.clone() };
}
// 0 = day, 1 = full sunset, by where the rider is.
export const sunsetAt = s => { const k = Math.min(1, Math.max(0, (s - s0) / Math.max(1, s1 - s0))); return k * k * (3 - 2 * k); };

export function tickSunset(dt = .016){
  if (!dome || !base) return; const k = W.sv && W.sv.day ? 0 : sunsetAt(G.ps), hemi = W.hemi, sun = W.sun;
  at(G.ps); if (az.lengthSq() < .5) az.set(tf.x, 0, tf.z); else az.lerp(_t.set(tf.x, 0, tf.z), 1 - Math.exp(-Math.min(.1, dt) * 2.4)); az.y = 0; az.normalize();
  dome.visible = path.visible = k > .002; dome.material.opacity = k; dome.position.copy(cam.position); dome.rotation.y = Math.atan2(-az.z, az.x);
  path.material.opacity = k * .85; path.position.set(cam.position.x + az.x * 214, .16, cam.position.z + az.z * 214); path.rotation.y = Math.atan2(az.x, az.z);
  if (scene.fog) scene.fog.color.copy(base.fog).lerp(COL.fog, k);
  hemi.color.copy(base.sky).lerp(COL.sky, k); hemi.groundColor.copy(base.gnd).lerp(COL.gnd, k); hemi.intensity = base.hi + (1.5 - base.hi) * k;
  sun.color.copy(base.sun).lerp(COL.sun, k); sun.intensity = base.si + (2.4 - base.si) * k;
  _d.set(az.x * Math.cos(EL), Math.sin(EL), az.z * Math.cos(EL)).multiplyScalar(k).addScaledVector(base.dir, 1 - k).normalize();
  _t.copy(tp).addScaledVector(tf, 18); sun.position.copy(_t).addScaledVector(_d, 70);
  const sea = W.pbWater && W.pbWater.material; if (sea && base.sea){ sea.color.copy(base.sea).lerp(COL.sea, k); sea.emissive.copy(base.glow).lerp(COL.glow, k); }
}
