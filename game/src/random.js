// A small seeded random number generator (mulberry32). The game deals its bridges from a seed,
// so a screenshot scene — and a replayed run — always deals the same bridges.

/** Returns a function that yields the seed's stream of numbers in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
