// A tiny seeded random source, so a staged scene plays the same way every
// time it is opened. Mulberry32: small, fast, and good enough for sparks and
// lantern flicker. The world never calls Math.random, so a seed fixes a frame.

/** A function returning a number in [0, 1) from the given 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
