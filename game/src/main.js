// main.js — wiring: input (mouse + full keyboard path), the activation
// loop that hands turns between warden and raider, priced-shot previews,
// sounds, and the play-test / balance-sim hooks. Game rules live in the
// modules this file orchestrates; nothing here invents its own numbers.

import { createBattle, currentUnit, advanceActivation, unitById, unitAt,
  livingUnits, pushLog, setBanner, checkBattleEnd } from './battle-state-and-initiative.js';
import { reachableTiles, pathTo, moveUnitTo } from './movement-pathfinding.js';
import { previewAttack, resolveAttack, inWeaponRange, weaponRangeTiles } from './combat-preview.js';
import { abilitiesFor, abilityTargets, previewAbility, executeAbility, abilityReady } from './abilities.js';
import { computeIntents, takeEnemyActivation, takeBotActivation } from './enemy-ai-intents.js';
import { drawBoard, pixelToTile, LAYOUT } from './board-render.js';
import { drawInitiativeRail, drawSidePanel, drawLegend, drawBanner,
  drawEndOverlay, drawHelpOverlay, hudButtons } from './hud-panels.js';
import { ensureAudio, playSound, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';
import { CLASSES } from './unit-classes.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let seed = Number(params.get('seed') || 20261213) >>> 0;
let state = createBattle(seed);
const ui = {
  cursor: null, mode: 'attack', previewTargetId: null, focusUnitId: null,
  reachable: null, rangeTiles: [], path: [], targetIds: new Set(),
  preview: null, pushPreview: null, canUndo: false,
  help: false, paused: false, muted: false, time: 0,
};
let undoSnapshot = null;
let sprintedThisActivation = false;
let turnToken = 0;
let enemyTimer = null;

function current() { return currentUnit(state); }
function playerActing() {
  const cur = current();
  return cur && cur.side === 'player' && !state.over;
}

function snapshotUndo(unit) {
  undoSnapshot = { unitId: unit.id, x: unit.x, y: unit.y,
    moveLeft: unit.moveLeft, tilesMoved: unit.tilesMoved };
  sprintedThisActivation = false;
}

// Recompute overlays + preview from the live state. Cheap on a 13x8 grid,
// so it runs after every input instead of caching stale decisions.
function refreshUi() {
  const cur = current();
  ui.reachable = null;
  ui.rangeTiles = [];
  ui.path = [];
  ui.targetIds = new Set();
  ui.preview = null;
  ui.pushPreview = null;
  ui.canUndo = !!(playerActing() && undoSnapshot && undoSnapshot.unitId === cur.id &&
    !cur.actionUsed && !sprintedThisActivation &&
    (cur.x !== undoSnapshot.x || cur.y !== undoSnapshot.y));
  if (!cur || state.over) return;
  ui.focusUnitId = ui.focusUnitId && unitById(state, ui.focusUnitId) &&
    !unitById(state, ui.focusUnitId).dead ? ui.focusUnitId : cur.id;
  if (cur.side !== 'player') return;

  if (!cur.actionUsed) ui.reachable = reachableTiles(state, cur);
  if (ui.cursor && ui.reachable) ui.path = pathTo(ui.reachable, ui.cursor.x, ui.cursor.y);

  if (cur.actionUsed) return;
  if (ui.mode === 'attack') {
    ui.rangeTiles = weaponRangeTiles(cur);
    for (const foe of livingUnits(state, 'enemy')) {
      if (inWeaponRange(cur, foe)) ui.targetIds.add(foe.id);
    }
  } else {
    const ability = abilitiesFor(cur).find((a) => a.id === ui.mode);
    if (ability) {
      for (const t of abilityTargets(state, cur, ability)) ui.targetIds.add(t.id);
      ui.rangeTiles = [];
    }
  }

  const target = ui.previewTargetId ? unitById(state, ui.previewTargetId) : null;
  if (target && !target.dead && ui.targetIds.has(target.id)) {
    ui.preview = buildPreview(cur, target);
    if (ui.mode === 'push') {
      const pa = previewAbility(state, cur,
        abilitiesFor(cur).find((a) => a.id === 'push'), target);
      if (pa.pushTo) ui.pushPreview = { target, pushTo: pa.pushTo };
    }
  } else {
    ui.previewTargetId = null;
  }
}

function modsLine(pv) {
  const parts = pv.mods.slice(1).map((m) => m.label + ' ' + (m.hit > 0 ? '+' : '') + m.hit + '%');
  const dmg = pv.dmgMods.map((m) => m.label + ' ' + (m.dmg > 0 ? '+' : '') + m.dmg);
  return [...parts, ...dmg].join(' · ') || 'no modifiers';
}

function attackPreviewLines(pv) {
  const modParts = modsLine(pv).split(' · ');
  const modLines = [];
  let acc = '';
  for (const part of modParts) {
    if (acc && (acc + ' · ' + part).length > 50) { modLines.push(acc); acc = part; }
    else acc = acc ? acc + ' · ' + part : part;
  }
  if (acc) modLines.push(acc);
  const lines = [
    pv.hit + '% hit · ' + pv.dmgLo + '-' + pv.dmgHi + ' dmg · 10% crit' +
      (pv.lethal ? ' · LETHAL' : pv.killChance ? ' · kill ' + pv.killChance + '%' : ''),
    ...modLines,
    pv.counter
      ? 'Counter: ' + pv.counter.hit + '% for ' + pv.counter.dmg + ' dmg' +
        (pv.counter.braced ? ' (braced!)' : '')
      : 'No counter — out of their reach',
    'Click / Enter to loose · Esc cancels',
  ];
  return lines;
}

function buildPreview(cur, target) {
  if (ui.mode === 'attack') {
    const pv = previewAttack(state, cur, target);
    return { title: cur.name + ' → ' + target.name + '  (' + pv.dist + ' tiles)',
      lines: attackPreviewLines(pv), pv };
  }
  const ability = abilitiesFor(cur).find((a) => a.id === ui.mode);
  const pa = previewAbility(state, cur, ability, target);
  if (pa.pv) {
    return { title: ability.name + ': ' + cur.name + ' → ' + target.name,
      lines: attackPreviewLines(pa.pv), pv: pa.pv };
  }
  return { title: ability.name + ': ' + cur.name + ' → ' + target.name,
    lines: [...pa.lines, 'Click / Enter to confirm · Esc cancels'] };
}

function soundForEvent(ev) {
  if (!ev) return;
  if (ev.kind === 'attack') {
    playSound(ev.preview.dist > 1 ? 'bow' : 'swing');
    setTimeout(() => playSound(ev.hit ? (ev.crit ? 'crit' : 'hit') : 'miss'), ev.preview.dist > 1 ? 180 : 60);
    if (ev.counter && ev.counter.hit) setTimeout(() => playSound('counter'), 320);
  } else if (ev.kind === 'bell') playSound('bellHit');
  else if (ev.kind === 'chant') playSound('chant');
  else if (ev.attack) soundForEvent(ev.attack);
  else if (ev.kind === 'mark') playSound('mark');
  else if (ev.kind === 'mend') playSound('heal');
  else if (ev.kind === 'push' || ev.kind === 'shove') playSound('push');
  else playSound('select');
}

function afterAction() {
  computeIntents(state);
  refreshUi();
  if (state.over) {
    playSound(state.over === 'victory' ? 'victory' : 'defeat');
    return;
  }
  const cur = current();
  if (cur && cur.side === 'player' && cur.actionUsed) {
    const token = turnToken;
    setTimeout(() => { if (token === turnToken) endActivation(); }, 950);
  }
}

function endActivation() {
  if (state.over) return;
  turnToken++;
  ui.mode = 'attack';
  ui.previewTargetId = null;
  advanceActivation(state);
  ensureLiveCurrent();
  const cur = current();
  if (cur) {
    snapshotUndo(cur);
    ui.focusUnitId = cur.id;
    ui.cursor = { x: cur.x, y: cur.y };
    if (cur.side === 'player') {
      setBanner(state, cur.name.toUpperCase() + ' — ' + CLASSES[cur.cls].title.toUpperCase(),
        'Move, then attack or use an ability', '#ffd76b');
      state.banner.life = 1.1;
      playSound('turn');
    }
  }
  computeIntents(state);
  refreshUi();
  scheduleEnemy();
}

// Poison can fell a unit the moment its activation begins; skip the dead.
function ensureLiveCurrent() {
  let guard = 0;
  while (!state.over && current() && current().dead && guard++ < 20) {
    advanceActivation(state);
  }
}

function scheduleEnemy() {
  if (enemyTimer) clearTimeout(enemyTimer);
  const cur = current();
  if (!cur || cur.side !== 'enemy' || state.over) return;
  const token = turnToken;
  enemyTimer = setTimeout(() => {
    if (token !== turnToken || state.over) return;
    if (ui.paused || ui.help) { scheduleEnemy(); return; }
    const unit = current();
    if (!unit || unit.side !== 'enemy') return;
    setBanner(state, CLASSES[unit.cls].title.toUpperCase() + ' ACTS',
      unit.intent ? intentText(unit) : '', '#ff9a8a');
    state.banner.life = 0.9;
    const ev = takeEnemyActivation(state, unit);
    soundForEvent(ev);
    computeIntents(state);
    refreshUi();
    if (state.over) { playSound(state.over === 'victory' ? 'victory' : 'defeat'); return; }
    setTimeout(() => { if (token === turnToken) endActivation(); }, 620);
  }, 780);
}

function intentText(unit) {
  const i = unit.intent;
  if (!i) return '';
  if (i.kind === 'bell') return 'It will strike the BELL for ' + i.label;
  if (i.kind === 'attack') {
    const t = unitById(state, i.targetId);
    return 'It will hit ' + (t ? t.name : '?') + ' for ' + i.label;
  }
  if (i.kind === 'chant') return unit.requiem ? 'ASH REQUIEM: +3 damage, radius 4' : 'It will chant +2 damage';
  return 'It advances on the bell';
}

function doMove(x, y) {
  const cur = current();
  if (!playerActing() || cur.actionUsed) return false;
  const cost = moveUnitTo(state, cur, x, y);
  if (cost < 0) return false;
  playSound('move');
  pushLog(state, cur.name + ' moves (cost ' + cost + ', ' + cur.moveLeft + ' left).');
  computeIntents(state);
  refreshUi();
  return true;
}

function doAttack(target) {
  const cur = current();
  if (!playerActing() || cur.actionUsed || !inWeaponRange(cur, target)) return false;
  const ev = resolveAttack(state, cur, target);
  cur.actionUsed = true;
  soundForEvent(ev);
  afterAction();
  return true;
}

function doAbility(ability, target) {
  const cur = current();
  if (!playerActing() || !abilityReady(cur, ability)) return false;
  if (!ability.free && cur.actionUsed) return false;
  const ev = executeAbility(state, cur, ability, target);
  if (!ev) return false;
  if (ability.id === 'sprint') sprintedThisActivation = true;
  soundForEvent(ev);
  afterAction();
  return true;
}

function selectMode(mode) {
  const cur = current();
  if (!playerActing()) return;
  if (mode !== 'attack') {
    const ability = abilitiesFor(cur).find((a) => a.id === mode);
    if (!ability || !abilityReady(cur, ability) || (!ability.free && cur.actionUsed)) {
      playSound('denied');
      return;
    }
    if (ability.target === 'self') { doAbility(ability, cur); return; }
  }
  ui.mode = mode;
  ui.previewTargetId = null;
  playSound('select');
  refreshUi();
}

function clickTile(x, y) {
  ensureAudio();
  if (state.over) { restart(seed + 1); return; }
  if (ui.help) { ui.help = false; return; }
  if (ui.paused) return;
  ui.cursor = { x, y };
  const unit = unitAt(state, x, y);
  if (unit) ui.focusUnitId = unit.id;
  if (!playerActing()) { refreshUi(); return; }
  const cur = current();
  if (unit && ui.targetIds.has(unit.id) && !cur.actionUsed) {
    if (ui.mode === 'attack') doAttack(unit);
    else {
      const ability = abilitiesFor(cur).find((a) => a.id === ui.mode);
      if (ability) doAbility(ability, unit);
    }
    return;
  }
  if (!unit && doMove(x, y)) return;
  if (unit && unit.id === cur.id) { refreshUi(); return; }
  playSound('denied');
  refreshUi();
}

function hoverTile(x, y) {
  ui.cursor = { x, y };
  refreshUi(); // targets must reflect the current activation, never stale
  const unit = unitAt(state, x, y);
  if (unit) {
    ui.focusUnitId = unit.id;
    if (playerActing() && ui.targetIds.has(unit.id)) ui.previewTargetId = unit.id;
  } else if (playerActing()) {
    const cur = current();
    ui.focusUnitId = cur.id;
  }
  refreshUi();
}

function undoMove() {
  const cur = current();
  if (!ui.canUndo || !cur) return false;
  cur.x = undoSnapshot.x;
  cur.y = undoSnapshot.y;
  cur.moveLeft = undoSnapshot.moveLeft;
  cur.tilesMoved = undoSnapshot.tilesMoved;
  ui.cursor = { x: cur.x, y: cur.y };
  playSound('step');
  pushLog(state, cur.name + ' steps back (move undone).');
  computeIntents(state);
  refreshUi();
  return true;
}

function restart(newSeed) {
  seed = newSeed >>> 0;
  state = createBattle(seed);
  turnToken++;
  ui.mode = 'attack';
  ui.previewTargetId = null;
  ui.help = false;
  ui.paused = false;
  const cur = current();
  snapshotUndo(cur);
  ui.focusUnitId = cur.id;
  ui.cursor = { x: cur.x, y: cur.y };
  setBanner(state, '🌩 DEFEND THE NINTH BELL', 'Two landings · rising tide · keep the bell lit', '#ffd76b');
  computeIntents(state);
  refreshUi();
  scheduleEnemy();
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (LAYOUT.W / rect.width);
  const py = (e.clientY - rect.top) * (LAYOUT.H / rect.height);
  const tile = pixelToTile(px, py);
  if (tile) hoverTile(tile.x, tile.y);
});

canvas.addEventListener('click', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (LAYOUT.W / rect.width);
  const py = (e.clientY - rect.top) * (LAYOUT.H / rect.height);
  for (const b of hudButtons(state, ui)) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      if (b.id === 'attack') selectMode('attack');
      else if (b.id.startsWith('ability:')) selectMode(b.id.slice(8));
      else if (b.id === 'undo') undoMove();
      else if (b.id === 'end' && playerActing()) endActivation();
      return;
    }
  }
  const tile = pixelToTile(px, py);
  if (tile) clickTile(tile.x, tile.y);
  else if (state.over) restart(seed + 1);
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(key)) e.preventDefault();
  if (key === 'h') { ui.help = !ui.help; return; }
  if (key === 'p') { ui.paused = !ui.paused; return; }
  if (key === 'm') { ui.muted = !isMuted(); setMuted(ui.muted); return; }
  if (key === 'r') { restart(seed); return; }
  if (ui.help || ui.paused) return;
  if (state.over) { if (key === 'enter' || key === ' ') restart(seed + 1); return; }
  const cur = current();
  if (!cur) return;
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[key]) {
    const base = ui.cursor || { x: cur.x, y: cur.y };
    const nx = Math.max(0, Math.min(12, base.x + dirs[key][0]));
    const ny = Math.max(0, Math.min(7, base.y + dirs[key][1]));
    hoverTile(nx, ny);
    return;
  }
  if (!playerActing()) return;
  if (key === '1') selectMode('attack');
  else if (key === '2' || key === '3') {
    const ability = abilitiesFor(cur)[Number(key) - 2];
    if (ability) selectMode(ability.id);
  } else if (key === 'tab') {
    const ids = [...ui.targetIds];
    if (ids.length) {
      const idx = ids.indexOf(ui.previewTargetId);
      const nextId = ids[(idx + 1) % ids.length];
      const t = unitById(state, nextId);
      ui.previewTargetId = nextId;
      ui.cursor = { x: t.x, y: t.y };
      ui.focusUnitId = t.id;
      refreshUi();
    }
  } else if (key === 'enter') {
    if (ui.cursor) clickTile(ui.cursor.x, ui.cursor.y);
  } else if (key === ' ') {
    endActivation();
  } else if (key === 'u') {
    undoMove();
  } else if (key === 'escape') {
    ui.mode = 'attack';
    ui.previewTargetId = null;
    refreshUi();
  }
});

// Balance simulator: the warden bot and the raider planner fight whole
// battles headlessly through the same rules the player faces.
function autoBattle(simSeed) {
  const sim = createBattle(simSeed);
  sim.simming = true;
  let guard = 0;
  while (!sim.over && guard++ < 900) {
    const unit = currentUnit(sim);
    if (!unit) break;
    if (unit.dead) { advanceActivation(sim); continue; }
    if (unit.side === 'player') takeBotActivation(sim, unit);
    else takeEnemyActivation(sim, unit);
    advanceActivation(sim);
    if (sim.round > 40) break;
  }
  return { result: sim.over || 'draw', rounds: sim.round,
    battleIndex: sim.battleIndex, tideWave: sim.tideWave,
    bellHp: sim.bell.hp, wardens: livingUnits(sim, 'player').length,
    raiders: livingUnits(sim, 'enemy').length };
}

// Boot: staged screenshot state or a fresh dawn raid.
const shotName = params.get('shot');
if (shotName && applyShot(state, ui, shotName)) {
  const cur = current();
  if (cur) snapshotUndo(cur);
  computeIntents(state);
  refreshUi();
  // Staging may name a preview target the refresh just validated; keep it.
  if (ui.previewTargetId) refreshUi();
} else {
  restart(seed);
}

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  ui.time += dt;
  if (!ui.paused) {
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < f.life);
    for (const p of state.projectiles) p.t += dt * 2.6;
    state.projectiles = state.projectiles.filter((p) => p.t < 1.15);
    for (const b of state.bursts) b.t += dt;
    state.bursts = state.bursts.filter((b) => b.t < b.life);
    if (state.banner) {
      state.banner.t += dt;
      if (state.banner.t > state.banner.life) state.banner = null;
    }
    for (const u of state.units) if (u.dead && u.deathT > 0) u.deathT -= dt * 0.5;
  }
  drawBoard(ctx, state, ui);
  drawInitiativeRail(ctx, state, ui);
  drawSidePanel(ctx, state, ui);
  drawLegend(ctx, state);
  drawBanner(ctx, state);
  drawEndOverlay(ctx, state);
  drawHelpOverlay(ctx, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless play-tests and the balance sim (not used in play).
window.__game = {
  get state() { return state; },
  get ui() { return ui; },
  clickTile, hoverTile, selectMode, undoMove, restart, autoBattle,
  endTurn: () => { if (playerActing()) endActivation(); },
  current: () => current(),
  checkBattleEnd: () => checkBattleEnd(state),
};
