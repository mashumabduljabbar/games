/**
 * Deterministic PRNG (Mulberry32) for seeded board generation,
 * and fair unbiased RNG (crypto.getRandomValues fallback to Math.random) for dice.
 */
export function createSeededRandom(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return Math.floor(Math.random() * 2147483647) + 1;
}

/**
 * Unbiased integer in [min, max] inclusive using rejection sampling when crypto is available.
 */
export function fairRandomInt(min, max) {
  const range = max - min + 1;
  if (range <= 1) return min;
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const maxUint = 0xFFFFFFFF;
    const limit = maxUint - ((maxUint + 1) % range);
    const buf = new Uint32Array(1);
    let val;
    do {
      cryptoObj.getRandomValues(buf);
      val = buf[0];
    } while (val > limit);
    return min + (val % range);
  }
  return min + Math.floor(Math.random() * range);
}

export function shuffleArray(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
