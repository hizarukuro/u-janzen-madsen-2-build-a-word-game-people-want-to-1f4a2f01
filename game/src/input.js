// WORDBRIDGE's input: the physical keyboard and the mouse. Clicks are measured against the
// very rectangles render.js draws — the on-screen keys, the PLACE and HINT buttons, and the
// full canvas on the title, tally and results screens, where a click means "go on".

import { BUTTONS, FIELD } from './config.js';
import { keyboardKeyRects } from './render.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** Canvas-pixel coordinates of a mouse event, undoing the page's scaling of the canvas. */
export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/**
 * Wire a canvas to a game's moves. `moves` is { type, backspace, place, hint, start, again },
 * each a function on the state; this file only decides which move a key or click means.
 */
export function attachInput(canvas, state, moves) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (state.screen === SCREEN_TITLE) {
      if (key === 'Enter' || key === ' ') moves.start();
      return;
    }
    if (state.screen === SCREEN_OVER) {
      if (key === 'r' || key === 'R' || key === 'Enter') moves.again();
      return;
    }
    if (state.screen !== SCREEN_PLAY) {
      if (key === 'Enter' || key === ' ') moves.start();
      return;
    }
    if ((key === 'h' || key === 'H') && state.input.length === 0) {
      // H means HINT while no plank is being typed; mid-word it is just a letter.
      moves.hint();
    } else if (/^[a-zA-Z]$/.test(key)) {
      state.keyFlash = { ch: key.toLowerCase(), at: state.clock };
      moves.type(key);
    } else if (key === 'Backspace') {
      event.preventDefault();
      moves.backspace();
    } else if (key === 'Enter') {
      moves.place();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = canvasPoint(canvas, event);
    if (state.screen === SCREEN_TITLE) {
      moves.start();
      return;
    }
    if (state.screen === SCREEN_OVER) {
      moves.again();
      return;
    }
    if (state.screen !== SCREEN_PLAY) {
      moves.start();
      return;
    }
    if (inside(x, y, BUTTONS.place)) {
      moves.place();
      return;
    }
    if (inside(x, y, BUTTONS.hint)) {
      moves.hint();
      return;
    }
    for (const rect of keyboardKeyRects()) {
      if (inside(x, y, rect)) {
        state.keyFlash = { ch: rect.ch, at: state.clock };
        moves.type(rect.ch);
        return;
      }
    }
    // A click on the typed plank rubs out a letter — the mouse's backspace.
    if (y > 470 && y < 620 && x > 380 && x < 900 && state.input.length > 0) moves.backspace();
  });
}
