# Langit Nusantara — Misi Cincin

A complete, original flight game that plays offline in a desktop browser
from its own static files. Fly a small prop plane in chase view over the
Indonesian archipelago at dawn: thread eight golden rings on the way to the
runway island, before the clock runs out.

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/alfeindumalang/makefun-flight-game-20261126/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/alfeindumalang/makefun-flight-game-20261126/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

## How to play

Serve the game and open it in desktop Chrome:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

- **Keyboard:** ← → bank and turn, ↑ ↓ climb and dive, Shift throttle up,
  Ctrl throttle down, Space start or restart, P pause, M mute.
- **Mouse:** move the pointer to steer toward it, hold the left button to
  boost, click the on-screen buttons to start or fly again.

Fly through all 8 golden rings to finish the mission. Each ring is worth
100 points and adds 4 seconds to the clock. Dropping below 120 feet
splashes the plane into the sea and costs one of 3 lives.

## What is in the game

- `game/index.html` — the page: one full-screen canvas, no images, no
  network requests.
- `game/src/config.js` — tuning and the fixed ring course over the islands.
- `game/src/world.js` — the flight model: banking, climbing, throttle,
  rings, crashes, the clock and the score.
- `game/src/render.js` — dawn sky, sea, volcanic islands, the runway,
  the rings, the plane in chase view and the lit HUD instruments.
- `game/src/input.js` — keyboard and mouse, both able to fly alone.
- `game/src/audio.js` — WebAudio beeps: ring chime, crash thud, alarms.
- `game/src/shots.js` — the four screenshot scenes, played by an
  autopilot from a fixed seed so every frame is reproducible.
- `game/src/random.js` — a small seeded generator; the game never uses
  `Math.random`.
- `game/src/main.js` — boot, the frame loop and the title / play / pause /
  over screens.

`main.ts` (Node 22, standard library only) hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`.

## Screenshots

Four real renders of the game's own code, in `screenshots/`:

1. `1-title.jpg` — the title screen over the dawn course.
2. `2-play.jpg` — mid-flight, the next ring ahead and the runway island
   in the distance.
3. `3-ring.jpg` — the moment a ring is cleared, golden flash and +100.
4. `4-end.jpg` — the mission-complete screen.

They are staged with `shots.json` (`?shot=start|play|ring|end&seed=1`).

## License

MIT. See `LICENSE`.
