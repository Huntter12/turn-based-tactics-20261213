// board-render.js — the dawn shore. Translucent teal move tiles and red
// range outlines never hide the board; dashed intent arrows, the path
// preview and HP numbers draw the decision on the map itself.

import { COLS, ROWS, terrainAt, tileHash } from './terrain-and-map.js';
import { livingUnits, currentUnit } from './battle-state-and-initiative.js';
import { drawUnitSprite, drawHpBar, drawStatusPips } from './unit-sprites.js';

export const LAYOUT = {
  W: 1280, H: 480,
  boardX: 14, boardY: 64, tileW: 65, tileH: 47,
  panelX: 884, panelW: 382,
  railY: 4, railH: 52,
};
LAYOUT.boardW = COLS * LAYOUT.tileW;
LAYOUT.boardH = ROWS * LAYOUT.tileH;

export function tileCenter(x, y) {
  return {
    cx: LAYOUT.boardX + x * LAYOUT.tileW + LAYOUT.tileW / 2,
    cy: LAYOUT.boardY + y * LAYOUT.tileH + LAYOUT.tileH / 2,
  };
}

export function pixelToTile(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tileW);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tileH);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

const TILE_COLORS = {
  sand: ['#e6c98f', '#dec084'],
  tidepool: ['#3d9db8', '#3590ab'],
  kelp: ['#7fae6d', '#749f62'],
  reef: ['#8d8574', '#7f7767'],
  steps: ['#c9a86a', '#bd9c5e'],
  wreck: ['#9a6b42', '#8a5f39'],
  bell: ['#c9a86a', '#bd9c5e'],
};

function drawTerrainTile(ctx, x, y) {
  const { boardX, boardY, tileW, tileH } = LAYOUT;
  const px = boardX + x * tileW, py = boardY + y * tileH;
  const terrain = terrainAt(x, y);
  const colors = TILE_COLORS[terrain];
  ctx.fillStyle = colors[(x + y) % 2];
  ctx.fillRect(px, py, tileW, tileH);

  if (terrain === 'sand') {
    ctx.fillStyle = 'rgba(160,120,60,0.35)';
    for (let i = 0; i < 5; i++) {
      const sx = px + 6 + tileHash(x, y, i) * (tileW - 12);
      const sy = py + 5 + tileHash(x, y, i + 9) * (tileH - 10);
      ctx.fillRect(sx, sy, 3, 2);
    }
  } else if (terrain === 'tidepool') {
    ctx.strokeStyle = 'rgba(220,250,255,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) {
      const rx = px + 12 + tileHash(x, y, i + 3) * (tileW - 24);
      const ry = py + 10 + tileHash(x, y, i + 7) * (tileH - 20);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 9 + i * 4, 3.5 + i * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('~2', px + 3, py + 2);
  } else if (terrain === 'kelp') {
    ctx.strokeStyle = '#2f6b3a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const fx = px + 8 + i * 12 + tileHash(x, y, i) * 5;
      const sway = (tileHash(x, y, i + 5) - 0.5) * 8;
      ctx.beginPath();
      ctx.moveTo(fx, py + tileH - 4);
      ctx.quadraticCurveTo(fx + sway, py + tileH / 2, fx + sway * 1.6, py + 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,60,30,0.85)';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('♣2', px + 3, py + 2);
  } else if (terrain === 'reef') {
    ctx.fillStyle = '#6e675a';
    for (let i = 0; i < 3; i++) {
      const rx = px + 8 + i * 18, ry = py + tileH - 6;
      const h = 16 + tileHash(x, y, i) * 16;
      ctx.beginPath();
      ctx.moveTo(rx, ry); ctx.lineTo(rx + 8, ry - h); ctx.lineTo(rx + 17, ry);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(px + 16, py + tileH - 22); ctx.lineTo(px + 24, py + tileH - 6);
    ctx.lineTo(px + 12, py + tileH - 6); ctx.closePath(); ctx.fill();
  } else if (terrain === 'steps') {
    ctx.strokeStyle = 'rgba(120,90,40,0.55)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(px + 3, py + (tileH / 3) * i);
      ctx.lineTo(px + tileW - 3, py + (tileH / 3) * i);
      ctx.stroke();
    }
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('▲', px + 3, py + 2);
  } else if (terrain === 'wreck') {
    ctx.fillStyle = '#6e4a26';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(px + tileW / 2, py + 10 + i * 13);
      ctx.rotate((tileHash(x, y, i) - 0.5) * 0.16);
      ctx.fillRect(-tileW / 2 + 3, -5, tileW - 6, 10);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(40,24,10,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 3, py + 4, tileW - 6, tileH - 8);
  }
  ctx.strokeStyle = 'rgba(46,64,72,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tileW - 1, tileH - 1);
}

// The Ninth Bell: a stone arch, a gold bell, dawn light spilling out.
function drawBell(ctx, state) {
  const { cx, cy } = tileCenter(state.bell.x, state.bell.y);
  const glow = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 52);
  glow.addColorStop(0, 'rgba(255,214,107,0.55)');
  glow.addColorStop(1, 'rgba(255,214,107,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy - 6, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d5648';
  ctx.fillRect(cx - 24, cy - 26, 9, 44);
  ctx.fillRect(cx + 15, cy - 26, 9, 44);
  ctx.fillRect(cx - 27, cy - 34, 54, 10);
  ctx.fillStyle = '#8a5a17';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx + 13, cy + 2); ctx.lineTo(cx - 13, cy + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx - 10, cy);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy + 4, 4, 0, Math.PI * 2); ctx.fill();
  // Bell HP bar + number, same language as unit HP.
  const w = 52, frac = Math.max(0, state.bell.hp / state.bell.maxHp);
  ctx.fillStyle = 'rgba(12,18,24,0.85)';
  ctx.fillRect(cx - w / 2 - 1, cy + 12, w + 2, 13);
  ctx.fillStyle = frac < 0.35 ? '#ff6b57' : '#ffd76b';
  ctx.fillRect(cx - w / 2, cy + 13, w * frac, 11);
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10,16,20,0.9)';
  ctx.strokeText('BELL ' + state.bell.hp + '/' + state.bell.maxHp, cx, cy + 19);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('BELL ' + state.bell.hp + '/' + state.bell.maxHp, cx, cy + 19);
}

function drawArrow(ctx, x0, y0, x1, y1, color, dashed, label) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const sx = x0 + ux * 20, sy = y0 + uy * 16;
  const ex = x1 - ux * 24, ey = y1 - uy * 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.setLineDash(dashed ? [6, 5] : []);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ex + ux * 9, ey + uy * 9);
  ctx.lineTo(ex - uy * 5, ey + ux * 5);
  ctx.lineTo(ex + uy * 5, ey - ux * 5);
  ctx.closePath(); ctx.fill();
  if (label) {
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    ctx.font = 'bold 10px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 8;
    ctx.fillStyle = 'rgba(12,18,24,0.85)';
    ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 8, w, 15, 4); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, my);
  }
}

export function drawBoard(ctx, state, ui) {
  const { boardX, boardY, tileW, tileH, boardW, boardH } = LAYOUT;
  // Dawn backdrop around the island.
  const bg = ctx.createLinearGradient(0, 0, 0, LAYOUT.H);
  bg.addColorStop(0, '#17323e');
  bg.addColorStop(0.55, '#1d4250');
  bg.addColorStop(1, '#12262f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  ctx.fillStyle = 'rgba(255,183,94,0.16)';
  ctx.beginPath(); ctx.arc(150, 30, 90, 0, Math.PI * 2); ctx.fill();

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, x, y);
  ctx.strokeStyle = 'rgba(255,214,107,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(boardX - 1, boardY - 1, boardW + 2, boardH + 2);

  const cur = currentUnit(state);
  const playerTurn = cur && cur.side === 'player' && !state.over;

  // Move tiles: teal wash + cost pips, board stays readable underneath.
  if (playerTurn && ui.reachable && !cur.actionUsed) {
    for (const node of ui.reachable.values()) {
      if (node.cost === 0) continue;
      const px = boardX + node.x * tileW, py = boardY + node.y * tileH;
      ctx.fillStyle = 'rgba(46,204,190,0.34)';
      ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
      ctx.fillStyle = 'rgba(8,60,58,0.9)';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(String(node.cost), px + tileW - 4, py + tileH - 2);
    }
  }
  // Range tiles: red outline only, never a fill that hides terrain.
  if (playerTurn && ui.rangeTiles) {
    ctx.strokeStyle = 'rgba(255,80,60,0.85)';
    ctx.lineWidth = 2;
    for (const t of ui.rangeTiles) {
      const px = boardX + t.x * tileW, py = boardY + t.y * tileH;
      ctx.strokeRect(px + 3.5, py + 3.5, tileW - 7, tileH - 7);
    }
  }
  // Path preview dots to the cursor tile.
  if (playerTurn && ui.path && ui.path.length > 1) {
    ctx.fillStyle = '#ffffff';
    for (const step of ui.path.slice(1)) {
      const { cx, cy } = tileCenter(step.x, step.y);
      ctx.beginPath(); ctx.arc(cx, cy + 14, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b5a54'; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }

  drawBell(ctx, state);

  // Telegraphed raider intents: dashed arrows with damage labels.
  if (!state.over) {
    for (const enemy of livingUnits(state, 'enemy')) {
      const intent = enemy.intent;
      if (!intent || enemy.acted) continue;
      const from = tileCenter(enemy.x, enemy.y);
      const to = tileCenter(intent.x, intent.y);
      if (intent.kind === 'attack') {
        drawArrow(ctx, from.cx, from.cy - 8, to.cx, to.cy - 8, 'rgba(255,107,87,0.9)', true, intent.label);
      } else if (intent.kind === 'bell') {
        drawArrow(ctx, from.cx, from.cy - 8, to.cx, to.cy - 8, 'rgba(255,60,40,0.95)', true, 'BELL ' + intent.label);
      } else if (intent.kind === 'chant') {
        ctx.fillStyle = 'rgba(217,138,224,0.95)';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+2 CHANT', from.cx, from.cy - 34);
      } else if (intent.destX !== enemy.x || intent.destY !== enemy.y) {
        const dest = tileCenter(intent.destX, intent.destY);
        drawArrow(ctx, from.cx, from.cy, dest.cx, dest.cy, 'rgba(255,180,120,0.45)', true, null);
      }
    }
  }

  // Push preview arrow (Tidecaller / Bulwark).
  if (ui.pushPreview && cur) {
    const from = tileCenter(ui.pushPreview.target.x, ui.pushPreview.target.y);
    const to = tileCenter(ui.pushPreview.pushTo.x, ui.pushPreview.pushTo.y);
    drawArrow(ctx, from.cx, from.cy, to.cx, to.cy, '#5ec8e6', false, 'PUSH');
  }

  // Units, back row first so fronts overlap correctly.
  const sorted = state.units.slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const { cx, cy } = tileCenter(unit.x, unit.y);
    if (unit.dead) {
      if (unit.deathT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, unit.deathT) * 0.55;
        ctx.translate(cx, cy + 8);
        ctx.rotate(unit.side === 'player' ? -1.2 : 1.2);
        drawUnitSprite(ctx, unit, 0, 0, 0.8);
        ctx.restore();
      }
      continue;
    }
    // Side ring + current-unit gold ring.
    ctx.strokeStyle = unit.side === 'player' ? 'rgba(87,217,119,0.9)' : 'rgba(255,107,87,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 16, 21, 7, 0, 0, Math.PI * 2); ctx.stroke();
    if (cur && unit.id === cur.id) {
      const pulse = 2.5 + Math.sin(ui.time * 5) * 1.2;
      ctx.strokeStyle = '#ffd76b';
      ctx.lineWidth = pulse;
      ctx.beginPath(); ctx.ellipse(cx, cy + 16, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd76b';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 40); ctx.lineTo(cx - 7, cy - 50); ctx.lineTo(cx + 7, cy - 50);
      ctx.closePath(); ctx.fill();
    }
    if (ui.previewTargetId === unit.id) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, cy + 16, 24, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (ui.targetIds && ui.targetIds.has(unit.id)) {
      ctx.strokeStyle = unit.side === 'enemy' ? '#ff5040' : '#57d977';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawUnitSprite(ctx, unit, cx, cy + 1, 0.86);
    drawStatusPips(ctx, unit, cx, cy - 30);
    drawHpBar(ctx, unit, cx, cy + 15, 46);
  }

  // Keyboard / mouse cursor tile.
  if (ui.cursor && !state.over) {
    const px = boardX + ui.cursor.x * tileW, py = boardY + ui.cursor.y * tileH;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
  }

  // Projectiles in flight.
  for (const p of state.projectiles) {
    const a = tileCenter(p.x0, p.y0), b = tileCenter(p.x1, p.y1);
    const t = Math.min(1, p.t);
    const x = a.cx + (b.cx - a.cx) * t;
    const y = a.cy - 10 + (b.cy - a.cy) * t - Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - (b.cx - a.cx) * 0.05, y + 4); ctx.lineTo(x, y); ctx.stroke();
  }

  // Floating combat text.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const rise = (f.t / f.life) * 30;
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(10,16,20,0.9)';
    const label = f.text;
    ctx.strokeText(label, cx, cy - 34 - rise);
    ctx.fillStyle = f.color;
    ctx.fillText(label, cx, cy - 34 - rise);
    ctx.globalAlpha = 1;
  }
}
