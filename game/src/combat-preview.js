// combat-preview.js — every shot is priced before it is taken: hit %,
// damage range, counter risk, and each modifier itemised so a miss always
// explains itself ("MISS — kelp cover -25%"). The preview panel, the
// raider AI and the balance bot all read this one calculation.

import { terrainAt, terrainAtState, isFlooded, manhattan, lineOfSightClear, besideWreck } from './terrain-and-map.js';
import { livingUnits, killUnit, pushLog, addFloater, setBanner, checkBattleEnd, addBurst, noteCombo, breakCombo } from './battle-state-and-initiative.js';

// Bell-steps high ground stretches ranged weapons by one tile.
export function effectiveRangeMax(unit, fromX = unit.x, fromY = unit.y) {
  const high = terrainAt(fromX, fromY) === 'steps' && unit.rangeMax > 1;
  return unit.rangeMax + (high ? 1 : 0);
}

export function inWeaponRange(attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const d = manhattan(fromX, fromY, defender.x, defender.y);
  if (d < attacker.rangeMin || d > effectiveRangeMax(attacker, fromX, fromY)) return false;
  if (d > 1 && !lineOfSightClear(fromX, fromY, defender.x, defender.y)) return false;
  return true;
}

// Tiles a unit could shoot at from where it stands (red range overlay).
export function weaponRangeTiles(unit) {
  const tiles = [];
  const max = effectiveRangeMax(unit);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 13; x++) {
    const d = manhattan(unit.x, unit.y, x, y);
    if (d < unit.rangeMin || d > max) continue;
    if (d > 1 && !lineOfSightClear(unit.x, unit.y, x, y)) continue;
    tiles.push({ x, y });
  }
  return tiles;
}

function bulwarkAura(state, defender) {
  if (defender.side !== 'player' || defender.cls === 'bulwark') return false;
  return livingUnits(state, 'player').some((u) =>
    u.cls === 'bulwark' && manhattan(u.x, u.y, defender.x, defender.y) === 1);
}

// The full priced shot. opts: { dmgBonus, hitBonus, ignoreCover, noCounter,
// fromX, fromY } — abilities and the AI's what-if moves reuse it.
export function previewAttack(state, attacker, defender, opts = {}) {
  const fromX = opts.fromX ?? attacker.x, fromY = opts.fromY ?? attacker.y;
  const d = manhattan(fromX, fromY, defender.x, defender.y);
  const mods = [];
  let hit = d <= 1 ? 88 : 82;
  mods.push({ label: d <= 1 ? 'melee base' : 'ranged base', hit });
  const addHit = (label, v) => { if (v) { hit += v; mods.push({ label, hit: v }); } };

  if (terrainAt(fromX, fromY) === 'steps' && d > 1) addHit('high ground', 10);
  if (!opts.ignoreCover && terrainAtState(state, defender.x, defender.y) === 'kelp') addHit('kelp cover', -25);
  if (!opts.ignoreCover && besideWreck(defender.x, defender.y)) addHit('wreck cover', -15);
  if (terrainAtState(state, defender.x, defender.y) === 'tidepool') {
    addHit(isFlooded(state, defender.x, defender.y) ? 'exposed in floodwater' : 'exposed in tidepool', 15);
  }
  if (defender.marked > 0) addHit('marked', 20);
  if (d > 3) addHit('range falloff', -5 * (d - 3));
  if (opts.hitBonus) addHit(opts.hitLabel || 'ability', opts.hitBonus);
  hit = Math.max(30, Math.min(97, hit));

  let dmgLo = attacker.dmg[0], dmgHi = attacker.dmg[1];
  const dmgMods = [];
  const addDmg = (label, v) => { if (v) { dmgLo += v; dmgHi += v; dmgMods.push({ label, dmg: v }); } };
  if (defender.marked > 0) addDmg('marked', 2);
  if (attacker.buffed > 0) addDmg(attacker.buffAmt > 2 ? 'ash requiem' : 'cantor chant', attacker.buffAmt || 2);
  if (attacker.enraged) addDmg('brute enrage', 2);
  if (attacker.side === 'enemy' && state.round >= 10) addDmg('ash frenzy', state.round - 9);
  if (terrainAt(fromX, fromY) === 'steps' && d > 1) addDmg('high ground', 1);
  if (attacker.cls === 'runner' && attacker.tilesMoved >= 4) addDmg('dash-strike', 2);
  if (opts.dmgBonus) addDmg(opts.dmgLabel || 'ability', opts.dmgBonus);
  if (bulwarkAura(state, defender)) addDmg('bulwark aura', -3);
  if (defender.shielded) addDmg('anchored shield', -4);
  if (defender.braced) addDmg('braced', -3);
  dmgLo = Math.max(1, dmgLo); dmgHi = Math.max(dmgLo, dmgHi);

  // Counter: the defender answers if the attacker stands in its reach.
  let counter = null;
  if (!opts.noCounter && defender.hp > dmgHi) {
    const cd = manhattan(defender.x, defender.y, fromX, fromY);
    const canReach = cd >= defender.rangeMin &&
      cd <= effectiveRangeMax(defender) &&
      (cd <= 1 || lineOfSightClear(defender.x, defender.y, fromX, fromY));
    if (canReach) {
      let cHit = 62 + (defender.braced ? 20 : 0);
      if (terrainAtState(state, fromX, fromY) === 'kelp') cHit -= 25;
      if (terrainAtState(state, fromX, fromY) === 'tidepool') cHit += 15;
      const cDmg = Math.max(1, Math.round(((defender.dmg[0] + defender.dmg[1]) / 2) * 0.5)
        + (defender.braced ? 3 : 0) + (defender.buffed > 0 ? (defender.buffAmt || 2) : 0)
        + (defender.enraged ? 2 : 0));
      counter = { hit: Math.max(25, Math.min(95, cHit)), dmg: cDmg, braced: defender.braced };
    }
  }

  const expected = (hit / 100) * ((dmgLo + dmgHi) / 2) * 1.05; // crit folded in
  return {
    attacker, defender, dist: d, hit, dmgLo, dmgHi, mods, dmgMods,
    counter, expected, lethal: dmgLo >= defender.hp,
    killChance: dmgHi >= defender.hp ? hit : 0,
  };
}

export function rollDamage(state, lo, hi) {
  let dmg = lo + Math.floor(state.rng() * (hi - lo + 1));
  const crit = state.rng() < 0.10;
  if (crit) dmg = Math.floor(dmg * 1.5);
  return { dmg, crit };
}

export function applyDamage(state, unit, dmg, cause) {
  unit.hp -= dmg;
  addBurst(state, unit.x, unit.y, unit.side === 'player' ? '#ff9a8a' : '#ffe28a');
  addFloater(state, unit.x, unit.y, '-' + dmg, unit.side === 'player' ? '#ff9a8a' : '#ffe28a');
  // Boss phase: a Brute at 9 HP or less enrages — +2 damage on every
  // swing and bell strike, priced in every preview, aura on the board.
  if (unit.cls === 'brute' && !unit.enraged && unit.hp > 0 && unit.hp <= 9) {
    unit.enraged = true;
    addFloater(state, unit.x, unit.y, 'ENRAGED +2 DMG', '#ff7a5c');
    setBanner(state, 'THE BRUTE ENRAGES', 'At 9 HP or less it hits for +2 — finish it fast', '#ff7a5c');
    pushLog(state, 'The Brute enrages (+2 damage)!');
  }
  // Boss phase: a Cantor at 6 HP or less sings the ASH REQUIEM — its
  // chant widens (radius 4) and deepens (+3 damage), priced in previews.
  if (unit.cls === 'cantor' && !unit.requiem && unit.hp > 0 && unit.hp <= 6) {
    unit.requiem = true;
    unit.cds.chant = 0; // the requiem is ready NOW
    addFloater(state, unit.x, unit.y, 'ASH REQUIEM +3', '#e8a2f0');
    setBanner(state, '🎵 THE ASH REQUIEM', 'Cantor at 6 HP: chant +3 dmg, radius 4 — silence it', '#e8a2f0');
    pushLog(state, 'The Cantor sings the Ash Requiem (+3 chant, radius 4)!');
  }
  if (unit.hp <= 0) killUnit(state, unit, cause);
  return unit.dead;
}

// Which synergy (if any) a warden hit just cashed in — feeds the combo.
function synergyLabel(state, attacker, defender, crit) {
  if (defender.marked > 0) return 'Marked shot';
  if (terrainAtState(state, defender.x, defender.y) === 'tidepool') return isFlooded(state, defender.x, defender.y) ? 'Floodwater exposure' : 'Tidepool exposure';
  if (attacker.cls === 'runner' && attacker.tilesMoved >= 4) return 'Dash-strike';
  if (terrainAt(attacker.x, attacker.y) === 'steps' &&
      manhattan(attacker.x, attacker.y, defender.x, defender.y) > 1) return 'High-ground shot';
  if (crit) return 'Critical hit';
  return null;
}

// Resolve one priced shot, with counter, poison, knockback and a banner
// that says why it missed. Returns an event record for sound/animation.
export function resolveAttack(state, attacker, defender, opts = {}) {
  const pv = previewAttack(state, attacker, defender, opts);
  const ev = { kind: 'attack', attacker, defender, preview: pv, hit: false, dmg: 0, crit: false, counter: null };
  if (attacker.side === 'player') state.stats.shots++;
  if (!state.simming && pv.dist > 1) {
    state.projectiles.push({ x0: attacker.x, y0: attacker.y, x1: defender.x, y1: defender.y, t: 0, color: attacker.side === 'player' ? '#ffe28a' : '#b7d95c' });
  }
  const roll = state.rng() * 100;
  if (roll < pv.hit) {
    ev.hit = true;
    const { dmg, crit } = rollDamage(state, pv.dmgLo, pv.dmgHi);
    ev.dmg = dmg; ev.crit = crit;
    if (attacker.side === 'player') state.stats.hits++;
    pushLog(state, attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' CRIT' : '') + '.');
    setBanner(state, (crit ? 'CRIT ' : 'HIT ') + '-' + dmg,
      attacker.name + ' → ' + defender.name, crit ? '#ffb84e' : '#ffd76b');
    const synergy = attacker.side === 'player'
      ? synergyLabel(state, attacker, defender, crit) : null;
    const died = applyDamage(state, defender, dmg, 'slain');
    if (synergy) noteCombo(state, synergy + (died ? ' · kill' : ''));
    if (!died && attacker.cls === 'spitter' && defender.side === 'player') {
      defender.poisoned = Math.max(defender.poisoned, 2);
      addFloater(state, defender.x, defender.y, 'POISONED', '#b7d95c');
      pushLog(state, defender.name + ' is poisoned.');
    }
    if (!died && attacker.cls === 'brute') knockBack(state, attacker, defender);
    if (opts.onHit) opts.onHit(defender);
  } else {
    const worst = pv.mods.filter((m) => m.hit < 0).sort((a, b) => a.hit - b.hit)[0];
    if (attacker.side === 'player') breakCombo(state);
    ev.missReason = worst ? worst.label + ' ' + worst.hit + '%' : 'shot went wide';
    pushLog(state, attacker.name + ' misses ' + defender.name + ' (' + ev.missReason + ').');
    setBanner(state, 'MISS', ev.missReason + ' · needed ' + pv.hit + '%', '#9fd8e8');
    addFloater(state, defender.x, defender.y, 'MISS', '#9fd8e8');
  }
  // Counter-attack, if the defender still stands and can reach.
  if (!defender.dead && !attacker.dead && pv.counter && !state.over) {
    const cRoll = state.rng() * 100;
    ev.counter = { hit: cRoll < pv.counter.hit, dmg: 0 };
    if (ev.counter.hit) {
      ev.counter.dmg = pv.counter.dmg;
      pushLog(state, defender.name + ' counters ' + attacker.name + ' for ' + pv.counter.dmg + '.');
      addFloater(state, attacker.x, attacker.y, 'counter -' + pv.counter.dmg, '#ffb84e');
      applyDamage(state, attacker, pv.counter.dmg, 'countered');
    } else {
      addFloater(state, attacker.x, attacker.y, 'counter missed', '#9fd8e8');
    }
  }
  checkBattleEnd(state);
  return ev;
}

// Shove a unit one tile away from its attacker. Slamming into rock or a
// wreck hurts; landing in a tidepool hurts and slows.
export function knockBack(state, from, unit, tiles = 1) {
  let moved = 0;
  for (let i = 0; i < tiles; i++) {
    const dx = Math.sign(unit.x - from.x), dy = Math.sign(unit.y - from.y);
    const nx = unit.x + (dx !== 0 ? dx : 0);
    const ny = unit.y + (dx !== 0 ? 0 : dy);
    const blocked = nx < 0 || ny < 0 || nx >= 13 || ny >= 8 ||
      ['reef', 'wreck', 'bell'].includes(terrainAt(nx, ny)) ||
      state.units.some((u) => !u.dead && u.x === nx && u.y === ny);
    if (blocked) {
      pushLog(state, unit.name + ' slams into the shore (+3).');
      applyDamage(state, unit, 3, 'slammed');
      return moved;
    }
    unit.x = nx; unit.y = ny; moved++;
  }
  if (terrainAtState(state, unit.x, unit.y) === 'tidepool') {
    unit.slowed = true;
    const flood = isFlooded(state, unit.x, unit.y);
    pushLog(state, unit.name + ' is dragged into ' + (flood ? 'floodwater' : 'a tidepool') + ' (+3, slowed).');
    addFloater(state, unit.x, unit.y, (flood ? 'FLOOD' : 'TIDEPOOL') + ' +3', '#5ec8e6');
    applyDamage(state, unit, 3, 'drowned');
    if (from.side === 'player' && unit.side === 'enemy') {
      noteCombo(state, 'Push into tidepool');
    }
  }
  return moved;
}

// A raider beside the bell strikes the bell instead of a warden.
export function strikeBell(state, attacker) {
  const { dmg, crit } = rollDamage(state, attacker.dmg[0], attacker.dmg[1]);
  const total = dmg + (attacker.buffed > 0 ? (attacker.buffAmt || 2) : 0) +
    (attacker.enraged ? 2 : 0) +
    (state.round >= 10 ? state.round - 9 : 0);
  state.bell.hp -= total;
  state.stats.bellHits++;
  addFloater(state, state.bell.x, state.bell.y, 'BELL -' + total, '#ff7a6b');
  setBanner(state, 'THE BELL IS STRUCK', 'Bell HP ' + Math.max(0, state.bell.hp) + '/' + state.bell.maxHp, '#ff7a6b');
  pushLog(state, attacker.name + ' strikes the Ninth Bell for ' + total + (crit ? ' CRIT' : '') + '.');
  checkBattleEnd(state);
  return total;
}
