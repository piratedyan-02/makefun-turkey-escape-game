// Gobble Run: Escape Maple Hollow Farm — tuning numbers and colours in one place.
// Playfield is a fixed 1280x720 logical area; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  x: 220, width: 72, height: 56,
  speed: 320, // lateral px/s
  minX: 120, maxX: 460,
  jumpVel: 1000, gravity: 2000,
  invulnerable: 1.2,
};

export const LIVES = 3;

/** Escape distance: reach the forest gate at 1200 m. */
export const COURSE = {
  length: 1200,
  pxPerMetre: 12, // scroll px per metre
  baseScroll: 340, // px/s at level 1
  scrollPerLevel: 26,
  cornPoints: 10,
  featherPoints: 25,
};

export const SPAWN = {
  obstacleInterval: 1.7,
  intervalScale: 0.9,
  minInterval: 0.45,
  cornInterval: 1.3,
};

export const FARMER = {
  startGap: 170, // px behind the turkey
  catchGap: 0,
  drainPerHit: 55,
  drainPerSecond: 11, // gap closes slowly: keep running, keep eating corn
  gainPerCorn: 26,
  gainPerSecond: 7, // gap opens while running clean
};

export const LEVEL = { seconds: 14, max: 8 };
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#1c2b1a',
  skyTop: '#8ec9ee',
  skyMid: '#cfeef7',
  skyLow: '#ffe9b8',
  field: '#7cb342',
  fieldDark: '#689f38',
  dirt: '#a1887f',
  barn: '#b3392e',
  barnRoof: '#7f1d1d',
  fence: '#8d6e63',
  turkey: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#c9d2e3',
  wattle: '#e5534b',
  farmer: '#3e5a80',
  farmerHat: '#d9c27a',
  oven: '#37474f',
  ovenHot: '#ff7043',
  knife: '#c9ced6',
  handle: '#7a4a26',
  corn: '#f2c94c',
  feather: '#ffd54f',
  panel: '#1d2b1a',
  panelEdge: '#4a7c3a',
  text: '#eef4fa',
  muted: '#b8d0a8',
  good: '#7ee787',
  bad: '#ff7b72',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'gobble-run-escape.best';
