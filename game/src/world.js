// The WORDBRIDGE world: the whole game as a state and the moves that change it. No drawing and
// no listening live here — render.js paints what this holds, input.js and main.js call these
// moves — so the rules can be read, and played, on their own.

import { BRIDGES, HINTS_PER_BRIDGE, NAILS_PER_BRIDGE, SCORE } from './config.js';
import { isWord } from './words.js';
import { dealPuzzle, hintNext, lettersChanged } from './ladder.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BRIDGE_END = 'bridgeEnd';
export const SCREEN_OVER = 'over';

/** A fresh game on the title screen; `seed` deals the run's bridges. */
export function createGame(seed) {
  return {
    screen: SCREEN_TITLE,
    rng: mulberry32(seed),
    clock: 0,
    score: 0,
    bridgeIndex: 0,
    bridgesBuilt: 0,
    totalOverPar: 0,
    records: [],
    puzzle: null,
    planks: [],
    input: '',
    nails: NAILS_PER_BRIDGE,
    hintsLeft: HINTS_PER_BRIDGE,
    timeLeft: 0,
    message: null,
    hintWord: null,
    placedAt: -10,
    shakeAt: -10,
    bridgeEndTimer: 0,
    bridgeEndText: '',
    summary: '',
  };
}

/** The word the bridge currently stands on: the last plank laid. */
export function currentWord(state) {
  return state.planks[state.planks.length - 1];
}

/** Planks laid past the start word — the steps the player has spent. */
export function stepsTaken(state) {
  return state.planks.length - 1;
}

function say(state, text, kind) {
  state.message = { text, kind, ttl: 2.4 };
}

/** Deal bridge `index` and put the player on its start cliff. */
export function startBridge(state, index) {
  const spec = BRIDGES[index];
  state.bridgeIndex = index;
  state.puzzle = dealPuzzle(state.rng, spec.length, spec.minPar, spec.maxPar);
  state.planks = [state.puzzle.start];
  state.input = '';
  state.nails = NAILS_PER_BRIDGE;
  state.hintsLeft = HINTS_PER_BRIDGE;
  state.timeLeft = spec.seconds;
  state.hintWord = null;
  state.screen = SCREEN_PLAY;
  say(state, `Bridge ${index + 1}: cross from ${state.puzzle.start.toUpperCase()} to ${state.puzzle.target.toUpperCase()}`, 'info');
}

/** Begin a run of five bridges from the title or results screen. */
export function startRun(state) {
  state.score = 0;
  state.bridgesBuilt = 0;
  state.totalOverPar = 0;
  state.records = [];
  startBridge(state, 0);
}

/** Type one letter into the plank being built. */
export function typeLetter(state, ch) {
  if (state.screen !== SCREEN_PLAY) return;
  if (state.input.length >= state.puzzle.start.length) return;
  state.input += ch.toLowerCase();
}

/** Rub out the last typed letter. */
export function backspace(state) {
  if (state.screen !== SCREEN_PLAY) return;
  state.input = state.input.slice(0, -1);
}

/**
 * Judge the typed word as the next plank. A good plank scores and walks the bridgewright on;
 * a bad one costs a nail, and the third loose nail — or the last second — drops the bridge.
 */
export function placeWord(state) {
  if (state.screen !== SCREEN_PLAY) return;
  const word = state.input;
  const from = currentWord(state);
  const fail = (why) => {
    state.nails -= 1;
    state.score = Math.max(0, state.score - SCORE.mistakeCost);
    state.shakeAt = state.clock;
    if (state.nails <= 0) {
      endBridge(state, false, 'The bridge gave way — too many loose nails.');
    } else {
      say(state, `${why} ${state.nails} ${state.nails === 1 ? 'nail' : 'nails'} left.`, 'bad');
    }
  };
  if (word.length !== from.length) return fail('That plank is the wrong length.');
  if (!isWord(word)) return fail(`“${word.toUpperCase()}” is not a word I know.`);
  if (state.planks.includes(word)) return fail('That word is already on the bridge.');
  if (lettersChanged(from, word) !== 1) return fail('Change exactly ONE letter.');
  state.planks.push(word);
  state.input = '';
  state.hintWord = null;
  state.placedAt = state.clock;
  state.score += SCORE.perPlank;
  if (word === state.puzzle.target) {
    const steps = stepsTaken(state);
    let bonus = SCORE.bridgeDone + Math.round(state.timeLeft) * SCORE.timeBonusPerSecond;
    let text = `Crossed in ${steps} steps (par ${state.puzzle.par}).`;
    if (steps === state.puzzle.par) {
      bonus += SCORE.perfectBridge;
      text = `A perfect bridge — ${steps} steps, exactly par!`;
    }
    state.score += bonus;
    endBridge(state, true, text);
  } else {
    say(state, `+${SCORE.perPlank} — ${word.toUpperCase()} holds.`, 'good');
  }
}

/** Spend a hint: the ghost plank shows one good next word, at a price. */
export function useHint(state) {
  if (state.screen !== SCREEN_PLAY) return;
  if (state.hintsLeft <= 0) {
    say(state, 'No hints left on this bridge.', 'bad');
    return;
  }
  const next = hintNext(currentWord(state), state.puzzle.target, new Set(state.planks));
  if (!next) {
    say(state, 'No crossing from here — this bridge is a dead end.', 'bad');
    return;
  }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - SCORE.hintCost);
  state.hintWord = next;
  say(state, `Try ${next.toUpperCase()} next (−${SCORE.hintCost}).`, 'info');
}

/** Close out a bridge, built or fallen, and show its tally before the next one. */
function endBridge(state, built, text) {
  const steps = stepsTaken(state);
  state.records.push({ built, steps, par: state.puzzle.par });
  if (built) {
    state.bridgesBuilt += 1;
    state.totalOverPar += Math.max(0, steps - state.puzzle.par);
  }
  state.bridgeEndText = text;
  state.screen = SCREEN_BRIDGE_END;
  state.bridgeEndTimer = 2.6;
}

/** Move on from a bridge's tally: the next bridge, or the run's results after the fifth. */
export function advance(state) {
  if (state.bridgeIndex + 1 >= BRIDGES.length) {
    state.screen = SCREEN_OVER;
    state.summary = gradeRun(state);
  } else {
    startBridge(state, state.bridgeIndex + 1);
  }
}

/** The run's closing grade, from bridges built and steps wasted over par. */
function gradeRun(state) {
  if (state.bridgesBuilt === 5 && state.totalOverPar <= 2) return 'Master Bridgewright';
  if (state.bridgesBuilt === 5) return 'Bridgewright';
  if (state.bridgesBuilt === 4) return 'Journeyman Bridgewright';
  if (state.bridgesBuilt === 3) return 'Apprentice Bridgewright';
  return 'Canyon Scout — keep practising';
}

/** The clock: messages fade, tallies count down, and a bridge out of time falls. */
export function tick(state, dt) {
  state.clock += dt;
  if (state.message) {
    state.message.ttl -= dt;
    if (state.message.ttl <= 0) state.message = null;
  }
  if (state.screen === SCREEN_PLAY) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endBridge(state, false, 'Out of time — the light failed.');
    }
  } else if (state.screen === SCREEN_BRIDGE_END) {
    state.bridgeEndTimer -= dt;
    if (state.bridgeEndTimer <= 0) advance(state);
  }
}
