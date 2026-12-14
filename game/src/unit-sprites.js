// unit-sprites.js — HERO-scale canvas characters at 1.4x tile size, one
// unmistakable silhouette per class overflowing its square: hooded faces
// with eyes and hair, layered cloaks with team trim and belts, oversized
// signature weapons (spear+bell shield, bow+glowing lantern, wave staff,
// tower shield, scarf+blade; horned brute, tall-mitred cantor, poison-sac
// spitter, ash-cracked husk). Heavy dark outlines + lantern rim-light
// separate every figure from the night-storm board. Big HP pills carry
// numbers; status pips ride above the head in dark medallions.

import { CLASSES } from './unit-classes.js';

const OUTLINE = 'rgba(6,10,22,0.96)';

function shadow(ctx, cx, cy, w) {
  ctx.fillStyle = 'rgba(4,8,18,0.58)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.40, w * 0.125, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.20)';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.10, cy - 1, w * 0.26, w * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Layered cloak: dark under-cloak flaring to the hem, lit torso panel,
// team-colour trim down the front, belt with a gold buckle, boots.
function body(ctx, cx, cy, s, color, dark, bulky = 1, trim = '#ffd76b') {
  const w = 13.5 * s * bulky;
  ctx.fillStyle = dark;
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.7 * s; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + 16 * s);
  ctx.quadraticCurveTo(cx - w * 0.92, cy - 2 * s, cx - w * 0.62, cy - 9 * s);
  ctx.quadraticCurveTo(cx, cy - 14 * s, cx + w * 0.62, cy - 9 * s);
  ctx.quadraticCurveTo(cx + w * 0.92, cy - 2 * s, cx + w, cy + 16 * s);
  ctx.quadraticCurveTo(cx + w * 0.5, cy + 12.5 * s, cx, cy + 16 * s);
  ctx.quadraticCurveTo(cx - w * 0.5, cy + 12.5 * s, cx - w, cy + 16 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.66, cy + 13 * s);
  ctx.lineTo(cx - w * 0.52, cy - 8 * s);
  ctx.quadraticCurveTo(cx, cy - 12.5 * s, cx + w * 0.52, cy - 8 * s);
  ctx.lineTo(cx + w * 0.66, cy + 13 * s);
  ctx.quadraticCurveTo(cx, cy + 10 * s, cx - w * 0.66, cy + 13 * s);
  ctx.closePath(); ctx.fill();
  // Dawn light catching the left shoulder.
  ctx.fillStyle = 'rgba(255,230,170,0.38)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.52, cy - 8 * s);
  ctx.quadraticCurveTo(cx - w * 0.1, cy - 12 * s, cx + w * 0.1, cy - 10 * s);
  ctx.lineTo(cx - w * 0.18, cy + 4 * s);
  ctx.lineTo(cx - w * 0.55, cy + 6 * s);
  ctx.closePath(); ctx.fill();
  // Team trim: two bright cords down the front + collar.
  ctx.strokeStyle = trim; ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 2.6 * s, cy - 9 * s); ctx.lineTo(cx - 3.4 * s, cy + 11 * s);
  ctx.moveTo(cx + 2.6 * s, cy - 9 * s); ctx.lineTo(cx + 3.4 * s, cy + 11 * s);
  ctx.stroke();
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(cx - 6 * s, cy - 10.5 * s); ctx.lineTo(cx + 6 * s, cy - 10.5 * s);
  ctx.lineTo(cx, cy - 5.5 * s); ctx.closePath(); ctx.fill();
  // Belt + buckle, boots under the hem.
  ctx.fillStyle = 'rgba(30,20,12,0.92)';
  ctx.fillRect(cx - w * 0.68, cy + 4.5 * s, w * 1.36, 3.6 * s);
  ctx.fillStyle = '#ffd76b';
  ctx.fillRect(cx - 2.2 * s, cy + 4.9 * s, 4.4 * s, 2.8 * s);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(cx - w * 0.55, cy + 14.5 * s, 5.5 * s, 3.4 * s);
  ctx.fillRect(cx + w * 0.55 - 5.5 * s, cy + 14.5 * s, 5.5 * s, 3.4 * s);
}

// Face: skin, hood mass behind, eyes, brows, cheek shade. Raiders get
// ash-grey skin and glowing eyes (drawn by their painters).
function head(ctx, cx, cy, s, skin, hood, hair = null) {
  const hy = cy - 15.5 * s;
  if (hood) {
    ctx.fillStyle = hood;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 9.5 * s, cy - 6 * s);
    ctx.quadraticCurveTo(cx - 10.5 * s, hy - 8 * s, cx, hy - 9.5 * s);
    ctx.quadraticCurveTo(cx + 10.5 * s, hy - 8 * s, cx + 9.5 * s, cy - 6 * s);
    ctx.quadraticCurveTo(cx + 5 * s, cy - 9 * s, cx, cy - 8 * s);
    ctx.quadraticCurveTo(cx - 5 * s, cy - 9 * s, cx - 9.5 * s, cy - 6 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, hy - 6 * s);
    ctx.quadraticCurveTo(cx, hy - 10 * s, cx + 3 * s, hy - 5 * s);
    ctx.quadraticCurveTo(cx - 2 * s, hy - 4 * s, cx - 6 * s, hy - 6 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = skin;
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.arc(cx, hy, 7.2 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (hair) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(cx, hy - 1.6 * s, 7.3 * s, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(cx + 3 * s, hy - 4.6 * s, cx, hy - 3.4 * s);
    ctx.quadraticCurveTo(cx - 3.4 * s, hy - 4.8 * s, cx - 7.2 * s, hy - 1.4 * s);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,60,30,0.20)';
  ctx.beginPath(); ctx.arc(cx + 3.6 * s, hy + 2.6 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.55)'; ctx.lineWidth = 1.1 * s;
  ctx.beginPath(); ctx.moveTo(cx, hy + 0.6 * s); ctx.lineTo(cx - 0.8 * s, hy + 2.8 * s); ctx.stroke();
}

function eyes(ctx, cx, cy, s, color, glow = false) {
  const hy = cy - 15.5 * s;
  if (glow) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(cx - 2.9 * s, hy - 0.4 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 2.9 * s, hy - 0.4 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx - 2.9 * s, hy - 0.4 * s, 1.45 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 2.9 * s, hy - 0.4 * s, 1.45 * s, 0, Math.PI * 2); ctx.fill();
  if (!glow) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - 3.4 * s, hy - 1 * s, 0.55 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 2.4 * s, hy - 1 * s, 0.55 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = glow ? color : 'rgba(50,32,20,0.85)';
  ctx.lineWidth = 1.3 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 4.8 * s, hy - 3.2 * s); ctx.lineTo(cx - 1.2 * s, hy - 2.4 * s);
  ctx.moveTo(cx + 4.8 * s, hy - 3.2 * s); ctx.lineTo(cx + 1.2 * s, hy - 2.4 * s);
  ctx.stroke();
}

function arm(ctx, x0, y0, x1, y1, s, color) {
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5.6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 3.9 * s;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

const PAINTERS = {
  warden(ctx, cx, cy, s, c) {
    // Gold sun-plume crest behind the helm.
    ctx.fillStyle = '#ff9d3c';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 3.4 * s, cy - 22 * s);
      ctx.lineTo(cx + i * 5.2 * s, cy - 33 * s - (2 - Math.abs(i)) * 2.4 * s);
      ctx.lineTo(cx + (i + 0.7) * 3.4 * s, cy - 21 * s);
      ctx.closePath(); ctx.fill();
    }
    body(ctx, cx, cy, s, c.color, c.dark, 1.02, '#fff3c4');
    head(ctx, cx, cy, s, '#eeb98c', null, '#5d3a1a');
    eyes(ctx, cx, cy, s, '#2c1c10');
    // Spear held high, long gold leaf blade + teal pennant.
    arm(ctx, cx + 8 * s, cy - 4 * s, cx + 15 * s, cy - 12 * s, s, c.dark);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 30 * s); ctx.stroke();
    ctx.strokeStyle = '#7a5224'; ctx.lineWidth = 2.7 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 30 * s); ctx.stroke();
    ctx.fillStyle = '#ffe28a'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 16 * s, cy - 42 * s);
    ctx.quadraticCurveTo(cx + 21.5 * s, cy - 34 * s, cx + 16 * s, cy - 27 * s);
    ctx.quadraticCurveTo(cx + 10.5 * s, cy - 34 * s, cx + 16 * s, cy - 42 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2e9db8';
    ctx.beginPath();
    ctx.moveTo(cx + 16 * s, cy - 27 * s); ctx.lineTo(cx + 27 * s, cy - 23.5 * s);
    ctx.lineTo(cx + 16 * s, cy - 20 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Round shield, teal with a gold bell emblem and rivets.
    const sx = cx - 14.5 * s, sy = cy + 3 * s;
    ctx.fillStyle = '#1f6f7d'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.arc(sx, sy, 11 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffd76b'; ctx.lineWidth = 2.2 * s;
    ctx.beginPath(); ctx.arc(sx, sy, 9.2 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 5.5 * s); ctx.lineTo(sx + 4.4 * s, sy + 3.4 * s);
    ctx.lineTo(sx - 4.4 * s, sy + 3.4 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy + 5.4 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 9.2 * s, sy + Math.sin(a) * 9.2 * s, 0.9 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  archer(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.92, '#eafff4');
    head(ctx, cx, cy, s, '#c98d5f', '#14532f');
    eyes(ctx, cx, cy, s, '#1c2c1c');
    // Big recurve bow, arrow nocked and aimed east.
    arm(ctx, cx - 7 * s, cy - 4 * s, cx - 15 * s, cy - 6 * s, s, c.dark);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.4 * s;
    ctx.beginPath(); ctx.arc(cx - 6 * s, cy - 6 * s, 19 * s, -1.28, 1.28); ctx.stroke();
    ctx.strokeStyle = '#8a5a24'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(cx - 6 * s, cy - 6 * s, 19 * s, -1.28, 1.28); ctx.stroke();
    const bx = cx - 6 * s + 19 * s * Math.cos(1.28), by = cy - 6 * s + 19 * s * Math.sin(1.28);
    const tx = cx - 6 * s + 19 * s * Math.cos(-1.28), ty = cy - 6 * s + 19 * s * Math.sin(-1.28);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(cx - 13 * s, cy - 6 * s); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(cx - 13 * s, cy - 6 * s); ctx.lineTo(cx + 9 * s, cy - 6 * s); ctx.stroke();
    ctx.fillStyle = '#ffe28a';
    ctx.beginPath();
    ctx.moveTo(cx + 14 * s, cy - 6 * s); ctx.lineTo(cx + 8 * s, cy - 9 * s);
    ctx.lineTo(cx + 8 * s, cy - 3 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a5c';
    ctx.beginPath();
    ctx.moveTo(cx - 13 * s, cy - 6 * s); ctx.lineTo(cx - 17 * s, cy - 10 * s);
    ctx.lineTo(cx - 15.5 * s, cy - 5 * s); ctx.lineTo(cx - 17 * s, cy - 1 * s);
    ctx.closePath(); ctx.fill();
    // Glowing lantern in the right hand — the mark-maker.
    arm(ctx, cx + 8 * s, cy - 3 * s, cx + 16 * s, cy + 1 * s, s, c.dark);
    const lx = cx + 18 * s, ly = cy + 5 * s;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 19 * s);
    glow.addColorStop(0, 'rgba(255,220,120,0.95)');
    glow.addColorStop(0.45, 'rgba(255,190,80,0.38)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 19 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33270f'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.roundRect(lx - 5 * s, ly - 7 * s, 10 * s, 14 * s, 2 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillRect(lx - 3.2 * s, ly - 4.6 * s, 6.4 * s, 9.2 * s);
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath(); ctx.arc(lx, ly, 2.4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#33270f'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.arc(lx, ly - 9.5 * s, 3.4 * s, Math.PI, 0); ctx.stroke();
  },
  tidecaller(ctx, cx, cy, s, c) {
    // Flowing sea-cloak behind, lighter than the robe.
    ctx.fillStyle = 'rgba(94,200,230,0.55)';
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, cy - 12 * s);
    ctx.quadraticCurveTo(cx - 22 * s, cy + 2 * s, cx - 17 * s, cy + 16 * s);
    ctx.quadraticCurveTo(cx - 10 * s, cy + 10 * s, cx - 8 * s, cy + 16 * s);
    ctx.lineTo(cx - 6 * s, cy - 2 * s);
    ctx.closePath(); ctx.fill();
    body(ctx, cx, cy, s, c.color, c.dark, 0.96, '#e6fbff');
    head(ctx, cx, cy, s, '#9a6a44', '#123f63');
    eyes(ctx, cx, cy, s, '#10222e');
    // Staff crowned by a curling wave + pearl.
    arm(ctx, cx + 8 * s, cy - 4 * s, cx + 15 * s, cy - 10 * s, s, c.dark);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 24 * s); ctx.stroke();
    ctx.strokeStyle = '#274b5c'; ctx.lineWidth = 2.7 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 24 * s); ctx.stroke();
    ctx.strokeStyle = '#bdefff'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx + 11.5 * s, cy - 29 * s, 7.5 * s, Math.PI * 0.1, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = '#5ec8e6'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(cx + 11.5 * s, cy - 29 * s, 7.5 * s, Math.PI * 0.1, Math.PI * 1.85); ctx.stroke();
    ctx.fillStyle = '#eaffff'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.arc(cx + 19 * s, cy - 35 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Wave hem + foam dots.
    ctx.strokeStyle = 'rgba(220,250,255,0.95)'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const x = cx - 11 * s + i * 4.4 * s;
      const y = cy + 12.5 * s + (i % 2 ? -3 * s : 0);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(220,250,255,0.9)';
    for (const [dx, dy] of [[-14, -2], [-17, 5], [13, 12]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
    }
  },
  bulwark(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, '#8d8574', c.dark, 1.18, '#ffd76b');
    head(ctx, cx, cy, s, '#eeb98c', null, '#3d3831');
    eyes(ctx, cx, cy, s, '#2c1c10');
    // The tower shield IS the silhouette: a wall with a bell sigil,
    // teal chief band, plank seams and a dawn-lit edge.
    ctx.fillStyle = c.color; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 18 * s, cy - 12 * s);
    ctx.lineTo(cx + 18 * s, cy - 12 * s);
    ctx.lineTo(cx + 15.5 * s, cy + 15 * s);
    ctx.lineTo(cx, cy + 20 * s);
    ctx.lineTo(cx - 15.5 * s, cy + 15 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,230,170,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 18 * s, cy - 12 * s); ctx.lineTo(cx - 6 * s, cy - 12 * s);
    ctx.lineTo(cx - 8 * s, cy + 17 * s); ctx.lineTo(cx - 15.5 * s, cy + 15 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,80,64,0.55)'; ctx.lineWidth = 1.4 * s;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * s, cy - 4 * s);
      ctx.lineTo(cx + dx * 0.85 * s, cy + 15 * s); ctx.stroke();
    }
    ctx.fillStyle = '#1f6f7d';
    ctx.fillRect(cx - 18 * s, cy - 12 * s, 36 * s, 7.5 * s);
    ctx.fillStyle = '#ffd76b';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 13 * s + i * 6.5 * s, cy - 8.2 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8a91c'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 2 * s); ctx.lineTo(cx + 7.5 * s, cy + 9 * s);
    ctx.lineTo(cx - 7.5 * s, cy + 9 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 11.6 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Mace peeking over the shield rim.
    ctx.strokeStyle = '#5d3d17'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 17 * s, cy - 8 * s); ctx.lineTo(cx + 23 * s, cy - 20 * s); ctx.stroke();
    ctx.fillStyle = '#9aa4ac'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3 * s;
    ctx.beginPath(); ctx.arc(cx + 24 * s, cy - 22 * s, 4.6 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  },
  runner(ctx, cx, cy, s, c) {
    // Streaming gold scarf, two tails.
    ctx.fillStyle = '#ffd76b'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * s, cy - 11 * s);
    ctx.quadraticCurveTo(cx - 24 * s, cy - 17 * s, cx - 29 * s, cy - 7 * s);
    ctx.quadraticCurveTo(cx - 19 * s, cy - 8 * s, cx - 6 * s, cy - 5 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2a93c';
    ctx.beginPath();
    ctx.moveTo(cx - 5 * s, cy - 6 * s);
    ctx.quadraticCurveTo(cx - 20 * s, cy - 6 * s, cx - 25 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx - 15 * s, cy + 1 * s, cx - 6 * s, cy - 1 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    body(ctx, cx, cy, s, c.color, c.dark, 0.88, '#fff3c4');
    head(ctx, cx, cy, s, '#eeb98c', null, '#2c1c10');
    eyes(ctx, cx, cy, s, '#2c1c10');
    ctx.fillStyle = '#2e9db8';
    ctx.fillRect(cx - 7.4 * s, cy - 20.5 * s, 14.8 * s, 3.4 * s);
    // Short bright blade lunging east.
    arm(ctx, cx + 7 * s, cy - 4 * s, cx + 14 * s, cy - 1 * s, s, c.dark);
    ctx.fillStyle = '#eef6fa'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 15 * s, cy + 1 * s); ctx.lineTo(cx + 27 * s, cy - 11 * s);
    ctx.lineTo(cx + 24 * s, cy - 1 * s); ctx.lineTo(cx + 17 * s, cy + 4 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.moveTo(cx + 19 * s, cy - 2 * s); ctx.lineTo(cx + 25 * s, cy - 9 * s); ctx.stroke();
  },
  husk(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.98, '#ff7a5c');
    head(ctx, cx, cy, s, '#7d7466', '#2e2a24');
    eyes(ctx, cx, cy, s, '#ff5340', true);
    // Rusted cleaver raised, chipped edge.
    arm(ctx, cx + 8 * s, cy - 4 * s, cx + 15 * s, cy - 10 * s, s, c.dark);
    ctx.fillStyle = '#9a9186'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 14 * s, cy - 9 * s); ctx.lineTo(cx + 26 * s, cy - 22 * s);
    ctx.lineTo(cx + 27 * s, cy - 8 * s); ctx.lineTo(cx + 19 * s, cy - 4 * s);
    ctx.lineTo(cx + 16 * s, cy - 7 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3d3831'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx + 12 * s, cy + 1 * s); ctx.lineTo(cx + 16 * s, cy - 8 * s); ctx.stroke();
    // Ember cracks glowing through the ash.
    ctx.strokeStyle = 'rgba(255,140,60,0.95)'; ctx.lineWidth = 1.9 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, cy - 4 * s); ctx.lineTo(cx - 1 * s, cy + 3 * s);
    ctx.lineTo(cx - 7 * s, cy + 10 * s);
    ctx.moveTo(cx - 1 * s, cy + 3 * s); ctx.lineTo(cx + 5 * s, cy + 7 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,170,80,0.9)';
    ctx.beginPath(); ctx.arc(cx - 1 * s, cy + 3 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
  },
  spitter(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.94, '#e8ff7a');
    head(ctx, cx, cy, s, '#8a9a52', '#33471c');
    eyes(ctx, cx, cy, s, '#e8ff7a', true);
    // Swollen poison sac pulsing at the shoulder + dripping maw.
    const gx = cx + 14 * s, gy = cy + 3 * s;
    const glow = ctx.createRadialGradient(gx, gy, 1, gx, gy, 15 * s);
    glow.addColorStop(0, 'rgba(215,240,122,0.55)');
    glow.addColorStop(1, 'rgba(215,240,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(gx, gy, 15 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7f07a'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.ellipse(gx, gy, 7.5 * s, 10 * s, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(gx - 2.4 * s, gy - 4 * s, 2.2 * s, 3.4 * s, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#55701c'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(gx - 6 * s, gy - 2 * s);
    ctx.quadraticCurveTo(gx, gy + 2 * s, gx + 6.5 * s, gy - 1 * s); ctx.stroke();
    ctx.fillStyle = '#2c3d12';
    ctx.beginPath(); ctx.ellipse(cx, cy - 9.5 * s, 3.4 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7f07a';
    for (const [dx, dy, r] of [[3.4, -6.4, 1.9], [5.4, -1.4, 1.5], [-3.8, -4.4, 1.3]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  },
  brute(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 1.5, '#ffb84e');
    head(ctx, cx, cy, s * 1.18, '#9a7460', null, '#2e1a12');
    eyes(ctx, cx, cy, s * 1.18, '#ff5340', true);
    // Horned helm: steel band + two great curved horns.
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - 10 * s, cy - 19 * s, 8 * s, Math.PI * 0.55, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 10 * s, cy - 19 * s, 8 * s, Math.PI * 1.45, Math.PI * 0.45, true); ctx.stroke();
    ctx.strokeStyle = '#efe6d2'; ctx.lineWidth = 4.4 * s;
    ctx.beginPath(); ctx.arc(cx - 10 * s, cy - 19 * s, 8 * s, Math.PI * 0.55, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 10 * s, cy - 19 * s, 8 * s, Math.PI * 1.45, Math.PI * 0.45, true); ctx.stroke();
    ctx.fillStyle = '#5d5648'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.roundRect(cx - 9 * s, cy - 24.5 * s, 18 * s, 5 * s, 2 * s); ctx.fill(); ctx.stroke();
    // Tusks.
    ctx.fillStyle = '#efe6d2';
    for (const dx of [-4.4, 4.4]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy - 8.6 * s);
      ctx.lineTo(cx + (dx + Math.sign(dx) * 1.2) * s, cy - 12.4 * s);
      ctx.lineTo(cx + (dx + Math.sign(dx) * 2.4) * s, cy - 8.4 * s);
      ctx.closePath(); ctx.fill();
    }
    // Tree-trunk club with iron bands, raised to smash.
    arm(ctx, cx + 13 * s, cy - 4 * s, cx + 20 * s, cy - 8 * s, s, c.dark);
    ctx.fillStyle = '#6e4a26'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.moveTo(cx + 18 * s, cy + 8 * s); ctx.lineTo(cx + 28 * s, cy - 24 * s);
    ctx.lineTo(cx + 36 * s, cy - 20 * s); ctx.lineTo(cx + 25 * s, cy + 10 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3d3831'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx + 25.5 * s, cy - 15 * s); ctx.lineTo(cx + 33 * s, cy - 12 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 21.5 * s, cy - 3 * s); ctx.lineTo(cx + 29 * s, cy); ctx.stroke();
    // Shoulder pauldron.
    ctx.fillStyle = '#7d7466'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.arc(cx - 15 * s, cy - 7 * s, 7.5 * s, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb84e';
    ctx.beginPath(); ctx.arc(cx - 15 * s, cy - 11 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
  },
  cantor(ctx, cx, cy, s, c) {
    body(ctx, cx, cy, s, c.color, c.dark, 0.94, '#ffd76b');
    head(ctx, cx, cy, s, '#d9b3c6', '#38143f');
    eyes(ctx, cx, cy, s, '#ff9df5', true);
    // Tall ash mitre with gold bell sigil + hanging veil strips.
    ctx.fillStyle = '#4a1d52'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 8.5 * s, cy - 19 * s);
    ctx.quadraticCurveTo(cx - 5 * s, cy - 38 * s, cx, cy - 44 * s);
    ctx.quadraticCurveTo(cx + 5 * s, cy - 38 * s, cx + 8.5 * s, cy - 19 * s);
    ctx.quadraticCurveTo(cx, cy - 16 * s, cx - 8.5 * s, cy - 19 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(217,138,224,0.5)';
    ctx.beginPath();
    ctx.moveTo(cx - 3 * s, cy - 40 * s); ctx.lineTo(cx + 1 * s, cy - 40 * s);
    ctx.lineTo(cx - 1 * s, cy - 20 * s); ctx.lineTo(cx - 5 * s, cy - 20 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 33 * s); ctx.lineTo(cx + 4 * s, cy - 25 * s);
    ctx.lineTo(cx - 4 * s, cy - 25 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 23.2 * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(74,29,82,0.85)';
    ctx.fillRect(cx - 10.5 * s, cy - 19 * s, 3.4 * s, 15 * s);
    ctx.fillRect(cx + 7.1 * s, cy - 19 * s, 3.4 * s, 15 * s);
    // Chime staff: glowing orb + three hanging bells that ring the chant.
    arm(ctx, cx + 8 * s, cy - 4 * s, cx + 15 * s, cy - 9 * s, s, c.dark);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 26 * s); ctx.stroke();
    ctx.strokeStyle = '#3d3831'; ctx.lineWidth = 2.7 * s;
    ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 16 * s); ctx.lineTo(cx + 16 * s, cy - 26 * s); ctx.stroke();
    const glow = ctx.createRadialGradient(cx + 16 * s, cy - 30 * s, 1, cx + 16 * s, cy - 30 * s, 16 * s);
    glow.addColorStop(0, 'rgba(255,157,245,0.75)');
    glow.addColorStop(1, 'rgba(255,157,245,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx + 16 * s, cy - 30 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a2f0'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.arc(cx + 16 * s, cy - 30 * s, 5.4 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd76b';
    for (const dx of [-6, 0, 6]) {
      ctx.strokeStyle = 'rgba(255,214,107,0.8)'; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy - 25 * s);
      ctx.lineTo(cx + (16 + dx) * s, cy - 18 * s); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + (16 + dx) * s, cy - 19 * s);
      ctx.lineTo(cx + (18.6 + dx) * s, cy - 13.5 * s);
      ctx.lineTo(cx + (13.4 + dx) * s, cy - 13.5 * s);
      ctx.closePath(); ctx.fill();
    }
  },
};

// Draw one unit centred at (cx, cy); `s` scales the ~60px-tall figure.
// Enraged brutes and chant-fed raiders wear a visible aura ring.
export function drawUnitSprite(ctx, unit, cx, cy, s = 1) {
  const c = CLASSES[unit.cls];
  shadow(ctx, cx, cy + 17 * s, 42 * s);
  if (unit.requiem) {
    ctx.strokeStyle = 'rgba(240,140,255,0.95)'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.ellipse(cx, cy + 15 * s, 25 * s, 9 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,170,250,0.95)';
    ctx.font = 'bold ' + Math.round(13 * s) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.6;
      ctx.fillText('♪', cx + Math.cos(a) * 23 * s, cy - 6 * s + Math.sin(a) * 13 * s);
    }
  } else if (unit.enraged) {
    ctx.strokeStyle = 'rgba(255,64,40,0.9)'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.ellipse(cx, cy + 15 * s, 24 * s, 8.5 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,60,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + 0.4;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 21 * s, cy + 6 * s + Math.sin(a) * 9 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (unit.buffed > 0) {
    ctx.strokeStyle = 'rgba(232,162,240,0.75)'; ctx.lineWidth = 2.4 * s;
    ctx.setLineDash([5 * s, 4 * s]);
    ctx.beginPath(); ctx.ellipse(cx, cy + 15 * s, 22 * s, 8 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  PAINTERS[unit.cls](ctx, cx, cy, s, c);
}

// HP bar with the number inside — readable shrunk, no guessing. Segmented
// into 5-HP ticks so damage reads at a glance.
export function drawHpBar(ctx, unit, cx, topY, w = 60) {
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(6,10,22,0.94)';
  ctx.beginPath(); ctx.roundRect(cx - w / 2 - 2, topY - 2, w + 4, 17, 4); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? 'rgba(110,255,160,0.9)' : 'rgba(255,120,100,0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(cx - w / 2, topY, w, 13);
  ctx.fillStyle = frac < 0.35 ? '#ffb84e' : unit.side === 'player' ? '#57d977' : '#ff6b57';
  ctx.fillRect(cx - w / 2, topY, w * frac, 13);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(cx - w / 2, topY, w * frac, 4.5);
  ctx.strokeStyle = 'rgba(10,16,22,0.55)'; ctx.lineWidth = 1;
  for (let hp = 5; hp < unit.maxHp; hp += 5) {
    const x = cx - w / 2 + w * hp / unit.maxHp;
    ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, topY + 13); ctx.stroke();
  }
  ctx.font = 'bold 11.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10,16,20,0.92)';
  ctx.strokeText(unit.hp + '/' + unit.maxHp, cx, topY + 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, topY + 7);
}

// Status pips: marked target, poison, chant, brace/shield, slowed,
// enrage flame — dark medallions above the head.
export function drawStatusPips(ctx, unit, cx, y) {
  const pips = [];
  if (unit.marked > 0) pips.push(['◎', '#7fe0c3']);
  if (unit.poisoned > 0) pips.push(['☠', '#b7d95c']);
  if (unit.buffed > 0) pips.push(['▲', '#e8a2f0']);
  if (unit.braced) pips.push(['⛨', '#f2c14e']);
  if (unit.shielded) pips.push(['⬢', '#e8e3d5']);
  if (unit.slowed) pips.push(['≋', '#5ec8e6']);
  if (unit.enraged) pips.push(['♨', '#ff7a5c']);
  if (unit.requiem) pips.push(['♪', '#f08cff']);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  pips.forEach(([glyph, color], i) => {
    const x = cx + (i - (pips.length - 1) / 2) * 20;
    ctx.fillStyle = 'rgba(10,16,22,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(glyph, x, y + 0.5);
  });
}
