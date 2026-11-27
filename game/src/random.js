// Sky Courier — deterministic seeded random numbers.
// One clear job: reproducible terrain and ring layouts from one seed,
// so a screenshot staged today renders the same world tomorrow.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise in one dimension: returns a function f(x) in [0, 1]
// that varies gently, built from a seeded hash of lattice points.
export function smoothNoise1D(seed, wavelength) {
  const rand = mulberry32(seed);
  const lattice = [];
  for (let i = 0; i < 64; i++) lattice.push(rand());
  function hash(i) {
    return lattice[((i % 64) + 64) % 64];
  }
  function fade(t) {
    return t * t * (3 - 2 * t);
  }
  return function at(x) {
    const u = x / wavelength;
    const i = Math.floor(u);
    const f = u - i;
    return hash(i) * (1 - fade(f)) + hash(i + 1) * fade(f);
  };
}

// Pick k distinct items from an array with a seeded rand.
export function pickMany(rand, arr, k) {
  const copy = arr.slice();
  const out = [];
  while (copy.length && out.length < k) {
    out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  }
  return out;
}
