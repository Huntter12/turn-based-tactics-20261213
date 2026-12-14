// enemy-ai-intents.js — raiders telegraph what they will do. One planner
// prices every reachable tile and every shot from it (expected damage,
// kill chance, counter risk, cover, the bell) and the best plan becomes
// both the dashed intent arrow you see and the move the raider makes.
// The same planner drives the warden bot in the balance simulator.

import { terrainAt, terrainAtState, manhattan, besideWreck, tileKey } from './terrain-and-map.js';
import { livingUnits, unitById, pushLog, addFloater, setBanner } from './battle-state-and-initiative.js';
import { reachableTiles, pathTo, moveUnitTo } from './movement-pathfinding.js';
import { previewAttack, resolveAttack, strikeBell, inWeaponRange } from './combat-preview.js';
import { abilitiesFor, executeAbility } from './abilities.js';

const TARGET_VALUE = { cantor: 7, spitter: 3.5, archer: 3.5, tidecaller: 3.5,
  runner: 2, warden: 2, bulwark: 0.5, husk: 1.5, brute: 2.5 };

function destTerrainScore(state, unit, x, y) {
  const t = terrainAtState(state, x, y);
  let s = 0;
  if (t === 'kelp') s += 2.6;
  if (t === 'steps' && unit.rangeMax > 1) s += 2.2;
  if (t === 'tidepool') s -= 3.2;
  if (besideWreck(x, y)) s += 1.4;
  return s;
}

// Deterministic jitter so identical plans break ties differently per unit
// and round without consuming the battle RNG during intent previews.
function jitter(unit, round, x, y) {
  let h = (unit.id * 2654435761 + round * 40503 + x * 97 + y * 389) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h % 1000) / 1000) * 2.4;
}

export function planActivation(state, unit, points = null) {
  const movePoints = points ?? Math.max(1, unit.move - (unit.slowed ? 2 : 0));
  const reach = reachableTiles(state, unit, movePoints);
  const foes = livingUnits(state, unit.side === 'player' ? 'enemy' : 'player');
  const allies = livingUnits(state, unit.side);
  const savedTilesMoved = unit.tilesMoved;
  let best = null;

  const consider = (dest, action, score) => {
    const total = score + jitter(unit, state.round, dest.x, dest.y);
    if (!best || total > best.score) {
      best = { destX: dest.x, destY: dest.y, cost: dest.cost, action, score: total };
    }
  };

  for (const dest of reach.values()) {
    const path = pathTo(reach, dest.x, dest.y);
    unit.tilesMoved = Math.max(0, path.length - 1);
    const base = destTerrainScore(state, unit, dest.x, dest.y) - dest.cost * 0.12;

    // Weapon attacks from this tile.
    for (const foe of foes) {
      if (!inWeaponRange(unit, foe, dest.x, dest.y)) continue;
      const pv = previewAttack(state, unit, foe, { fromX: dest.x, fromY: dest.y });
      let score = base + pv.expected * 1.7 + pv.killChance * 0.14 +
        (TARGET_VALUE[foe.cls] || 1) + (foe.hp <= 8 ? 3 : 0);
      if (pv.counter) score -= (pv.counter.hit / 100) * pv.counter.dmg * 1.15;
      if (unit.rangeMin >= 2 && manhattan(dest.x, dest.y, foe.x, foe.y) <= 1) score -= 4;
      consider(dest, { type: 'attack', targetId: foe.id, pv }, score);
      // Warden lunge / archer flare variants.
      if (unit.cls === 'warden' && !(unit.cds.lunge > 0)) {
        const lpv = previewAttack(state, unit, foe,
          { fromX: dest.x, fromY: dest.y, dmgBonus: 3, hitBonus: 10 });
        consider(dest, { type: 'ability', abilityId: 'lunge', targetId: foe.id, pv: lpv },
          base + lpv.expected * 1.7 + lpv.killChance * 0.14 + (TARGET_VALUE[foe.cls] || 1) - 1);
      }
      if (unit.cls === 'archer' && !(unit.cds.flare > 0) &&
          (terrainAt(foe.x, foe.y) === 'kelp' || besideWreck(foe.x, foe.y))) {
        const fpv = previewAttack(state, unit, foe,
          { fromX: dest.x, fromY: dest.y, dmgBonus: -2, ignoreCover: true });
        consider(dest, { type: 'ability', abilityId: 'flare', targetId: foe.id, pv: fpv },
          base + fpv.expected * 1.7 + (TARGET_VALUE[foe.cls] || 1));
      }
    }

    // Raiders beside the bell can strike the bell itself.
    if (unit.side === 'enemy' && manhattan(dest.x, dest.y, state.bell.x, state.bell.y) === 1) {
      const avg = (unit.dmg[0] + unit.dmg[1]) / 2 + (unit.buffed > 0 ? (unit.buffAmt || 2) : 0);
      let score = base + avg * 2.4 + (state.bell.hp <= 14 ? 16 : 0) +
        (state.bell.hp <= avg ? 60 : 0);
      consider(dest, { type: 'bell', dmgLo: unit.dmg[0], dmgHi: unit.dmg[1] }, score);
    }

    // Cantor chant: +2 damage to nearby raiders; ASH REQUIEM (<=6 HP)
    // widens to radius 4, deepens to +3, and fires for even one ally.
    if (unit.cls === 'cantor' && !(unit.cds.chant > 0)) {
      const radius = unit.requiem ? 4 : 3;
      const near = allies.filter((a) => a.id !== unit.id &&
        (a.buffed === 0 || (unit.requiem && (a.buffAmt || 2) < 3)) &&
        manhattan(dest.x, dest.y, a.x, a.y) <= radius);
      if (near.length >= (unit.requiem ? 1 : 2)) {
        consider(dest, { type: 'chant', count: near.length },
          base + 8 + near.length * (unit.requiem ? 4 : 2.5));
      }
    }

    // Warden-bot support plays (also keeps the sim honest about combos).
    if (unit.side === 'player') {
      if (unit.cls === 'archer') {
        for (const foe of foes) {
          const d = manhattan(dest.x, dest.y, foe.x, foe.y);
          if (foe.marked === 0 && d >= 2 && d <= 5 && (foe.cls === 'cantor' || foe.cls === 'brute' || foe.hp > 14)) {
            consider(dest, { type: 'ability', abilityId: 'mark', targetId: foe.id },
              base + 10 + (TARGET_VALUE[foe.cls] || 1));
          }
        }
      }
      if (unit.cls === 'tidecaller') {
        if (!(unit.cds.mend > 0)) {
          for (const ally of allies) {
            const d = manhattan(dest.x, dest.y, ally.x, ally.y);
            if (d <= 3 && ally.hp <= ally.maxHp - 6) {
              consider(dest, { type: 'ability', abilityId: 'mend', targetId: ally.id },
                base + 9 + (ally.maxHp - ally.hp) * 0.5);
            }
          }
        }
        for (const foe of foes) {
          const d = manhattan(dest.x, dest.y, foe.x, foe.y);
          if (d >= 1 && d <= 3) {
            const dx = Math.sign(foe.x - dest.x), dy = Math.sign(foe.y - dest.y);
            const nx = foe.x + (dx !== 0 ? dx : 0), ny = foe.y + (dx !== 0 ? 0 : dy);
            const into = terrainAtState(state, nx, ny);
            const bonus = into === 'tidepool' ? 9 : ['reef', 'wreck', 'bell'].includes(into) ? 6 : 2;
            consider(dest, { type: 'ability', abilityId: 'push', targetId: foe.id },
              base + 5 + bonus + (foe.hp <= 6 ? 6 : 0));
          }
        }
      }
      if (unit.cls === 'bulwark') {
        for (const foe of foes) {
          if (manhattan(dest.x, dest.y, foe.x, foe.y) === 1 &&
              manhattan(foe.x, foe.y, state.bell.x, state.bell.y) <= 3) {
            consider(dest, { type: 'ability', abilityId: 'shove', targetId: foe.id }, base + 13);
          }
        }
        const adjAllies = allies.filter((a) => a.id !== unit.id &&
          manhattan(dest.x, dest.y, a.x, a.y) === 1).length;
        const adjFoes = foes.filter((f) => manhattan(dest.x, dest.y, f.x, f.y) <= 2).length;
        if (!(unit.cds.anchor > 0) && adjAllies >= 1 && adjFoes >= 2) {
          consider(dest, { type: 'ability', abilityId: 'anchor', targetId: unit.id }, base + 11);
        }
      }
      if (unit.cls === 'warden') {
        const adjFoes = foes.filter((f) => manhattan(dest.x, dest.y, f.x, f.y) <= 2).length;
        if (adjFoes >= 2 && unit.hp > 10) {
          consider(dest, { type: 'ability', abilityId: 'brace', targetId: unit.id }, base + 10.5);
        }
      }
      if (unit.cls === 'runner' && !(unit.cds.hamstring > 0)) {
        for (const foe of foes) {
          if (manhattan(dest.x, dest.y, foe.x, foe.y) === 1 &&
              (foe.cls === 'brute' || manhattan(foe.x, foe.y, state.bell.x, state.bell.y) <= 3)) {
            consider(dest, { type: 'ability', abilityId: 'hamstring', targetId: foe.id }, base + 12);
          }
        }
      }
    }

    // No shot from here: advance on the objective / nearest foe, keeping
    // ranged units at a respectful distance.
    const nearestFoe = Math.min(...foes.map((f) => manhattan(dest.x, dest.y, f.x, f.y)), 99);
    let advance;
    if (unit.side === 'enemy') {
      const toBell = manhattan(dest.x, dest.y, state.bell.x, state.bell.y);
      advance = base - Math.min(toBell, nearestFoe + 1) * 1.25;
    } else {
      advance = base - nearestFoe * 1.25;
    }
    if (unit.rangeMin >= 2 && nearestFoe <= 1) advance -= 5;
    if (unit.rangeMin >= 2 && nearestFoe >= unit.rangeMin && nearestFoe <= unit.rangeMax) advance += 2;
    consider(dest, { type: 'wait' }, advance);
  }
  unit.tilesMoved = savedTilesMoved;
  return best;
}

// Refresh every living raider's telegraphed intent from the current board.
export function computeIntents(state) {
  for (const enemy of livingUnits(state, 'enemy')) {
    const plan = planActivation(state, enemy);
    if (!plan) { enemy.intent = null; continue; }
    const a = plan.action;
    if (a.type === 'attack') {
      const t = unitById(state, a.targetId);
      enemy.intent = { kind: 'attack', targetId: a.targetId, x: t.x, y: t.y,
        label: a.pv.dmgLo + '-' + a.pv.dmgHi, destX: plan.destX, destY: plan.destY };
    } else if (a.type === 'bell') {
      enemy.intent = { kind: 'bell', targetId: null, x: state.bell.x, y: state.bell.y,
        label: a.dmgLo + '-' + a.dmgHi, destX: plan.destX, destY: plan.destY };
    } else if (a.type === 'chant') {
      enemy.intent = { kind: 'chant', targetId: null, x: enemy.x, y: enemy.y,
        label: enemy.requiem ? '+3 REQUIEM' : '+2 chant', destX: plan.destX, destY: plan.destY };
    } else {
      enemy.intent = { kind: 'advance', targetId: null, x: plan.destX, y: plan.destY,
        label: 'advances', destX: plan.destX, destY: plan.destY };
    }
  }
}

// Execute a plan for real: move, then act. Used by raiders in the game
// and by both sides in the balance simulator.
export function executePlan(state, unit, plan) {
  if (!plan) return null;
  if (plan.destX !== unit.x || plan.destY !== unit.y) {
    moveUnitTo(state, unit, plan.destX, plan.destY);
  }
  const a = plan.action;
  let ev = null;
  if (a.type === 'attack') {
    const target = unitById(state, a.targetId);
    if (target && !target.dead && inWeaponRange(unit, target)) {
      ev = resolveAttack(state, unit, target);
      unit.actionUsed = true;
    }
  } else if (a.type === 'bell') {
    if (manhattan(unit.x, unit.y, state.bell.x, state.bell.y) === 1) {
      strikeBell(state, unit);
      unit.actionUsed = true;
      ev = { kind: 'bell', unit };
    }
  } else if (a.type === 'chant') {
    unit.cds.chant = 4;
    const amt = unit.requiem ? 3 : 2;
    const radius = unit.requiem ? 4 : 3;
    let n = 0;
    for (const ally of livingUnits(state, 'enemy')) {
      if (ally.id !== unit.id && manhattan(unit.x, unit.y, ally.x, ally.y) <= radius) {
        ally.buffed = 2; ally.buffAmt = amt; n++;
        addFloater(state, ally.x, ally.y, '+' + amt + ' DMG', '#d98ae0');
      }
    }
    setBanner(state, unit.requiem ? '🎵 ASH REQUIEM' : 'ASH CHANT',
      n + ' raiders gain +' + amt + ' damage', '#d98ae0');
    pushLog(state, 'The Cantor ' + (unit.requiem ? 'sings the requiem' : 'chants') +
      ': ' + n + ' raiders gain +' + amt + ' damage.');
    unit.actionUsed = true;
    ev = { kind: 'chant', unit };
  } else if (a.type === 'ability') {
    const ability = abilitiesFor(unit).find((x) => x.id === a.abilityId);
    const target = unitById(state, a.targetId);
    if (ability && target) ev = executeAbility(state, unit, ability, target);
  }
  return ev;
}

export function takeEnemyActivation(state, unit) {
  const plan = planActivation(state, unit, unit.moveLeft);
  return executePlan(state, unit, plan);
}

export function takeBotActivation(state, unit) {
  const plan = planActivation(state, unit, unit.moveLeft);
  return executePlan(state, unit, plan);
}
