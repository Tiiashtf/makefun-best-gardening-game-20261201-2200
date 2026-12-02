[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Tiiashtf/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Tiiashtf/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# TUMBUH — a garden of four seasons

A complete, original gardening game that plays offline in desktop Chrome
from static files. Plant seeds, water them, and harvest before the Harvest
Festival on Day 28.

- **7 crops on different schedules** — a turnip is ready in 2 days, a
  pumpkin takes 7; strawberries fruit twice.
- **Water and soil carry between days** — a watered bed stays damp, a dry
  bed withers after two thirsty days; rain soaks every bed for free.
- **Real seasonal choice** — each season favours some crops, the market
  pays double for one crop per season, and only hardy turnips and carrots
  grow in winter.
- **Snails, compost, and a festival goal** — shoo snails before they
  nibble, hurry plants with compost, and reach 400 coins by Day 28.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts   # http://localhost:8080
```

Mouse + keyboard: click seeds then plots to plant, `W` water, `H` harvest,
`X` hoe, `C` compost, `R` refill the can, `Space` ends the day, `M` sound.

## Layout

- `game/index.html` + `game/src/` — the game (canvas 2D, no libraries,
  all art drawn in code, all sounds synthesized with WebAudio)
  - `config.js` — crops, seasons, weather, economy
  - `state.js` — session state and the day/season rules
  - `world.js` — what a click does to a plot
  - `crops.js` — procedural plant art at every growth stage
  - `input.js` — mouse and keyboard
  - `ui.js` — button and panel layout
  - `render.js` — everything drawn on the canvas
  - `audio.js` — synthesized sounds and music
  - `shots.js` — screenshot presets (real, reachable game states)
  - `main.js` — boot and frame loop
- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game in a browser

Built for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200).
MIT licensed.
