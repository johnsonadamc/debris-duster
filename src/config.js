// ===== Easy-to-change settings =====
export const STORM_NAME = 'ISAIAS';        // Hurricane Isaias, landfall near Destin Oct 9, 2026
export const STORM_DATE = 'OCT 9, 2026';
export const BOOST_DRAIN = 16;             // battery percent per second while BOOST is held: a full charge is about 6 s. A battery pickup gives back 45.

// Time (Adam: fast and accurate runs should score highest, so boost pays off). Each street has a par time:
// the ride at cruising speed with no boost, times PAR_SLACK. Every second under par is worth TIME_BONUS points.
export const TIME_BONUS = 20, PAR_SLACK = 1.1;
export const fmtTime = t => { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
export const MAX_COMPLAINTS = 10;        // missed piles allowed per street before the shift ends (Adam raised it from 5; same on every street)

// The flags. Index = flag id used everywhere (A S D keys, PILES[].f, level.flags).
// 12th Ave uses only green and orange; the crane flag joins on Scenic Hwy. `ex` is the few words shown on the intro card.
export const FL = [
  {n:'VEG',   c:'#3ccf4e', ex:'ANYTHING THAT GREW'},
  {n:'OTHER', c:'#ff8a1f', ex:'EVERYTHING ELSE'},
  {n:'CRANE', c:'#ff3b3b', ex:'TOO BIG, OR ON A POWER LINE'}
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
  // Seashore piles: Pensacola Beach inside Gulf Islands National Seashore, where nobody lives (level.pileSwap)
  palmlog: {f:0, label:'PALM TRUNK',tip:['A PALM TRUNK GREW:','VEGETATIVE: GREEN!']},
  seaoats: {f:0, label:'SEA OATS',  tip:['SEA OATS & DUNE PLANTS','ARE VEGETATIVE: GREEN!']},
  driftwood:{f:0,label:'DRIFTWOOD', tip:['DRIFTWOOD WAS A TREE:','VEGETATIVE: GREEN!']},
  sandfence:{f:1,label:'SAND FENCE',tip:['SAND FENCE IS BUILT,','NOT GROWN: ORANGE!']},
  boardwalk:{f:1,label:'BOARDWALK', tip:['BOARDWALK PLANKS ARE','LUMBER: ORANGE!']},
  washup:  {f:1, label:'TRAPS & BUOYS', tip:['WASHED-UP GEAR IS','NOT VEGETATIVE: ORANGE!']},
  // Downtown piles (Palafox, the port, Bayfront): picked by the street's pileSwap from what each stretch would have
  plywood: {f:1, label:'STORM BOARDS', tip:['PLYWOOD OFF THE WINDOWS','IS LUMBER: ORANGE!']},
  cafe:    {f:1, label:'PATIO SET', tip:['CAFE TABLES & CHAIRS','ARE ORANGE!']},
  signs:   {f:1, label:'SIGNS',     tip:['SIGNS & BANNERS ARE','NOT VEGETATIVE: ORANGE!']},
  wrack:   {f:0, label:'SEAGRASS',  tip:['SEAGRASS FROM THE BAY','GREW: GREEN!']},
  // What the Mardi Gras parade leaves in the gutter on Palafox (Adam picked flagging it: orange, like any curb pile)
  cups:    {f:1, label:'PARADE CUPS', tip:['CUPS & PARADE TRASH','ARE ORANGE!']},
  beadtangle:{f:1,label:'TANGLED BEADS', tip:['PLASTIC BEADS NEVER','GREW: ORANGE!']},
  floatbits:{f:1,label:'FLOAT PIECES', tip:['A BROKEN FLOAT IS','NOT VEGETATIVE: ORANGE!']},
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
