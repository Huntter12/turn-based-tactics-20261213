// abilities.js — the combos. Mark feeds every ally's shot, the Tidecaller
// drowns raiders in tidepools, Anchor + Brace stack a wall the Brute
// cannot crack, and the Runner trades safety for a dash-strike. Each
// warden carries two abilities beside the basic attack (keys 1/2/3).

import { manhattan, lineOfSightClear, terrainAt, terrainAtState, isFlooded } from './terrain-and-map.js';
import { livingUnits, pushLog, addFloater, setBanner } from './battle-state-and-initiative.js';
import { previewAttack, resolveAttack, knockBack, applyDamage } from './combat-preview.js';

export const ABILITIES = {
  warden: [
    { id: 'brace', name: 'Brace', target: 'self', cd: 0,
      desc: 'Self: -3 dmg taken, counter +20% hit and +3 dmg until your next activation.' },
    { id: 'lunge', name: 'Bell Lunge', target: 'enemy', rangeMin: 1, rangeMax: 2, cd: 2,
      desc: 'Spear lunge: +3 dmg, +10% hit. Cooldown 2.' },
  ],
  archer: [
    { id: 'mark', name: 'Lantern Mark', target: 'enemy', rangeMin: 2, rangeMax: 5, cd: 0,
      desc: 'Mark a raider: allies get +20% hit and +2 dmg vs it for 2 rounds.' },
    { id: 'flare', name: 'Flare Shot', target: 'enemy', rangeMin: 2, rangeMax: 4, cd: 2,
      desc: 'Burning arrow: ignores kelp/wreck cover, -2 dmg. Cooldown 2.' },
  ],
  tidecaller: [
    { id: 'push', name: 'Tide Push', target: 'enemy', rangeMin: 1, rangeMax: 3, cd: 0,
      desc: 'Wave: 3 dmg and push 1 tile. Into a tidepool: +3 more and slowed.' },
    { id: 'mend', name: 'Mend', target: 'ally', rangeMin: 0, rangeMax: 3, cd: 2,
      desc: 'Heal an ally (or yourself) for 7 HP. Cooldown 2.' },
  ],
  bulwark: [
    { id: 'shove', name: 'Shove', target: 'enemy', rangeMin: 1, rangeMax: 1, cd: 0,
      desc: 'Shield shove: 3 dmg and push 2 tiles. Tidepools punish the landing.' },
    { id: 'anchor', name: 'Anchor', target: 'self', cd: 3,
      desc: 'You and adjacent allies: -4 dmg taken until your next activation. CD 3.' },
  ],
  runner: [
    { id: 'sprint', name: 'Sprint', target: 'self', cd: 0, free: true,
      desc: '+3 movement this activation. Free — still attack after. Feeds dash-strike.' },
    { id: 'hamstring', name: 'Hamstring', target: 'enemy', rangeMin: 1, rangeMax: 1, cd: 2,
      desc: 'Cut the tendon: 4 dmg and the target is slowed (-2 move). CD 2.' },
  ],
};

export function abilitiesFor(unit) {
  return ABILITIES[unit.cls] || [];
}

export function abilityReady(unit, ability) {
  return !(unit.cds[ability.id] > 0);
}

export function abilityTargets(state, unit, ability) {
  if (ability.target === 'self') return [unit];
  const pool = ability.target === 'ally'
    ? livingUnits(state, unit.side)
    : livingUnits(state, unit.side === 'player' ? 'enemy' : 'player');
  return pool.filter((t) => {
    const d = manhattan(unit.x, unit.y, t.x, t.y);
    if (d < ability.rangeMin || d > ability.rangeMax) return false;
    if (d > 1 && !lineOfSightClear(unit.x, unit.y, t.x, t.y)) return false;
    if (ability.id === 'mend' && t.hp >= t.maxHp) return false;
    return true;
  });
}

// What the preview panel shows for an ability aimed at a target.
export function previewAbility(state, unit, ability, target) {
  switch (ability.id) {
    case 'lunge':
      return { kind: 'attack', pv: previewAttack(state, unit, target,
        { dmgBonus: 3, dmgLabel: 'bell lunge', hitBonus: 10, hitLabel: 'lunge' }) };
    case 'flare':
      return { kind: 'attack', pv: previewAttack(state, unit, target,
        { dmgBonus: -2, dmgLabel: 'flare', ignoreCover: true }) };
    case 'mark':
      return { kind: 'mark', lines: ['Mark ' + target.name + ' for 2 rounds',
        'Allies: +20% hit, +2 dmg vs marked', 'No damage, no counter'] };
    case 'push': {
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      const nx = target.x + (dx !== 0 ? dx : 0), ny = target.y + (dx !== 0 ? 0 : dy);
      const into = terrainAtState(state, nx, ny);
      return { kind: 'push', pushTo: { x: nx, y: ny },
        lines: ['3 dmg, push 1 tile ' + (dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north'),
          into === 'tidepool' ? 'Into ' + (isFlooded(state, nx, ny) ? 'FLOODWATER' : 'TIDEPOOL') + ': +3 dmg and slowed!'
            : ['reef', 'wreck', 'bell'].includes(into) ? 'Into solid shore: +3 slam dmg'
            : 'Lands on ' + into, 'No counter'] };
    }
    case 'shove':
      return { kind: 'push', lines: ['3 dmg, push 2 tiles',
        'Tidepool landing: +3 dmg and slowed', 'No counter'] };
    case 'mend':
      return { kind: 'mend', lines: ['Heal ' + target.name + ' for ' +
        Math.min(7, target.maxHp - target.hp) + ' HP', 'Cooldown 2'] };
    case 'hamstring':
      return { kind: 'attack', pv: null, lines: ['4 dmg, target slowed (-2 move)',
        'Guaranteed hit, no counter'] };
    default:
      return { kind: 'self', lines: [ability.desc] };
  }
}

// Execute an ability. Returns an event for sound, or null if illegal.
export function executeAbility(state, unit, ability, target) {
  if (!abilityReady(unit, ability)) return null;
  if (ability.target !== 'self' && !abilityTargets(state, unit, ability).includes(target)) return null;
  if (ability.cd > 0) unit.cds[ability.id] = ability.cd + 1; // ticks at own activation start
  const ev = { kind: ability.id, unit, target };

  switch (ability.id) {
    case 'brace':
      unit.braced = true;
      addFloater(state, unit.x, unit.y, 'BRACED', '#f2c14e');
      setBanner(state, 'BRACED', unit.name + ' will counter hard', '#f2c14e');
      pushLog(state, unit.name + ' braces behind the spear.');
      break;
    case 'anchor': {
      unit.shielded = true;
      let n = 0;
      for (const ally of livingUnits(state, 'player')) {
        if (ally.id !== unit.id && manhattan(ally.x, ally.y, unit.x, unit.y) === 1) {
          ally.shielded = true; n++;
        }
      }
      addFloater(state, unit.x, unit.y, 'ANCHORED', '#e8e3d5');
      setBanner(state, 'ANCHOR', (n + 1) + ' wardens shielded (-4 dmg)', '#e8e3d5');
      pushLog(state, unit.name + ' anchors the line (' + (n + 1) + ' shielded).');
      break;
    }
    case 'sprint':
      unit.moveLeft += 3;
      addFloater(state, unit.x, unit.y, 'SPRINT +3', '#ff9d5c');
      pushLog(state, unit.name + ' sprints (+3 move).');
      break;
    case 'mark':
      target.marked = 2;
      addFloater(state, target.x, target.y, 'MARKED', '#7fe0c3');
      setBanner(state, 'MARKED', target.name + ': allies +20% hit, +2 dmg', '#7fe0c3');
      pushLog(state, unit.name + ' marks the ' + target.name + '.');
      break;
    case 'mend': {
      const healed = Math.min(7, target.maxHp - target.hp);
      target.hp += healed;
      target.poisoned = 0;
      addFloater(state, target.x, target.y, '+' + healed + ' HP', '#8affa1');
      setBanner(state, 'MENDED', target.name + ' +' + healed + ' HP, poison cleansed', '#8affa1');
      pushLog(state, unit.name + ' mends ' + target.name + ' for ' + healed + '.');
      break;
    }
    case 'push':
      pushLog(state, unit.name + ' calls the tide on ' + target.name + '.');
      applyDamage(state, target, 3, 'wave');
      if (!target.dead) knockBack(state, unit, target, 1);
      setBanner(state, 'TIDE PUSH', target.name + ' shoved by the wave', '#5ec8e6');
      break;
    case 'shove':
      pushLog(state, unit.name + ' shoves ' + target.name + '.');
      applyDamage(state, target, 3, 'shoved');
      if (!target.dead) knockBack(state, unit, target, 2);
      setBanner(state, 'SHOVED', target.name + ' driven back', '#e8e3d5');
      break;
    case 'hamstring':
      target.slowed = true;
      addFloater(state, target.x, target.y, 'SLOWED', '#ff9d5c');
      pushLog(state, unit.name + ' hamstrings ' + target.name + '.');
      applyDamage(state, target, 4, 'hamstrung');
      setBanner(state, 'HAMSTRUNG', target.name + ' slowed (-2 move)', '#ff9d5c');
      break;
    case 'lunge':
      ev.attack = resolveAttack(state, unit, target,
        { dmgBonus: 3, dmgLabel: 'bell lunge', hitBonus: 10, hitLabel: 'lunge' });
      break;
    case 'flare':
      ev.attack = resolveAttack(state, unit, target,
        { dmgBonus: -2, dmgLabel: 'flare', ignoreCover: true });
      break;
    default:
      return null;
  }
  if (!ability.free) unit.actionUsed = true;
  return ev;
}
