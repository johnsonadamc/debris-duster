// The insurance jokes on the ending (Adam, Dec 2026: the win should cheekily say you cleaned up the streets but
// "still have a mess in your finances": rising rates, deductibles). One deadpan line comes up in the finale after the
// score has counted up (PUNCH), and the win card carries one of GAGS under the picture, a different one each win.
// Made-up and generic: no real insurer names. They stay off the shareable winner picture.
import { G } from '../state.js';
export const PUNCH = 'THE STREETS ARE CLEAN.<br>YOUR FINANCES ARE NOT.';
export const GAGS = [
  'YOUR CLAIM IS UNDER REVIEW. SINCE OCTOBER.',
  'WIND OR WATER? YOUR ADJUSTER WILL DECIDE IN 6 TO 8 MONTHS.',
  'YOUR INSURER HAS LEFT THE STATE. GOOD LUCK!',
  'YOUR POLICY WAS NOT RENEWED. THANKS FOR FLAGGING.',
  'NEW ROOF REQUIRED BEFORE WE CAN QUOTE YOU.',
  'HIGH SCORE! ALSO HIGH: YOUR PREMIUM.',
];
let next = Math.floor(Math.random() * GAGS.length);
// One line per run: the card is redrawn (share buttons), so the pick is kept on the run.
export function gag(){ const run = G.run; if (run.gag == null) run.gag = next++ % GAGS.length; return GAGS[run.gag]; }
