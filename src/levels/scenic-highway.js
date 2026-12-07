// Scenic Highway: on the bluffs over the bay. Adds the one extra flag (red, crane crew), washouts, crews and a flagger.
export default {
  name:'SCENIC HIGHWAY', hood:'ON THE BLUFFS', kind:'scenic', rh:5, speed:12, flags:[0,1,2], labels:false,
  pts:[[0,0,0],[-8,-90,.6],[6,-180,1.4],[-10,-270,.8],[2,-360,1.8],[-14,-460,1],[-2,-560,.4],[-12,-650,1.2]],
  sky:'#8fb3cf', fog:['#9dbad0',30,170], hemi:['#e6f0f8','#4a5a3a',1.05], sun:['#ffffff',1.0],
  piles:{limbs:3,fronds:2,logs:2,fence:1,drywall:1,awning:1,roofing:1,furniture:1,fridge:1,trunk:3,linetree:2,mixed:2}, haz:{limb:2,line:2,truck:1,puddle:1,washout:3,nails:1,crew:2,flagger:1},
  events:[{t:'claw', at:.2}, {t:'squall', at:.6}], trucks:[{t:'load', at:.42, side:1}, {t:'oncoming', at:.5}, {t:'oncoming', at:.8}], pg:[11,17], hg:[18,26], singers:0, joggers:0,
  pups:['tea','battery','jet','mullet','mullet'],
  lines:['THE BAY BRIDGE IS CLOSED.','SCENIC IS THE WAY THROUGH.'],
  learn:'NEW: RED FLAG (D) FOR THE CRANE CREW: TRUNKS TOO BIG FOR THE CLAW AND TREES ON POWER LINES. CUT LOGS STAY GREEN. WATCH FOR WASHOUTS AND TREE CREWS, AND STOP WHEN THE FLAGGER SAYS STOP. LOADED DEBRIS TRUCKS COME THE OTHER WAY DOWN THE LEFT LANE: KEEP RIGHT.'
};
