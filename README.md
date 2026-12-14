[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nightride0211-png/held-second-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nightride0211-png/held-second-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# THE HELD SECOND

**Time is frozen — nothing moves until you give an order, then EVERYTHING moves
one second: arrows fly, fire spreads, the tide rises, and every enemy steps
toward the tile it has already marked.**

Commander Mara Voss holds the last minute of the drowned city of Bellhaven.
The Tide Court has already loosed its arrows; they hang frozen mid-air, aimed
at her named soldiers. Each order lets the frozen second advance one tick:
move your people off the marked tiles, shove enemies into their own arrows'
paths, and ring the harbour bells before the second hand completes its
circle — 60 orders, 60 seconds, then the tide takes the city.

## Scale (all real, generated from data tables in `game/src/data.js`)

- **144 missions** — 12 districts × 12, each with name, objective, par, seed
- **12 districts** — each bends one rule (tide, fire, wind, glass, …)
- **120 unit types** — 12 classes × 10 houses, own HP / move / range / trait
- **240 abilities** — 12 classes × 20 named variants
- **36 enemy types** — including **12 named Tide Court commanders** with
  readable NEXT / THEN intent patterns
- **96 relics** — rule-changing unlocks (e.g. first order free)
- **48 hazards** — rising tide, lantern fire, frozen arrow lanes, cracked piers

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No network, no build step.

- **Click a hero**, then a teal tile to move — that order advances the world
  one second. Bells ring when a hero steps onto them.
- **Keys 1–8** arm the eight orders: SHOVE, HOOK, FREEZE (stop an arrow
  mid-air), SWAP, SHIELD, BLAST, MEND, SECOND-SIGHT (threat view, +0 seconds).
- **WASD / arrows + Enter** move the cursor and confirm; **Tab** cycles
  heroes; **Space** waits (the second still advances); **T** threat view;
  **C** codex; **M** mission map; **Esc** back.
- Enemy intent is never hidden: red X = struck on your next order, orange =
  the second after. A strike lands only on the marked tile — step off it.
- Win by ringing every bell or defeating the Tide Court force. Lose if Mara
  falls or the 60 seconds run out. The audit screen grades S/A/B/C/F.

Screenshots are staged with `?shot=1..4&seed=14` (see `shots.json`): cover,
threat view, codex, audit — real renders of the game's own code.

## Layout

- `game/` — static game (canvas, plain ES modules split by job:
  `data`, `world`, `render`, `screens`, `input`, `audio`, `shots`, `main`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
- `screenshots/` — 4 screenshots, 1280×720, cover first by name

MIT licensed. Built for the make.fun turn-based tactics bounty
(best-turn-based-tactics-game-20261213-1600).
