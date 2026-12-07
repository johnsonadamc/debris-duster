// Scenic Highway: on the bluffs over the bay. Mixed piles (no flag) and washouts.
export default {
  name:'SCENIC HIGHWAY', hood:'ON THE BLUFFS', kind:'scenic', rh:5, speed:12, flags:[0,1,2,3], labels:false, mixed:true,
  pts:[[0,0,0],[-8,-90,.6],[6,-180,1.4],[-10,-270,.8],[2,-360,1.8],[-14,-460,1],[-2,-560,.4],[-12,-650,1.2]],
  sky:'#8fb3cf', fog:['#9dbad0',30,170], hemi:['#e6f0f8','#4a5a3a',1.05], sun:['#ffffff',1.0],
  piles:{limbs:4,fronds:3,fence:1,drywall:1,awning:2,fridge:1,washer:1,trunk:3,linetree:2,mixed:3}, haz:{limb:3,line:2,truck:1,puddle:2,washout:3}, pg:[11,17], hg:[18,26], singers:0, joggers:0,
  pups:['tea','battery','jet','mullet','mullet'],
  lines:['THE BAY BRIDGE IS CLOSED.','SCENIC IS THE WAY THROUGH.'],
  learn:'NEW: MIXED PILES (LIMBS + DRYWALL + FRIDGE) GET NO FLAG. RIDE PAST FOR A BONUS. WATCH FOR WASHOUTS.'
};
