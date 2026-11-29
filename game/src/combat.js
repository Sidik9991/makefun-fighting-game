// Combat: resolving attacks, hitstop, sparks, rounds and the match.
// One attack lands when its active hitbox overlaps the opponent's hurtbox
// while the opponent faces it. A blocking opponent takes 1 chip damage and
// blockstun; anyone else takes full damage, hitstun, knockback, and — on an
// uppercut — a launch. Every landed hit freezes both fighters for the move's
// hitstop frames: hits stop the action for a frame, so they read.

import { MOVES, ROUND_TIME } from './config.js';

export class Combat {
  constructor(a, b) {
    this.a = a; // fighter slot 0 (left)
    this.b = b; // fighter slot 1 (right)
    this.sparks = []; // {x, y, vx, vy, life, maxLife, color, size, kind}
    this.hitstop = 0;
    this.shake = 0;
    this.round = 1;
    this.phase = 'intro'; // intro -> fight -> roundEnd -> matchEnd
    this.phaseFrame = 0;
    this.timer = ROUND_TIME;
    this.timerFrames = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.events = []; // text log for the status line / debugging
  }

  get fighting() { return this.phase === 'fight'; }

  startRound() {
    this.a.reset(430);
    this.b.reset(850);
    this.timer = ROUND_TIME;
    this.timerFrames = 0;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.roundWinner = null;
    this.hitstop = 0;
    this.shake = 0;
    this.sparks = [];
  }

  startMatch() {
    this.a.roundsWon = 0;
    this.b.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  spawnSparks(x, y, color, n, kind) {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const sp = 2 + Math.random() * (kind === 'block' ? 3 : 6);
      // Start spread over a small disc, not a single point, so a frozen
      // screenshot frame still reads as a burst.
      const r = Math.random() * 14;
      this.sparks.push({
        x: x + Math.cos(ang) * r, y: y + Math.sin(ang) * r,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
        life: 0, maxLife: 10 + Math.random() * 10, color, size: kind === 'ko' ? 5 : 3, kind,
      });
    }
  }

  // One frame of combat: timer, hit resolution, round and match endings.
  update() {
    this.phaseFrame++;
    for (const s of this.sparks) { s.life++; s.x += s.vx; s.y += s.vy; s.vy += 0.25; }
    this.sparks = this.sparks.filter((s) => s.life < s.maxLife);
    if (this.shake > 0) this.shake--;

    if (this.phase === 'intro') {
      if (this.phaseFrame >= 80) { this.phase = 'fight'; this.phaseFrame = 0; this.events.push('FIGHT'); }
      return;
    }
    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      if (this.phase === 'roundEnd' && this.phaseFrame >= 120) {
        if (this.matchWinner) { this.phase = 'matchEnd'; this.phaseFrame = 0; }
        else { this.round++; this.startRound(); }
      }
      return;
    }
    if (this.phase !== 'fight') return;

    // Round timer: one second per 60 frames.
    if (++this.timerFrames >= 60) {
      this.timerFrames = 0;
      this.timer--;
      if (this.timer <= 0) { this.endRoundByTime(); return; }
    }

    // Hitstop freezes both fighters; sparks still fly.
    if (this.hitstop > 0) { this.hitstop--; return; }

    this.resolveAttack(this.a, this.b);
    this.resolveAttack(this.b, this.a);
  }

  resolveAttack(att, def) {
    const hb = att.hitbox();
    if (!hb || att.attackHasHit) return;
    const hurt = def.hurtbox();
    const overlap = hb.x < hurt.x + hurt.w && hb.x + hb.w > hurt.x &&
      hb.y < hurt.y + hurt.h && hb.y + hb.h > hurt.y;
    if (!overlap) return;
    att.attackHasHit = true;
    const m = MOVES[att.move];
    // Block reads: the defender must be holding block and facing the attacker.
    const facingAttacker = (def.facing === 1 && att.x > def.x) || (def.facing === -1 && att.x < def.x);
    if (def.blocking && facingAttacker) {
      def.takeBlock(1, m.blockstun);
      this.hitstop = 4;
      this.shake = 4;
      const sx = def.facing === 1 ? def.x - def.width / 2 : def.x + def.width / 2;
      this.spawnSparks(sx, def.y - 95, '#a5f3fc', 8, 'block');
      this.events.push(`${def.def.name} blocks ${att.def.name}'s ${m.name}`);
      return;
    }
    const launched = m.launch !== 0;
    def.takeHit(m.dmg, { launch: launched ? m.launch : 0, knockback: launched ? 5 : 3, stun: m.hitstun });
    this.hitstop = m.hitstop;
    this.shake = launched ? 10 : 6;
    const sx = hb.x + (att.facing === 1 ? hb.w : 0);
    this.spawnSparks(sx, hb.y + hb.h / 2, att.def.accent, launched ? 16 : 10, launched ? 'ko' : 'hit');
    this.events.push(`${att.def.name}'s ${m.name} hits ${def.def.name} for ${m.dmg}`);
    if (def.hp <= 0) this.endRound(att, def);
  }

  endRound(winner, loser) {
    this.roundWinner = winner;
    winner.roundsWon++;
    winner.win();
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.shake = 14;
    this.spawnSparks(loser.x, loser.y - 70, '#ffffff', 24, 'ko');
    this.events.push(`K.O.! ${winner.def.name} takes round ${this.round}`);
    if (winner.roundsWon >= 2) this.matchWinner = winner;
  }

  endRoundByTime() {
    const winner = this.a.hp === this.b.hp ? null : (this.a.hp > this.b.hp ? this.a : this.b);
    if (!winner) {
      // A drawn round goes to nobody; replay it.
      this.events.push('Time — draw, round replayed');
      this.phase = 'roundEnd';
      this.phaseFrame = 0;
      return;
    }
    const loser = winner === this.a ? this.b : this.a;
    this.roundWinner = winner;
    winner.roundsWon++;
    winner.win();
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.events.push(`Time! ${winner.def.name} takes round ${this.round} on health`);
    if (winner.roundsWon >= 2) this.matchWinner = winner;
  }
}

// A simple CPU brain for the demo/attract mode: walk into range, attack when
// close, block sometimes when the opponent winds up, jump out of the corner.
export function cpuBrain(self, opponent) {
  const dist = Math.abs(opponent.x - self.x);
  const dir = opponent.x > self.x ? 1 : -1;
  const oppAttacking = opponent.state === 'attack' && opponent.moveFrame < 14;
  if (oppAttacking && dist < 140 && Math.random() < 0.5) return { block: true };
  if (self.state === 'attack' || self.state === 'hit' || self.state === 'blockstun') return {};
  if (dist > 120) return { dir };
  if (dist > 95) return { dir, attack: Math.random() < 0.08 ? 'kick' : null };
  const r = Math.random();
  if (r < 0.12) return { attack: 'uppercut' };
  if (r < 0.3) return { attack: 'kick' };
  if (r < 0.55) return { attack: 'jab' };
  if (r < 0.65) return { block: true };
  return { dir: -dir };
}
