# DUEL SENJA — Bara vs Tirta

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hendr1010/best-two-player-fighting-game-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hendr1010/best-two-player-fighting-game-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that runs offline in a desktop browser from its own static files. Two fighters share one screen on a pier at sunset: **BARA** (fire — tall, slow, long kick, heavy fireball) versus **TIRTA** (water — short, fast jabs, high jump, quick wave).

## How to play

```sh
node serve.ts
# open http://localhost:8080
```

- **1P vs CPU**: press `1` on the title screen, pick a fighter, fight the CPU (3 levels, `C` to change on the select screen).
- **2P VS**: press `2`, pick fighters, share one keyboard.
- **Best of 3 rounds**, 60-second timer, first to 2 round wins. Health bars, super meters (full meter = special projectile), round pips, KO / TIME UP banners, rematch with `R`.

| | P1 | P2 |
|---|---|---|
| Move | A / D | Arrow Left / Right |
| Jump | W | Arrow Up |
| Crouch | S | Arrow Down |
| Jab (fast, short) | F | `,` |
| Kick (longer, heavier) | G | `.` |
| Special (needs full meter) | H | `/` |
| Block | hold away from foe | hold away from foe |

`P` pause · `M` mute · `R` rematch. Mouse works for menus and fighter select.

## What makes it a fighting game

- **Moves with distinct reach and recovery**: jab (fast/short), kick (longer, slower), special projectile (full meter, crosses the arena), block (hold away), crouch, jump + air positioning, dash-by-walk.
- **A match-up to learn**: Bara out-ranges but moves slow; Tirta is fast but must get close. Meter builds on dealing and taking hits, so comebacks are real.
- **Feel**: hit-stop freezes the action on clean hits, screen shake, hit sparks, damage numbers, combo counter, KO flash, procedural WebAudio sounds (hits, whooshes, round bell, KO jingle) — no audio files.
- **Look**: sunset pier arena (orange vs teal so both fighters read at a glance), fighters distinct in silhouette, height and colour, stage that never fights the sprites.

## Structure

- `game/src/config.js` — constants, fighter stats, controls, CPU levels
- `game/src/fighters.js` — fighter state, moves, damage and meter
- `game/src/world.js` — deterministic 60 Hz fight simulation (physics, hits, projectiles, rounds)
- `game/src/input.js` — keyboard, mouse menus, CPU brain, autopilot
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/render.js` — arena, fighters, projectiles, sparks
- `game/src/hud.js` — health bars, meters, timer, pips, banners, menus
- `game/src/shots.js` — staged states for the four screenshots
- `game/src/main.js` — game loop and screen flow

The simulation in `world.js` is pure (no DOM): the same inputs always produce the same fight, verified by the local determinism test (`node test-sim.mjs`, two autopilot runs byte-identical).

## License

MIT — see `LICENSE`.
