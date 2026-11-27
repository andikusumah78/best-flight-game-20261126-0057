// Sky Courier — the world: islands, fields, river, roads and runways.
// One clear job: build the whole flyable world from a mission seed and
// answer "how high is the ground here?" for physics and rendering.
import { mulberry32, smoothNoise1D } from './random.js';
import { FLIGHT } from './config.js';

export const WORLD_LENGTH = 12000; // px of flyable world, left to right
const HILL_AMP = 110;

export function buildWorld(mission) {
  const rand = mulberry32(mission.seed * 7919 + 13);
  const hills = smoothNoise1D(mission.seed * 31 + 7, 900);
  const fields = smoothNoise1D(mission.seed * 17 + 3, 420);

  // Rolling ground height: baseline plus gentle hills, never above the sky.
  function groundY(x) {
    const h = hills(x);
    return FLIGHT.groundY - 40 - h * HILL_AMP + Math.sin(x / 1400) * 18;
  }

  // Patchwork fields along the ground.
  const fieldList = [];
  for (let x = 200; x < WORLD_LENGTH - 400; x += 260 + rand() * 160) {
    const w = 200 + rand() * 160;
    const tones = ['fieldA', 'fieldB', 'fieldC', 'fieldD'];
    fieldList.push({ x, w, tone: tones[Math.floor(rand() * tones.length)], tilt: (rand() - 0.5) * 0.2 });
  }

  // One river winding across the world, drawn as a band on the ground.
  const riverX = 2600 + rand() * 1200;
  const riverW = 130 + rand() * 60;

  // Houses and trees sprinkled near the ground line, kept clear of runways.
  const houses = [];
  const trees = [];
  for (let x = 500; x < WORLD_LENGTH - 500; x += 90 + rand() * 130) {
    if (Math.abs(x - riverX) < riverW) continue;
    const r = rand();
    if (r < 0.16) houses.push({ x, s: 0.8 + rand() * 0.5, roof: rand() < 0.5 });
    else if (r < 0.55) trees.push({ x, s: 0.7 + rand() * 0.9 });
  }

  // Runways: mission 1 starts on one; later missions end on one.
  const runways = [];
  const startRunway = { x: 350, w: 620, name: 'MARAWA FIELD' };
  runways.push(startRunway);
  if (mission.runways > 0) {
    runways.push({ x: WORLD_LENGTH - 1150, w: 700, name: 'CORAL STRIP' });
  }

  // Rings: golden hoops strung along the route, at varied heights — always
  // high enough above the ground that the hoop clears the hills. On a
  // runway mission the rings end early, leaving room for a final approach.
  const rings = [];
  const ringCount = mission.rings;
  const ringSpan = mission.runways > 0 ? WORLD_LENGTH - 4200 : WORLD_LENGTH - 2600;
  for (let i = 0; i < ringCount; i++) {
    const t = (i + 1) / (ringCount + 1);
    const x = 1400 + t * ringSpan;
    const ceiling = groundY(x) - 110;
    const y = Math.min(180 + rand() * 260, ceiling);
    rings.push({ x, y, r: 52, passed: false, index: i + 1 });
  }

  // Clouds: drifting puffs in two parallax layers.
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    clouds.push({
      x: rand() * WORLD_LENGTH,
      y: 40 + rand() * 220,
      s: 0.6 + rand() * 1.1,
      layer: rand() < 0.5 ? 0 : 1,
      drift: 4 + rand() * 8,
    });
  }

  // A little harbour town near the far runway for a recognisable landmark.
  const town = { x: WORLD_LENGTH - 1900, houses: 9 };

  return {
    seed: mission.seed,
    night: !!mission.night,
    groundY,
    hills,
    fields: fieldList,
    riverX,
    riverW,
    houses,
    trees,
    runways,
    rings,
    clouds,
    town,
    startX: startRunway.x + startRunway.w / 2,
    startY: groundY(startRunway.x + startRunway.w / 2) - 46,
    length: WORLD_LENGTH,
  };
}

// Next ring the pilot still has to fly through, or null.
export function nextRing(world) {
  return world.rings.find((r) => !r.passed) ?? null;
}

// Distance and direction to the next objective, for the HUD arrow.
export function objectiveHint(world, px, py) {
  const ring = nextRing(world);
  if (ring) return { kind: 'ring', x: ring.x, y: ring.y, label: `RING ${ring.index}/${world.rings.length}` };
  const end = world.runways[world.runways.length - 1];
  if (end) return { kind: 'runway', x: end.x + end.w / 2, y: world.groundY(end.x + end.w / 2), label: `LAND: ${end.name}` };
  return { kind: 'done', x: px, y: py, label: 'ROUTE COMPLETE' };
}
