// movement-pathfinding.js — Dijkstra over terrain costs. Tidepools and
// kelp cost 2, reef-rock, wreck walls, the bell and other units block.
// The same search paints the teal move tiles, draws the path preview,
// and lets the raider AI price every tile it could stand on.

import { COLS, ROWS, inBounds, terrainAt, terrainAtState, TERRAIN, tileKey } from './terrain-and-map.js';
import { unitAt } from './battle-state-and-initiative.js';

export function tileBlockedFor(state, mover, x, y) {
  if (!inBounds(x, y)) return true;
  if (!TERRAIN[terrainAtState(state, x, y)].passable) return true;
  const occ = unitAt(state, x, y);
  return !!occ && occ.id !== mover.id;
}

// All tiles `unit` can reach with `points` movement, with the cheapest
// cost and the parent tile for path reconstruction.
export function reachableTiles(state, unit, points = unit.moveLeft) {
  const best = new Map();
  const start = tileKey(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, parent: null });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curBest = best.get(tileKey(cur.x, cur.y));
    if (!curBest || cur.cost > curBest.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (tileBlockedFor(state, unit, nx, ny)) continue;
      const step = TERRAIN[terrainAtState(state, nx, ny)].cost;
      const cost = cur.cost + step;
      if (cost > points) continue;
      const k = tileKey(nx, ny);
      const prev = best.get(k);
      if (!prev || cost < prev.cost) {
        best.set(k, { x: nx, y: ny, cost, parent: tileKey(cur.x, cur.y) });
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return best;
}

export function pathTo(reachable, x, y) {
  const path = [];
  let node = reachable.get(tileKey(x, y));
  if (!node) return path;
  while (node) {
    path.unshift({ x: node.x, y: node.y, cost: node.cost });
    node = node.parent ? reachable.get(node.parent) : null;
  }
  return path;
}

// Move a unit along the cheapest path; returns the cost paid (or -1).
export function moveUnitTo(state, unit, x, y) {
  const reach = reachableTiles(state, unit);
  const node = reach.get(tileKey(x, y));
  if (!node || node.cost === 0) return -1;
  const path = pathTo(reach, x, y);
  unit.tilesMoved += path.length - 1;
  unit.moveLeft -= node.cost;
  unit.x = x;
  unit.y = y;
  return node.cost;
}

// Cheapest cost to get within `range` of a target tile, ignoring the
// movement budget — the AI uses it to judge who is closest to the bell.
export function distanceField(state, unit, tx, ty) {
  const best = new Map();
  const start = tileKey(unit.x, unit.y);
  best.set(start, 0);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > (best.get(tileKey(cur.x, cur.y)) ?? Infinity)) continue;
    if (cur.x === tx && cur.y === ty) return cur.cost;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const isTarget = nx === tx && ny === ty;
      if (!isTarget && tileBlockedFor(state, unit, nx, ny)) continue;
      const cost = cur.cost + (isTarget ? 1 : TERRAIN[terrainAtState(state, nx, ny)].cost);
      const k = tileKey(nx, ny);
      if (cost < (best.get(k) ?? Infinity)) {
        best.set(k, cost);
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  return Infinity;
}

export function neighbours(x, y) {
  return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
    .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS);
}
