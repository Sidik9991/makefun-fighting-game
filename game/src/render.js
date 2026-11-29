// Render: the whole picture — dusk rooftop, two fighters drawn as distinct
// silhouettes, hit sparks, and the live HUD (health bars, timer, round pips).
// Fighters are drawn procedurally from their state, so every pose (idle, walk,
// block, jab, kick, uppercut, hit, down, win) reads at a glance in a screenshot.
//
// Angles: a limb angle is measured from the +x axis, positive toward +y (down).
// Poses are stored facing-independent: arm [shoulder, elbow] where 0 is straight
// forward and negative is up; leg [thigh, knee] where 0 is straight down and
// positive is forward. Mirroring for the left-facing fighter is π − angle.

import { FLOOR_Y, STAGE, VIEW } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A limb as a thick rounded line from a joint, at an angle, with length.
function limb(ctx, x, y, angle, len, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
  ctx.stroke();
  return { x: x + Math.cos(angle) * len, y: y + Math.sin(angle) * len };
}

// Mirror a forward-relative angle for a fighter facing left.
const mir = (a, facing) => (facing === 1 ? a : Math.PI - a);

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.embers = [];
  }

  seedEmbers(random) {
    this.embers = [];
    for (let i = 0; i < 46; i++) {
      this.embers.push({
        x: random() * VIEW.w, y: random() * VIEW.h,
        s: 1 + random() * 2.4, v: 0.3 + random() * 0.8, drift: (random() - 0.5) * 0.4,
        tw: random() * Math.PI * 2,
      });
    }
  }

  drawStage(t, embersOn) {
    const { ctx } = this;
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    g.addColorStop(0, STAGE.skyTop);
    g.addColorStop(0.55, STAGE.skyMid);
    g.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, FLOOR_Y + 2);
    // Setting sun.
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath(); ctx.arc(STAGE.sunX, STAGE.sunY, STAGE.sunR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,150,80,0.25)';
    ctx.beginPath(); ctx.arc(STAGE.sunX, STAGE.sunY, STAGE.sunR + 26, 0, Math.PI * 2); ctx.fill();
    // Skyline, far then near, with lit windows.
    this.skyline(520, 90, STAGE.skylineFar, 3, false);
    this.skyline(560, 130, STAGE.skylineNear, 7, true);
    // Neon sign on the far building.
    ctx.save();
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff5c8a'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ff8fb0';
    ctx.fillText(STAGE.neon, 1010, 470);
    ctx.restore();
    // Rooftop floor.
    ctx.fillStyle = STAGE.roof;
    ctx.fillRect(0, FLOOR_Y, VIEW.w, VIEW.h - FLOOR_Y);
    ctx.fillStyle = STAGE.roofEdge;
    ctx.fillRect(0, FLOOR_Y, VIEW.w, 6);
    ctx.fillStyle = STAGE.roofLine;
    ctx.fillRect(0, FLOOR_Y, VIEW.w, 2);
    // String lights across the roof.
    ctx.strokeStyle = 'rgba(255,180,90,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 300);
    ctx.quadraticCurveTo(640, 380, 1220, 300);
    ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const x = 60 + (i / 12) * 1160;
      const y = 300 + Math.sin((i / 12) * Math.PI) * 62;
      ctx.fillStyle = ['#ffd166', '#ff6b6b', '#7dd3fc', '#c084fc'][i % 4];
      ctx.beginPath(); ctx.arc(x, y + 8, 5, 0, Math.PI * 2); ctx.fill();
    }
    // Drifting embers.
    if (embersOn) {
      for (const e of this.embers) {
        e.y -= e.v; e.x += e.drift + Math.sin(t / 40 + e.tw) * 0.3;
        if (e.y < -6) { e.y = VIEW.h + 4; e.x = Math.random() * VIEW.w; }
        ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * Math.sin(t / 25 + e.tw))},60,${0.55 + 0.35 * Math.sin(t / 18 + e.tw)})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  skyline(yBase, maxH, color, seed, lit) {
    const { ctx } = this;
    ctx.fillStyle = color;
    let x = -20;
    let i = 0;
    while (x < VIEW.w + 40) {
      const w = 60 + ((seed * 37 + i * 53) % 70);
      const h = 40 + ((seed * 91 + i * 29) % maxH);
      ctx.fillRect(x, yBase - h, w, h);
      if (lit) {
        ctx.fillStyle = 'rgba(255,210,120,0.75)';
        for (let wy = yBase - h + 12; wy < yBase - 14; wy += 22) {
          for (let wx = x + 10; wx < x + w - 10; wx += 18) {
            if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 5, 7);
          }
        }
        ctx.fillStyle = color;
      }
      x += w + 14;
      i++;
    }
  }

  // Pose: joint angles per state, interpolated by frame progress.
  // arm [shoulder, elbow]: 0 = straight forward, negative = raised.
  // leg [thigh, knee]: 0 = straight down, positive = forward.
  poseFor(f) {
    const p = f.stateFrame;
    const fwd = f.facing;
    const base = {
      lean: 0.12, crouch: 0, hipY: 0,
      armF: [0.6, -0.9], armB: [0.9, -1.2],
      legF: [0.35, -0.5], legB: [-0.3, -0.7], head: 0,
    };
    if (f.state === 'walk') {
      const s = Math.sin(f.walkPhase);
      base.legF = [0.5 * s, -0.4]; base.legB = [-0.5 * s, -0.5];
      base.armF = [0.3 * s + 0.4, -0.8]; base.armB = [-0.3 * s + 0.6, -0.9];
      base.hipY = Math.abs(Math.cos(f.walkPhase)) * -3;
    } else if (f.state === 'block') {
      base.crouch = 10; base.lean = 0.3;
      base.armF = [-0.7, -0.9]; base.armB = [-0.5, -1.1];
      base.legF = [0.6, -1.0]; base.legB = [-0.5, -1.1];
    } else if (f.state === 'attack' && f.move === 'jab') {
      const k = Math.min(1, p / 4);
      base.lean = 0.12 + 0.25 * k;
      base.armF = [0.6 - 0.55 * k, -0.9 + 0.85 * k];
      base.legF = [0.5, -0.4]; base.legB = [-0.4, -0.8];
    } else if (f.state === 'attack' && f.move === 'kick') {
      const k = Math.min(1, p / 9);
      base.lean = 0.12 - 0.3 * k;
      base.legF = [0.35 + 1.1 * k, -0.5 + 0.4 * k];
      base.legB = [-0.3, -0.9];
      base.armF = [1.0, -0.6]; base.armB = [1.3, -0.8];
    } else if (f.state === 'attack' && f.move === 'uppercut') {
      const k = Math.min(1, p / 14);
      base.crouch = 14 * (1 - k);
      base.lean = 0.12 - 0.35 + 0.7 * k;
      base.armF = [0.6 - 2.2 * k, -0.9 + 0.7 * k];
      base.armB = [0.9 - 1.6 * k, -1.2 + 0.9 * k];
      base.legF = [0.4, -0.9]; base.legB = [-0.5, -1.0];
    } else if (f.state === 'hit') {
      base.lean = -0.45; base.head = -0.3;
      base.armF = [-2.2, -0.4]; base.armB = [-2.5, -0.5];
      base.legF = [0.2, -0.3]; base.legB = [-0.6, -0.6];
    } else if (f.state === 'blockstun') {
      base.lean = -0.3; base.crouch = 6;
      base.armF = [-0.7, -0.9]; base.armB = [-0.5, -1.1];
    } else if (f.state === 'jump') {
      base.legF = [0.7, -1.3]; base.legB = [-0.5, -1.5];
      base.armF = [-0.9, -0.5]; base.armB = [-1.3, -0.6];
    } else if (f.state === 'win') {
      const k = Math.min(1, p / 20);
      base.armF = [0.6 - 2.5 * k, -0.9 + 0.7 * k];
      base.armB = [0.9 - 2.6 * k, -1.2 + 0.9 * k];
      base.lean = -0.15; base.head = -0.2;
    }
    return { ...base, lean: base.lean * fwd, head: base.head * fwd };
  }

  drawFighter(f, t) {
    const { ctx } = this;
    const d = f.def;
    const flash = f.flash > 0;
    // Ground shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, FLOOR_Y + 8, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === 'down') {
      // Lying flat on the roof, one arm out.
      ctx.save();
      ctx.translate(f.x, FLOOR_Y - 12);
      ctx.rotate(f.facing * 0.06);
      ctx.fillStyle = flash ? '#ffffff' : d.primary;
      rr(ctx, -70, -16, 118, 26, 12); ctx.fill();
      ctx.fillStyle = d.dark;
      rr(ctx, 34, -20, 26, 22, 10); ctx.fill(); // head
      ctx.fillStyle = d.secondary;
      ctx.fillRect(-78, -10, 26, 7); // outstretched arm
      ctx.restore();
      return;
    }

    const pose = this.poseFor(f);
    const hipY = f.y - 62 + pose.crouch + pose.hipY;
    const hipX = f.x;
    const shoulderY = hipY - 52;
    const shoulderX = hipX + pose.lean * 40;
    const headY = shoulderY - 26;
    const headX = shoulderX + pose.lean * 14 + pose.head * 20;
    const body = flash ? '#ffffff' : d.primary;
    const dark = flash ? '#e8e8e8' : d.dark;
    const face = f.facing;

    // Two-segment arm: shoulder angle (forward-relative) then forearm.
    const arm = (x, y, a, color) => {
      const sA = mir(a[0], face);
      const fA = mir(a[0] + a[1], face);
      const el = limb(ctx, x, y, sA, 28, 10, color);
      const end = limb(ctx, el.x, el.y, fA, 26, 9, color);
      return end;
    };
    // Two-segment leg: thigh angle from straight down, then shin.
    const leg = (x, y, a, color) => {
      const tA = Math.PI / 2 - a[0] * face;
      const sA = Math.PI / 2 - (a[0] + a[1]) * face;
      const knee = limb(ctx, x, y, tA, 34, 12, color);
      limb(ctx, knee.x, knee.y, sA, 34, 11, color);
    };

    ctx.save();
    // Back leg, back arm (darker).
    leg(hipX, hipY, pose.legB, dark);
    arm(shoulderX, shoulderY, pose.armB, dark);
    // Torso.
    ctx.strokeStyle = body;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();
    // Belt / sash.
    ctx.strokeStyle = d.secondary;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hipX - 12, hipY - 2);
    ctx.lineTo(hipX + 12, hipY - 2);
    ctx.stroke();
    // Front leg, front arm.
    leg(hipX, hipY, pose.legF, body);
    const fist = arm(shoulderX, shoulderY, pose.armF, body);
    // Glove.
    ctx.fillStyle = d.secondary;
    ctx.beginPath(); ctx.arc(fist.x, fist.y, 8, 0, Math.PI * 2); ctx.fill();
    // Head: hood + face.
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.secondary;
    ctx.beginPath(); ctx.arc(headX, headY - 4, 15, Math.PI, Math.PI * 2); ctx.fill(); // hood ridge
    ctx.fillStyle = '#1a1210';
    ctx.beginPath(); ctx.arc(headX + 7 * face, headY - 1, 2.5, 0, Math.PI * 2); ctx.fill(); // eye
    // Scarf trailing behind the head.
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(headX - 6 * face, headY + 10);
    ctx.quadraticCurveTo(headX - 26 * face, headY + 16 + Math.sin(t / 12 + f.slot) * 3, headX - 38 * face, headY + 26);
    ctx.stroke();
    ctx.restore();
  }

  drawSparks(sparks) {
    const { ctx } = this;
    for (const s of sparks) {
      const a = 1 - s.life / s.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
      // Star spikes on hard hits.
      if (s.kind !== 'block') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x - 9 * a, s.y); ctx.lineTo(s.x + 9 * a, s.y);
        ctx.moveTo(s.x, s.y - 9 * a); ctx.lineTo(s.x, s.y + 9 * a);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawHud(a, b, combat) {
    const { ctx } = this;
    this.healthBar(48, 26, 520, a, true);
    this.healthBar(712, 26, 520, b, false);
    // Timer.
    ctx.fillStyle = '#1a1210';
    ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, combat.timer)), 640, 53);
    // Round pips, below the names so they never overlap them.
    this.pips(48, 88, a.roundsWon);
    this.pips(1232, 88, b.roundsWon, true);
    ctx.textBaseline = 'alphabetic';
  }

  healthBar(x, y, w, f, leftToRight) {
    const { ctx } = this;
    const pct = Math.max(0, f.hp / 100);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 4, y - 4, w + 8, 30, 6); ctx.fill();
    ctx.fillStyle = '#3d1f26';
    rr(ctx, x, y, w, 22, 4); ctx.fill();
    const fw = w * pct;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, f.def.secondary);
    grad.addColorStop(1, f.def.primary);
    ctx.fillStyle = grad;
    if (leftToRight) { rr(ctx, x, y, fw, 22, 4); ctx.fill(); }
    else { rr(ctx, x + w - fw, y, fw, 22, 4); ctx.fill(); }
    // Low-health pulse.
    if (f.hp <= 25 && f.hp > 0) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(Date.now() / 120);
      ctx.fillStyle = '#ff3b30';
      rr(ctx, x, y, w, 22, 4); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = leftToRight ? 'left' : 'right';
    ctx.fillText(f.def.name, leftToRight ? x : x + w, y + 44);
    ctx.restore();
  }

  pips(x, y, won, right = false) {
    const { ctx } = this;
    for (let i = 0; i < 2; i++) {
      const px = right ? x - i * 26 : x + i * 26;
      ctx.beginPath();
      ctx.arc(px, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < won ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  banner(text, sub, color) {
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = color; ctx.shadowBlur = 30;
    ctx.fillStyle = color;
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText(text, 640, 330);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, 640, 380);
    }
    ctx.restore();
  }

  titleScreen(t) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(20,8,28,0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('M A K E . F U N   P R E S E N T S', 640, 150);
    ctx.shadowColor = '#ff5c3d'; ctx.shadowBlur = 34;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 104px system-ui, sans-serif';
    ctx.fillText('EMBERFALL', 640, 268);
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = '#ff8a3d';
    ctx.fillText('DUEL', 640, 340);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Ember vs Frost — one rooftop at dusk, first to two rounds.', 640, 392);
    ctx.fillText('Jab twice, then step in. Kick keeps them out. Uppercut punishes.', 640, 422);
    const pulse = 0.6 + 0.4 * Math.sin(t / 18);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 500);
    ctx.globalAlpha = 1;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H uppercut', 640, 560);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / uppercut', 640, 586);
    ctx.fillText('No second player? Press C — the CPU takes P2.  M mutes.  R restarts.', 640, 612);
    ctx.restore();
  }

  controlsHint() {
    const { ctx } = this;
    ctx.save();
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('P1: A/D · W · S · F/G/H      P2: ←/→ · ↑ · ↓ · , / . / /      C: CPU P2 · M: mute · R: restart', 640, 700);
    ctx.restore();
  }
}
