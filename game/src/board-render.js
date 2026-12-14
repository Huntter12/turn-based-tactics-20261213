// board-render.js — the NIGHT-STORM shore at hero scale. Deep teal/indigo
// terrain under driving rain, warm lantern light pools around every warden
// and the bell, glowing floodwater as the tide rises, units drawn 1.4x
// tile size so they overflow their squares like tabletop heroes. Move/range
// overlays, fat intent arrows with damage pills, chevron paths, impact
// bursts and big HP pills draw the decision on the map itself.

import { COLS, ROWS, terrainAt, isFlooded, tileHash } from './terrain-and-map.js';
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

// [top, bottom] gradient stops per terrain, checkerboard pair.
const TILE_GRADIENTS = {
  sand: [['#3d4a7a', '#28335c'], ['#37436e', '#232c52']],
  tidepool: [['#2fd4e8', '#0f7ea8'], ['#27c2dc', '#0c6f96']],
  kelp: [['#1f6b4a', '#11402e'], ['#1b5f42', '#0e3829']],
  reef: [['#4a4a68', '#2c2c44'], ['#43435e', '#27273e']],
  steps: [['#8a7ab8', '#5d4f8f'], ['#7f6fae', '#554785']],
  wreck: [['#6b4a6e', '#452e4c'], ['#614363', '#3d2944']],
  bell: [['#8a7ab8', '#5d4f8f'], ['#7f6fae', '#554785']],
  flood: [['#2fd8f2', '#0e7eb8'], ['#27c8e8', '#0b6ea6']],
};

function drawTerrainTile(ctx, state, x, y, time) {
  const { boardX, boardY, tileW, tileH } = LAYOUT;
  const px = boardX + x * tileW, py = boardY + y * tileH;
  const flooded = isFlooded(state, x, y);
  const terrain = flooded ? 'flood' : terrainAt(x, y);
  const stops = TILE_GRADIENTS[terrain][(x + y) % 2];
  const grad = ctx.createLinearGradient(px, py, px + tileW * 0.35, py + tileH);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(1, stops[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, tileW, tileH);
  // Dawn sheen diagonal across every tile.
  ctx.fillStyle = 'rgba(190,205,255,0.08)';
  ctx.beginPath();
  ctx.moveTo(px, py); ctx.lineTo(px + tileW * 0.55, py);
  ctx.lineTo(px + tileW * 0.2, py + tileH); ctx.lineTo(px, py + tileH);
  ctx.closePath(); ctx.fill();

  if (terrain === 'flood') {
    // Storm floodwater: bright surging surface, foam caps, surge arrows.
    ctx.strokeStyle = 'rgba(235,253,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(px + 2.5, py + 2.5, tileW - 5, tileH - 5);
    for (let i = 0; i < 4; i++) {
      const ry = py + 8 + i * 10 + Math.sin(time * 2.6 + x * 1.7 + y + i * 1.9) * 2;
      ctx.strokeStyle = 'rgba(230,252,255,' + (0.9 - i * 0.14) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px + 5, ry);
      ctx.quadraticCurveTo(px + tileW * 0.35, ry - 5, px + tileW * 0.6, ry);
      ctx.quadraticCurveTo(px + tileW * 0.82, ry + 4, px + tileW - 5, ry - 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 5; i++) {
      const gx = px + 7 + tileHash(x, y, i + 51) * (tileW - 14);
      const gy = py + 6 + tileHash(x, y, i + 57) * (tileH - 12);
      ctx.beginPath(); ctx.arc(gx, gy, 1.9, 0, Math.PI * 2); ctx.fill();
    }
    badge(ctx, px + 3, py + 3, '🌊2', '#eafcff');
  } else if (terrain === 'sand') {
    // Dune arcs + speckles + a shell or two.
    ctx.strokeStyle = 'rgba(160,175,235,0.35)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 2; i++) {
      const dy = py + 12 + i * 18 + tileHash(x, y, i) * 6;
      ctx.beginPath();
      ctx.moveTo(px + 4, dy);
      ctx.quadraticCurveTo(px + tileW / 2, dy - 7, px + tileW - 4, dy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(190,200,245,0.4)';
    for (let i = 0; i < 7; i++) {
      const sx = px + 5 + tileHash(x, y, i) * (tileW - 10);
      const sy = py + 4 + tileHash(x, y, i + 9) * (tileH - 8);
      ctx.fillRect(sx, sy, 3, 2);
    }
    if (tileHash(x, y, 21) > 0.55) {
      const sx = px + 12 + tileHash(x, y, 22) * (tileW - 24);
      const sy = py + 10 + tileHash(x, y, 23) * (tileH - 20);
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath(); ctx.arc(sx, sy, 3.4, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(150,185,235,0.85)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 3.2); ctx.stroke();
    }
  } else if (terrain === 'tidepool') {
    // Glassy water: foam rim, drifting shimmer arcs, sun glints.
    ctx.strokeStyle = 'rgba(230,252,255,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2.5, py + 2.5, tileW - 5, tileH - 5);
    for (let i = 0; i < 3; i++) {
      const rx = px + 13 + tileHash(x, y, i + 3) * (tileW - 26);
      const ry = py + 10 + tileHash(x, y, i + 7) * (tileH - 20) +
        Math.sin(time * 1.6 + x * 1.3 + y + i * 2.1) * 1.6;
      ctx.strokeStyle = 'rgba(220,250,255,' + (0.75 - i * 0.16) + ')';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 8 + i * 4.5, 3 + i * 1.4, 0, Math.PI * 0.15, Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,190,0.85)';
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + tileHash(x, y, i + 31) * (tileW - 16);
      const gy = py + 7 + tileHash(x, y, i + 37) * (tileH - 14);
      ctx.fillRect(gx, gy, 4.5, 1.8);
    }
    badge(ctx, px + 3, py + 3, '~2', '#eafcff');
  } else if (terrain === 'kelp') {
    // Layered fronds in three greens with leaf blades and bubbles.
    for (let layer = 0; layer < 3; layer++) {
      ctx.strokeStyle = ['#0d3a26', '#1d7a4c', '#3ecf7e'][layer];
      ctx.lineWidth = 4.2 - layer * 0.9;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const fx = px + 9 + i * 15 + layer * 5 + tileHash(x, y, i + layer * 7) * 5;
        const sway = (tileHash(x, y, i + 5 + layer) - 0.5) * 10 +
          Math.sin(time * 1.2 + fx * 0.05) * 1.8;
        ctx.beginPath();
        ctx.moveTo(fx, py + tileH - 2);
        ctx.quadraticCurveTo(fx + sway, py + tileH / 2, fx + sway * 1.7, py + 5);
        ctx.stroke();
        if (layer === 2) {
          ctx.fillStyle = '#5ce89a';
          ctx.beginPath();
          ctx.ellipse(fx + sway * 1.2, py + 13, 3.2, 6, sway * 0.06, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.fillStyle = 'rgba(220,255,230,0.75)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px + 10 + tileHash(x, y, i + 41) * (tileW - 20),
        py + 8 + tileHash(x, y, i + 43) * (tileH - 16), 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    badge(ctx, px + 3, py + 3, '♣2', '#eaffea');
  } else if (terrain === 'reef') {
    // Faceted rock spires with lit faces and moss caps.
    for (let i = 0; i < 3; i++) {
      const rx = px + 5 + i * 19, ry = py + tileH - 3;
      const h = 24 + tileHash(x, y, i) * 17;
      ctx.fillStyle = '#3d3554';
      ctx.beginPath();
      ctx.moveTo(rx, ry); ctx.lineTo(rx + 9, ry - h); ctx.lineTo(rx + 19, ry);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7d6fa8';
      ctx.beginPath();
      ctx.moveTo(rx + 9, ry - h); ctx.lineTo(rx + 19, ry); ctx.lineTo(rx + 9, ry);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(190,220,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(rx + 9, ry - h); ctx.lineTo(rx + 13, ry - h * 0.45); ctx.lineTo(rx + 9, ry - h * 0.4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2ea86e';
      ctx.beginPath(); ctx.ellipse(rx + 9, ry - h + 2.5, 4.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(230,252,255,0.55)';
    ctx.fillRect(px + 3, py + tileH - 5, tileW - 6, 2.4);
  } else if (terrain === 'steps' || terrain === 'bell') {
    // Stone slabs with bevelled edges, seams and a gold chevron.
    ctx.strokeStyle = 'rgba(30,24,64,0.7)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(px + 2, py + (tileH / 3) * i);
      ctx.lineTo(px + tileW - 2, py + (tileH / 3) * i);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,210,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(px + 2, py + (tileH / 3) * i + 2.2);
      ctx.lineTo(px + tileW - 2, py + (tileH / 3) * i + 2.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30,24,64,0.7)';
    }
    ctx.strokeStyle = 'rgba(30,24,64,0.45)';
    ctx.beginPath();
    ctx.moveTo(px + tileW * (0.35 + tileHash(x, y, 3) * 0.3), py + 2);
    ctx.lineTo(px + tileW * (0.35 + tileHash(x, y, 3) * 0.3), py + tileH - 2);
    ctx.stroke();
    if (terrain === 'steps') badge(ctx, px + 3, py + 3, '▲', '#fff3c4');
  } else if (terrain === 'wreck') {
    // Planked hull wall: boards, nails, a snapped mast and rope.
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(px + tileW / 2, py + 9 + i * 14);
      ctx.rotate((tileHash(x, y, i) - 0.5) * 0.13);
      const pg = ctx.createLinearGradient(0, -6, 0, 6);
      pg.addColorStop(0, '#8a5a6e');
      pg.addColorStop(1, '#4a2e40');
      ctx.fillStyle = pg;
      ctx.fillRect(-tileW / 2 + 2, -6, tileW - 4, 12);
      ctx.strokeStyle = 'rgba(40,24,10,0.75)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(-tileW / 2 + 2, -6, tileW - 4, 12);
      ctx.fillStyle = '#3d2c18';
      for (const nx of [-tileW / 2 + 8, tileW / 2 - 8]) {
        ctx.beginPath(); ctx.arc(nx, 0, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.strokeStyle = '#2e1c28'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px + 12, py + tileH - 3); ctx.lineTo(px + 30, py + 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,220,192,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + 30, py + 6);
    ctx.quadraticCurveTo(px + 44, py + 18, px + tileW - 6, py + 12);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,190,240,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tileW - 1, tileH - 1);
}

// Small dark cost/terrain badge in a tile corner.
function badge(ctx, x, y, text, color) {
  ctx.font = 'bold 12px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 11;
  ctx.fillStyle = 'rgba(8,14,30,0.85)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 18, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(170,210,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 9.5);
}

// The Ninth Bell as a HERO structure: stone tower legs, tiled roof,
// a great gold bell spilling light rays, pennant flags, HP bar.
function drawBell(ctx, state, time) {
  const { cx, cy } = tileCenter(state.bell.x, state.bell.y);
  const top = cy - 46;
  // Light rays fanning from the bell mouth.
  ctx.save();
  ctx.translate(cx, cy - 8);
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.3 + Math.sin(time * 0.7) * 0.03;
    ctx.fillStyle = 'rgba(255,214,107,' + (0.10 + 0.05 * Math.sin(time * 2 + i)) + ')';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 86, Math.sin(a) * 86 - 12);
    ctx.lineTo(Math.cos(a + 0.13) * 86, Math.sin(a + 0.13) * 86 - 12);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const glow = ctx.createRadialGradient(cx, cy - 10, 2, cx, cy - 10, 84);
  glow.addColorStop(0, 'rgba(255,220,130,0.85)');
  glow.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy - 10, 84, 0, Math.PI * 2); ctx.fill();
  // Stone legs with block seams.
  for (const dx of [-26, 15]) {
    const lg = ctx.createLinearGradient(cx + dx, top, cx + dx + 11, top);
    lg.addColorStop(0, '#8a7ab8');
    lg.addColorStop(1, '#453a66');
    ctx.fillStyle = lg;
    ctx.strokeStyle = 'rgba(24,30,36,0.9)'; ctx.lineWidth = 1.6;
    ctx.fillRect(cx + dx, top + 14, 11, 52);
    ctx.strokeRect(cx + dx, top + 14, 11, 52);
    ctx.strokeStyle = 'rgba(40,36,30,0.55)'; ctx.lineWidth = 1.2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + dx + 1, top + 14 + i * 13);
      ctx.lineTo(cx + dx + 10, top + 14 + i * 13);
      ctx.stroke();
    }
  }
  // Roof: teal tiles, gold ridge, pennants.
  ctx.fillStyle = '#1f6f7d';
  ctx.strokeStyle = 'rgba(24,30,36,0.9)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 34, top + 16); ctx.lineTo(cx, top - 6); ctx.lineTo(cx + 34, top + 16);
  ctx.lineTo(cx + 27, top + 16); ctx.lineTo(cx, top + 1); ctx.lineTo(cx - 27, top + 16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 11, top + 13 - Math.abs(i) * -2.5);
    ctx.lineTo(cx + i * 4.5, top + 1);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd76b';
  ctx.beginPath(); ctx.arc(cx, top - 8, 3.6, 0, Math.PI * 2); ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dir < 0 ? '#ff7a5c' : '#2e9db8';
    ctx.beginPath();
    ctx.moveTo(cx + dir * 30, top + 12);
    ctx.lineTo(cx + dir * 44, top + 16 + Math.sin(time * 3 + dir) * 2);
    ctx.lineTo(cx + dir * 30, top + 21);
    ctx.closePath(); ctx.fill();
  }
  // The great bell: gold gradient, rim, clapper, swing.
  const swing = Math.sin(time * 1.8) * 0.05;
  ctx.save();
  ctx.translate(cx, top + 13);
  ctx.rotate(swing);
  ctx.scale(1.28, 1.28);
  const bg = ctx.createLinearGradient(-16, 0, 16, 0);
  bg.addColorStop(0, '#b97e1e');
  bg.addColorStop(0.42, '#ffe28a');
  bg.addColorStop(0.62, '#f2c14e');
  bg.addColorStop(1, '#9a6514');
  ctx.fillStyle = bg;
  ctx.strokeStyle = 'rgba(60,40,8,0.95)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.quadraticCurveTo(-7, 14, -17, 26);
  ctx.lineTo(17, 26);
  ctx.quadraticCurveTo(7, 14, 5, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5a17';
  ctx.fillRect(-18.5, 25, 37, 5.5);
  ctx.strokeRect(-18.5, 25, 37, 5.5);
  ctx.fillStyle = '#5d3d0c';
  ctx.beginPath(); ctx.arc(0, 34, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, 13, 2.6, 8, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Bell HP bar + number, same language as unit HP.
  const w = 56, frac = Math.max(0, state.bell.hp / state.bell.maxHp);
  ctx.fillStyle = 'rgba(10,16,22,0.92)';
  ctx.beginPath(); ctx.roundRect(cx - w / 2 - 1.5, cy + 15, w + 3, 14, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,107,0.85)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = frac < 0.35 ? '#ff6b57' : '#ffd76b';
  ctx.fillRect(cx - w / 2, cy + 16.5, w * frac, 11);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10,16,20,0.92)';
  ctx.strokeText('BELL ' + state.bell.hp + '/' + state.bell.maxHp, cx, cy + 22.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('BELL ' + state.bell.hp + '/' + state.bell.maxHp, cx, cy + 22.5);
}

// Fat readable arrow with an optional damage pill at its midpoint.
function drawArrow(ctx, x0, y0, x1, y1, color, dashed, label, width = 3.4) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const sx = x0 + ux * 22, sy = y0 + uy * 17;
  const ex = x1 - ux * 26, ey = y1 - uy * 19;
  if (len < 44) return;
  ctx.strokeStyle = 'rgba(10,16,22,0.55)';
  ctx.lineWidth = width + 2.2;
  ctx.setLineDash(dashed ? [8, 6] : []);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy + 1.5); ctx.lineTo(ex, ey + 1.5); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(10,16,22,0.7)'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(ex + ux * 13, ey + uy * 13);
  ctx.lineTo(ex - uy * 7.5, ey + ux * 7.5);
  ctx.lineTo(ex + uy * 7.5, ey - ux * 7.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (label) {
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 15;
    ctx.fillStyle = 'rgba(10,14,30,0.94)';
    ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 11.5, w, 23, 7); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, my + 0.5);
  }
}

// Impact burst: expanding ring + star spikes + sparks.
function drawBurst(ctx, burst) {
  const { cx, cy } = tileCenter(burst.x, burst.y);
  const t = Math.max(0, Math.min(1, burst.t / burst.life));
  const alpha = 1 - t;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = burst.color;
  ctx.lineWidth = 3.4 * (1 - t) + 0.8;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 6, 10 + t * 30, 7 + t * 20, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = burst.color;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.35;
    const r0 = 8 + t * 16, r1 = 20 + t * 26;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy - 8 + Math.sin(a) * r0 * 0.78);
    ctx.lineTo(cx + Math.cos(a + 0.16) * r0, cy - 8 + Math.sin(a + 0.16) * r0 * 0.78);
    ctx.lineTo(cx + Math.cos(a + 0.08) * r1, cy - 8 + Math.sin(a + 0.08) * r1 * 0.78);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy - 8, 6 * (1 - t) + 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBoard(ctx, state, ui) {
  const { boardX, boardY, tileW, tileH, boardW, boardH } = LAYOUT;
  const time = ui.time || 0;
  // Dawn backdrop: deep sea-teal rising to a warm horizon glow.
  const bg = ctx.createLinearGradient(0, 0, 0, LAYOUT.H);
  bg.addColorStop(0, '#141033');
  bg.addColorStop(0.35, '#101c3e');
  bg.addColorStop(1, '#0a1428');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  const dawn = ctx.createRadialGradient(830, 40, 10, 830, 40, 520);
  dawn.addColorStop(0, 'rgba(255,214,107,0.30)');
  dawn.addColorStop(0.5, 'rgba(150,140,255,0.12)');
  dawn.addColorStop(1, 'rgba(150,140,255,0)');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  // The great moon over the raider shore + a starfield.
  const moonGlow = ctx.createRadialGradient(806, 30, 4, 806, 30, 90);
  moonGlow.addColorStop(0, 'rgba(240,244,255,0.85)');
  moonGlow.addColorStop(0.35, 'rgba(200,212,255,0.28)');
  moonGlow.addColorStop(1, 'rgba(200,212,255,0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath(); ctx.arc(806, 30, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f6ff';
  ctx.beginPath(); ctx.arc(806, 30, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,200,235,0.55)';
  for (const [mx, my, mr] of [[798, 24, 4.5], [813, 36, 3.4], [803, 40, 2.6]]) {
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 70; i++) {
    const sx = tileHash(i, 31, 7) * LAYOUT.W;
    const sy = tileHash(i, 47, 3) * 150;
    ctx.fillStyle = 'rgba(235,240,255,' + (0.35 + 0.55 * tileHash(i, 53, 9)) + ')';
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
  }

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    drawTerrainTile(ctx, state, x, y, time);
  }

  const cur = currentUnit(state);
  const playerTurn = cur && cur.side === 'player' && !state.over;

  // Move tiles: teal wash + bright rim + cost pill, board readable below.
  if (playerTurn && ui.reachable && !cur.actionUsed) {
    for (const node of ui.reachable.values()) {
      if (node.cost === 0) continue;
      const px = boardX + node.x * tileW, py = boardY + node.y * tileH;
      ctx.fillStyle = 'rgba(32,220,200,0.20)';
      ctx.fillRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
      ctx.strokeStyle = 'rgba(120,255,235,0.55)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 2.5, py + 2.5, tileW - 5, tileH - 5);
      badge(ctx, px + tileW - 21, py + tileH - 18, String(node.cost), '#c8fff4');
    }
  }
  // Range tiles: red corner brackets + faint wash, terrain stays visible.
  if (playerTurn && ui.rangeTiles) {
    for (const t of ui.rangeTiles) {
      const px = boardX + t.x * tileW, py = boardY + t.y * tileH;
      ctx.fillStyle = 'rgba(255,70,50,0.06)';
      ctx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);
      ctx.strokeStyle = 'rgba(255,90,70,0.72)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      const L = 13, x0 = px + 3.5, y0 = py + 3.5, x1 = px + tileW - 3.5, y1 = py + tileH - 3.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
      ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
      ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
      ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
      ctx.stroke();
    }
  }
  // Path preview: fat chevron road to the cursor tile + destination ring.
  if (playerTurn && ui.path && ui.path.length > 1) {
    const pts = ui.path.map((step) => tileCenter(step.x, step.y));
    ctx.strokeStyle = 'rgba(8,60,58,0.85)';
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.cx, p.cy + 13) : ctx.lineTo(p.cx, p.cy + 13));
    ctx.stroke();
    ctx.strokeStyle = '#eafffa';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.cx, p.cy + 13) : ctx.lineTo(p.cx, p.cy + 13));
    ctx.stroke();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const ang = Math.atan2(b.cy - a.cy, b.cx - a.cx);
      ctx.fillStyle = '#0b8a7d';
      ctx.save();
      ctx.translate((a.cx + b.cx) / 2, (a.cy + b.cy) / 2 + 13);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const dest = pts[pts.length - 1];
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(dest.cx, dest.cy + 13, 17, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }

  drawBell(ctx, state, time);

  // Telegraphed raider intents: fat dashed arrows with damage pills.
  if (!state.over) {
    for (const enemy of livingUnits(state, 'enemy')) {
      const intent = enemy.intent;
      if (!intent || enemy.acted) continue;
      const from = tileCenter(enemy.x, enemy.y);
      const to = tileCenter(intent.x, intent.y);
      if (intent.kind === 'attack') {
        drawArrow(ctx, from.cx, from.cy - 10, to.cx, to.cy - 10,
          'rgba(255,107,87,0.95)', true, intent.label);
      } else if (intent.kind === 'bell') {
        drawArrow(ctx, from.cx, from.cy - 10, to.cx, to.cy - 10,
          'rgba(255,60,40,0.98)', true, 'BELL ' + intent.label, 4);
      } else if (intent.kind === 'chant') {
        // Chant aura: pulsing violet rings + label over the cantor.
        const pulse = 26 + Math.sin(time * 4) * 4;
        ctx.strokeStyle = 'rgba(232,162,240,0.85)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(from.cx, from.cy + 12, pulse, pulse * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(232,162,240,0.4)';
        ctx.beginPath(); ctx.ellipse(from.cx, from.cy + 12, pulse + 12, (pulse + 12) * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        badge(ctx, from.cx - 42, from.cy - 66, '♪ ' + intent.label, '#ffd7fb');
      } else if (intent.destX !== enemy.x || intent.destY !== enemy.y) {
        const dest = tileCenter(intent.destX, intent.destY);
        drawArrow(ctx, from.cx, from.cy, dest.cx, dest.cy,
          'rgba(255,180,120,0.72)', true, null, 3);
      }
    }
  }

  // Push preview arrow (Tidecaller / Bulwark) with the landing ring.
  if (ui.pushPreview && cur) {
    const from = tileCenter(ui.pushPreview.target.x, ui.pushPreview.target.y);
    const to = tileCenter(ui.pushPreview.pushTo.x, ui.pushPreview.pushTo.y);
    drawArrow(ctx, from.cx, from.cy - 6, to.cx, to.cy - 6, '#5ec8e6', false, 'PUSH', 4);
    ctx.strokeStyle = '#bdefff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(to.cx, to.cy + 13, 20, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Units at hero scale, back row first so fronts overlap correctly.
  const sorted = state.units.slice().sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    const { cx, cy } = tileCenter(unit.x, unit.y);
    if (unit.dead) {
      if (unit.deathT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, unit.deathT) * 0.6;
        ctx.translate(cx, cy + 10);
        ctx.rotate(unit.side === 'player' ? -1.25 : 1.25);
        drawUnitSprite(ctx, unit, 0, 0, 1.15);
        ctx.restore();
      }
      continue;
    }
    // Lantern-light pool under wardens, ember pool under the enraged.
    if (unit.side === 'player' || unit.enraged || unit.requiem) {
      const pool = ctx.createRadialGradient(cx, cy + 8, 2, cx, cy + 8, 52);
      pool.addColorStop(0, unit.requiem ? 'rgba(240,140,255,0.45)'
        : unit.enraged ? 'rgba(255,90,50,0.42)' : 'rgba(255,205,110,0.36)');
      pool.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(cx, cy + 10, 52, 27, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Team ground ring + current-unit gold ring and bouncing marker.
    ctx.fillStyle = unit.side === 'player' ? 'rgba(87,217,119,0.26)' : 'rgba(255,107,87,0.26)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 19, 31, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = unit.side === 'player' ? 'rgba(110,255,160,0.98)' : 'rgba(255,120,100,0.98)';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 19, 31, 10, 0, 0, Math.PI * 2); ctx.stroke();
    if (cur && unit.id === cur.id) {
      const pulse = 3.4 + Math.sin(time * 5) * 1.1;
      ctx.strokeStyle = '#ffd76b';
      ctx.lineWidth = pulse;
      ctx.beginPath(); ctx.ellipse(cx, cy + 19, 37, 12, 0, 0, Math.PI * 2); ctx.stroke();
      const bob = Math.sin(time * 5) * 3;
      ctx.fillStyle = '#ffd76b';
      ctx.strokeStyle = 'rgba(60,40,8,0.9)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 58 + bob);
      ctx.lineTo(cx - 10, cy - 72 + bob);
      ctx.lineTo(cx + 10, cy - 72 + bob);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (ui.previewTargetId === unit.id) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 19, 35, 11.5, 0, 0, Math.PI * 2); ctx.stroke();
      // Crosshair ticks on the priced target.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (const [dx, dy] of [[0, -46], [0, 30], [-38, -6], [38, -6]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * 0.82, cy + dy * 0.82 - 2);
        ctx.lineTo(cx + dx, cy + dy - 2);
        ctx.stroke();
      }
    }
    if (ui.targetIds && ui.targetIds.has(unit.id)) {
      ctx.strokeStyle = unit.side === 'enemy' ? '#ff5040' : '#57d977';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(cx, cy - 8, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    const scale = unit.cls === 'brute' ? 1.58 : unit.cls === 'bulwark' ? 1.48
      : unit.cls === 'cantor' ? 1.42 : 1.4;
    drawUnitSprite(ctx, unit, cx, cy + 2, scale);
    drawStatusPips(ctx, unit, cx, cy - 54);
    drawHpBar(ctx, unit, cx, cy + 17, 60);
  }

  // Impact bursts over the units they hit.
  for (const burst of state.bursts || []) drawBurst(ctx, burst);

  // Keyboard / mouse cursor tile.
  if (ui.cursor && !state.over) {
    const px = boardX + ui.cursor.x * tileW, py = boardY + ui.cursor.y * tileH;
    ctx.strokeStyle = 'rgba(10,16,22,0.7)';
    ctx.lineWidth = 4.4;
    ctx.strokeRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
  }

  // Projectiles: glowing shot with a comet trail.
  for (const p of state.projectiles) {
    const a = tileCenter(p.x0, p.y0), b = tileCenter(p.x1, p.y1);
    const t = Math.min(1, p.t);
    const x = a.cx + (b.cx - a.cx) * t;
    const y = a.cy - 12 + (b.cy - a.cy) * t - Math.sin(t * Math.PI) * 30;
    const tx = a.cx + (b.cx - a.cx) * Math.max(0, t - 0.16);
    const ty = a.cy - 12 + (b.cy - a.cy) * Math.max(0, t - 0.16) -
      Math.sin(Math.max(0, t - 0.16) * Math.PI) * 30;
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(x, y, 0.5, x, y, 11);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, p.color);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  }

  // Floating combat text: big, pill-backed, impossible to miss.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of state.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const rise = (f.t / f.life) * 34;
    const alpha = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = alpha;
    const fsize = f.big ? 30 : 19;
    ctx.font = 'bold ' + fsize + 'px system-ui, sans-serif';
    const w = ctx.measureText(f.text).width + 20;
    const fh = f.big ? 40 : 27;
    const fy = Math.max(boardY + 4, cy - 52 - rise - (f.big ? 12 : 0));
    ctx.fillStyle = 'rgba(10,16,22,0.88)';
    ctx.beginPath(); ctx.roundRect(cx - w / 2, fy, w, fh, 8); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = f.big ? 2.6 : 1.6; ctx.stroke();
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, fy + fh / 2 + 1);
    ctx.globalAlpha = 1;
  }

  // Driving storm rain: slanted streaks + sea-spray sparks over the board.
  ctx.save();
  ctx.beginPath(); ctx.rect(boardX, boardY, boardW, boardH); ctx.clip();
  ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const seedX = tileHash(i, 7, 3), seedY = tileHash(i, 13, 5);
    const speed = 0.55 + seedY * 0.5;
    const ry = boardY + ((seedY + time * speed) % 1) * (boardH + 30) - 15;
    const rx = boardX + ((seedX + time * speed * 0.16) % 1) * boardW;
    ctx.strokeStyle = 'rgba(185,220,255,' + (0.13 + seedX * 0.2) + ')';
    ctx.lineWidth = i % 5 === 0 ? 1.9 : 1.2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 15 + seedY * 9);
    ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const seedX = tileHash(i, 21, 8), seedY = tileHash(i, 29, 4);
    const ex = boardX + ((seedX + time * 0.012 * (0.5 + seedY)) % 1) * boardW;
    const ey = boardY + seedY * boardH + Math.sin(time * 1.8 + i * 1.7) * 5;
    ctx.fillStyle = i % 3 === 0
      ? 'rgba(140,240,230,' + (0.4 + 0.3 * Math.sin(time * 2.4 + i)) + ')'
      : 'rgba(255,205,120,' + (0.45 + 0.32 * Math.sin(time * 2.1 + i * 2.3)) + ')';
    ctx.beginPath(); ctx.arc(ex, ey, i % 4 === 0 ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Board frame + vignette.
  ctx.strokeStyle = 'rgba(255,214,107,0.65)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(boardX - 1.5, boardY - 1.5, boardW + 3, boardH + 3);
  ctx.strokeStyle = 'rgba(10,20,26,0.8)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(boardX - 4, boardY - 4, boardW + 8, boardH + 8);
  const vig = ctx.createRadialGradient(
    boardX + boardW / 2, boardY + boardH / 2, boardH * 0.55,
    boardX + boardW / 2, boardY + boardH / 2, boardW * 0.62);
  vig.addColorStop(0, 'rgba(8,14,20,0)');
  vig.addColorStop(1, 'rgba(4,8,20,0.46)');
  ctx.fillStyle = vig;
  ctx.fillRect(boardX, boardY, boardW, boardH);
}
