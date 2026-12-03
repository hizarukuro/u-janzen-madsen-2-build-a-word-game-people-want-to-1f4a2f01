// WORDBRIDGE configuration: the canvas, the run of bridges, the scoring and the shared layout
// constants the renderer and the input handler both measure from, so a click lands on the key
// or button the player sees.

/** The play field, in canvas pixels. Screenshots are taken at exactly this size. */
export const FIELD = { width: 1280, height: 800 };

/** One run is five bridges; word lengths and par windows rise bridge by bridge. */
export const BRIDGES = [
  { length: 3, minPar: 3, maxPar: 4, seconds: 100 },
  { length: 3, minPar: 4, maxPar: 5, seconds: 110 },
  { length: 4, minPar: 4, maxPar: 5, seconds: 120 },
  { length: 4, minPar: 5, maxPar: 6, seconds: 130 },
  { length: 5, minPar: 4, maxPar: 5, seconds: 140 },
];

/** Scoring: what a plank, a finished bridge and a shortcut are worth, and what mistakes cost. */
export const SCORE = {
  perPlank: 50,
  bridgeDone: 200,
  perfectBridge: 150, // finished in exactly par steps
  timeBonusPerSecond: 2,
  mistakeCost: 25,
  hintCost: 40,
};

/** Loose nails (mistakes that crack the bridge) and hints allowed on each bridge. */
export const NAILS_PER_BRIDGE = 3;
export const HINTS_PER_BRIDGE = 2;

/** The on-screen keyboard: three rows under the canyon, drawn by render.js, hit-tested by input.js. */
export const KEYBOARD = {
  rows: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  x: 240,
  y: 648,
  keyW: 76,
  keyH: 44,
  gap: 8,
  rowDrop: 52,
};

/** The two wide buttons that flank the keyboard: PLACE (Enter) and HINT. */
export const BUTTONS = {
  place: { x: 1064, y: 648, w: 176, h: 96, label: 'PLACE ⏎' },
  hint: { x: 40, y: 648, w: 176, h: 96, label: 'HINT (H)' },
};

/** Colours, one place: dusk sky over a canyon, warm wood, gold for the letter that changed. */
export const INK = {
  skyTop: '#2b3a67',
  skyLow: '#e8906f',
  sun: '#ffd98a',
  farRock: '#5a4a72',
  nearRock: '#7a5a48',
  cliff: '#8a6248',
  cliffDark: '#6e4c36',
  grass: '#5f9e52',
  plank: '#b9834f',
  plankDark: '#96683c',
  plankGhost: '#d8c49a',
  rope: '#e8dcc0',
  letter: '#2e1f14',
  changed: '#b8860b',
  panel: '#1d2440',
  panelEdge: '#ffd98a',
  paper: '#f7ecd2',
  good: '#7dd069',
  bad: '#ef6461',
  white: '#ffffff',
};
