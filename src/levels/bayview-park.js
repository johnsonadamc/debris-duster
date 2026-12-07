// Bayview Park: closed hill loop over Bayou Texar. Adds the red flag, drops labels,
// and is the ONLY level with the hoodie singer (Adam's call).
const loopPts = [];
for (let k = 0; k < 18; k++){ const a = k / 18 * Math.PI * 2; loopPts.push([72 * Math.cos(a) + 7 * Math.sin(3 * a), -52 * Math.sin(a), 3.2 + 3 * Math.sin(2 * a + .6)]); }

export default {
  name:'BAYVIEW PARK', hood:'LOOP OVER BAYOU TEXAR', kind:'park', rh:2.7, speed:8.5, flags:[0,1,2,3], labels:false, closed:true,
  pts:loopPts,
  sky:'#e7a27a', fog:['#d9987a',26,150], hemi:['#ffd8b8','#3a4a2a',1.0], sun:['#ffb070',1.05],
  piles:{limbs:4,fronds:2,trunk:3,linetree:1,fence:2,drywall:1,fridge:1}, haz:{limb:3,puddle:2}, pg:[14,20], hg:[24,34], singers:2, joggers:4,
  pups:['tea','battery','jet','waffle'],
  lines:['UP THE HILL, DOWN TO THE WATER.','THE JOGGERS ARE ALREADY BACK.'],
  learn:'NEW: RED FLAG FOR THE CRANE CREW: TRUNKS TOO BIG FOR THE CLAW AND TREES ON LINES. NO MORE LABELS. WATCH FOR THE GUY IN THE HOODIE. HE CANNOT HEAR YOU.'
};
