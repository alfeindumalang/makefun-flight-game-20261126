// A tiny seeded random generator (mulberry32) plus the small helpers the
// world uses, so a screenshot scene with a fixed seed always plays the same
// way. Nothing here touches Math.random, so the game never depends on the
// platform's randomness.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the given generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** One element of `items`, picked by the given generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
