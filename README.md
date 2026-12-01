# Embervale — Survive the Long Night

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Muspinku/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Muspinku/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

You are Wren, lantern-keeper of a valley the sun is leaving. **Embervale** is
a complete top-down survival game: gather by day, build by dusk, and keep the
fire between you and the gloomhounds all night. Survive 5 nights to see the
dawn.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no install.

- **WASD / arrows** — move
- **Click / Space (hold)** — gather the nearest tree, rock, berry bush or grass tuft; swing at a gloomhound in reach
- **1** — campfire (5 wood + 3 stone): light and warmth, wolves fear its glow
- **2** — torch (2 wood + 1 fiber): carry light with you for 75 seconds
- **3** — spike fence (4 wood): wounds wolves that charge through it
- **4** — cooked meal (3 berries, beside a lit campfire): restores 45 hunger
- **Q** — eat a berry (+12 hunger) · **E** — eat a meal (+45 hunger)
- **M** — mute · **Esc** — pause · **R** — try again

## The loop

Each day lasts 150 seconds: 100 seconds of daylight, 50 of night. Hunger
falls all day and faster at night; starving hurts. At night the cold bites
anyone far from a fire, and a pack of gloomhounds hunts — they back away
from campfire light and torches, and spike fences wound them. Wood spent on
a fence is wood not spent on a fire; berries eaten raw are berries not
cooked into a meal. Rain and fog roll through the valley, and at each dawn
the trees, rocks and bushes regrow a little.

## What is in here

- `game/` — the whole game, plain static files. `game/index.html` opens in
  desktop Chrome and plays with no network request.
  - `game/src/config.js` — every tuned number: speeds, damage, costs
  - `game/src/random.js` — seeded random generator for the valley
  - `game/src/world.js` — world generation, day-night clock, weather
  - `game/src/entities.js` — Wren, the gloomhounds, particles
  - `game/src/crafting.js` — inventory and the four recipes
  - `game/src/input.js` — keyboard and mouse
  - `game/src/audio.js` — all sounds synthesised live with WebAudio
  - `game/src/render.js` — the valley, the firelight, the weather, the HUD
  - `game/src/shots.js` — posed states for the screenshots
  - `game/src/main.js` — the game loop and the rules
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored library
- `screenshots/` — four real renders of the game: the bright camp, the night
  attack, a gather in progress, and a storm at dusk
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

The cover is the bright camp on day 2: fire lit, fence raised, pack full,
and a gloomhound watching from the trees. The night shot shows three hounds
circling the fire while Wren holds the torch. Every screenshot is a real
render of the game's own code, posed through `?shot=` in `shots.json`.
