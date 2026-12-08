// Shared mutable state. ES module imports are read-only bindings, so anything
// that more than one module reassigns lives on one of these objects.

// World: the currently built level and everything placed in it.
export const W = {
  T: null,          // track (see world/track.js)
  LG: null,         // THREE.Group holding all level meshes; rebuilt per level
  level: null,      // current LEVELS entry
  li: 0,            // current level index
  rh: 4,            // road half-width
  piles: [], haz: [], pups: [], npcs: [], flagsOut: [], sparks: [],
  trucks: [], truckZones: [],   // debris trucks (game/trucks.js)
  waterMesh: null,
  bike: null, jets: null, marker: null, label: null
};

// Game: run/score/player state.
export const G = {
  st: 'boot', stTime: 0, time: 0,
  score: 0, tires: 3, comp: 0, combo: 0, best: 0,
  inv: 0, diamond: 0, cd: 0, battery: 100, shake: 0, flash: 0,
  explore: false,   // explore mode: no complaints, no crashes, battery never drains (title/pause toggle, X key)
  crawl: 0,         // explore mode speed: 0 ride, 1 slow, 2 stopped (C key / CRAWL button)
  look: {yaw: 0, pitch: 0, dist: 5.4},   // explore look-around camera offset (drag the screen, Q/E, wheel; R resets)
  ps: 4, px: 0, ph: 0, pv: 0, wet: false,     // position along track, offset across, heading, speed
  stats: {ok: 0, bad: 0, miss: 0}, hi: 0, report: null, unlocked: 1,   // how many streets the picker lets you start: finishing street N (explore mode counts) opens N + 1; kept on the device
  run: {from: 0, streets: [], explored: false},   // run: start street, each cleared street's grade, and whether explore mode was ever on (no high score or sharing then)
  lt: 0,            // seconds ridden on this street (play time only; pauses and cards don't count)
  tutShown: false, jetT: -1
};
try { G.unlocked = Math.max(1, +localStorage.getItem('dd3_unlock') || 1); G.hi = +localStorage.getItem('dd3_hi') || 0; G.explore = localStorage.getItem('dd3_explore') === '1'; } catch (e) {}

// Every street open, without saving it, for testing: inside a frame (the Claude artifact Adam tests in) or with ?unlock=all on the URL.
// The public site, opened directly, keeps the unlock-as-you-go progression.
// The bonus street (Jackson St) is locked behind a clue (ui/clue.js). A right answer is saved on the device; ?bonus=1 opens it for testing.
// ?clue=1 opens the clue's question straight from the title, and asks it even on a device that has already answered
// (Adam wanted to check the entry screen without finishing the last street); main.js shows it.
G.clueTest = /[?&]clue=1\b/.test(location.search);
G.bonus = false; try { G.bonus = !G.clueTest && (/[?&]bonus=1\b/.test(location.search) || (window.top === window && localStorage.getItem('dd3_bonus') === '1')); } catch (e) {}
try { if (window.top !== window || /[?&]unlock=all\b/.test(location.search)) G.unlocked = 99; } catch (e) { G.unlocked = 99; }   // reading top across origins throws: also a frame

export const keys = {}, touch = {left: false, right: false, boost: false};
