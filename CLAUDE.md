# CLAUDE.md

Debris Duster: three.js arcade game, Vite build, shipped as ONE html file to a Claude artifact.
Read README.md for the layout. This file is the working rules for anyone (human or Claude) changing it.

## Commands
- `npm run dev`: dev server. `npm run build`: single-file `dist/index.html`. `npm run smoke`: build + headless play test. Run `npm run smoke` before every PR.
- Sandbox notes: jsdelivr and Google Fonts may be blocked; that's fine, three.js is bundled from npm and the font falls back after 2.5 s. Headless Chromium needs `--use-angle=swiftshader` for WebGL (smoke.mjs sets it). Playwright is preinstalled globally, not a dependency; load it with `createRequire`.

## Shipping to the artifact
- The game Adam plays is the private artifact https://claude.ai/artifact/9eaBaHocRkaaCSJEyVDvuA (slug `460813fe-059c-4f4c-8ce0-8311b4821da5`).
- After a change merges to main: `npm run build`, then republish `dist/index.html` as `index.html` to that slug (claude-artifacts `publish_files`, `base_version` from `get_artifact`). Only republish from main, so parallel branches don't overwrite each other's work.
- Keep the build a single file. Everything must be imported (not fetched from a relative path at runtime) so Vite inlines it. Watch the size: `dist/index.html` is ~550 KB today; the artifact cap is 16 MiB, but phones load it, so compress models (glTF-Transform / Draco / meshopt) and keep textures small (power-of-two, 512 px or less unless needed).

## Code structure and conventions
- Shared mutable state lives on `W` (world: track, current level, piles, hazards, NPCs, meshes) and `G` (game: score, tires, player position) in `src/state.js`. ES module imports are read-only, so never `export let` something other modules reassign.
- Positions are track-relative: `s` = meters along the street spline, `x` = meters across (+ is right of travel), via `world/track.js` (`at`, `frame`, `place`, `worldAt`). Road half-width is `W.rh`. Forward is -z in local frames.
- Static scenery is instanced: `frame(s, x)` then `put(geo, colorOrMaterialKey, ...)`, flushed once per level in `buildLevel`. Moving things are real meshes built with `mk()` and added to `W.LG`.
- Material keys: `'#rrggbb'` = flat Lambert color; any other string = `SPECIAL[name]` from `render/materials.js`. In `put()`, all `'#hex'` colors (and tinted skins) share one material per geometry with per-instance color, so extra colors cost no draw calls; a new textured material costs one draw call per geometry it's used on.
- Procedural textures: `skin(kind, color?)` in `world/skins.js` returns a material key (siding, shingles, windows, plywood, fence, frond, bark...). Reusable houses: `world/houses.js` (`houseAt(s, side, spec)`, `randomHouse(r)`, parts like `gableRoof`, `porch`, `car`); spec fields are documented at the top of that file.
- Levels are data. One file per street in `src/levels/`, listed in play order in `src/levels/index.js` (field reference is in that file). A street that needs custom geometry (e.g. a Street View rebuild) should add an optional hook to the level object (for example a `scenery(api)` function that `buildLevel` calls instead of the default house/oak loops when present) rather than special-casing `world/level.js` by level name. Hooks that exist: `scenery()`, `tick(dt)`, `pileOk(p)`, `shadows` (documented in `levels/index.js`); 12th Ave uses all of them and has its own kit in `src/levels/12th-avenue/`.
- Level generation is seeded per level index (`rng.js`). Use `rng`/`rr`/`pickA`/`pickW` for anything that affects layout so streets are stable run to run; `Math.random` only for pure visual noise. Inserting rng calls shifts everything after them on that street; that's acceptable when you mean to change the street, but don't do it by accident in a refactor.
- Visual style: low-poly, flat-shaded, rendered at 360-600 px tall (4x MSAA) into a render target and upscaled through the CRT filter (`render/crt.js`). New models and textures should look right at that resolution. Adam asked for: no TV cabinet border, soft CRT (no screen curve), more realism over time.
- Assets: put files in `src/assets/models` (glb preferred) and `src/assets/textures`; import with `?url` and load with `render/assets.js` (`loadGLTF`, `loadTexture`). Load before `buildLevel` (boot in `main.js` is async) so level builds stay synchronous.

## Game facts to keep
- Storm: Hurricane Isaias, landfall Oct 9 2026 (`STORM_NAME`, `STORM_DATE` in config.js). Not Sally.
- Flags (Adam: keep it simple): A = VEG (green, anything that grew), S = OTHER (orange, everything else), D = CRANE (red, too big / on a line; street 4 only). Mixed piles: no flag. Difficulty ramps through debris variety, hazards and timed events, not more flags.
- Levels: 12th Ave (basics, potholes) > Gadsden St (furniture, roofing, appliances, shrubs; roofing nails, neighbors dragging limbs; claw-truck rush) > Bayview Park loop (no labels, mixed piles, cut logs; floods, loose dogs; rain squall; hoodie singer ONLY here) > Scenic Hwy (+red flag; washouts, tree crews, flagger STOP/SLOW).
- Debris trucks (Adam's photos: white cab, tall black box, knuckle-boom claw, pulled trailer of the same box): model in `entities/trucks.js`, behavior in `game/trucks.js`, placed per street with `level.trucks`. Introduced gradually: 12th Ave one parked and loading; Gadsden the claw-truck rush is a real truck that follows you, then passes on the left; Scenic adds trucks driving at you in the left lane. Moving trucks always hold the left lane and never rear-end the rider; on streets that have them `level.js` keeps solid hazards out of that lane. Bayview's path is too narrow for them.
- Pile placards (`ui/placards.js`, `level.labels`): one small card over the next pile, only within 15 m. Adam found the first version (three big cards far ahead, flag-colored on street 1) too obvious, so keep them subtle: 12th Ave `true` (picture + name, neutral), Gadsden `'icon'` (picture only), Bayview and Scenic `false` on purpose. `'flag'` (card in the flag's color) still exists but is unused.
- Work-zone props (cones, drums, barricades, work signs, workers, cables) are in `world/roadkit.js`; use `vr()` there for visual noise so a prop tweak doesn't shift the street's rng.
- Only real curb piles may sit at the curb: scenery debris that looks flaggable but isn't confuses which pile a flag goes to.
- Title and pause screens have a street picker for testing. `window.__dd` is a test hook (state, startLevel, flagPress, advance, keys, W, G).

## Working in parallel
- Several threads work at once (12th Ave rebuild, rider/e-bike, houses/debris/NPCs). Stay in your area: a street rebuild touches `src/levels/<street>.js` plus new files; the rider touches `entities/bike.js`; scenery upgrades touch `world/scenery.js`, `world/piles.js`, `entities/npcs.js`; hazards and trucks touch `world/hazards.js`, `world/roadkit.js`, `entities/trucks.js`, `game/trucks.js`. If you must change a shared file (`world/level.js`, `state.js`, `render/*`), keep the diff small and rebase on main before merging.
- Small PRs, one feature each. Branch from current main.
