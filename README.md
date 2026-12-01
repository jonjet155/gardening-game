# Sungrove

[![make.fun entry](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/jonjet155/gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/jonjet155/gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

**A hillside community garden across four seasons.** Four beds, fourteen named jobs
on the campaign map, and an allotment shop full of brass cans, rain barrels, drip
lines, a compost bin, a scarecrow, a greenhouse and a beehive.

You play with the mouse: pick a tool from the bar, then click a bed. Keys `1`–`5`
pick tools, `Enter` ends the day, `S` opens the shop, `L` the saved layouts and
`G` the growth diary. Everything is flat 2D vector art drawn in code, with no
network requests, no build step and no cookies.

## The garden

Each of the four beds carries its own water, soil and nutrient levels, its own
crop at one of four growth stages (sprout, growing, flowering, ripe), its own
days-to-harvest and yield forecast, and one plain fix suggestion when something
is wrong. Water and soil carry between days: sun drains a bed, rain fills it and
the tank, compost feeds the soil, pests cost growth and a thirsty bed wilts.

Crops pay off on different clocks. Radish is four days and a coin; tomato is ten
days and the best price; pumpkin is fourteen days for a single giant. The same
crop planted out of season sulks, so there is a real choice between the quick
crop now and the one the season rewards. The weather strip shows today and the
next two days before you commit a bed.

## Campaign

Fourteen jobs, four per season:

| Season | Jobs |
| --- | --- |
| Spring | First Radishes · Rain-Ready Beds · Herb Spiral · Seed Library |
| Summer | Tomato Race · Bee Highway · Drought Week · Midsummer Feast |
| Autumn | Pumpkin Giant · Preserve & Pickle · Compost King |
| Winter | Winter Store · Greenhouse Glow · Seed Swap Finale |

Each job has a goal, a coin reward and a one-to-three star rating, with a score
breakdown (harvest, water care, days to spare, nothing wilted) kept in the try
history. Three saved bed layouts — Spring Mix, Cash Crop and Bee Garden — load a
whole plan into empty beds.

## Files

- `main.ts` — Node 22 entry point, standard library only, resolves paths from its
  own location and copies `game/` and `screenshots/` to the output.
- `game/index.html` — the one page, 1280×720 canvas.
- `game/src/config.js` — palette, seasons, crops, jobs, upgrades, layouts, tools.
- `game/src/random.js` — one seeded generator for weather and staged scenes.
- `game/src/crops.js` — growth rates, stages, yield forecast and crop art.
- `game/src/beds.js` — bed state, watering, compost, pests, harvest, day tick.
- `game/src/weather.js` — the three-day forecast and its weather icons.
- `game/src/campaign.js` — jobs, stars, score breakdown, shop, saved layouts.
- `game/src/render.js` — the dashboard and every panel, drawn on one canvas.
- `game/src/input.js` — mouse and keyboard.
- `game/src/game.js` — one run's state and its actions.
- `game/src/shots.js` — four deterministic staged scenes for screenshots.
- `game/src/main.js` — boot and frame loop.
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged.

## Run it

Open `game/index.html` directly in a desktop browser, or serve the folder:

```sh
node serve.ts        # http://localhost:8080
```

## Screenshots

`screenshots/` holds four 1280×720 renders of the game's own code, opened as
`game/index.html?shot=cover|play|growth|end` in headless Chromium and captured
with `tools/shoot.mjs`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` and writes `out/dossier.json`.

MIT licensed.
