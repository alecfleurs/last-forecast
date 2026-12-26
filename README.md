# The Last Forecast

3D space fleet strategy for Android phones, played in the browser and installable from it.

Your colony is running out of everything. The way out is a gate that no human built, and before it opens it shows you what is coming. Mine, build, protect the ship Evermore, and decide who gets the ore.

Play: https://alecfleurs.github.io/last-forecast/

An original game: its world, races, ships, story and graphics are made for it. All models and textures come from code. Space is silent on purpose.

## Work on it
- `npm install`, `npm run dev`
- `npm test` checks the battle rules, `npm run balance` plays scripted battles on every level
- Push to `main` runs the tests, builds and deploys
- Release: change `src/version.js` (also names the offline cache) and `package.json`

## Code
- `src/sim.js` battle rules, no graphics, fixed 30 Hz, seeded
- `src/models.js` ships and gate, `src/gfx.js` renderer, `src/game.js` input, HUD and story

Idea by Aleksandar Cvetković. Built together by him and Claude (Anthropic).

## Sound
Space is silent: no weapons, engines or explosions. The music is composed for this game by `tools/music.py`. Crew voices are synthetic, made with the open Kokoro model (Apache 2.0) by `tools/voices.py` from the lines in `src/story.js`. After changing a line, record it again; a test checks that every line has a recording.
