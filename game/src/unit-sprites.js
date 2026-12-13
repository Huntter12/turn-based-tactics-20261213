// unit-sprites.js — chunky canvas silhouettes, one per class, readable at
// contact-sheet size: spear+shield, bow+lantern, staff+wave, tower shield,
// runner's scarf; ash-grey raiders with red eyes. HP bars carry numbers,
// status pips ride above the head.

import { CLASSES } from './unit-classes.js';

function shadow(ctx, cx, cy, w) {
  ctx.fillStyle = 'rgba(20,26,34,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.34, w * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
}

function body(ctx, cx, cy, s, color, dark, bulky = 1) {
  // Cloak / torso: a rounded trapezoid, wider for the Bulwark and Brute.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - 11 * s * bulky, cy + 14 * s);
  ctx.lineTo(cx - 8 * s * bulky, cy - 6 * s);
  ctx.quadraticCurveTo(cx, cy - 12 * s, cx + 8 * s * bulky, cy - 6 * s);
  ctx.lineTo(cx + 11 * s * bulky, cy + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(cx - 11 * s * bulky, cy + 10 * s, 22 * s * bulky, 4 * s);
}

function head(ctx, cx, cy, s, skin, hood) {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(cx, cy - 13 * s, 6.5 * s, 0, Math.PI * 2);
  ctx.fill();
  if (hood) {
    ctx.fillStyle = hood;
    ctx.beginPath();
    ctx.arc(cx, cy - 14 * s, 7.5 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(cx + 7 * s, cy - 8 * s);
    ctx.lineTo(cx - 7 * s, cy - 8 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function eyes(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(cx - 3.4 * s, cy - 14 * s, 2 * s, 2 * s);
  ctx.fillRect(cx + 1.6 * s, cy - 14 * s, 2 * s, 2 * s);
}

const PAINTERS = {
  warden(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark);
    head(ctx, cx, cy, s, '#e8b98a', '#8a5a17');
    // Spear held high, gold tip.
    ctx.strokeStyle = '#6e4a1f'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx + 13 * s, cy + 13 * s); ctx.lineTo(cx + 13 * s, cy - 24 * s); ctx.stroke();
    ctx.fillStyle = '#ffe28a';
    ctx.beginPath();
    ctx.moveTo(cx + 13 * s, cy - 31 * s); ctx.lineTo(cx + 9.5 * s, cy - 22 * s);
    ctx.lineTo(cx + 16.5 * s, cy - 22 * s); ctx.closePath(); ctx.fill();
    // Round shield with bell emblem.
    ctx.fillStyle = '#2e6f79';
    ctx.beginPath(); ctx.arc(cx - 12 * s, cy + 2 * s, 8.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd76b'; ctx.lineWidth = 1.8 * s; ctx.stroke();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath(); ctx.arc(cx - 12 * s, cy + 1 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  },
  archer(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.9);
    head(ctx, cx, cy, s, '#c98d5f', '#1d6b55');
    // Bow arc on the left, string taut.
    ctx.strokeStyle = '#5d3d17'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(cx - 8 * s, cy - 4 * s, 15 * s, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * s + 15 * s * Math.cos(-1.25), cy - 4 * s + 15 * s * Math.sin(-1.25));
    ctx.lineTo(cx - 8 * s + 15 * s * Math.cos(1.25), cy - 4 * s + 15 * s * Math.sin(1.25));
    ctx.stroke();
    // Glowing lantern in the right hand — the mark-maker.
    const glow = ctx.createRadialGradient(cx + 14 * s, cy + 2 * s, 1, cx + 14 * s, cy + 2 * s, 13 * s);
    glow.addColorStop(0, 'rgba(255,214,107,0.85)');
    glow.addColorStop(1, 'rgba(255,214,107,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx + 14 * s, cy + 2 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2c14';
    ctx.fillRect(cx + 10.5 * s, cy - 3 * s, 7 * s, 10 * s);
    ctx.fillStyle = '#ffd76b';
    ctx.fillRect(cx + 12 * s, cy - 1 * s, 4 * s, 6 * s);
  },
  tidecaller(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.95);
    head(ctx, cx, cy, s, '#8a5a3b', '#1c5d7d');
    // Staff with a curling wave crest.
    ctx.strokeStyle = '#274b5c'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx + 13 * s, cy + 14 * s); ctx.lineTo(cx + 13 * s, cy - 18 * s); ctx.stroke();
    ctx.strokeStyle = '#bdefff'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(cx + 10 * s, cy - 21 * s, 6 * s, Math.PI * 0.2, Math.PI * 1.7); ctx.stroke();
    ctx.fillStyle = '#5ec8e6';
    ctx.beginPath(); ctx.arc(cx + 16 * s, cy - 25 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    // Wave hem.
    ctx.strokeStyle = 'rgba(189,239,255,0.9)'; ctx.lineWidth = 2 * s;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = cx - 10 * s + i * 5 * s;
      const y = cy + 12 * s + (i % 2 ? -2.4 * s : 0);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  },
  bulwark(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, '#8d8574', c.dark, 1.15);
    head(ctx, cx, cy, s, '#e8b98a', '#55503f');
    // The tower shield IS the silhouette: a wall with a bell sigil.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(cx - 15 * s, cy - 14 * s);
    ctx.lineTo(cx + 15 * s, cy - 14 * s);
    ctx.lineTo(cx + 13 * s, cy + 15 * s);
    ctx.lineTo(cx, cy + 19 * s);
    ctx.lineTo(cx - 13 * s, cy + 15 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e675a'; ctx.lineWidth = 2.4 * s; ctx.stroke();
    ctx.fillStyle = '#2e6f79';
    ctx.fillRect(cx - 15 * s, cy - 14 * s, 30 * s, 6 * s);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4 * s); ctx.lineTo(cx + 6 * s, cy + 6 * s);
    ctx.lineTo(cx - 6 * s, cy + 6 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + 8.5 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
  },
  runner(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.85);
    head(ctx, cx, cy, s, '#e8b98a', null);
    // Streaming scarf + short blade, leaning into the run.
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, cy - 9 * s);
    ctx.quadraticCurveTo(cx - 20 * s, cy - 13 * s, cx - 24 * s, cy - 4 * s);
    ctx.quadraticCurveTo(cx - 15 * s, cy - 5 * s, cx - 5 * s, cy - 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 10 * s, cy + 4 * s); ctx.lineTo(cx + 19 * s, cy - 6 * s); ctx.stroke();
    ctx.strokeStyle = '#6e4a1f';
    ctx.beginPath(); ctx.moveTo(cx + 8 * s, cy + 6 * s); ctx.lineTo(cx + 11 * s, cy + 2 * s); ctx.stroke();
  },
  husk(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.95);
    head(ctx, cx, cy, s, '#6e675a', '#3d3831');
    eyes(ctx, cx, cy, s, '#ff5340');
    // Rusted cleaver.
    ctx.fillStyle = '#7d7466';
    ctx.beginPath();
    ctx.moveTo(cx + 11 * s, cy - 2 * s); ctx.lineTo(cx + 20 * s, cy - 12 * s);
    ctx.lineTo(cx + 21 * s, cy - 2 * s); ctx.lineTo(cx + 13 * s, cy + 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3d3831'; ctx.lineWidth = 2.2 * s;
    ctx.beginPath(); ctx.moveTo(cx + 10 * s, cy + 8 * s); ctx.lineTo(cx + 13 * s, cy + 2 * s); ctx.stroke();
    // Ash cracks.
    ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.moveTo(cx - 5 * s, cy - 2 * s); ctx.lineTo(cx - 1 * s, cy + 5 * s);
    ctx.lineTo(cx - 6 * s, cy + 10 * s); ctx.stroke();
  },
  spitter(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.9);
    head(ctx, cx, cy, s, '#7d8a4a', '#3f5220');
    eyes(ctx, cx, cy, s, '#e8ff7a');
    // Swollen poison sac + dripping maw.
    ctx.fillStyle = '#d7f07a';
    ctx.beginPath(); ctx.ellipse(cx + 11 * s, cy + 4 * s, 6 * s, 8 * s, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(183,217,92,0.9)';
    ctx.beginPath(); ctx.arc(cx + 3 * s, cy - 6 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5 * s, cy - 1 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
  },
  brute(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 1.45);
    head(ctx, cx, cy, s * 1.15, '#8a6a55', '#4c2a20');
    eyes(ctx, cx, cy, s * 1.15, '#ff5340');
    // Horned helm + tree-trunk club.
    ctx.strokeStyle = '#e8e3d5'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(cx - 9 * s, cy - 17 * s, 6 * s, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 9 * s, cy - 17 * s, 6 * s, Math.PI * 1.5, Math.PI * 0.4, true); ctx.stroke();
    ctx.fillStyle = '#5d3d17';
    ctx.beginPath();
    ctx.moveTo(cx + 15 * s, cy + 12 * s); ctx.lineTo(cx + 24 * s, cy - 16 * s);
    ctx.lineTo(cx + 30 * s, cy - 13 * s); ctx.lineTo(cx + 20 * s, cy + 13 * s);
    ctx.closePath(); ctx.fill();
  },
  cantor(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.9);
    head(ctx, cx, cy, s, '#c9a0b8', '#4a1d52');
    eyes(ctx, cx, cy, s, '#ff9df5');
    // Tall ash mitre + chime staff.
    ctx.fillStyle = '#4a1d52';
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, cy - 16 * s); ctx.lineTo(cx, cy - 34 * s);
    ctx.lineTo(cx + 7 * s, cy - 16 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath(); ctx.arc(cx, cy - 24 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d3831'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 14 * s, cy + 14 * s); ctx.lineTo(cx + 14 * s, cy - 20 * s); ctx.stroke();
    ctx.fillStyle = '#d98ae0';
    ctx.beginPath(); ctx.arc(cx + 14 * s, cy - 23 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  },
};

// Draw one unit centred at (cx, cy); `s` scales the ~34px-tall figure.
export function drawUnitSprite(ctx, unit, cx, cy, s = 1) {
  const c = CLASSES[unit.cls];
  shadow(ctx, cx, cy + 15 * s, 34 * s);
  PAINTERS[unit.cls](ctx, cx, cy, s, c);
}

// HP bar with the number inside — readable shrunk, no guessing.
export function drawHpBar(ctx, unit, cx, topY, w = 44) {
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(12,18,24,0.85)';
  ctx.fillRect(cx - w / 2 - 1, topY - 1, w + 2, 12);
  ctx.fillStyle = unit.side === 'player' ? '#57d977' : '#ff6b57';
  if (frac < 0.35) ctx.fillStyle = '#ffb84e';
  ctx.fillRect(cx - w / 2, topY, w * frac, 10);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, topY + 5.5);
}

// Status pips: marked target, poison droplet, chant chevron, brace/shield.
export function drawStatusPips(ctx, unit, cx, y) {
  const pips = [];
  if (unit.marked > 0) pips.push(['◎', '#7fe0c3']);
  if (unit.poisoned > 0) pips.push(['☠', '#b7d95c']);
  if (unit.buffed > 0) pips.push(['▲', '#d98ae0']);
  if (unit.braced) pips.push(['⛨', '#f2c14e']);
  if (unit.shielded) pips.push(['⬢', '#e8e3d5']);
  if (unit.slowed) pips.push(['≋', '#5ec8e6']);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  pips.forEach(([glyph, color], i) => {
    const x = cx + (i - (pips.length - 1) / 2) * 15;
    ctx.fillStyle = 'rgba(12,18,24,0.8)';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(glyph, x, y + 0.5);
  });
}
