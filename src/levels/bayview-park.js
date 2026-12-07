// Bayview Park: closed hill loop over Bayou Texar. Still two flags; adds mixed piles (no flag), drops labels,
// and is the ONLY level with the hoodie singer (Adam's call).
const loopPts = [];
for (let k = 0; k < 18; k++){ const a = k / 18 * Math.PI * 2; loopPts.push([72 * Math.cos(a) + 7 * Math.sin(3 * a), -52 * Math.sin(a), 3.2 + 3 * Math.sin(2 * a + .6)]); }

export default {
  name:'BAYVIEW PARK', hood:'LOOP OVER BAYOU TEXAR', kind:'park', rh:2.7, speed:8.5, flags:[0,1], labels:false, closed:true,
  pts:loopPts,
  sky:'#e7a27a', fog:['#d9987a',26,150], hemi:['#ffd8b8','#3a4a2a',1.0], sun:['#ffb070',1.05],
  piles:{limbs:4,fronds:2,logs:3,shrubs:1,fence:2,drywall:1,furniture:1,mixed:2}, haz:{limb:2,puddle:1,flood:2,dog:2,pothole:1},
  events:[{t:'squall', at:.45}], pg:[14,20], hg:[24,34], singers:2, joggers:4,
  pups:['tea','battery','jet','waffle'],
  lines:['UP THE HILL, DOWN TO THE WATER.','THE JOGGERS ARE ALREADY BACK.'],
  learn:'NEW: NO MORE LABELS. MIXED PILES (LIMBS + DRYWALL + JUNK) GET NO FLAG: RIDE PAST FOR A BONUS. CUT LOGS ARE STILL GREEN. FLOODED LOW SPOTS DRAIN YOUR BOOST, DOGS ARE LOOSE, AND A SQUALL IS COMING. WATCH FOR THE GUY IN THE HOODIE. HE CANNOT HEAR YOU.'
};
