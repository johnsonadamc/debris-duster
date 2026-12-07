// Gadsden Street, East Hill: power out, appliances at the curb. Adds the blue flag.
export default {
  name:'GADSDEN STREET', hood:'EAST HILL', kind:'street', rh:4.2, speed:9.5, flags:[0,1,2], labels:true,
  pts:[[0,0],[0,-90],[8,-130],[40,-148],[110,-152],[150,-162],[165,-200],[168,-300],[160,-390]],
  sky:'#a4b3c0', fog:['#a4b3c0',22,150], hemi:['#e4ecf2','#4a5a3a',1.0], sun:['#fff1d6',.9],
  piles:{limbs:3,fronds:2,fence:2,drywall:2,awning:1,fridge:3,washer:2}, haz:{limb:2,line:2,can:2,truck:1,puddle:1}, pg:[13,20], hg:[24,36], singers:0, joggers:0,
  pups:['tea','battery','jet','waffle'],
  lines:['THE POWER IS STILL OUT.','THE FRIDGES HIT THE CURB.'],
  learn:'NEW: BLUE FLAG FOR APPLIANCES. WATCH FOR DOWNED LINES AND ROLLING CANS.'
};
