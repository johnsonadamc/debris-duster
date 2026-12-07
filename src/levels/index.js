// Level list, in play order. To add a street: make a file like the others and add it here.
//
// Level fields:
//   name, hood          title-card text
//   kind                'street' (houses both sides) | 'park' (closed loop, hill, water) | 'scenic' (bluff, water on left)
//   rh, speed           road half-width (m) and cruise speed
//   flags               flag ids allowed (see config.js FL); labels: show pile names over targets
//   tunnel, head        oak canopy over the road; bike headlight on
//   closed              track loops back to the start
//   pts                 track control points [x, z, y?] (z negative = forward)
//   sky, fog, hemi, sun lighting: fog [color, near, far]; hemi [sky, ground, intensity]; sun [color, intensity]
//   piles, haz          weighted tables of pile / hazard types
//   pg, hg              [min, max] gap between piles / hazards along the track
//   singers, joggers    NPC counts; pups: power-up pool
//   lines, learn        intro card copy
import twelfthAvenue from './12th-avenue.js';
import gadsdenStreet from './gadsden-street.js';
import bayviewPark from './bayview-park.js';
import scenicHighway from './scenic-highway.js';

export const LEVELS = [twelfthAvenue, gadsdenStreet, bayviewPark, scenicHighway];
