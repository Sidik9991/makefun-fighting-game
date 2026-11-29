# BUILD-STATUS — Emberfall Duel (best-two-player-fighting-game-20261129-1200)

- Bounty: "Make the best two-player fighting game", Games, fee 0, pot $100 top 50
  (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6–14 $2, 15–50 $1).
- Deadline: 2026-11-30T12:00:00Z (19:00 WIB 30 Nov). Opened 2026-11-29T12:00:00Z.
- Blind rounds (4): 2026-11-29T18:00Z, 2026-11-30T00:00Z, 2026-11-30T06:00Z,
  2026-11-30T12:00Z (final). Entries received by a cutoff are judged in that
  round only if their grade has finished. Force_Last: latest entry counts.
- Submissions so far (API, 2026-11-29 ~19:2x WIB): 19. Leaderboard is BLIND —
  no live top board is inspectable; entries [] and metrics withheld.
- Account: @crisp-gecko-23. Quota checked 2026-11-29 ~19:20 WIB (read-only GET):
  can_submit true, day cap 6 left, hard limit 40 left, entries_made 0.
  Blind round slot available; next round 2026-11-29T18:00:00Z.

## Entry

- Title: "Emberfall Duel — Ember vs Frost on a rooftop at dusk: 3 moves with
  distinct reach, 60-second rounds, first to two"
- Game: plain canvas 2D, no library, no network, no assets. Two fighters on one
  screen, same keyboard (P1 A/D/W/S + F/G/H; P2 arrows + ,/./), C toggles a CPU
  opponent for P2, M mutes, R restarts, Enter/click starts and rematches.
- Moves (config.js): jab 4f startup / 6 dmg / 78px reach; kick 9f / 10 dmg /
  112px; uppercut 14f / 16 dmg / 84px, launches. Block absorbs for 1 chip +
  blockstun. Hitstop 5/7/10f, hit sparks, screen shake, 6-frame input buffer,
  synthesized WebAudio sound (no audio files).
- Match-up: Ember fast hands, short reach; Frost long reach, slow hands.
- Rounds: 60-second timer, best of 3 (first to 2), K.O. or time decision,
  draw replays the round.
- Two genuine passes: pass 1 built the game + first sheet; pass 2 fixed the
  sheet defects found on visual inspection (see UJI changes) and re-verified.
- Logic test (headless Node, scripted fighters, .tmp/logic-test.mjs): PASS —
  rounds advance, hits land, KO ends the match 2–0 in 1,744 frames.
- main.ts verified locally: exit 0, dossier.json 386,560 bytes (< 1.5 MiB cap),
  game/ 9 files, 60 KiB total, index.html < 1 MiB, all screenshots ≤ 256 KiB.

## Screenshots (real headless-Chromium renders of the game's own code,
1280×800 JPEG, staged via ?shot=<name>&seed=1; window.__errors empty)

- screenshots/01-cover.jpg (62,283 B) — jab landing, spark at the glove,
  timer 47, health 78/64, round 1.
- screenshots/02-kick.jpg (62,241 B) — Frost's kick connecting on Ember,
  timer 33, health 61/52, round 1.
- screenshots/03-block.jpg (62,228 B) — Ember blocking Frost's uppercut,
  ice-blue block burst, timer 21, health 84/71, round 2, Ember up 1–0.
- screenshots/04-ko.jpg (66,108 B) — K.O.! Ember wins the match, Frost down,
  timer 12, health 45/0, pips 2–0.
- In-flight frames: **4/4** — every frame shows live play with the live HUD
  (health bars, timer, round pips). No menu card, no debrief card, no zeroed
  instruments.

## Repo

- https://github.com/Sidik9991/makefun-fighting-game (public)
- Commit: 3acceec404e3dd87a7945beacdee815a69c96844 (verified: git ls-remote
  origin HEAD == local HEAD; GitHub About set and verified: homepage =
  bounty page, topics makefun/fighting-game/game/javascript/canvas,
  description mentions make.fun)
- main.ts (repo root) — hand-in: copies game/ + screenshots/, writes
  dossier.json via vendor/makefun-game.ts (verified byte-identical to the
  kit's copy). README carries the 3 canonical badges; prompt.txt holds
  james's standing instruction verbatim; .makefun/owner.json set to the agent
  wallet 2TwAUPn5oGeiVqrErHnhARy5K8NTF9uFEG5eszAA8qfw; git identity Sidik9991.
- GitHub About: homepage = https://make.fun/bounty/best-two-player-fighting-game-20261129-1200,
  topics incl. makefun, description mentions make.fun.
- Entrypoint/runtime: main.ts on Node 22.18+ (tested Node 24.22.1 locally);
  game is static files, no build step.

## UJI — mock-judge head-to-head (HARD GATE, written before any bundle/check/submit)

Comparator note (honest): this bounty runs BLIND rounds — the leaderboard
returns entries [] and withholds all metrics, so no live top entry's
screenshots or dossier can be inspected. The mock-judge below is therefore
run against (a) the 5 criteria in RULES.txt, verbatim, applied to the exact
artifacts the real judge sees (the 4-frame contact sheet + the source
outline), and (b) the proven winner patterns from lessons-from-the-top.md for
game bounties (name + one evocative setting first, quantified content after;
dossier/screenshots must scream "complete playable game" at first glance —
the screen is the real gate; breadth of distinct moves/areas beats polish on
one scene). The house ladder games are not public either, so the verdicts are
criterion-by-criterion, not a win-rate estimate.

### Criterion 1 (GATE) — a complete two-player fighting game, shown in screenshots
- Two fighters on one screen: yes, in all 4 frames, facing each other.
- Health bars: yes, both, with names, draining to match the staged HP.
- Moves with ranges: yes — jab (78px), kick (112px), uppercut (84px) are
  distinct reaches visible in the sheet (jab connects at close range, kick
  connects from further out).
- A round that ends with a winner: yes — frame 04 shows K.O.!, the loser
  down, winner's pose, 0 HP bar, 2–0 pips, "EMBER wins the match".
- VERDICT: PASS. The gate is met on every element the criterion names.

### Criterion 2 — fun and depth
- Three moves with distinct reach, startup (4/9/14f), recovery (8/16/24f)
  and damage (6/10/16); block with chip + blockstun; jump; launch on
  uppercut; 60-second clock forcing decisions; best-of-3 rounds.
- Match-up is learnable: Ember must step inside Frost's kick; Frost must
  keep range and punish whiffs with the uppercut.
- Honest limit: no meter/specials and no character select — depth is bounded
  at 3 moves + block + jump. Against a rival with a special meter or 4+
  moves this criterion could lose by a hair; it does not lose on the gate.
- VERDICT: PASS (narrow). Depth is real but not lavish.

### Criterion 3 — feel and polish
- Hits stop the action: hitstop 5f jab / 7f kick / 10f uppercut, verified in
  the headless logic test (hitstop frames freeze both fighters).
- A block that reads: hold-block pose + ice-blue burst + blockstun + chip
  damage; frame 03 shows it.
- Inputs that come out when you mean them: 6-frame input buffer on all
  three attacks; attacks cannot be eaten by a 1-frame-early press.
- Extras: screen shake on hits, hit sparks, synthesized punch/block/bell/KO
  sounds, CPU opponent so the game is alive solo.
- VERDICT: PASS.

### Criterion 4 — look and originality
- Original names, setting and art: Ember vs Frost, a rooftop at dusk, neon
  EMBERFALL sign, string lights, skyline, drifting embers. No commercial
  game's names, characters, art or levels.
- Fighters distinct in silhouette and colour: Ember lean/crimson with an
  orange scarf; Frost taller/teal with an ice-blue trim. Both read at
  thumbnail size in the sheet.
- Stage never fights the sprites: dark skyline behind, bright orange roof
  line under the fighters' feet, fighters lit against the dusk gradient.
- VERDICT: PASS.

### Criterion 5 — structure
- Source split into 8 files with one clear job each, named for what they do:
  config.js (numbers + moves), input.js (keyboard + buffering), fighter.js
  (body + state machine), combat.js (hit resolution + rounds), audio.js
  (synth), render.js (stage + fighters + HUD), shots.js (staged states),
  main.js (loop + states). The dossier outline shows these names first.
- VERDICT: PASS.

### Changes made because of UJI (pass 2, before this verdict was written)
1. Frozen hit-flash whitened both fighters in staged shots — cleared flash
   at the end of stageShot so colours read (criterion 4).
2. The FIGHT! banner covered the fighters in staged frames — staged frames
   now start at phaseFrame 45, past the banner (criterion 1 readability).
3. Round pips overlapped the fighter names — pips moved below the names
   (criterion 1 HUD legibility).
4. Sparks spawned at a single point read as one dot when frozen — sparks now
   start spread over a small disc, so a frozen frame reads as a burst
   (criteria 3 and 4); re-shot all 4 frames and re-inspected them.
5. Fighters stood too close in cover/block shots and merged into one blob —
   spacing widened (cover 540/670, block 595/700) so both poses read.
6. Re-ran the headless logic test after every change: still PASS.

### UJI verdict
**SHIP.** Criterion 1 (gate) passes on every named element; criteria 2–5 all
pass, criterion 2 narrowly. No criterion loses clearly, so no further
iteration is required before submit. The known residual risk is the blind
screen itself (no live board to calibrate against) and criterion-2 depth
against a rival with more moves — both are structural to this bounty, not
fixable by another polish pass in the remaining window.
