// WORDBRIDGE's boot: find the canvas, make the game, wire the input, and run the loop —
// the clock ticks the world, the renderer paints it, and the status line speaks the score
// for screen readers. A ?shot= name in the address stages a screenshot scene instead.

import { FIELD } from './config.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { stagedState } from './shots.js';
import {
  advance,
  backspace,
  createGame,
  placeWord,
  startRun,
  tick,
  typeLetter,
  useHint,
} from './world.js';

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '20261203') || 20261203;

let state = stagedState(shotName);
const live = state === null;
if (live) {
  state = createGame(seed);
  attachInput(canvas, state, {
    type: (ch) => typeLetter(state, ch),
    backspace: () => backspace(state),
    place: () => placeWord(state),
    hint: () => useHint(state),
    start: () => {
      if (state.screen === 'title' || state.screen === 'over') startRun(state);
      else if (state.screen === 'bridgeEnd') advance(state);
    },
    again: () => startRun(state),
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (live) tick(state, dt);
  draw(ctx, state);
  if (status && state.puzzle) {
    status.textContent = `Bridge ${state.bridgeIndex + 1} of 5, ${state.puzzle.start} to ${state.puzzle.target}, score ${state.score}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screenshot scenes announce when their staged frame is on the canvas.
if (!live) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
  }));
}

// A handle for the maker's own playtest driver: the state, and the hint the game itself gives.
window.__wordbridge = { state: () => state };
