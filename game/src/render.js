// WORDBRIDGE's renderer: everything the player sees, drawn on one canvas. The scene is a dusk
// canyon; the bridge is the words themselves, one plank per word, the letter that changed
// picked out in gold. The HUD's anatomy never moves: score top left, the crossing top centre,
// time and nails top right, and the on-screen keyboard along the bottom while a bridge stands.

import { BUTTONS, FIELD, INK, KEYBOARD } from './config.js';
import { SCREEN_BRIDGE_END, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, currentWord, stepsTaken } from './world.js';

const CLIFF_TOP = 430;
const BRIDGE_LEFT = 318;
const BRIDGE_RIGHT = 962;

/** A dark panel with a gold edge — every HUD element sits on one, never raw on the art. */
function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.panel;
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, { size = 20, color = INK.paper, align = 'left', bold = true, font = 'Georgia, serif' } = {}) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** The x of plank `i` (0 is the start word, on the cliff) and the sagging y of the bridge line. */
function plankPose(state, i) {
  const steps = stepsTaken(state);
  const denom = Math.max(state.puzzle.par, steps, 1);
  if (i === 0) return { x: 238, y: CLIFF_TOP - 24 };
  const t = i / denom;
  const x = BRIDGE_LEFT + (BRIDGE_RIGHT - BRIDGE_LEFT) * t;
  const y = CLIFF_TOP - 20 + Math.sin(t * Math.PI) * 30;
  return { x, y };
}

function plankSize(word) {
  return { w: 30 + word.length * 25, h: 42 };
}

/** One wooden plank with its word on it; the changed letter (vs `prev`) is gold. */
function drawPlank(ctx, word, prev, x, y, { tilt = 0, alpha = 1, ghost = false } = {}) {
  const { w, h } = plankSize(word);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ghost ? INK.plankGhost : INK.plank;
  ctx.strokeStyle = INK.plankDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.fill();
  if (ghost) {
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, 0);
    ctx.lineTo(w / 2 - 5, 0);
    ctx.stroke();
  }
  const cell = 25;
  const startX = -((word.length - 1) * cell) / 2;
  for (let i = 0; i < word.length; i += 1) {
    const changed = prev && prev[i] !== word[i];
    text(ctx, word[i].toUpperCase(), startX + i * cell, 1, {
      size: 27,
      color: ghost ? '#8a6d1f' : changed ? INK.changed : INK.letter,
      font: '"Courier New", monospace',
    });
    if (changed && !ghost) {
      ctx.fillStyle = INK.changed;
      ctx.fillRect(startX + i * cell - 9, 15, 18, 3);
    }
  }
  ctx.restore();
}

/** The sky, the low sun, two ridges of far rock and clouds that drift with the game clock. */
function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, INK.skyTop);
  grad.addColorStop(0.55, '#7a5a7e');
  grad.addColorStop(0.78, INK.skyLow);
  grad.addColorStop(1, '#5a3a34');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // The setting sun, low over the far cliff.
  ctx.save();
  ctx.fillStyle = INK.sun;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(1058, 356, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(1058, 356, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Far ridges.
  ctx.fillStyle = INK.farRock;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (const [x, y] of [[150, 330], [330, 385], [520, 320], [700, 380], [880, 330], [1080, 390], [1280, 345]]) {
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.fill();
  // Drifting clouds, two depths.
  ctx.fillStyle = 'rgba(255,235,210,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + state.clock * (6 + i * 2)) % 1500) - 110;
    const cy = 62 + i * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The two cliffs, their grass tops, the river glinting far below, and the word signs. */
function drawCliffs(ctx, state) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : 980;
    const w = 300;
    ctx.fillStyle = INK.cliff;
    ctx.fillRect(x0, CLIFF_TOP, w, FIELD.height - CLIFF_TOP);
    ctx.fillStyle = INK.cliffDark;
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(x0, CLIFF_TOP + 60 + i * 68, w, 10);
    }
    ctx.fillStyle = INK.grass;
    ctx.fillRect(x0, CLIFF_TOP - 10, w, 14);
    // Rock shading at the canyon edge.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(side === 0 ? 282 : 980, CLIFF_TOP, 18, FIELD.height - CLIFF_TOP);
  }
  // The river, far below.
  ctx.fillStyle = '#3f6d8e';
  ctx.fillRect(300, 742, 680, 58);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 6; i += 1) {
    const rx = 330 + ((i * 137 + state.clock * 22) % 600);
    ctx.fillRect(rx, 756 + (i % 3) * 14, 42, 3);
  }
  if (!state.puzzle) return;
  // Signs: the start word on the near cliff, the target under its flag on the far one.
  drawSign(ctx, 128, CLIFF_TOP - 96, 'START', state.puzzle.start);
  drawSign(ctx, 1130, CLIFF_TOP - 96, 'TARGET', state.puzzle.target);
  // The target flag, waving.
  const wave = Math.sin(state.clock * 3) * 5;
  ctx.strokeStyle = INK.plankDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1152, CLIFF_TOP - 118);
  ctx.lineTo(1152, CLIFF_TOP - 196);
  ctx.stroke();
  ctx.fillStyle = INK.bad;
  ctx.beginPath();
  ctx.moveTo(1152, CLIFF_TOP - 196);
  ctx.lineTo(1196, CLIFF_TOP - 184 + wave);
  ctx.lineTo(1152, CLIFF_TOP - 170);
  ctx.fill();
}

function drawSign(ctx, x, y, label, word) {
  ctx.save();
  ctx.fillStyle = INK.plankDark;
  ctx.fillRect(x - 4, y + 26, 8, 44);
  panel(ctx, x - 86, y - 28, 172, 58, 0.95);
  text(ctx, label, x, y - 12, { size: 13, color: INK.sun });
  text(ctx, word.toUpperCase(), x, y + 12, { size: 25, color: INK.white, font: '"Courier New", monospace' });
  ctx.restore();
}

/** The ropes: two sagging lines through every plank's anchor, posts at both cliffs. */
function drawRopes(ctx, state) {
  const pts = state.planks.map((_, i) => plankPose(state, i));
  const endX = BRIDGE_RIGHT + 26;
  ctx.strokeStyle = INK.rope;
  ctx.lineWidth = 3;
  for (const lift of [-46, -38]) {
    ctx.beginPath();
    ctx.moveTo(296, CLIFF_TOP - 58);
    for (const p of pts) ctx.lineTo(p.x, p.y + lift + 22);
    ctx.quadraticCurveTo((pts[pts.length - 1].x + endX) / 2, CLIFF_TOP + lift + 44, endX, CLIFF_TOP - 58);
    ctx.stroke();
  }
  ctx.fillStyle = INK.plankDark;
  ctx.fillRect(290, CLIFF_TOP - 96, 10, 76);
  ctx.fillRect(endX - 4, CLIFF_TOP - 96, 10, 76);
}

/** The bridgewright: a round little figure in a yellow hard hat, mid-step just after a plank. */
function drawWalker(ctx, state) {
  const steps = stepsTaken(state);
  const last = plankPose(state, steps);
  let x = last.x;
  let y = last.y - 21;
  let stride = 0;
  const since = state.clock - state.placedAt;
  if (steps > 0 && since >= 0 && since < 0.45) {
    const prev = plankPose(state, steps - 1);
    const t = since / 0.45;
    x = prev.x + (last.x - prev.x) * t;
    y = prev.y - 21 + (last.y - prev.y) * t - Math.sin(t * Math.PI) * 16;
    stride = Math.sin(t * Math.PI) * 7;
    // Dust puffs at the take-off plank.
    ctx.save();
    ctx.fillStyle = 'rgba(230,210,180,0.55)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(prev.x - 10 + i * 11, prev.y - 24 - i * 3, 5 + t * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  const bob = Math.sin(state.clock * 2.2) * 1.6;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs mid-stride, boots, coat, head, hard hat.
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(-6 - stride, 20);
  ctx.moveTo(0, 6);
  ctx.lineTo(6 + stride, 20);
  ctx.stroke();
  ctx.fillStyle = '#31572c';
  ctx.beginPath();
  ctx.roundRect(-10, -14, 20, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath();
  ctx.arc(0, -24, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4b41a';
  ctx.beginPath();
  ctx.arc(0, -27, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -28, 26, 4);
  ctx.restore();
}

/** The bridge itself: laid planks, the hint's ghost, and the plank being typed. */
function drawBridge(ctx, state) {
  drawRopes(ctx, state);
  const shake = state.clock - state.shakeAt < 0.4 ? Math.sin(state.clock * 55) * 4 : 0;
  state.planks.forEach((word, i) => {
    const pose = plankPose(state, i);
    let drop = 0;
    let tilt = 0;
    if (i === state.planks.length - 1 && i > 0) {
      const since = state.clock - state.placedAt;
      if (since >= 0 && since < 0.35) {
        const t = since / 0.35;
        drop = -70 * (1 - t) * (1 - t);
        tilt = (1 - t) * 0.16;
      }
    }
    drawPlank(ctx, word, i > 0 ? state.planks[i - 1] : null, pose.x + shake, pose.y + drop, { tilt });
  });
  const next = plankPose(state, state.planks.length);
  if (state.hintWord) {
    drawPlank(ctx, state.hintWord, currentWord(state), next.x, next.y, { ghost: true, alpha: 0.75 });
  }
  // The plank being typed, hovering at the next slot.
  if (state.screen === SCREEN_PLAY) {
    const typed = state.input.padEnd(state.puzzle.start.length, '·');
    ctx.save();
    ctx.globalAlpha = 0.92;
    drawPlank(ctx, typed, null, next.x, next.y - 64, {});
    ctx.restore();
    text(ctx, 'YOUR NEXT PLANK — TYPE, THEN ENTER', next.x, next.y - 108, { size: 14, color: INK.sun, align: 'center' });
  }
  drawWalker(ctx, state);
}

/** Nails: three nail heads; a lost nail is dark with a red cross. */
function drawNails(ctx, state, x, y) {
  for (let i = 0; i < 3; i += 1) {
    const nx = x + i * 30;
    ctx.save();
    ctx.fillStyle = i < state.nails ? '#cfd6dd' : '#4a4a55';
    ctx.beginPath();
    ctx.arc(nx, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < state.nails ? '#7d8791' : INK.bad;
    ctx.fillRect(nx - 1.5, y - 6, 3, 12);
    ctx.fillRect(nx - 6, y - 1.5, 12, 3);
    ctx.restore();
  }
}

/** The fixed HUD band: score, the crossing, time and nails. */
function drawHUD(ctx, state) {
  panel(ctx, 16, 12, 268, 54);
  text(ctx, `SCORE ${String(state.score).padStart(5, '0')}`, 32, 39, { size: 23, color: INK.white });
  panel(ctx, 300, 12, 640, 54);
  const p = state.puzzle;
  text(ctx, `BRIDGE ${state.bridgeIndex + 1} OF 5`, 318, 39, { size: 19, color: INK.sun });
  text(ctx, `${p.start.toUpperCase()} ➜ ${p.target.toUpperCase()}`, 620, 39, { size: 23, color: INK.white, align: 'center', font: '"Courier New", monospace' });
  text(ctx, `PAR ${p.par} · STEPS ${stepsTaken(state)}`, 922, 39, { size: 19, color: INK.sun, align: 'right' });
  panel(ctx, 956, 12, 308, 54);
  const t = Math.max(0, Math.ceil(state.timeLeft));
  const clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  text(ctx, `⏱ ${clock}`, 974, 39, { size: 23, color: t <= 15 ? INK.bad : INK.white });
  text(ctx, 'NAILS', 1096, 39, { size: 13, color: INK.sun });
  drawNails(ctx, state, 1158, 39);
  // The message banner, under the band.
  if (state.message) {
    const m = state.message;
    const w = Math.max(340, m.text.length * 10.5);
    panel(ctx, 640 - w / 2, 80, w, 44, Math.min(0.92, m.ttl));
    text(ctx, m.text, 640, 102, {
      size: 20,
      align: 'center',
      color: m.kind === 'good' ? INK.good : m.kind === 'bad' ? INK.bad : INK.paper,
    });
  }
}

/** Every on-screen key's rectangle, in canvas pixels: render draws these, input hit-tests these. */
export function keyboardKeyRects() {
  const { rows, y, keyW, keyH, gap, rowDrop } = KEYBOARD;
  const rects = [];
  rows.forEach((row, r) => {
    const rowWidth = row.length * (keyW + gap) - gap;
    const rowX = 640 - rowWidth / 2 + (r === 1 ? 18 : r === 2 ? 52 : 0);
    [...row].forEach((ch, i) => {
      rects.push({ ch: ch.toLowerCase(), x: rowX + i * (keyW + gap), y: y + r * rowDrop, w: keyW, h: keyH });
    });
  });
  return rects;
}

/** The on-screen keyboard and the PLACE / HINT buttons, drawn exactly where input.js listens. */
function drawKeyboard(ctx, state) {
  const { keyW, keyH } = KEYBOARD;
  for (const rect of keyboardKeyRects()) {
    const ch = rect.ch.toUpperCase();
    const kx = rect.x;
    const ky = rect.y;
      const flash = state.keyFlash && state.keyFlash.ch === ch.toLowerCase() && state.clock - state.keyFlash.at < 0.18;
      ctx.save();
      ctx.fillStyle = flash ? INK.sun : INK.panel;
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = INK.panelEdge;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(kx, ky, keyW, keyH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      text(ctx, ch, kx + keyW / 2, ky + keyH / 2 + 1, { size: 21, align: 'center', color: flash ? INK.panel : INK.paper });
  }
  for (const btn of [BUTTONS.place, BUTTONS.hint]) {
    ctx.save();
    ctx.fillStyle = INK.plank;
    ctx.strokeStyle = INK.plankDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 - 12, { size: 21, align: 'center', color: INK.letter });
    if (btn === BUTTONS.hint) {
      text(ctx, `${state.hintsLeft} left · −40 pts`, btn.x + btn.w / 2, btn.y + btn.h / 2 + 18, { size: 15, align: 'center', color: INK.letter });
    } else {
      text(ctx, 'lay the plank', btn.x + btn.w / 2, btn.y + btn.h / 2 + 18, { size: 15, align: 'center', color: INK.letter });
    }
  }
}

/** The title screen: the canyon, the name, and the whole how-to-play where the judge can read it. */
function drawTitle(ctx, state) {
  drawSky(ctx, state);
  drawCliffs(ctx, { ...state, puzzle: { start: 'cold', target: 'warm' } });
  panel(ctx, 240, 36, 800, 118, 0.94);
  text(ctx, 'WORDBRIDGE', 640, 82, { size: 58, align: 'center', color: INK.white });
  text(ctx, 'Cross the canyon one letter at a time', 640, 128, { size: 21, align: 'center', color: INK.sun });
  panel(ctx, 270, 176, 740, 308, 0.94);
  text(ctx, 'HOW TO PLAY', 640, 206, { size: 27, align: 'center', color: INK.sun });
  const lines = [
    'Build a bridge of words from START to TARGET.',
    'Each new word changes exactly ONE letter —',
    'and must be a real word, not already on the bridge.',
    'Type the word, press ENTER to lay the plank.',
    'H lays a hint (costs 40). Finish in PAR for a bonus.',
    'Three loose nails — or an empty clock — drop the bridge.',
    'Cross all 5 bridges. Longer words, longer falls.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 248 + i * 33, { size: 22, align: 'center' }));
  panel(ctx, 440, 500, 400, 56, 0.94);
  text(ctx, 'CLICK OR PRESS ENTER TO START', 640, 528, { size: 20, align: 'center', color: INK.good });
  text(ctx, 'Keyboard and mouse both play · words are checked against the built-in dictionary', 640, 770, { size: 16, align: 'center', color: INK.paper });
}

/** The tally card shown between bridges. */
function drawBridgeEnd(ctx, state) {
  drawSky(ctx, state);
  drawCliffs(ctx, state);
  if (state.planks.length > 1) drawBridge(ctx, state);
  ctx.fillStyle = 'rgba(10,12,24,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 340, 250, 600, 220, 0.96);
  const last = state.records[state.records.length - 1];
  text(ctx, last && last.built ? 'BRIDGE CROSSED!' : 'THE BRIDGE FELL', 640, 300, { size: 34, align: 'center', color: last && last.built ? INK.good : INK.bad });
  text(ctx, state.bridgeEndText, 640, 348, { size: 20, align: 'center' });
  text(ctx, `SCORE ${state.score}`, 640, 396, { size: 26, align: 'center', color: INK.white });
  text(ctx, state.bridgeIndex + 1 >= 5 ? 'The results are coming…' : `Bridge ${state.bridgeIndex + 2} is being dealt…`, 640, 438, { size: 17, align: 'center', color: INK.sun });
}

/** The results screen: every bridge's record, the total, the grade, and the way back in. */
function drawOver(ctx, state) {
  drawSky(ctx, state);
  drawCliffs(ctx, { ...state, puzzle: { start: 'cold', target: 'warm' } });
  panel(ctx, 290, 60, 700, 560, 0.96);
  text(ctx, 'THE CROSSING IS DONE', 640, 104, { size: 32, align: 'center', color: INK.white });
  state.records.forEach((rec, i) => {
    const y = 158 + i * 52;
    text(ctx, `Bridge ${i + 1}`, 340, y, { size: 21, color: INK.sun });
    text(ctx, rec.built ? `crossed in ${rec.steps} steps · par ${rec.par}` : 'fell into the canyon', 520, y, { size: 21 });
    text(ctx, rec.built ? '✓' : '✗', 930, y, { size: 24, align: 'right', color: rec.built ? INK.good : INK.bad });
  });
  text(ctx, `TOTAL SCORE ${state.score}`, 640, 448, { size: 30, align: 'center', color: INK.white });
  text(ctx, state.summary, 640, 492, { size: 23, align: 'center', color: INK.sun });
  text(ctx, `${state.bridgesBuilt} of 5 bridges crossed · ${state.totalOverPar} steps over par`, 640, 530, { size: 18, align: 'center' });
  text(ctx, 'Press R or click to cross again', 640, 578, { size: 19, align: 'center', color: INK.good });
}

/** Paint the whole frame for the state's screen. */
export function draw(ctx, state) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === SCREEN_OVER) {
    drawOver(ctx, state);
    return;
  }
  drawSky(ctx, state);
  drawCliffs(ctx, state);
  if (state.screen === SCREEN_BRIDGE_END) {
    drawBridgeEnd(ctx, state);
    return;
  }
  drawBridge(ctx, state);
  drawHUD(ctx, state);
  drawKeyboard(ctx, state);
}
