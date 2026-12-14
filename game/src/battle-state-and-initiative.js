// battle-state-and-initiative.js — one truthful turn model: strict
// initiative. Every unit, warden and raider alike, activates in speed
// order on the rail across the top; the lit chip is whose move it is,
// greyed chips have acted, and a new round re-sorts the survivors.

import { makeAllUnits, makeUnit, BATTLE2_NAME, BATTLE2_WARDEN_POSTS,
  BATTLE2_RAIDERS } from './unit-classes.js';
import { BELL_TILE, FLOOD_WAVES, FLOOD_ROUNDS } from './terrain-and-map.js';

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
    // Campaign of two named battles; wounds and bell damage carry over.
    battleIndex: 1, battleName: 'The First Landing', totalRaiders: 8,
    // Rising tide: flooded shore tiles (play as tidepools), wave 0..3.
    flooded: new Set(), tideWave: 0, justTransitioned: false,
    log: ['Storm raid! Keep the Ninth Bell lit through two landings.'],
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
  // A battle transition already rebuilt the rail and began the first
  // activation; swallowing this advance keeps the Warden's opening turn.
  if (state.justTransitioned) {
    state.justTransitioned = false;
    return currentUnit(state);
  }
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
    maybeRaiseTide(state);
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
    if (state.battleIndex < 2) { startNextBattle(state); return null; }
    state.over = 'victory';
    state.overReason = 'Both landings broken — the Ninth Bell still burns.';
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

// RISING TIDE: flood the next ring of shore. Floodwater is tidepool
// rules (cost 2, exposed, push +3/slowed); anyone caught standing in it
// is slowed by the surge. Deterministic waves, telegraphed in the HUD.
export function raiseTide(state) {
  if (state.tideWave >= FLOOD_WAVES.length) return 0;
  const tiles = FLOOD_WAVES[state.tideWave];
  state.tideWave++;
  let caught = 0;
  for (const [x, y] of tiles) {
    state.flooded.add(x + ',' + y);
    const u = unitAt(state, x, y);
    if (u) { u.slowed = true; caught++; addFloater(state, x, y, 'SURGE!', '#5ec8e6'); }
  }
  setBanner(state, '🌊 THE TIDE RISES',
    'Floodwater spreads — cost 2, exposed +15%', '#5ec8e6');
  pushLog(state, 'The tide rises (wave ' + state.tideWave + '/3): ' +
    tiles.length + ' shore tiles flood' + (caught ? ', ' + caught + ' caught in the surge' : '') + '.');
  return tiles.length;
}

export function maybeRaiseTide(state) {
  const idx = FLOOD_ROUNDS.indexOf(state.round);
  if (idx >= 0 && state.tideWave === idx) return raiseTide(state);
  return 0;
}

// Next tide round for the HUD forecast (null when fully flooded).
export function nextTideRound(state) {
  return state.tideWave < FLOOD_ROUNDS.length ? FLOOD_ROUNDS[state.tideWave] : null;
}

// CAMPAIGN: winning Battle I opens Battle II — "The Second Landing".
// Wardens redeploy carrying their wounds (mended 70% of missing HP, the
// fallen tolled back at 12 HP), the bell is patched +8, the tide already
// stands at wave 1, and a fresh raider wave comes ashore.
export function startNextBattle(state) {
  state.battleIndex = 2;
  state.battleName = BATTLE2_NAME;
  state.totalRaiders = BATTLE2_RAIDERS.length;
  state.round = 1;
  state.combo.count = 0; state.combo.label = '';
  const wardens = state.units.filter((u) => u.side === 'player');
  for (const post of BATTLE2_WARDEN_POSTS) {
    const u = wardens.find((w) => w.cls === post.cls);
    if (!u) continue;
    u.x = post.x; u.y = post.y;
    if (u.dead) { u.dead = false; u.hp = 12; u.deathT = 0; }
    else u.hp = Math.min(u.maxHp, u.hp + Math.max(8, Math.round((u.maxHp - u.hp) * 0.7)));
    u.marked = 0; u.poisoned = 0; u.buffed = 0; u.slowed = false;
    u.braced = false; u.shielded = false; u.cds = {}; u.intent = null;
    u.acted = false; u.actionUsed = false;
  }
  state.bell.hp = Math.min(state.bell.maxHp, state.bell.hp + 8);
  const raiders = BATTLE2_RAIDERS.map((d) => makeUnit(d.cls, d.name, d.x, d.y));
  // The second wave is storm-battered: leaner HP than the first landing.
  for (const r of raiders) {
    r.hp = r.maxHp = { husk: 11, spitter: 10, brute: 22, cantor: 13 }[r.cls];
  }
  state.units = [...wardens, ...raiders];
  state.flooded = new Set();
  state.tideWave = 0;
  raiseTide(state); // the second landing starts already flooded
  state.justTransitioned = true;
  setBanner(state, '⚔ BATTLE II — THE SECOND LANDING',
    'Wounds carry over · tide already risen · hold the bell', '#ffd76b');
  if (state.banner) state.banner.life = 2.2;
  pushLog(state, 'Battle II — ' + BATTLE2_NAME + ': a second wave comes ashore!');
  startRound(state);
  return state;
}

// Battle phase shown in the HUD: the raid escalates in named acts.
export function battlePhase(state) {
  if (state.round >= 10) return 'Phase IV · Ash Frenzy +' + (state.round - 9);
  if (state.round >= 7) return 'Phase III · The Bell Pressed';
  if (state.round >= 4) return "Phase II · Cantor's Chant";
  return 'Phase I · The Landing';
}
