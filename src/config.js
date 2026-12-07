// ===== Easy-to-change settings =====
export const STORM_NAME = 'ISAIAS';        // Hurricane Isaias, landfall near Destin Oct 9, 2026
export const STORM_DATE = 'OCT 9, 2026';

// The flags. Index = flag id used everywhere (A S D keys, PILES[].f, level.flags).
// Streets 1-3 use only green and orange; the crane flag joins on street 4.
export const FL = [
  {n:'VEG',   c:'#3ccf4e', ex:'ANYTHING THAT GREW: LIMBS, FRONDS, SHRUBS, LOGS'},
  {n:'OTHER', c:'#ff8a1f', ex:'EVERYTHING ELSE: FENCE, DRYWALL, ROOFING, FURNITURE, APPLIANCES'},
  {n:'CRANE', c:'#ff3b3b', ex:'TOO BIG FOR THE CLAW: GIANT TRUNKS, TREES ON LINES'}
];

// Debris pile types. f = correct flag (-1 = mixed, no flag). Meshes live in world/piles.js.
// A level may only use pile types whose flag is in its flags list (scripts/smoke.mjs checks this).
export const PILES = {
  limbs:   {f:0, label:'LIMBS',     tip:['LIMBS & BRUSH ARE','VEGETATIVE: GREEN!']},
  fronds:  {f:0, label:'FRONDS',    tip:['PALM FRONDS ARE','VEGETATIVE: GREEN!']},
  shrubs:  {f:0, label:'SHRUBS',    tip:['UPROOTED SHRUBS ARE','VEGETATIVE: GREEN!']},
  logs:    {f:0, label:'CUT LOGS',  tip:['CUT LOGS ARE STILL','VEGETATIVE: GREEN!']},
  fence:   {f:1, label:'FENCE',     tip:['FENCE BOARDS ARE','NOT VEGETATIVE: ORANGE!']},
  drywall: {f:1, label:'DRYWALL',   tip:['DRYWALL & CARPET:','ORANGE!']},
  awning:  {f:1, label:'AWNING',    tip:['AWNINGS ARE','ORANGE!']},
  roofing: {f:1, label:'ROOFING',   tip:['SHINGLES & TARPS:','ORANGE!']},
  furniture:{f:1,label:'FURNITURE', tip:['SOGGY COUCHES ARE','ORANGE!']},
  fridge:  {f:1, label:'FRIDGE',    tip:['APPLIANCES ARE','ORANGE!']},
  washer:  {f:1, label:'WASHER',    tip:['APPLIANCES ARE','ORANGE!']},
  trunk:   {f:2, label:'OAK TRUNK', tip:['TOO BIG FOR THE CLAW.','RED = CRANE CREW!']},
  linetree:{f:2, label:'ON A LINE', tip:['TREE ON A POWER LINE?','RED: CRANE + UTILITY!']},
  mixed:   {f:-1,label:'MIXED?',    tip:['MIXED PILES GET SKIPPED.','NO FLAG! RIDE ON BY.']}
};

// Road hazards, for reference (built in world/level.js + world/hazards.js, handled in game/update.js):
//   limb, line, truck, washout, crew     crash (lose a tire)
//   grapple                              debris truck + trailer, parked and loading or driving (game/trucks.js); crash
//   nails                                roofing nails: flat tire (lose a tire)
//   pothole                              jolt: speed drops, combo resets
//   puddle, flood                        slow you down (flood is wide and drains boost)
//   can, dog, dragger                    move across the road; crash
