// The ladder search: neighbours one letter apart, breadth-first shortest paths, puzzle dealing
// and hints. Everything walks the dictionary in words.js, so a dealt bridge always has a real
// crossing, par is that crossing's true length, and a hint is always a word the game accepts.

import { WORDS } from './words.js';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** Every dictionary word exactly one letter away from `word`. */
export function neighbours(word) {
  const set = WORDS[word.length];
  const found = [];
  if (!set) return found;
  for (let i = 0; i < word.length; i += 1) {
    for (const ch of ALPHABET) {
      if (ch === word[i]) continue;
      const next = word.slice(0, i) + ch + word.slice(i + 1);
      if (set.has(next)) found.push(next);
    }
  }
  return found;
}

/** How many letter positions differ between two equal-length words. */
export function lettersChanged(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
}

/**
 * The shortest ladder from `start` to `target` as a list of words including both ends,
 * or null when the dictionary holds no crossing.
 */
export function shortestPath(start, target) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  let frontier = [start];
  while (frontier.length > 0) {
    const nextFrontier = [];
    for (const word of frontier) {
      for (const nb of neighbours(word)) {
        if (prev.has(nb)) continue;
        prev.set(nb, word);
        if (nb === target) {
          const path = [target];
          let cur = word;
          while (cur !== null) {
            path.unshift(cur);
            cur = prev.get(cur);
          }
          return path;
        }
        nextFrontier.push(nb);
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

/**
 * Deal one bridge: two words of `length` whose shortest crossing runs between minPar and
 * maxPar planks (par counts the words after the start, so par 4 means a 5-word ladder).
 * Retries with the rng until a pair fits; the dictionary is dense enough that this is quick.
 */
export function dealPuzzle(rng, length, minPar, maxPar) {
  const pool = [...WORDS[length]];
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const start = pool[Math.floor(rng() * pool.length)];
    const target = pool[Math.floor(rng() * pool.length)];
    if (start === target) continue;
    const path = shortestPath(start, target);
    if (!path) continue;
    const par = path.length - 1;
    if (par >= minPar && par <= maxPar) return { start, target, par, path };
  }
  // A tame fallback the dictionary always holds, so a deal can never fail outright.
  const fallback = { 3: ['cat', 'dog'], 4: ['cold', 'warm'], 5: ['apple', 'apply'] }[length];
  const path = shortestPath(fallback[0], fallback[1]) ?? [fallback[0], fallback[1]];
  return { start: fallback[0], target: fallback[1], par: path.length - 1, path };
}

/**
 * A hint from `current` toward `target`: the next word on a shortest crossing, preferring one
 * the player has not already laid. Null when no crossing exists from here.
 */
export function hintNext(current, target, used) {
  const path = shortestPath(current, target);
  if (!path || path.length < 2) return null;
  if (!used.has(path[1])) return path[1];
  // The shortest next step is already on the bridge: offer any neighbour that still crosses.
  for (const nb of neighbours(current)) {
    if (used.has(nb)) continue;
    const rest = shortestPath(nb, target);
    if (rest) return nb;
  }
  return path[1];
}
