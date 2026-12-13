// Level list, in play order. To add a street: make a file like the others and add it here.
//
// Level fields:
//   name, hood          intro card: street name and the line under it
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
//   singers, joggers    NPC counts; pups: pickup pool placed at random ('battery', 'jet'; null = an empty slot)
//   how                 true = the intro card starts with the how-to line (white arrow over the next pile); street 1 only
//   examples            per flag in `flags` order, a few pile names shown under the flag on the intro card (street 1)
//   brag                one short local line that opens the shared score text when this street is cleared (ui/share.js)
//   learn               the one short tip on the intro card (keep it to a line or two on a phone)
//   seed                layout seed; defaults to the street's place in the list. Set it so a street keeps its layout when the order changes
//   start               meters along the track where the ride starts (default 4); par counts from there (downtown starts past Cervantes)
//   endAt               meters along the track where the street ends, if short of the track's end (downtown stops behind the cars at the
//                       Cervantes light; its tick calls finishLevel there); par and the HUD's progress line count to it
// Optional hooks (for streets rebuilt from real imagery, e.g. 12th-avenue.js):
//   scenery()           builds the streetside world itself; replaces the default road surface, ground, curbs, houses, oaks, poles and street sign
//   tick(dt)            called every frame (all states) while this level is loaded
//   pileOk(p)           return false to drop a generated debris pile (e.g. one landing in an intersection)
//   pileSwap(p)         change a kept pile before it is built (the beach swaps in seashore piles past the park sign);
//                       do not use the rng, and list the extra types in parkPiles so smoke.mjs checks their flags
//   hazOk(h)            return false to drop a generated hazard (e.g. a parked truck that would hide a landmark)
//   treats()            landmark food and drink, [[type, s, x, name?], ...] (name = what the pickup is called when grabbed) (types in entities/treats.js); called after scenery(). ONE item per place, right where the rider passes it
//   pileBuilt(p)        called after a pile is built: add to it (Jackson St doubles its piles and spills them off the curb)
//   throwHook(c)        called first on every flag press; return true if the street used the press itself (no flag flies)
//   stat()              [label, value] for one extra row on the street's cleared card
//   shadows             sun casts shadows (the level positions W.sun around the rider in tick)
//   card()              [[label, value], ...]: replaces the pile rows (right calls, wrong flags, missed piles, best combo) on the
//                       cleared card, for a street with its own things to count (downtown)
import twelfthAvenue from './12th-avenue.js';
import scenicHighway from './scenic-highway.js';
import pensacolaBeach from './pensacola-beach.js';
import jacksonStreet from './jackson-street.js';
import palafox from './downtown.js';

// Shelved for the beta (Adam, Dec 2026: "remove for now"): gadsden-street.js and bayview-park.js. They still work;
// import one and add it to the list to bring it back. Unlisted files are left out of the build.
// Downtown is street 3, right before the beach (Adam, Dec 2026: "tentatively put this as level number 3, followed by
// Pensacola Beach"; the beach stays the last street, its sunset is the finale). Every street sets its seed, so none
// of their layouts moved with the order.
export const LEVELS = [twelfthAvenue, scenicHighway, palafox, pensacolaBeach];
// Bonus streets come after the game is won and are not part of it: they are not counted in "ALL 4 STREETS", the finale
// still follows the last street of LEVELS, and the picker only lists them when G.bonus is set (state.js). ALL is every
// street that can be built; a bonus street's index is its place in ALL.
export const BONUS = [jacksonStreet];
// Streets still being built: never in the public picker; the title lists them only where every street is open (inside a
// frame, the artifact, or ?unlock=all), as PREVIEW: NAME (set preview:true and bonus:true on the street). Like a bonus
// street, clearing one goes back to the title. Empty now: downtown was the last one and is street 3.
export const PREVIEW = [];
// Each street's music: an index into SONGS (music.js). Downtown plays Adam's Borrowed Hours (it played 12th Ave's track before).
const SONG = new Map([[twelfthAvenue, 0], [scenicHighway, 1], [pensacolaBeach, 2], [jacksonStreet, 3], [palafox, 4]]);
export const songOf = L => SONG.get(L) ?? 0;
export const ALL = [...LEVELS, ...BONUS, ...PREVIEW];
