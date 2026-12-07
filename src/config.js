// ===== Easy-to-change settings =====
export const STORM_NAME = 'ISAIAS';        // Hurricane Isaias, landfall near Destin Oct 9, 2026
export const STORM_DATE = 'OCT 9, 2026';

// The four flags. Index = flag id used everywhere (A S D F keys, PILES[].f, level.flags).
export const FL = [
  {n:'VEG',  c:'#3ccf4e', ex:'TREES, LIMBS, LEAVES, FRONDS'},
  {n:'C&D',  c:'#ff8a1f', ex:'FENCE, DRYWALL, AWNINGS'},
  {n:'APPL', c:'#3a8bff', ex:'FRIDGES, WASHERS'},
  {n:'CRANE',c:'#ff3b3b', ex:'GIANT OAK TRUNKS, TREES ON LINES'}
];

// Debris pile types. f = correct flag (-1 = mixed, no flag). Meshes live in world/piles.js.
export const PILES = {
  limbs:   {f:0, label:'LIMBS',    tip:['LIMBS & BRUSH ARE','VEGETATIVE: GREEN!']},
  fronds:  {f:0, label:'FRONDS',   tip:['PALM FRONDS ARE','VEGETATIVE: GREEN!']},
  fence:   {f:1, label:'FENCE',    tip:['FENCE BOARDS ARE','CONSTRUCTION: ORANGE!']},
  drywall: {f:1, label:'DRYWALL',  tip:['DRYWALL & CARPET ARE','CONSTRUCTION: ORANGE!']},
  awning:  {f:1, label:'AWNING',   tip:['AWNINGS ARE','CONSTRUCTION: ORANGE!']},
  fridge:  {f:2, label:'FRIDGE',   tip:['FRIDGES ARE WHITE','GOODS: BLUE!']},
  washer:  {f:2, label:'WASHER',   tip:['WASHERS ARE WHITE','GOODS: BLUE!']},
  trunk:   {f:3, label:'OAK TRUNK',tip:['TOO BIG FOR THE CLAW.','RED = CRANE CREW!']},
  linetree:{f:3, label:'ON A LINE',tip:['TREE ON A POWER LINE?','RED: CRANE + UTILITY!']},
  mixed:   {f:-1,label:'MIXED?',   tip:['MIXED PILES GET SKIPPED.','NO FLAG! RIDE ON BY.']}
};
