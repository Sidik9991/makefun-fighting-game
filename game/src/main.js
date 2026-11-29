// Emberfall Duel — main loop and game states.
// title -> fight (intro "ROUND n" -> "FIGHT!" -> rounds -> K.O.) -> matchEnd.
// ?shot=<name> stages a frozen frame for the screenshot sheet instead.
// No network, no assets: canvas + WebAudio synth only.

import { FIGHTERS, VIEW, rng } from './config.js';
import { Fighter } from './fighter.js';
import { Combat, cpuBrain } from './combat.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { AudioEngine } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

const input = new Input();
input.attach(canvas);
const render = new Renderer(canvas);
render.seedEmbers(rng(shotSeed));
const audio = new AudioEngine();

const a = new Fighter(FIGHTERS.ember, 0, 430);
const b = new Fighter(FIGHTERS.frost, 1, 850);
const combat = new Combat(a, b);
combat.startMatch();

const game = {
  state: 'title', // title | fight
  a, b, combat,
  shotSeed,
  frozen: false,
  shotName: null,
  cpuP2: false,
  t: 0,
  lastEvent: 0,
};

if (shotName) stageShot(shotName, game);

function setStatus(text) {
  statusEl.textContent = text;
}

function update() {
  game.t++;
  // Global keys.
  if (input.pressed.has('KeyM')) {
    const muted = audio.toggleMute();
    setStatus(muted ? 'Sound off' : 'Sound on');
  }
  if (input.pressed.has('KeyR') && game.state === 'fight') {
    combat.startMatch();
    setStatus('Match restarted');
  }
  if (input.pressed.has('KeyC')) {
    game.cpuP2 = !game.cpuP2;
    setStatus(game.cpuP2 ? 'CPU controls Frost (P2)' : 'P2 is human-controlled');
  }

  if (game.state === 'title') {
    if (input.confirmPressed()) {
      audio.ensure();
      combat.startMatch();
      game.state = 'fight';
      audio.bell();
      setStatus('Round 1 — Ember versus Frost');
    }
    // Idle fighters behind the title, facing each other.
    a.state = 'idle'; b.state = 'idle';
    a.stateFrame = game.t; b.stateFrame = game.t;
  } else if (game.state === 'fight') {
    const prevPhase = combat.phase;
    // Hitstop freezes the fighters but not the sparks.
    if (combat.hitstop > 0) {
      combat.update();
    } else {
      a.update(input, b, null);
      // P2: human keys, or the CPU when toggled on / when no P2 key has been
      // pressed yet (attract mode, so the game is alive on first load).
      const p2Human = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period', 'Slash']
        .some((k) => input.down.has(k) || input.pressed.has(k));
      b.update(input, a, game.cpuP2 || !p2Human ? cpuBrain : null);
      combat.update();
    }
    // Sound cues on phase changes and events.
    if (prevPhase === 'intro' && combat.phase === 'fight') audio.bell();
    if (combat.phase === 'roundEnd' && prevPhase === 'fight') audio.ko();
    while (game.lastEvent < combat.events.length) {
      const ev = combat.events[game.lastEvent++];
      setStatus(ev);
      if (ev.includes('hits')) audio.punch();
      if (ev.includes('blocks')) audio.block();
    }
    if (combat.phase === 'matchEnd' && input.confirmPressed()) {
      combat.startMatch();
      setStatus('Rematch — Round 1');
    }
  }
  input.endFrame();
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  // Screen shake on big hits.
  ctx.save();
  if (combat.shake > 0) {
    ctx.translate((Math.random() - 0.5) * combat.shake, (Math.random() - 0.5) * combat.shake);
  }
  render.drawStage(game.t, true);
  render.drawFighter(a, game.t);
  render.drawFighter(b, game.t);
  render.drawSparks(combat.sparks);
  ctx.restore();
  render.drawHud(a, b, combat);
  if (game.state === 'title') {
    render.titleScreen(game.t);
  } else if (combat.phase === 'intro') {
    render.banner(`ROUND ${combat.round}`, combat.round === 1 ? 'First to two rounds' : '', '#ffd166');
  } else if (combat.phase === 'fight' && combat.phaseFrame < 30) {
    render.banner('FIGHT!', '', '#ff5c3d');
  } else if (combat.phase === 'roundEnd' && !combat.matchWinner) {
    render.banner('K.O.!', `${combat.roundWinner.def.name} takes round ${combat.round}`, '#ff5c3d');
  } else if (combat.phase === 'roundEnd' && combat.matchWinner) {
    render.banner('K.O.!', `${combat.matchWinner.def.name} takes round ${combat.round}`, '#ff5c3d');
  } else if (combat.phase === 'matchEnd' && combat.phaseFrame < 60) {
    render.banner('K.O.!', `${combat.matchWinner.def.name} wins the match`, '#ff5c3d');
  } else if (combat.phase === 'matchEnd') {
    render.banner(`${combat.matchWinner.def.name} WINS`, 'Press Enter or click for a rematch — R restarts', '#ffd166');
  }
  if (game.state === 'fight') render.controlsHint();
  // Expose a hook for the screenshot runner and for debugging.
  window.__errors = window.__errors || [];
  window.__game = game;
}

function frame() {
  if (!game.frozen) update();
  draw();
  requestAnimationFrame(frame);
}

// In shot mode the staged frame is drawn once per animation frame but never
// updated, so the capture is deterministic; expose readiness for the runner.
requestAnimationFrame(frame);
window.__ready = true;
