// Shots: deterministic staged fight states for the screenshot sheet.
// ?shot=cover|kick|block|ko&seed=1 renders one frozen frame of live play —
// the same update/render code as the real game, with the fighters, health,
// timer and round pips set to a moment that shows the game at its best.
// Every shot is a real render of the game's own code, never edited.

import { MOVES } from './config.js';

// Put a fighter into a mid-attack pose at an exact move frame.
function poseAttack(f, move, frame) {
  f.state = 'attack';
  f.move = move;
  f.moveFrame = frame;
  f.stateFrame = frame;
  f.vx = 0;
}

function poseHit(f, frames) {
  f.state = 'hit';
  f.stateFrame = frames;
  f.hitstunFrames = 18;
  f.flash = 4;
}

export function stageShot(name, game) {
  const { a, b, combat } = game;
  const seed = game.shotSeed || 1;
  combat.startMatch();
  combat.phase = 'fight';
  combat.phaseFrame = 0;
  game.state = 'fight';

  if (name === 'cover') {
    // Round 1, mid-fight: Ember's jab lands on Frost, sparks at the glove.
    combat.round = 1;
    combat.timer = 47;
    a.hp = 78; b.hp = 64;
    a.x = 540; b.x = 670;
    a.facing = 1; b.facing = -1;
    poseAttack(a, 'jab', MOVES.jab.startup + 1);
    poseHit(b, 2);
    combat.hitstop = 5;
    combat.spawnSparks(632, 505, a.def.accent, 16, 'ko');
    combat.spawnSparks(632, 505, '#ffffff', 8, 'ko');
  } else if (name === 'kick') {
    // Round 1, later: Frost's long kick catches Ember stepping in.
    combat.round = 1;
    combat.timer = 33;
    a.hp = 61; b.hp = 52;
    a.x = 710; b.x = 585;
    a.facing = -1; b.facing = 1;
    a.state = 'walk'; a.stateFrame = 6; a.walkPhase = 1.2;
    poseAttack(b, 'kick', MOVES.kick.startup + 2);
    poseHit(a, 3);
    combat.hitstop = 7;
    combat.spawnSparks(668, 552, b.def.accent, 16, 'ko');
  } else if (name === 'block') {
    // Round 2, Ember up a round: Frost's uppercut meets Ember's block.
    combat.round = 2;
    combat.timer = 21;
    a.hp = 84; b.hp = 71;
    a.roundsWon = 1;
    a.x = 595; b.x = 700;
    a.facing = 1; b.facing = -1;
    a.state = 'block'; a.stateFrame = 8;
    poseAttack(b, 'uppercut', MOVES.uppercut.startup + 1);
    combat.hitstop = 4;
    combat.spawnSparks(584, 520, '#a5f3fc', 16, 'block');
  } else if (name === 'ko') {
    // Round 2, the finish: Ember's uppercut launches Frost — K.O., match over.
    combat.round = 2;
    combat.timer = 12;
    a.hp = 45; b.hp = 0;
    a.roundsWon = 1;
    a.x = 560; b.x = 700;
    a.facing = 1; b.facing = -1;
    a.state = 'win'; a.stateFrame = 30;
    b.state = 'down'; b.stateFrame = 40;
    combat.phase = 'matchEnd';
    combat.phaseFrame = 10;
    combat.matchWinner = a;
    combat.roundWinner = a;
    a.roundsWon = 2;
    combat.spawnSparks(700, 540, '#ffffff', 18, 'ko');
    combat.spawnSparks(700, 540, a.def.accent, 12, 'ko');
  }
  // Freeze the staged frame: no updates run in shot mode, so the render is
  // identical every time for the same seed. Clear the hit flash (it would
  // otherwise freeze the fighters white) and, except for the KO, move past
  // the FIGHT! banner so it never covers the fighters.
  a.flash = 0;
  b.flash = 0;
  if (name !== 'ko') combat.phaseFrame = 45;
  game.frozen = true;
  game.shotName = name;
}

export const SHOT_NAMES = ['cover', 'kick', 'block', 'ko'];
