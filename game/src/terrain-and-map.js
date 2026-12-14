// terrain-and-map.js — the storm-drowned island of the Ninth Bell: a
// hand-made 13x8 grid where every tile type changes the plan, and the
// RISING TIDE redraws it mid-battle. Sand is fast, tidepools and floodwater
// slow and expose, kelp hides, reef-rock and wreck walls block sight, and
// the bell-steps are high ground for ranged wardens.

export const COLS = 13;
export const ROWS = 8;

// Legend: . sand   ~ tidepool   K kelp-forest   # reef-rock (blocks sight)
//         S bell-steps (high ground)   W wreck wall (blocks sight, cover)
//         B the Ninth Bell itself (objective, impassable)
export const MAP_ROWS = [
  '..K...#....K.',
  '.SS..~~..K...',
  'SSS.K..W...#.',
  'SB..~~..K....',
  'SSS..K...~~..',
  '.SS.W....K.#.',
  '..K..~~....K.',
  '...#....K....',
];

export const TERRAIN = {
  sand:     { name: 'Sand',       cost: 1, passable: true,  blocksSight: false,
              note: 'Open shore. Move cost 1.' },
  tidepool: { name: 'Tidepool',   cost: 2, passable: true,  blocksSight: false,
              note: 'Move cost 2. EXPOSED: +15% to be hit. Pushed in: +3 dmg, slowed.' },
  kelp:     { name: 'Kelp forest', cost: 2, passable: true, blocksSight: false,
              note: 'Move cost 2. COVER: attackers suffer -25% hit.' },
  reef:     { name: 'Reef-rock',  cost: 99, passable: false, blocksSight: true,
              note: 'Impassable. Blocks line of sight.' },
  steps:    { name: 'Bell-steps', cost: 1, passable: true,  blocksSight: false,
              note: 'HIGH GROUND: ranged +1 range, +10% hit, +1 dmg.' },
  wreck:    { name: 'Wreck wall', cost: 99, passable: false, blocksSight: true,
              note: 'Impassable, blocks sight. Standing beside it: -15% to be hit.' },
  bell:     { name: 'Ninth Bell', cost: 99, passable: false, blocksSight: false,
              note: 'The objective. Raiders beside it strike the bell.' },
};

const CHAR_TO_TERRAIN = {
  '.': 'sand', '~': 'tidepool', 'K': 'kelp', '#': 'reef',
  'S': 'steps', 'W': 'wreck', 'B': 'bell',
};

export const BELL_TILE = { x: 1, y: 3 };

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

export function terrainAt(x, y) {
  if (!inBounds(x, y)) return 'reef';
  return CHAR_TO_TERRAIN[MAP_ROWS[y][x]];
}

export function terrainInfo(x, y) {
  return TERRAIN[terrainAt(x, y)];
}

// RISING TIDE: at rounds 3, 5 and 7 the storm surge floods a new ring of
// shore tiles (deterministic, telegraphed in the HUD). Flooded sand plays
// exactly like a tidepool — move cost 2, EXPOSED +15% to be hit, pushed in
// +3 dmg and slowed — so safe lanes drown as the battle runs long and the
// bell-steps become an island. Battle II starts already at wave 1.
export const FLOOD_WAVES = [
  [[4, 1], [7, 1], [3, 3], [6, 3], [8, 4], [4, 6]],
  [[11, 4], [7, 6], [5, 2], [6, 2], [7, 3], [3, 6]],
  [[4, 7], [7, 7], [9, 3], [8, 5], [3, 1], [9, 6]],
];
export const FLOOD_ROUNDS = [3, 5, 7];

export function isFlooded(state, x, y) {
  return !!(state && state.flooded && state.flooded.has(x + ',' + y));
}

// Terrain as the battle currently stands: floodwater overrides sand.
export function terrainAtState(state, x, y) {
  if (isFlooded(state, x, y)) return 'tidepool';
  return terrainAt(x, y);
}

export function terrainInfoState(state, x, y) {
  if (isFlooded(state, x, y)) {
    return { name: 'Floodwater — rising tide', cost: 2, passable: true,
      blocksSight: false,
      note: 'Storm surge! Move cost 2. EXPOSED: +15% to be hit. Pushed in: +3, slowed.' };
  }
  return terrainInfo(x, y);
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function tileKey(x, y) {
  return x + ',' + y;
}

// Deterministic per-tile hash so sand speckles and kelp fronds never flicker
// between frames or runs.
export function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

// Line of sight between tile centres (Bresenham). Reef-rock and wreck walls
// block ranged shots; the endpoints themselves never block their own shot.
export function lineOfSightClear(ax, ay, bx, by) {
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard++) {
    if (x === bx && y === by) return true;
    if (!(x === ax && y === ay) && TERRAIN[terrainAt(x, y)].blocksSight) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

// Wreck-wall cover: a unit hugging a wreck is harder to hit.
export function besideWreck(x, y) {
  return terrainAt(x + 1, y) === 'wreck' || terrainAt(x - 1, y) === 'wreck' ||
         terrainAt(x, y + 1) === 'wreck' || terrainAt(x, y - 1) === 'wreck';
}
