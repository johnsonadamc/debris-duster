// Level list, in play order. To add a street: make a file like the others and add it here.
//
// Level fields:
//   name, hood          title-card text
//   kind                'street' (houses both sides) | 'park' (closed loop, hill, water) | 'scenic' (bluff, water on left)
//   rh, speed           road half-width (m) and cruise speed
//   flags               flag ids allowed (see config.js FL)
//   labels              small card over the next pile when it is close (ui/placards.js): 'flag' = picture + name in the flag's color,
//                       true = picture + name, 'icon' = picture only, false = none
//                       every pile type in piles must have its flag here (or be 'mixed'); smoke.mjs checks it
//   events              timed events, e.g. [{t:'claw', at:.3}] (see game/events.js)
//   trucks              debris trucks, e.g. [{t:'load', at:.4, side:1}, {t:'oncoming', at:.6}] (see game/trucks.js)
//   tunnel, head        oak canopy over the road; bike headlight on
//   closed              track loops back to the start
//   pts                 track control points [x, z, y?] (z negative = forward)
//   sky, fog, hemi, sun lighting: fog [color, near, far]; hemi [sky, ground, intensity]; sun [color, intensity]
//   piles, haz          weighted tables of pile / hazard types
//   pg, hg              [min, max] gap between piles / hazards along the track
//   singers, joggers    NPC counts; pups: power-up pool
//   lines, learn        intro card copy
// Optional hooks (for streets rebuilt from real imagery, e.g. 12th-avenue.js):
//   scenery()           builds the streetside world itself; replaces the default road surface, ground, curbs, houses, oaks, poles and street sign
//   tick(dt)            called every frame (all states) while this level is loaded
//   pileOk(p)           return false to drop a generated debris pile (e.g. one landing in an intersection)
//   shadows             sun casts shadows (the level positions W.sun around the rider in tick)
import twelfthAvenue from './12th-avenue.js';
import gadsdenStreet from './gadsden-street.js';
import bayviewPark from './bayview-park.js';
import scenicHighway from './scenic-highway.js';
import pensacolaBeach from './pensacola-beach.js';

export const LEVELS = [twelfthAvenue, gadsdenStreet, bayviewPark, scenicHighway, pensacolaBeach];
