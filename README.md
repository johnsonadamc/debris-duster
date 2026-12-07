# Pensacola Pickup

(Working title was Debris Duster; the repo keeps that name.)

A retro arcade game set in Pensacola the week after Hurricane Isaias. Ride an e-bike down
real neighborhood streets and flag the curbside debris piles so the claw trucks know what to
grab: green for anything that grew, orange for everything else, and (after the first street) red for
the crane crew. Mixed piles get no flag. Dodge downed limbs, live lines, roofing nails, potholes,
tree crews, washouts and the debris trucks themselves. The beta has three streets: 12th Avenue, Scenic Highway and Pensacola Beach.

Built with [three.js](https://threejs.org) and rendered through a soft CRT filter.

## Play

The game is published as a single HTML file to a private Claude artifact. To run it locally:

```sh
npm install
npm run dev        # http://localhost:5173 with hot reload
```

Controls: arrows steer, Up or Space boosts, Down brakes, A S D throw the flags
(1-4 also work), P pauses, M mutes, X toggles explore mode (no complaints or crashes, for touring a street; there C switches ride / slow / stop, Down stops, drag the screen or Q/E to look around, wheel zooms, R resets the view), Enter continues. Touch buttons work on phones.

## Build

```sh
npm run build      # writes dist/index.html, one self-contained file (three.js, CSS, assets inlined)
npm run smoke      # builds, then loads dist/index.html in headless Chromium and plays a few seconds
```

`dist/index.html` is the file that gets republished to the artifact.

## Layout

```
index.html            page markup (TV screen, HUD, touch controls)
src/
  main.js             entry: scene setup order, boot, game loop
  config.js           storm name/date, the four flags, debris pile types
  state.js            shared mutable state: W (world) and G (game)
  rng.js              seeded random used for level generation
  audio.js            WebAudio synth sounds
  music.js            the soundtrack: chiptune loops per street, wind and surf, all WebAudio
  input.js            keyboard, touch buttons, overlay taps
  styles.css          page styles
  levels/             one file per street + index.js (play order and field reference)
  world/              track spline, level builder, scenery, debris piles, hazards
  entities/           bike + rider, NPCs, pickups/props, Blue Angels jets
  render/             renderer, CRT post filter, materials/textures, instancing, camera, asset loaders
  game/               flow/rules (flow.js), per-frame update (update.js), timed events, debris trucks
  ui/                 HUD, overlay cards and the pile placards
  assets/models/      GLTF/GLB models (imported with ?url)
  assets/textures/    image textures
scripts/smoke.mjs     headless smoke test
scripts/musicshots.mjs renders the soundtrack to mp3s
```

See [CLAUDE.md](CLAUDE.md) for conventions.
