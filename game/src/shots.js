// shots.js — deterministic staged states of the real game for the four
// screenshots (?shot=cover|opening|intent|victory). Each frame is the
// actual battle code mid-decision: overlays, preview and intents are
// computed by the same systems the player uses.

import { setBanner } from './battle-state-and-initiative.js';

function place(state, cls, nth, x, y, hp, flags = {}) {
  const unit = state.units.filter((u) => u.cls === cls)[nth];
  unit.x = x; unit.y = y;
  if (hp != null) unit.hp = hp;
  Object.assign(unit, flags);
  return unit;
}

function setCurrent(state, unit, actedBefore = true) {
  state.turnIdx = state.order.indexOf(unit.id);
  state.order.forEach((id, i) => {
    const u = state.units.find((v) => v.id === id);
    if (u) u.acted = actedBefore && i < state.turnIdx;
  });
  unit.acted = false;
  unit.actionUsed = false;
  unit.moveLeft = unit.move;
  unit.tilesMoved = 0;
}

// 1-cover: the Lantern Archer on the bell-steps, Cantor marked in range,
// the shot priced in the panel, raiders pressing the bell.
function stageCover(state, ui) {
  state.round = 4;
  state.bell.hp = 18;
  place(state, 'warden', 0, 4, 4, 19, { braced: true });
  place(state, 'runner', 0, 5, 6, 12, { poisoned: 1 });
  const archer = place(state, 'archer', 0, 2, 2, 18);
  place(state, 'tidecaller', 0, 2, 5, 16);
  place(state, 'bulwark', 0, 3, 3, 27);
  place(state, 'husk', 0, 7, 3, 9);
  place(state, 'husk', 1, 6, 4, 13);
  place(state, 'husk', 2, 7, 6, 12);
  place(state, 'husk', 3, 5, 5, 0, { dead: true, deathT: 0 });
  place(state, 'spitter', 0, 9, 2, 11);
  place(state, 'spitter', 1, 10, 6, 8);
  place(state, 'brute', 0, 8, 4, 22, { buffed: 2 });
  const cantor = place(state, 'cantor', 0, 6, 1, 11, { marked: 2 });
  state.stats = { shots: 17, hits: 13, kills: 1, bellHits: 1 };
  setCurrent(state, archer);
  ui.mode = 'attack';
  ui.previewTargetId = cantor.id;
  ui.cursor = { x: 4, y: 3 };
  state.log = ['Ilo marks the Cantor from the bell-steps.',
    'The Brute lumbers through the kelp, chant-fed.'];
}

// 2-opening: round 1 deployment, Warden to act, whole shore readable.
function stageOpening(state, ui) {
  const warden = state.units.find((u) => u.cls === 'warden');
  setCurrent(state, warden, false);
  ui.mode = 'attack';
  ui.cursor = { x: 5, y: 4 };
  setBanner(state, 'DEFEND THE NINTH BELL',
    'Defeat 8 raiders — keep the bell lit', '#ffd76b');
  state.banner.life = 999;
}

// 3-intent: raider intents dashed across the board, Tidecaller pricing a
// push that drowns a Husk in the tidepool.
function stageIntent(state, ui) {
  state.round = 4;
  state.bell.hp = 12;
  place(state, 'warden', 0, 3, 4, 17);
  place(state, 'archer', 0, 2, 1, 14);
  place(state, 'runner', 0, 5, 6, 10, { poisoned: 2 });
  const tide = place(state, 'tidecaller', 0, 3, 3, 16);
  place(state, 'bulwark', 0, 3, 5, 24);
  const husk = place(state, 'husk', 0, 4, 3, 12);
  place(state, 'husk', 1, 1, 2, 13);
  place(state, 'husk', 2, 6, 5, 9);
  place(state, 'husk', 3, 8, 6, 13);
  place(state, 'spitter', 0, 8, 2, 11);
  place(state, 'spitter', 1, 10, 5, 11);
  place(state, 'brute', 0, 5, 4, 26, { buffed: 2 });
  place(state, 'cantor', 0, 9, 3, 15);
  state.stats = { shots: 15, hits: 11, kills: 0, bellHits: 2 };
  setCurrent(state, tide);
  ui.mode = 'push';
  ui.previewTargetId = husk.id;
  ui.cursor = { x: 4, y: 3 };
  state.log = ['A Husk is at the bell! Intercept it.',
    'Sef prices the tide: push the Husk under.'];
}

// 4-victory: the map ended — bell lit, four wardens standing.
function stageVictory(state, ui) {
  state.round = 7;
  state.bell.hp = 13;
  place(state, 'warden', 0, 4, 4, 14);
  place(state, 'archer', 0, 2, 2, 11);
  place(state, 'tidecaller', 0, 4, 5, 9);
  place(state, 'bulwark', 0, 3, 3, 18);
  place(state, 'runner', 0, 7, 5, 0, { dead: true, deathT: 0.5 });
  const corpses = [[8, 3], [7, 4], [9, 5], [6, 6], [10, 2], [11, 4], [9, 1], [8, 6]];
  state.units.filter((u) => u.side === 'enemy').forEach((u, i) => {
    u.x = corpses[i][0]; u.y = corpses[i][1];
    u.hp = 0; u.dead = true; u.deathT = i < 2 ? 0.7 : 0;
    u.intent = null;
  });
  state.stats = { shots: 31, hits: 24, kills: 8, bellHits: 3 };
  state.over = 'victory';
  state.overReason = 'The raider force is broken and the Ninth Bell still burns.';
  ui.cursor = null;
  ui.focusUnitId = state.units.find((u) => u.cls === 'archer').id;
  state.log = ['The last raider falls. The bell tolls dawn.'];
}

export const SHOT_STAGERS = {
  cover: stageCover,
  opening: stageOpening,
  intent: stageIntent,
  victory: stageVictory,
};

export function applyShot(state, ui, name) {
  const stager = SHOT_STAGERS[name];
  if (!stager) return false;
  stager(state, ui);
  return true;
}
