// unit-classes.js — five wardens with distinct silhouettes and jobs, four
// ash-raider kinds with telegraphed habits. Abilities combine: Mark feeds
// the archer, pushes drown raiders in tidepools, the Bulwark aura shelters
// a braced Warden, and high ground stretches every bow on the island.

export const CLASSES = {
  // ---- the wardens (player) ----
  warden: {
    side: 'player', title: 'Warden', glyph: 'Wd', hp: 30, move: 4, speed: 9,
    rangeMin: 1, rangeMax: 2, dmg: [7, 10], color: '#f2c14e', dark: '#8a5a17',
    blurb: 'Spear of the first bell. Counters hard when Braced.',
  },
  archer: {
    side: 'player', title: 'Lantern Archer', glyph: 'La', hp: 20, move: 4, speed: 8,
    rangeMin: 2, rangeMax: 4, dmg: [6, 9], color: '#7fe0c3', dark: '#1d6b55',
    blurb: 'Marks prey for the squad; deadly from the bell-steps.',
  },
  tidecaller: {
    side: 'player', title: 'Tidecaller', glyph: 'Ti', hp: 22, move: 4, speed: 7,
    rangeMin: 1, rangeMax: 3, dmg: [5, 8], color: '#5ec8e6', dark: '#1c5d7d',
    blurb: 'Pushes raiders into tidepools and mends the line.',
  },
  bulwark: {
    side: 'player', title: 'Bulwark', glyph: 'Bu', hp: 38, move: 3, speed: 5,
    rangeMin: 1, rangeMax: 1, dmg: [6, 9], color: '#e8e3d5', dark: '#6e675a',
    blurb: 'Tower shield. Adjacent allies take -3 damage.',
  },
  runner: {
    side: 'player', title: 'Skiff-Runner', glyph: 'Sk', hp: 19, move: 6, speed: 8,
    rangeMin: 1, rangeMax: 1, dmg: [6, 9], color: '#ff9d5c', dark: '#9c4a12',
    blurb: 'Move 6. Dash-strike: +2 dmg after moving 4+ tiles.',
  },
  // ---- the ash-raiders (enemy) ----
  husk: {
    side: 'enemy', title: 'Husk', glyph: 'Hu', hp: 13, move: 4, speed: 7,
    rangeMin: 1, rangeMax: 1, dmg: [3, 6], color: '#9a9186', dark: '#4c463f',
    blurb: 'Ash-caked melee. Runs for the bell if ignored.',
  },
  spitter: {
    side: 'enemy', title: 'Spitter', glyph: 'Sp', hp: 11, move: 4, speed: 6,
    rangeMin: 2, rangeMax: 3, dmg: [3, 5], color: '#b7d95c', dark: '#55701c',
    blurb: 'Ranged poison: 2 dmg at the start of your activation.',
  },
  brute: {
    side: 'enemy', title: 'Brute', glyph: 'Br', hp: 27, move: 3, speed: 4,
    rangeMin: 1, rangeMax: 1, dmg: [6, 9], color: '#c65b4e', dark: '#6e241a',
    blurb: 'Huge HP, knockback swings. ENRAGES at 9 HP: +2 dmg. Drown it.',
  },
  cantor: {
    side: 'enemy', title: 'Ash Cantor', glyph: 'Ca', hp: 15, move: 4, speed: 6,
    rangeMin: 2, rangeMax: 3, dmg: [3, 5], color: '#d98ae0', dark: '#6d2a74',
    blurb: 'Chants +2 damage onto nearby raiders. At 6 HP: ASH REQUIEM (+3, wider). Kill it first.',
  },
};

// The dawn deployment: wardens hold the bell-steps on the west shore,
// eight raiders come ashore in the east and race the bell.
export const DEPLOYMENT = [
  { cls: 'warden',     name: 'Maren',  x: 3, y: 4 },
  { cls: 'archer',     name: 'Ilo',    x: 2, y: 2 },
  { cls: 'tidecaller', name: 'Sef',    x: 2, y: 5 },
  { cls: 'bulwark',    name: 'Odric',  x: 3, y: 3 },
  { cls: 'runner',     name: 'Pell',   x: 3, y: 6 },
  { cls: 'husk',       name: 'Husk',   x: 11, y: 2 },
  { cls: 'husk',       name: 'Husk',   x: 10, y: 3 },
  { cls: 'husk',       name: 'Husk',   x: 11, y: 5 },
  { cls: 'husk',       name: 'Husk',   x: 10, y: 6 },
  { cls: 'spitter',    name: 'Spitter', x: 12, y: 1 },
  { cls: 'spitter',    name: 'Spitter', x: 12, y: 6 },
  { cls: 'brute',      name: 'Brute',  x: 11, y: 4 },
  { cls: 'cantor',     name: 'Cantor', x: 12, y: 3 },
];

let nextUnitId = 1;

export function makeUnit(cls, name, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextUnitId++, cls, name, side: c.side, x, y,
    hp: c.hp, maxHp: c.hp, move: c.move, speed: c.speed,
    rangeMin: c.rangeMin, rangeMax: c.rangeMax, dmg: c.dmg.slice(),
    moveLeft: c.move, tilesMoved: 0, acted: false, actionUsed: false,
    marked: 0, poisoned: 0, buffed: 0, slowed: false,
    braced: false, shielded: false, enraged: false, requiem: false, buffAmt: 2,
    cds: {}, dead: false, deathT: 0,
    intent: null,
  };
}

export function makeAllUnits() {
  nextUnitId = 1;
  return DEPLOYMENT.map((d) => makeUnit(d.cls, d.name, d.x, d.y));
}

export function classOf(unit) {
  return CLASSES[unit.cls];
}

export function displayName(unit) {
  return unit.side === 'player' ? unit.name + ' · ' + CLASSES[unit.cls].title
                               : CLASSES[unit.cls].title;
}

// Battle II — "The Second Landing": the storm throws a leaner, meaner
// second wave ashore. Wardens redeploy on the bell-steps carrying their
// wounds (partly mended); the tide already stands at wave 1.
export const BATTLE2_NAME = 'The Second Landing';
export const BATTLE2_WARDEN_POSTS = [
  { cls: 'warden', x: 3, y: 4 }, { cls: 'archer', x: 2, y: 2 },
  { cls: 'tidecaller', x: 2, y: 5 }, { cls: 'bulwark', x: 3, y: 3 },
  { cls: 'runner', x: 3, y: 6 },
];
export const BATTLE2_RAIDERS = [
  { cls: 'husk', name: 'Husk', x: 11, y: 2 },
  { cls: 'husk', name: 'Husk', x: 10, y: 5 },
  { cls: 'spitter', name: 'Spitter', x: 12, y: 1 },
  { cls: 'spitter', name: 'Spitter', x: 12, y: 6 },
  { cls: 'brute', name: 'Brute', x: 11, y: 4 },
  { cls: 'cantor', name: 'Cantor', x: 12, y: 3 },
];
