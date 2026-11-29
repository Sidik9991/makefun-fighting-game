// Input: one keyboard, two fighters, plus mouse for the title and rematch.
// P1 (left): A/D walk, W jump, S block, F jab, G kick, H uppercut.
// P2 (right): arrows walk/jump/block, , (comma) jab, . (period) kick, / uppercut.
// Attack presses are buffered for 6 frames: a press made a hair early is held
// and fires the moment the fighter is free — inputs come out when you mean them.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', uppercut: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', kick: 'Period', uppercut: 'Slash',
};
const BUFFER_FRAMES = 6;
const MOVES = ['jab', 'kick', 'uppercut'];

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered, consumed each frame
    this.buffer = [{}, {}]; // per fighter: move -> frames left in buffer
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKey = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.down.add(e.code);
        this.pressed.add(e.code);
      }
    };
    this.onKeyUp = (e) => this.down.delete(e.code);
    this.onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      this.mouse.y = (e.clientY - r.top) * (720 / r.height);
    };
    this.onMouseDown = (e) => { this.onMouseMove(e); this.mouse.clicked = true; };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  // Held directions for one fighter; records fresh attack presses into the buffer.
  readFighter(slot) {
    const keys = slot === 0 ? P1_KEYS : P2_KEYS;
    for (const move of MOVES) {
      if (this.pressed.has(keys[move])) this.buffer[slot][move] = BUFFER_FRAMES;
    }
    return {
      left: this.down.has(keys.left), right: this.down.has(keys.right),
      jump: this.down.has(keys.jump), block: this.down.has(keys.block),
    };
  }

  // Take a buffered attack if one is waiting; the fighter calls this only
  // on a frame where it is free to act, so the press is never lost.
  takeBuffered(slot, move) {
    if ((this.buffer[slot][move] || 0) > 0) {
      this.buffer[slot][move] = 0;
      return true;
    }
    return false;
  }

  bufferedAny(slot) {
    return MOVES.some((m) => (this.buffer[slot][m] || 0) > 0);
  }

  // Any confirm key (Enter/Space) or a mouse click, for title and rematch.
  confirmPressed() {
    return this.pressed.has('Enter') || this.pressed.has('Space') || this.mouse.clicked;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    for (const buf of this.buffer) {
      for (const k of Object.keys(buf)) if (buf[k] > 0) buf[k]--;
    }
  }
}
