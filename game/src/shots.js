// shots.js — deterministic staged states of the real game for the four
// screenshots (?shot=cover|opening|intent|victory=next-battle). Each frame is the
// actual battle code mid-decision: overlays, preview and intents are
// computed by the same systems the player uses.

import { setBanner } from './battle-state-and-initiative.js';
import { FLOOD_WAVES } from './terrain-and-map.js';

function flood(state, waves) {
  state.flooded = new Set();
  for (let i = 0; i < waves; i++) {
    for (const [x, y] of FLOOD_WAVES[i]) state.flooded.add(x + ',' + y);
  }
  state.tideWave = waves;
}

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
  flood(state, 1);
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
  place(state, 'brute', 0, 8, 4, 22, { buffed: 2, buffAmt: 3 });
  const cantor = place(state, 'cantor', 0, 6, 1, 6, { marked: 2, requiem: true });
  state.stats = { shots: 17, hits: 13, kills: 1, bellHits: 1 };
  // Mid-chain staging: combo x3 live, a burst on the chant-fed Brute,
  // the marked Cantor about to eat the priced shot.
  state.combo = { count: 4, best: 4, label: 'Marked crit chain' };
  state.bursts = [
    { x: 6, y: 1, color: '#ffd76b', t: -0.22, life: 1.2 },
    { x: 8, y: 4, color: '#ffe28a', t: -0.18, life: 1.1 },
  ];
  state.floaters = [
    { x: 6, y: 1, text: 'CRIT -14', color: '#ffd76b', t: 0.08, life: 2.4, big: true },
    { x: 8, y: 4, text: '-9', color: '#ffe28a', t: 0.1, life: 2.4 },
  ];
  state.projectiles = [{ x0: 2, y0: 2, x1: 6, y1: 1, t: -1.15, color: '#ffe28a' }];
  setCurrent(state, archer);
  ui.mode = 'attack';
  ui.previewTargetId = cantor.id;
  ui.cursor = { x: 4, y: 3 };
  state.log = ['Combo x4! The marked Cantor takes the crit.',
    'The Brute lumbers through the kelp, chant-fed.'];
}

// 2-opening: round 1 deployment, Warden to act, whole shore readable.
function stageOpening(state, ui) {
  const warden = state.units.find((u) => u.cls === 'warden');
  setCurrent(state, warden, false);
  ui.mode = 'attack';
  ui.cursor = { x: 5, y: 4 };
  setBanner(state, '🌩 DEFEND THE NINTH BELL',
    'Two landings · tide rises round 3 · keep it lit', '#ffd76b');
  state.banner.life = 999;
}

// 3-intent: raider intents dashed across the board, Tidecaller pricing a
// push that drowns a Husk in the tidepool.
function stageIntent(state, ui) {
  state.round = 5;
  flood(state, 2);
  state.bell.hp = 12;
  place(state, 'warden', 0, 3, 4, 17);
  place(state, 'archer', 0, 2, 1, 14);
  place(state, 'runner', 0, 5, 6, 10, { poisoned: 2 });
  const tide = place(state, 'tidecaller', 0, 4, 3, 16);
  place(state, 'bulwark', 0, 3, 5, 24);
  const husk = place(state, 'husk', 0, 5, 3, 12);
  place(state, 'husk', 1, 1, 2, 13);
  place(state, 'husk', 2, 6, 5, 9);
  place(state, 'husk', 3, 8, 6, 13);
  place(state, 'spitter', 0, 8, 2, 11);
  place(state, 'spitter', 1, 10, 5, 11);
  place(state, 'brute', 0, 5, 4, 9, { buffed: 2, buffAmt: 3, enraged: true });
  place(state, 'cantor', 0, 9, 3, 5, { requiem: true });
  state.stats = { shots: 15, hits: 11, kills: 0, bellHits: 2 };
  state.combo = { count: 2, best: 3, label: 'Push into tidepool' };
  state.bursts = [{ x: 5, y: 3, color: '#5ec8e6', t: -0.3, life: 1.1 }];
  state.floaters = [
    { x: 5, y: 4, text: 'ENRAGED +2', color: '#ff7a5c', t: 0.08, life: 2.4 },
    { x: 9, y: 3, text: '♪ REQUIEM', color: '#f08cff', t: 0.1, life: 2.4 },
  ];
  setCurrent(state, tide);
  ui.mode = 'push';
  ui.previewTargetId = husk.id;
  ui.cursor = { x: 5, y: 3 };
  state.log = ['A Husk is at the bell! Intercept it.',
    'Sef prices the surge: push the Husk into floodwater.'];
}

// 4-victory: Battle I won — BATTLE II, "The Second Landing", opens with
// wounds carried over, the bell patched, tide already risen, fresh raiders.
function stageVictory(state, ui) {
  state.battleIndex = 2;
  state.battleName = 'The Second Landing';
  state.totalRaiders = 6;
  state.round = 2;
  flood(state, 1);
  state.bell.hp = 15;
  // Battle II fields 6 raiders: drop two husks, rebuild the rail (11 chips).
  const husks = state.units.filter((u) => u.cls === 'husk');
  state.units = state.units.filter((u) => u !== husks[2] && u !== husks[3]);
  state.order = state.units.slice()
    .sort((a, b) => (b.speed - a.speed) ||
      ((a.side === 'player' ? 0 : 1) - (b.side === 'player' ? 0 : 1)) || (a.id - b.id))
    .map((u) => u.id);
  place(state, 'warden', 0, 4, 4, 17, { braced: true });
  const archer = place(state, 'archer', 0, 2, 2, 13);
  place(state, 'tidecaller', 0, 2, 5, 12);
  place(state, 'bulwark', 0, 3, 3, 24);
  place(state, 'runner', 0, 5, 6, 11);
  place(state, 'husk', 0, 8, 3, 13);
  place(state, 'husk', 1, 8, 5, 10);
  place(state, 'spitter', 0, 10, 2, 11);
  place(state, 'spitter', 1, 10, 6, 11);
  place(state, 'brute', 0, 9, 4, 27, { buffed: 2 });
  const cantor = place(state, 'cantor', 0, 6, 1, 12, { marked: 2 });
  state.stats = { shots: 19, hits: 15, kills: 8, bellHits: 2 };
  state.combo = { count: 2, best: 5, label: 'Marked shot' };
  state.bursts = [{ x: 1, y: 3, color: '#ffd76b', t: -0.4, life: 1.2 }];
  state.floaters = [
    { x: 7, y: 1, text: 'WOUNDS CARRY OVER', color: '#ffd76b', t: 0.1, life: 2.4 },
  ];
  setCurrent(state, archer);
  ui.mode = 'attack';
  ui.previewTargetId = cantor.id;
  ui.cursor = { x: 4, y: 3 };
  setBanner(state, '⚔ BATTLE II — THE SECOND LANDING',
    'First landing broken · tide already risen · hold!', '#ffd76b');
  state.banner.life = 999;
  state.log = ['Battle I won. The storm throws a second wave ashore!',
    'Wardens mend what they can — wounds carry over.'];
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
