[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=badge&utm_campaign=bounty)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/fahrezigalib-hue/orbit-breaker/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=badge&utm_campaign=bounty)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/fahrezigalib-hue/orbit-breaker/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=badge&utm_campaign=bounty)

# ORBIT BREAKER

Your ship auto-orbits a planet at the centre of the screen. Meteors fall inward toward the planet. Aim with the mouse and fire to break them before they hit — the closer a meteor gets before you break it, the more points it pays. Inside the gold ring is triple points.

## How to play

- **Mouse** — aim
- **Click / Space** — fire
- **Left / Right arrows** — rotate aim (keyboard-only play)
- **P** — pause
- **R** — instant restart

## The loop

- **Waves:** each wave fields more meteors, faster. Later waves add splitters (break into two small meteors) and armoured meteors (2 hits).
- **Risk scoring:** a break inside the gold ring pays 3x, inside the grey ring 2x. Quick successive breaks build a combo bonus.
- **Shield:** the planet has 3 shield pips. A meteor impact costs one pip and flashes the planet — 3 hits and the game is over.
- **Game over** shows your final score, the wave reached, and your best score. R restarts instantly. The nearest meteor is always the brightest — red-hot inside the gold ring.

## Screenshots

The three scenes are staged by the game's own rules (`?shot=…&seed=1`): the title over the first incoming meteors, a mid-wave fight with a combo and a close-break bonus floater, and the game-over screen with final score and wave reached.

## Tech

Plain static files under `game/` — no build step, no network requests, no libraries. A fixed 1/60 s simulation (seeded with mulberry32, so the same seed always plays the same game), a canvas renderer with a glowing planet, proximity rings and neon meteors, tiny WebAudio bleeps generated in code, and a screenshot mode that paints each scene twice and sets `window.__shotReady`.

Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.
