// The screenshot scenes behind ?shot=cover|howto|play|end. Each one deals a fixed seed and
// plays the real rules forward — real puzzles from the real dictionary, laid with the game's
// own placeWord — so the frame is what play really looks like, and the same seed always
// gives the same frame.

import { advance, createGame, placeWord, startRun, typeLetter } from './world.js';
import { hintNext } from './ladder.js';

/** Lay the hint's word letter by letter, the way a player's hands would. */
function layHintWord(state) {
  const next = hintNext(state.planks[state.planks.length - 1], state.puzzle.target, new Set(state.planks));
  if (!next) return;
  for (const ch of next) typeLetter(state, ch);
  placeWord(state);
}

/** Play forward from a fresh run until `done(state)` holds, laying hint words and moving on. */
function playUntil(state, done) {
  let guard = 0;
  while (!done(state) && guard < 90) {
    if (state.screen === 'play') layHintWord(state);
    else if (state.screen === 'bridgeEnd') advance(state);
    else break;
    guard += 1;
  }
}

/** The cover: bridge 1 half crossed, the walker mid-step, a new word half typed. */
function sceneCover() {
  const state = createGame(7);
  startRun(state);
  layHintWord(state);
  layHintWord(state);
  state.clock = 12.5;
  state.placedAt = state.clock - 0.2; // caught mid-step onto the freshest plank
  const next = hintNext(state.planks[state.planks.length - 1], state.puzzle.target, new Set(state.planks));
  if (next) for (const ch of next.slice(0, 2)) typeLetter(state, ch);
  state.message = { text: 'One letter changes per plank — the changed letter glows gold', kind: 'info', ttl: 99 };
  return state;
}

/** The how-to: the title screen, whose panel carries the rules and controls. */
function sceneHowto() {
  const state = createGame(7);
  state.clock = 4;
  return state;
}

/** A later bridge: five-letter words, a hint's ghost plank showing, a nail already lost. */
function scenePlay() {
  const state = createGame(7);
  startRun(state);
  playUntil(state, (s) => s.bridgeIndex === 4 && s.planks.length >= 3);
  state.nails = 2;
  state.clock = 30;
  state.placedAt = state.clock - 2;
  const next = hintNext(state.planks[state.planks.length - 1], state.puzzle.target, new Set(state.planks));
  state.hintWord = next;
  state.input = '';
  if (next) for (const ch of next.slice(0, 3)) typeLetter(state, ch);
  state.message = { text: `The ghost plank is a hint: ${next ? next.toUpperCase() : ''} crosses next`, kind: 'info', ttl: 99 };
  return state;
}

/** The end: a finished run's results, every bridge's record on the card. */
function sceneEnd() {
  const state = createGame(7);
  startRun(state);
  playUntil(state, (s) => s.screen === 'over');
  state.clock = 40;
  return state;
}

/** Build the staged state for a ?shot= name, or null when the page is live play. */
export function stagedState(name) {
  const scenes = { cover: sceneCover, howto: sceneHowto, play: scenePlay, end: sceneEnd };
  const scene = scenes[name];
  return scene ? scene() : null;
}
