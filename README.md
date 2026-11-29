# Emberfall Duel — Ember vs Frost on a rooftop at dusk

[![make.fun competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Sidik9991/makefun-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Sidik9991/makefun-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A two-player fighting game built for the [make.fun "best two-player fighting game" bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200). Ember vs Frost on a rooftop at dusk — first to two rounds, 60-second clock.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open http://localhost:8080). No build step, no network requests: every file is local.

- **P1 (Ember)** — `A`/`D` move · `W` jump · `S` block · `F` jab · `G` kick · `H` uppercut
- **P2 (Frost)** — `←`/`→` move · `↑` jump · `↓` block · `,` jab · `.` kick · `/` uppercut
- `C` toggles a CPU opponent for P2, `M` mutes, `R` restarts, `Enter`/click starts and rematches.

## The fight

| Move | Startup | Damage | Reach | Character |
| --- | --- | --- | --- | --- |
| Jab | 4f | 6 | 78px | Fast, short — Ember's pressure tool |
| Kick | 9f | 10 | 112px | Long, slower — Frost keeps Ember out |
| Uppercut | 14f | 16 | 84px | Slow, launches — punishes whiffs |

Blocking absorbs a hit for 1 chip damage and blockstun. Every landed hit freezes both fighters (hitstop), throws sparks, and shakes the screen; the uppercut launches. Attack presses are buffered 6 frames, so an input pressed a hair early still comes out. All sound is synthesized with WebAudio — no audio files.

## Screenshots

Four real renders of the game's own code (`?shot=cover|kick|block|ko&seed=1`): a jab landing, a kick connecting, a block absorbing an uppercut, and the K.O. that ends the match. Every frame shows live play with the live HUD — health bars, timer, round pips.
