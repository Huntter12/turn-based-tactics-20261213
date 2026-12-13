// battle-state-and-initiative.js — one truthful turn model: strict
// initiative. Every unit, warden and raider alike, activates in speed
// order on the rail across the top; the lit chip is whose move it is,
// greyed chips have acted, and a new round re-sorts the survivors.

import { makeAllUnits } from './unit-classes.js';
import { BELL_TILE } from './terrain-and-map.js';

// Seeded RNG (mulberry32): same seed, same battle — screenshots and the
// balance simulator rely on it.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createBattle(seed = 1) {
  const state = {
    seed, rng: seededRng(seed),
    round: 1,
    units: makeAllUnits(),
    bell: { x: BELL_TILE.x, y: BELL_TILE.y, hp: 24, maxHp: 24 },
    order: [], turnIdx: 0,
    over: null, overReason: '',
    stats: { shots: 0, hits: 0, kills: 0, bellHits: 0 },
    // Synergy combo: chained marked / high-ground / tidepool / dash /
    // crit hits by the wardens. A warden miss or a new round breaks it.
    combo: { count: 0, best: 0, label: '' },
    log: ['Dawn raid! Keep the Ninth Bell lit.'],
    floaters: [], banner: null, projectiles: [], bursts: [],
    simming: false,
  };
  startRound(state);
  return state;
}

export function livingUnits(state, side = null) {
  return state.units.filter((u) => !u.dead && (!side || u.side === side));
}

export function unitById(state, id) {
  return state.units.find((u) => u.id === id) || null;
}

export function unitAt(state, x, y) {
  return state.units.find((u) => !u.dead && u.x === x && u.y === y) || null;
}

// Initiative: speed descending; ties go to wardens, then deployment order.
export function buildInitiativeOrder(state) {
  return livingUnits(state)
    .slice()
    .sort((a, b) => (b.speed - a.speed) ||
      ((a.side === 'player' ? 0 : 1) - (b.side === 'player' ? 0 : 1)) ||
      (a.id - b.id))
    .map((u) => u.id);
}

export function startRound(state) {
  for (const u of state.units) { u.acted = false; u.actionUsed = false; }
  state.order = buildInitiativeOrder(state);
  state.turnIdx = 0;
  beginActivation(state, currentUnit(state));
}

export function currentUnit(state) {
  if (state.over) return null;
  while (state.turnIdx < state.order.length) {
    const u = unitById(state, state.order[state.turnIdx]);
    if (u && !u.dead) return u;
    state.turnIdx++;
  }
  return null;
}

// Start-of-activation bookkeeping: poison ticks, cooldowns cool, last
// round's brace/shield lapse, a slow bites into this move.
export function beginActivation(state, unit) {
  if (!unit || unit.dead || state.over) return;
  unit.braced = false;
  unit.shielded = false;
  for (const k of Object.keys(unit.cds)) {
    if (unit.cds[k] > 0) unit.cds[k]--;
  }
  unit.moveLeft = Math.max(1, unit.move - (unit.slowed ? 2 : 0));
  if (unit.slowed) {
    unit.slowed = false;
    pushLog(state, unit.name + ' is slowed: move ' + unit.moveLeft + '.');
  }
  unit.tilesMoved = 0;
  unit.actionUsed = false;
  if (unit.poisoned > 0) {
    unit.poisoned--;
    unit.hp -= 2;
    addFloater(state, unit.x, unit.y, 'poison -2', '#b7d95c');
    pushLog(state, unit.name + ' takes 2 poison damage.');
    if (unit.hp <= 0) killUnit(state, unit, 'poison');
  }
}

export function killUnit(state, unit, cause = '') {
  if (unit.dead) return;
  unit.dead = true;
  unit.hp = 0;
  unit.deathT = 1;
  if (unit.side === 'enemy') state.stats.kills++;
  addBurst(state, unit.x, unit.y, unit.side === 'player' ? '#ff7a6b' : '#ffd76b');
  addFloater(state, unit.x, unit.y, 'FALLEN', unit.side === 'player' ? '#ff7a6b' : '#ffd76b');
  pushLog(state, unit.name + ' falls' + (cause ? ' (' + cause + ')' : '') + '.');
  checkBattleEnd(state);
}

// Advance to the next living unit on the rail; wrap into a fresh round
// (marks and chants fade) when the rail is exhausted.
export function advanceActivation(state) {
  const cur = currentUnit(state);
  if (cur) cur.acted = true;
  state.turnIdx++;
  let next = currentUnit(state);
  if (!next && !state.over) {
    for (const u of state.units) {
      if (u.marked > 0) u.marked--;
      if (u.buffed > 0) u.buffed--;
    }
    state.combo.count = 0;
    state.combo.label = '';
    state.round++;
    pushLog(state, '— Round ' + state.round + ' —');
    startRound(state);
    next = currentUnit(state);
  } else if (next) {
    beginActivation(state, next);
  }
  checkBattleEnd(state);
  return currentUnit(state);
}

export function checkBattleEnd(state) {
  if (state.over) return state.over;
  if (livingUnits(state, 'enemy').length === 0) {
    state.over = 'victory';
    state.overReason = 'The raider force is broken and the Ninth Bell still burns.';
  } else if (livingUnits(state, 'player').length === 0) {
    state.over = 'defeat';
    state.overReason = 'The wardens have fallen.';
  } else if (state.bell.hp <= 0) {
    state.bell.hp = 0;
    state.over = 'defeat';
    state.overReason = 'The Ninth Bell is snuffed. Darkness takes the shore.';
  }
  if (state.over) pushLog(state, state.over.toUpperCase() + ' — ' + state.overReason);
  return state.over;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function addFloater(state, x, y, text, color = '#ffffff') {
  if (state.simming) return;
  state.floaters.push({ x, y, text, color, t: 0, life: 1.15 });
}

export function setBanner(state, text, sub = '', color = '#ffd76b') {
  if (state.simming) return;
  state.banner = { text, sub, color, t: 0, life: 1.5 };
}

// Impact burst ring + star spikes where a blow lands.
export function addBurst(state, x, y, color = '#ffd76b') {
  if (state.simming) return;
  state.bursts.push({ x, y, color, t: 0, life: 0.85 });
}

// One synergy link in the warden combo chain. From x2 the chain is
// announced on the banner; the HUD pill always shows the live count.
export function noteCombo(state, label) {
  state.combo.count++;
  state.combo.label = label;
  if (state.combo.count > state.combo.best) state.combo.best = state.combo.count;
  if (state.combo.count >= 2) {
    setBanner(state, 'COMBO x' + state.combo.count, label, '#7fe0c3');
    pushLog(state, 'Combo x' + state.combo.count + ' — ' + label + '.');
  }
  return state.combo.count;
}

export function breakCombo(state) {
  if (state.combo.count >= 2) pushLog(state, 'The combo chain breaks.');
  state.combo.count = 0;
  state.combo.label = '';
}

// Battle phase shown in the HUD: the raid escalates in named acts.
export function battlePhase(state) {
  if (state.round >= 10) return 'Phase IV · Ash Frenzy +' + (state.round - 9);
  if (state.round >= 7) return 'Phase III · The Bell Pressed';
  if (state.round >= 4) return "Phase II · Cantor's Chant";
  return 'Phase I · The Landing';
}
