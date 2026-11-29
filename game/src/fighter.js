// Fighter: one combatant's body, state machine and physics.
// States: idle, walk, jump, block, attack (jab/kick/uppercut), hit, blockstun,
// down, win. An attack runs startup -> active -> recovery; on its active frames
// combat.js asks for its hitbox. Facing is always toward the opponent.

import { FLOOR_Y, GRAVITY, MOVES } from './config.js';

export class Fighter {
  constructor(def, slot, x) {
    this.def = def;
    this.slot = slot; // 0 = left (P1), 1 = right (P2)
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = slot === 0 ? 1 : -1;
    this.hp = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null; // active MOVES key while attacking
    this.moveFrame = 0;
    this.attackHasHit = false;
    this.roundsWon = 0;
    this.onGround = true;
    this.walkPhase = 0;
    this.flash = 0; // white flash frames after being hit
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' ||
      this.state === 'blockstun' || this.state === 'down' || this.state === 'win';
  }

  get blocking() { return this.state === 'block'; }

  // Hurtbox: the body rectangle the opponent's hitbox must overlap.
  hurtbox() {
    const crouch = this.state === 'block' || this.state === 'down' ? 0.82 : 1;
    const h = this.height * crouch;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // Attack hitbox, only on active frames: a rectangle reaching out from the
  // fighter's front, at fist height for jab/uppercut, shin height for kick.
  hitbox() {
    if (this.state !== 'attack' || !this.move) return null;
    const m = MOVES[this.move];
    const f = this.moveFrame - m.startup;
    if (f < 0 || f >= m.active) return null;
    const reach = m.reach;
    const yTop = this.move === 'kick' ? this.y - 62 : this.y - 108;
    const h = this.move === 'kick' ? 26 : 30;
    const x0 = this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach;
    return { x: x0, y: yTop, w: reach, h };
  }

  startAttack(move) {
    this.state = 'attack';
    this.move = move;
    this.moveFrame = 0;
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.vx = 0;
  }

  takeHit(dmg, opts = {}) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 4;
    this.hitstunFrames = opts.stun ?? 13;
    if (opts.launch) { this.vy = opts.launch; this.onGround = false; }
    if (this.hp <= 0) {
      this.state = 'down';
      this.stateFrame = 0;
      this.vx = -this.facing * 4;
      return;
    }
    this.state = 'hit';
    this.stateFrame = 0;
    this.vx = -this.facing * (opts.knockback ?? 3);
  }

  takeBlock(dmg, blockstun) {
    this.hp = Math.max(0, this.hp - dmg);
    this.state = 'blockstun';
    this.stateFrame = 0;
    this.blockstunFrames = blockstun;
    this.vx = -this.facing * 1.5;
  }

  win() { this.state = 'win'; this.stateFrame = 0; this.vx = 0; }

  reset(x) {
    this.x = x; this.y = FLOOR_Y; this.vx = 0; this.vy = 0;
    this.hp = 100; this.state = 'idle'; this.stateFrame = 0;
    this.move = null; this.onGround = true; this.flash = 0;
  }

  update(input, opponent, cpu) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;

    // Face the opponent whenever upright.
    if (this.state !== 'down' && this.state !== 'win') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === 'hit') {
      if (this.stateFrame >= (this.hitstunFrames || 13)) { this.state = 'idle'; this.stateFrame = 0; }
    } else if (this.state === 'blockstun') {
      if (this.stateFrame >= (this.blockstunFrames || 10)) { this.state = 'idle'; this.stateFrame = 0; }
    } else if (this.state === 'attack') {
      this.moveFrame++;
      const m = MOVES[this.move];
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.state = 'idle'; this.stateFrame = 0; this.move = null;
      }
    } else if (this.state === 'down' || this.state === 'win') {
      // Stay down / celebrate until the round resets.
    } else {
      // Free to act: walk, jump, block, or start a buffered attack.
      const held = input ? input.readFighter(this.slot) : { left: false, right: false, jump: false, block: false };
      const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      const wantBlock = held.block && this.onGround;
      if (cpu) {
        const c = cpu(this, opponent);
        if (c.attack && !this.busy) { this.startAttack(c.attack); }
        else if (c.block && this.onGround) { this.state = 'block'; }
        else if (c.jump && this.onGround) { this.vy = -13.5; this.onGround = false; this.state = 'jump'; }
        else if (c.dir !== 0 && this.onGround) {
          this.state = 'walk'; this.vx = c.dir * this.def.speed; this.walkPhase += 0.35;
        } else if (this.onGround) { this.state = 'idle'; this.vx = 0; }
        if (this.state === 'block' && !c.block) { this.state = 'idle'; this.stateFrame = 0; }
      } else if (!this.busy) {
        if (wantBlock) {
          this.state = 'block'; this.vx = 0;
        } else if (held.jump && this.onGround) {
          this.vy = -13.5; this.onGround = false; this.state = 'jump'; this.vx = dir * this.def.speed;
        } else if (dir !== 0 && this.onGround) {
          this.state = 'walk'; this.vx = dir * this.def.speed; this.walkPhase += 0.35;
        } else if (this.onGround) {
          this.state = 'idle'; this.vx = 0;
        }
        if (input && this.onGround && !this.busy) {
          for (const m of ['jab', 'kick', 'uppercut']) {
            if (input.takeBuffered(this.slot, m)) { this.startAttack(m); break; }
          }
        }
      }
      if (this.state === 'block' && !wantBlock && !cpu) { this.state = 'idle'; this.stateFrame = 0; }
    }

    // Physics: gravity, floor, stage bounds, and never walk through the opponent.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; this.onGround = true; if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; } }
    const minX = 60 + this.width / 2, maxX = 1220 - this.width / 2;
    this.x = Math.max(minX, Math.min(maxX, this.x));
    const gap = (this.width + opponent.width) / 2 + 4;
    if (this.onGround && opponent.onGround && Math.abs(this.x - opponent.x) < gap && Math.abs(this.y - opponent.y) < 10) {
      const push = (gap - Math.abs(this.x - opponent.x)) / 2;
      this.x += this.x < opponent.x ? -push : push;
    }
    // Friction on the ground when not walking.
    if (this.onGround && this.state !== 'walk') this.vx *= 0.6;
    if (Math.abs(this.vx) < 0.1) this.vx = 0;
  }
}
