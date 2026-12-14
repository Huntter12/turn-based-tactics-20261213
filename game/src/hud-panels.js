// hud-panels.js — initiative rail across the top, the selected warden's
// card and ability buttons on the right, the priced-shot preview box
// under them, and the terrain legend along the bottom. Big type, clear
// zones, nothing overlapping the board.

import { LAYOUT } from './board-render.js';
import { CLASSES, displayName } from './unit-classes.js';
import { livingUnits, currentUnit, unitById, battlePhase, nextTideRound } from './battle-state-and-initiative.js';
import { abilitiesFor, abilityReady } from './abilities.js';
import { drawUnitSprite } from './unit-sprites.js';
import { terrainInfoState } from './terrain-and-map.js';

const PANEL = 'rgba(13,20,44,0.94)';
const PANEL_EDGE = 'rgba(255,214,107,0.35)';
const INK = '#f4ead2';
const MUTED = '#a9bde0';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function wrap(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

// Clickable rects, shared by drawing and input so they can never drift.
export function hudButtons(state, ui) {
  const x = LAYOUT.panelX + 10, w = LAYOUT.panelW - 20;
  const buttons = [];
  const cur = currentUnit(state);
  if (cur && cur.side === 'player' && !state.over) {
    buttons.push({ id: 'attack', x, y: 196, w, h: 36, label: '1  Attack' });
    abilitiesFor(cur).forEach((ab, i) => {
      buttons.push({ id: 'ability:' + ab.id, x, y: 238 + i * 42, w, h: 36,
        label: (i + 2) + '  ' + ab.name });
    });
  }
  buttons.push({ id: 'undo', x, y: 424, w: (w - 8) / 2, h: 34, label: '↩ Undo move (U)' });
  buttons.push({ id: 'end', x: x + (w + 8) / 2, y: 424, w: (w - 8) / 2, h: 34, label: 'End turn ⏎' });
  return buttons;
}

// The initiative rail: portrait chips in acting order, current lit gold,
// acted greyed, fallen crossed out.
export function drawInitiativeRail(ctx, state, ui) {
  const chipW = 62, gap = 3, y = LAYOUT.railY, h = LAYOUT.railH;
  ctx.fillStyle = 'rgba(10,16,38,0.92)';
  ctx.beginPath();
  ctx.roundRect(LAYOUT.boardX - 4, y - 2, LAYOUT.boardW + 8, h + 4, 8);
  ctx.fill();
  const cur = currentUnit(state);
  state.order.forEach((id, i) => {
    const unit = unitById(state, id);
    if (!unit) return;
    const x = LAYOUT.boardX + i * (chipW + gap);
    const isCur = cur && unit.id === cur.id;
    ctx.fillStyle = isCur ? '#f2c14e' : unit.acted || unit.dead ? '#2a3352' : '#1d2c52';
    ctx.beginPath(); ctx.roundRect(x, y, chipW, h, 6); ctx.fill();
    ctx.strokeStyle = unit.side === 'player' ? '#57d977' : '#ff6b57';
    ctx.lineWidth = isCur ? 3 : 1.6;
    ctx.stroke();
    ctx.save();
    if (unit.acted && !isCur) ctx.globalAlpha = 0.45;
    if (unit.dead) ctx.globalAlpha = 0.3;
    drawUnitSprite(ctx, unit, x + 14, y + 30, 0.58);
    ctx.restore();
    ctx.fillStyle = isCur ? '#241a05' : INK;
    const shortName = unit.side === 'player' ? unit.name
      : { husk: 'Husk', spitter: 'Spitter', brute: 'Brute', cantor: 'Cantor' }[unit.cls];
    ctx.font = 'bold 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(shortName, x + 28, y + 5);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(unit.dead ? '✕' : unit.hp + ' HP', x + 28, y + 19);
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillStyle = isCur ? '#7a2d12' : MUTED;
    ctx.fillText(isCur ? '▶ NOW' : 'spd ' + unit.speed, x + 28, y + 35);
  });
}

function statBox(ctx, x, y, w, label, value, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 40, 6); ctx.fill();
  ctx.fillStyle = MUTED;
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(label, x + w / 2, y + 4);
  ctx.fillStyle = color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(value, x + w / 2, y + 16);
}

export function drawSidePanel(ctx, state, ui) {
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  panel(ctx, x, 4, w, LAYOUT.H - 8);
  const cur = currentUnit(state);
  const focus = ui.focusUnitId ? unitById(state, ui.focusUnitId) : cur;

  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('SALTWARD', x + 12, 8);
  ctx.fillStyle = MUTED;
  ctx.font = 'bold 11px system-ui, sans-serif';
  const tideNext = nextTideRound(state);
  ctx.fillText('Night of the Ninth Bell · Battle ' +
    (state.battleIndex === 2 ? 'II' : 'I'), x + 138, 9);
  ctx.fillStyle = '#7fd8f2';
  ctx.fillText('🌊 Tide ' + state.tideWave + '/3' +
    (tideNext ? ' rises r' + tideNext : ' fully flooded') + ' · ' +
    battlePhase(state).split('· ')[1], x + 138, 23);
  const combo = state.combo || { count: 0, best: 0, label: '' };

  const raiders = livingUnits(state, 'enemy').length;
  const wardens = livingUnits(state, 'player').length;
  statBox(ctx, x + 10, 38, 56, 'ROUND', String(state.round), INK);
  statBox(ctx, x + 71, 38, 84, 'BELL HP', state.bell.hp + '/' + state.bell.maxHp,
    state.bell.hp <= 8 ? '#ff6b57' : '#ffd76b');
  statBox(ctx, x + 160, 38, 64, 'RAIDERS', raiders + '/' + state.totalRaiders, '#ff9a8a');
  statBox(ctx, x + 229, 38, 68, 'WARDENS', wardens + '/5', '#8affa1');
  // Live synergy combo: chained marked / tidepool / dash / crit hits.
  statBox(ctx, x + 302, 38, 70, 'COMBO',
    combo.count > 0 ? 'x' + combo.count : '—',
    combo.count >= 2 ? '#7fe0c3' : combo.count === 1 ? '#ffd76b' : MUTED);

  // Focused unit card.
  if (focus) {
    const c = CLASSES[focus.cls];
    const cardGrad = ctx.createLinearGradient(x + 10, 86, x + w - 10, 188);
    cardGrad.addColorStop(0, focus.side === 'player' ? 'rgba(46,90,110,0.55)' : 'rgba(110,44,70,0.55)');
    cardGrad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = cardGrad;
    ctx.beginPath(); ctx.roundRect(x + 10, 86, w - 20, 102, 8); ctx.fill();
    ctx.strokeStyle = focus.side === 'player' ? 'rgba(127,224,195,0.5)' : 'rgba(255,140,120,0.5)';
    ctx.lineWidth = 1.4; ctx.stroke();
    // Hero portrait: lantern-lit arch, figure at 2.1x — a face, not a pawn.
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x + 14, 90, 86, 94, 10); ctx.clip();
    const arch = ctx.createRadialGradient(x + 57, 128, 4, x + 57, 128, 72);
    arch.addColorStop(0, focus.side === 'player' ? 'rgba(255,205,110,0.75)' : 'rgba(240,140,255,0.6)');
    arch.addColorStop(0.55, focus.side === 'player' ? 'rgba(120,90,40,0.45)' : 'rgba(90,40,110,0.5)');
    arch.addColorStop(1, 'rgba(10,16,38,0.9)');
    ctx.fillStyle = arch;
    ctx.fillRect(x + 14, 90, 86, 94);
    // Rain streaks inside the portrait arch.
    ctx.strokeStyle = 'rgba(190,225,255,0.35)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      const rx = x + 20 + i * 10;
      ctx.beginPath(); ctx.moveTo(rx, 92 + (i % 3) * 14); ctx.lineTo(rx - 4, 112 + (i % 3) * 14); ctx.stroke();
    }
    drawUnitSprite(ctx, focus, x + 57, 148, 2.05);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,214,107,0.65)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x + 14, 90, 86, 94, 10); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(displayName(focus), x + 110, 92);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = focus.side === 'player' ? '#8affa1' : '#ff9a8a';
    const range = focus.rangeMin === focus.rangeMax
      ? 'range ' + focus.rangeMax : 'range ' + focus.rangeMin + '-' + focus.rangeMax;
    ctx.fillText('HP ' + focus.hp + '/' + focus.maxHp + '   move ' +
      (cur && focus.id === cur.id ? focus.moveLeft : focus.move) + '   ' + range +
      '   dmg ' + focus.dmg[0] + '-' + focus.dmg[1], x + 110, 114);
    ctx.fillStyle = MUTED;
    ctx.font = '11.5px system-ui, sans-serif';
    wrap(ctx, c.blurb, x + 110, 134, w - 132, 15, 2);
    const status = [];
    if (focus.marked > 0) status.push('◎ marked');
    if (focus.poisoned > 0) status.push('☠ poisoned');
    if (focus.buffed > 0) status.push('▲ chant +' + (focus.buffAmt || 2));
    if (focus.braced) status.push('⛨ braced');
    if (focus.shielded) status.push('⬢ shielded');
    if (focus.slowed) status.push('≋ slowed');
    if (focus.enraged) status.push('♨ ENRAGED +2 dmg');
    if (focus.requiem) status.push('♪ ASH REQUIEM +3');
    if (status.length) {
      ctx.fillStyle = '#ffd76b';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(status.join('  '), x + 110, 166);
    }
    if (cur && focus.id === cur.id && focus.side === 'player') {
      ctx.fillStyle = '#ffd76b';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(focus.actionUsed ? 'Action spent — End turn' :
        'Your move: click teal tile, then a red-ringed foe', x + 12, 172);
    } else if (cur && cur.side === 'enemy') {
      ctx.fillStyle = '#ff9a8a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText('Raider acting: ' + CLASSES[cur.cls].title + '…', x + 12, 172);
    }
  }

  // Ability buttons.
  const buttons = hudButtons(state, ui);
  for (const b of buttons) {
    if (b.id === 'undo' || b.id === 'end') continue;
    const isAttack = b.id === 'attack';
    const ability = isAttack ? null
      : abilitiesFor(cur).find((a) => 'ability:' + a.id === b.id);
    const ready = isAttack ? !cur.actionUsed : abilityReady(cur, ability) && !cur.actionUsed;
    const active = ui.mode === (isAttack ? 'attack' : ability.id);
    ctx.fillStyle = active ? '#2e6f79' : ready ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 7); ctx.fill();
    ctx.strokeStyle = active ? '#ffd76b' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = active ? 2.2 : 1.2;
    ctx.stroke();
    ctx.fillStyle = ready ? INK : '#6d8288';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const rangeText = isAttack
      ? 'rng ' + cur.rangeMin + '-' + cur.rangeMax + ' · ' + cur.dmg[0] + '-' + cur.dmg[1] + ' dmg'
      : ability.target === 'self' ? 'self'
        : 'rng ' + ability.rangeMin + '-' + ability.rangeMax;
    const cdText = !isAttack && cur.cds[ability.id] > 0 ? '  CD ' + cur.cds[ability.id] : '';
    ctx.fillText(b.label + cdText, b.x + 12, b.y + b.h / 2);
    ctx.fillStyle = MUTED;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(rangeText, b.x + b.w - 10, b.y + b.h / 2);
  }

  if (state.over) {
    const bx = x + 10, bw = w - 20;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath(); ctx.roundRect(bx, 196, bw, 118, 8); ctx.fill();
    ctx.fillStyle = state.over === 'victory' ? '#ffd76b' : '#ff6b57';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(state.over === 'victory' ? 'Dawn breaks over a lit bell.' : 'The shore goes dark.', bx + 12, 206);
    ctx.fillStyle = INK;
    ctx.font = '13.5px system-ui, sans-serif';
    const acc = state.stats.shots ? Math.round(100 * state.stats.hits / state.stats.shots) : 100;
    ctx.fillText('Battle ' + (state.battleIndex === 2 ? 'II' : 'I') + ' · round ' + state.round + ' · felled ' + state.stats.kills + '/14 · bell ' +
      state.bell.hp + '/' + state.bell.maxHp, bx + 12, 236);
    ctx.fillText('Wardens standing ' + wardens + '/5 · accuracy ' + acc +
      '% (' + state.stats.hits + '/' + state.stats.shots + ')', bx + 12, 260);
    ctx.fillStyle = MUTED;
    ctx.font = '12px system-ui, sans-serif';
    wrap(ctx, 'Mark the Cantor early, drown the Brute in floodwater, and silence the Ash Requiem before it sings.', bx + 12, 286, bw - 24, 16, 2);
  }

  drawPreviewBox(ctx, state, ui);

  for (const b of buttons) {
    if (b.id !== 'undo' && b.id !== 'end') continue;
    const enabled = b.id === 'end'
      ? cur && cur.side === 'player' && !state.over
      : ui.canUndo;
    ctx.fillStyle = b.id === 'end' && enabled ? '#b8860b' : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 7); ctx.fill();
    ctx.fillStyle = enabled ? (b.id === 'end' ? '#1c1402' : INK) : '#6d8288';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }
  ctx.fillStyle = MUTED;
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('Arrows/WASD cursor · Tab target · H help · P pause · M ' +
    (ui.muted ? 'unmute' : 'mute') + ' · R restart', x + w / 2, 464);
}

// The priced shot: hit %, damage, counter, and every modifier named.
function drawPreviewBox(ctx, state, ui) {
  const x = LAYOUT.panelX + 10, w = LAYOUT.panelW - 20, y = 326, h = 92;
  ctx.fillStyle = 'rgba(9,14,36,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = ui.preview ? 'rgba(255,107,87,0.7)' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';

  if (ui.preview) {
    const p = ui.preview;
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(p.title, x + 10, y + 7);
    ctx.fillStyle = INK;
    ctx.font = '11.5px system-ui, sans-serif';
    p.lines.slice(0, 5).forEach((line, i) => {
      ctx.fillText(line, x + 10, y + 25 + i * 13.4);
    });
    return;
  }
  // No target priced: show the cursor terrain + latest log lines.
  const cursorTerrain = ui.cursor ? terrainInfoState(state, ui.cursor.x, ui.cursor.y) : null;
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(cursorTerrain ? cursorTerrain.name : 'The shore', x + 10, y + 7);
  ctx.fillStyle = MUTED;
  ctx.font = '11.5px system-ui, sans-serif';
  if (cursorTerrain) wrap(ctx, cursorTerrain.note, x + 10, y + 26, w - 20, 15, 2);
  ctx.fillStyle = '#cfe0e4';
  ctx.font = '11px system-ui, sans-serif';
  state.log.slice(-2).forEach((line, i) => {
    ctx.fillText('· ' + line, x + 10, y + 58 + i * 15);
  });
}

// Terrain legend + objective along the bottom of the board.
export function drawLegend(ctx, state) {
  const y = LAYOUT.boardY + LAYOUT.boardH + 6;
  ctx.fillStyle = 'rgba(10,16,38,0.92)';
  ctx.beginPath(); ctx.roundRect(LAYOUT.boardX - 4, y, LAYOUT.boardW + 8, 30, 7); ctx.fill();
  const items = [
    ['#22c8e8', '🌊 Flood: cost2, exposed +15%'],
    ['#1d7a4c', 'Kelp cover -25%'],
    ['#7a6a9e', 'Steps: ranged +1/+10%'],
    ['#5a4f78', 'Reef blocks sight'],
    ['#c65b4e', 'Brute enrages 9 HP'],
    ['#d98ae0', '♪ Requiem at 6 HP'],
  ];
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  let x = LAYOUT.boardX + 4;
  for (const [color, label] of items) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 8, 14, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.strokeRect(x, y + 8, 14, 14);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 18, y + 16);
    x += 18 + ctx.measureText(label).width + 14;
  }
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const b = state.banner;
  const alpha = Math.min(1, (b.life - b.t) / 0.35, b.t / 0.12 + 0.2);
  const cx = LAYOUT.boardX + LAYOUT.boardW / 2;
  const y = LAYOUT.boardY + 34;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = 'bold 26px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(b.text).width, 240) + 56;
  ctx.fillStyle = b.color;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * (w / 2 - 4), y - 18);
    ctx.lineTo(cx + dir * (w / 2 + 26), y - 12);
    ctx.lineTo(cx + dir * (w / 2 + 18), y + 2);
    ctx.lineTo(cx + dir * (w / 2 + 26), y + 16);
    ctx.lineTo(cx + dir * (w / 2 - 4), y + 22);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(10,20,28,0.92)';
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 28, w, b.sub ? 70 : 54, 10); ctx.fill();
  ctx.strokeStyle = b.color;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = b.color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.text, cx, y);
  if (b.sub) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(b.sub, cx, y + 26);
  }
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  if (!state.over) return;
  const cx = LAYOUT.boardX + LAYOUT.boardW / 2 + 204;
  const cy = LAYOUT.boardY + LAYOUT.boardH / 2;
  ctx.fillStyle = 'rgba(8,16,22,0.26)';
  ctx.fillRect(LAYOUT.boardX, LAYOUT.boardY, LAYOUT.boardW, LAYOUT.boardH);
  const w = 484, h = 224;
  panel(ctx, cx - w / 2, cy - h / 2, w, h);
  const win = state.over === 'victory';
  ctx.fillStyle = win ? '#ffd76b' : '#ff6b57';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(win ? '🔔 VICTORY — BOTH LANDINGS' : 'DEFEAT', cx, cy - 72);
  ctx.fillStyle = INK;
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.overReason, cx, cy - 34);
  const acc = state.stats.shots ? Math.round(100 * state.stats.hits / state.stats.shots) : 100;
  ctx.font = 'bold 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0e4';
  ctx.fillText('Rounds ' + state.round + '   ·   Wardens standing ' +
    livingUnits(state, 'player').length + '/5   ·   Bell HP ' + state.bell.hp + '/' + state.bell.maxHp,
    cx, cy + 26);
  ctx.fillText('Accuracy ' + acc + '% (' + state.stats.hits + '/' + state.stats.shots +
    ')   ·   Raiders felled ' + state.stats.kills + '/8' +
    '   ·   Best combo x' + (state.combo ? state.combo.best : 0), cx, cy + 54);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Press R or click to defend the bell again', cx, cy + 90);
}

export function drawHelpOverlay(ctx, ui) {
  if (!ui.help && !ui.paused) return;
  ctx.fillStyle = 'rgba(8,16,22,0.78)';
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const w = 760, h = ui.paused && !ui.help ? 170 : 400;
  const x = (LAYOUT.W - w) / 2, y = (LAYOUT.H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(ui.paused && !ui.help ? 'PAUSED' : 'HOW TO HOLD THE BELL', LAYOUT.W / 2, y + 16);
  ctx.fillStyle = INK;
  ctx.font = '14.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = ui.paused && !ui.help
    ? ['The tide waits. Press P to resume.']
    : [
      'Goal: break BOTH landings (8 + 6 ash-raiders) before they snuff the',
      'Ninth Bell (24 HP) or fell your 5 wardens. Wounds carry into Battle II.',
      '',
      'Turn order: strict initiative on the top rail. The gold chip acts now.',
      'Move on teal tiles (terrain costs), then attack or use an ability (1/2/3),',
      'or End turn. Undo move (U) works until you act.',
      '',
      'Hover a red-ringed foe to price the shot: hit %, damage, counter risk,',
      'and every modifier. Click to loose. Misses always say why.',
      '',
      'RISING TIDE: floodwater spreads at rounds 3/5/7 (cost 2, exposed +15%,',
      'push in +3/slowed). Battle II starts flooded. Watch the 🌊 forecast.',
      'Combos: Lantern Mark (+20%/+2) · Tide Push into floodwater (+3, slowed) ·',
      'Bulwark aura (-3) + Brace · archer on bell-steps (+1 range). Chained',
      'synergy hits build the COMBO meter; a miss breaks the chain.',
      'Kelp/wreck cover, high ground, poison, the Cantor\'s chant (+2; ASH',
      'REQUIEM +3/radius 4 at 6 HP) and Brute enrage at 9 HP bend the odds.',
      'From round 10 the ash frenzy adds +1 raider damage each round — finish it.',
      '',
      'Keys: arrows/WASD cursor · Enter move/confirm · Tab cycle targets ·',
      'Space end turn · U undo · H help · P pause · M mute · R restart',
    ];
  lines.forEach((line, i) => ctx.fillText(line, x + 44, y + 62 + i * 21));
}
