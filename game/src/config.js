// Emberfall Duel — config: every tuned number for the fight lives here.
// One rooftop at dusk, two fighters: EMBER (crimson, fast hands) vs FROST
// (teal, long reach). A move is defined by its startup, active frames, recovery,
// damage, reach and the freeze it causes on hit — the whole match-up is readable
// from this one table.

export const VIEW = { w: 1280, h: 720 };
export const FLOOR_Y = 612; // rooftop surface the fighters stand on
export const ROUND_TIME = 60; // seconds on the clock
export const ROUNDS_TO_WIN = 2; // first to 2 round wins takes the match
export const GRAVITY = 0.7;
export const WALK_SPEED = 3.4;
export const JUMP_VEL = -13.5;

// Mulberry32 — the only randomness in the game, seeded so a screenshot
// staged with a seed renders the same embers every time.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Moves: startup / active / recovery in frames (60fps), damage, reach in px,
// hitstop frames, hitstun frames, blockstun frames, launch height on hit.
export const MOVES = {
  jab:       { startup: 4,  active: 3,  recovery: 8,  dmg: 6,  reach: 78,  hitstop: 5,  hitstun: 13, blockstun: 9,  launch: 0,   name: 'Jab' },
  kick:      { startup: 9,  active: 4,  recovery: 16, dmg: 10, reach: 112, hitstop: 7,  hitstun: 18, blockstun: 12, launch: 0,   name: 'Kick' },
  uppercut:  { startup: 14, active: 4,  recovery: 24, dmg: 16, reach: 84,  hitstop: 10, hitstun: 26, blockstun: 14, launch: -9, name: 'Uppercut' },
};

export const FIGHTERS = {
  ember: {
    name: 'EMBER', full: 'Ember — the rooftop courier',
    primary: '#e5484d', secondary: '#ff8a3d', dark: '#5a1f24', skin: '#f2c19b',
    accent: '#ffb347', height: 132, width: 46, speed: 3.6,
    blurb: 'Fast hands, short reach. Jab twice, then step in.',
  },
  frost: {
    name: 'FROST', full: 'Frost — the night-market brawler',
    primary: '#2dd4bf', secondary: '#7dd3fc', dark: '#123f45', skin: '#e8d9c0',
    accent: '#a5f3fc', height: 142, width: 54, speed: 3.1,
    blurb: 'Long reach, slow hands. Kick keeps Ember out; uppercut punishes.',
  },
};

export const STAGE = {
  skyTop: '#241640', skyMid: '#6b2d5c', skyLow: '#ff7a3d',
  sunX: 640, sunY: 470, sunR: 74,
  skylineFar: '#3a2350', skylineNear: '#241631',
  roof: '#2e2138', roofEdge: '#4a3550', roofLine: '#ff9a5c',
  neon: 'EMBERFALL',
};
