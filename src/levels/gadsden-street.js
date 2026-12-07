// Gadsden Street, East Hill: power out, the curb fills with ruined furniture and appliances.
// Still two flags; the new stuff is what lands at the curb and what lands in the road.
export default {
  name:'GADSDEN STREET', hood:'EAST HILL', kind:'street', rh:4.2, speed:9.5, flags:[0,1], labels:'icon',
  pts:[[0,0],[0,-90],[8,-130],[40,-148],[110,-152],[150,-162],[165,-200],[168,-300],[160,-390]],
  sky:'#a4b3c0', fog:['#a4b3c0',22,150], hemi:['#e4ecf2','#4a5a3a',1.0], sun:['#fff1d6',.9],
  piles:{limbs:3,fronds:1,shrubs:2,fence:1,drywall:2,roofing:2,furniture:2,fridge:2,washer:1},
  haz:{limb:2,line:2,can:1,nails:2,dragger:2,pothole:1,puddle:1}, pg:[13,20], hg:[22,32], singers:0, joggers:0,
  events:[{t:'claw', at:.3}], trucks:[{t:'load', at:.8, side:1}],
  pups:['tea','battery','jet','waffle'],
  lines:['THE POWER IS STILL OUT.','THE FRIDGES AND COUCHES HIT THE CURB.'],
  learn:'NEW: SHRUBS ARE GREEN. COUCHES, ROOFING AND FRIDGES ARE ORANGE. ROOFING NAILS POP TIRES. NEIGHBORS DRAG LIMBS ACROSS THE ROAD. AND A CLAW TRUCK PULLS IN BEHIND YOU: KEEP UP WITH IT, THEN KEEP RIGHT WHEN IT PASSES.'
};
