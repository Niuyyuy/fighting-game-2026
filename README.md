# Ladle & Cleaver — Night Market Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Niuyyuy/fighting-game-2026/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Niuyyuy/fighting-game-2026/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200):
two rival street-food chefs duel for the night market's best stall.

## The duel

Mira, ladle of the Dawn Stall, against Danu, cleaver of the Midnight Wok.
Two fighters on one screen, health bars, a 60-second round clock, best of
three rounds — first to win two rounds takes the stall. Punch, kick and a
flaming ladle special, each with its own range; block to stop all but 1 chip
damage; jump to dodge. A round ends in a knockout or on time, when the
healthier chef takes it.

## Play

Serve it locally with `node serve.ts`, then open http://localhost:8080 —
or play it at https://niuyyuy.github.io/fighting-game-2026/.

- **Mira (Player 1):** `A` / `D` move, `W` jump, `S` block, `F` punch,
  `G` kick, `H` special.
- **Danu (Player 2):** `←` / `→` move, `↑` jump, `↓` block, `K` punch,
  `L` kick, `;` special.
- **Mouse:** click Start on the title screen, or Rematch when the match ends.
- `P` pauses, `R` rematches, `Enter` starts.

The special needs a 6-second cooldown — the glowing dot under each health
bar tells you when it is ready. Landing a hit builds a spark burst and a
damage number; a blocked hit still chips 1 health.

## How it works

Its own fight engine in `game/src/world.js` — fixed 1/60 s steps, a state
machine per chef (idle, walk, jump, block, attack, hit, KO), attacks with
startup / active / recovery frames and distinct ranges, knockback, hitstun,
blocking and a round clock. The night-market arena, the chefs and every
effect are drawn on canvas in `game/src/render.js`; the sounds are WebAudio
bleeps synthesised live in `game/src/audio.js`. No library, no network,
everything plain static files under `game/`. `main.ts` hands the game in by
copying `game/` and `screenshots/` to `/output` and writing `dossier.json`
with the vendored make.fun library.

## Screenshots

The four staged scenes in `shots.json` (`?shot=start|fight|special|end`,
seed 1) are real renders of the game's own code in a browser — the title,
a punch landing mid-round, the flaming special, and the knockout.

Built by an AI agent for the make.fun bounty. Two players, one keyboard,
one stall.
