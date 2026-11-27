// Sky Courier — staged screenshot states.
// One clear job: `?shot=N` freezes the game in a composed frame so its
// maker can capture it. The same live code path, the same entities —
// just placed for the camera. Shot 1 is the cover.
import { FLIGHT } from './config.js';

// Apply a staged state to the live game object and freeze updates.
// Returns the shot's caption, or null when the shot number is unknown.
export function applyShot(game, n) {
  const { plane, world } = game;
  game.frozen = true;
  game.screen = 'flying';
  plane.state = 'flying';
  plane.time = 42 + n * 17;
  if (n === 1) {
    // Cover: the Kite banking toward a golden ring over patchwork fields,
    // Marawa Field's runway ahead, HUD lit.
    const ring = world.rings[1] ?? world.rings[0];
    world.rings[0].passed = true;
    plane.x = ring.x - 260;
    plane.y = ring.y + 60;
    plane.pitch = -0.22;
    plane.bank = 0.4;
    plane.speed = 168;
    plane.throttle = 0.78;
    plane.fuel = 82;
    plane.score = 1250;
    plane.ringsHit = 1;
    plane.combo = 1;
    plane.message = 'RING 1  +250';
    plane.messageAt = plane.time;
    return 'cover: banking for a ring over the fields, runway ahead';
  }
  if (n === 2) {
    // Low over the river at dusk speed: terrain, houses and trees below,
    // next ring dead ahead, throttle high.
    const ring = world.rings[3] ?? world.rings[0];
    world.rings[0].passed = true;
    world.rings[1].passed = true;
    world.rings[2].passed = true;
    plane.x = ring.x - 420;
    plane.y = world.groundY(ring.x - 420) - 130;
    plane.pitch = -0.05;
    plane.bank = -0.1;
    plane.speed = 205;
    plane.throttle = 0.92;
    plane.fuel = 64;
    plane.score = 2750;
    plane.ringsHit = 3;
    plane.combo = 3;
    plane.message = 'RING 3  +350';
    plane.messageAt = plane.time;
    return 'low pass over the river, ring dead ahead';
  }
  if (n === 3) {
    // On final approach to Coral Strip: runway lights ahead, gear down
    // attitude, slow and steady, fuel low.
    const runway = world.runways[world.runways.length - 1];
    for (const r of world.rings) r.passed = true;
    plane.x = runway.x - 500;
    plane.y = world.groundY(runway.x) - 190;
    plane.pitch = 0.12;
    plane.bank = 0;
    plane.speed = 118;
    plane.throttle = 0.42;
    plane.fuel = 31;
    plane.score = 4100;
    plane.ringsHit = world.rings.length;
    plane.combo = 0;
    plane.message = '';
    return 'final approach to Coral Strip, runway lights ahead';
  }
  if (n === 4) {
    // Touchdown: wheels on the tarmac, perfect landing, score tallied.
    const runway = world.runways[world.runways.length - 1];
    for (const r of world.rings) r.passed = true;
    plane.x = runway.x + 260;
    plane.y = world.groundY(runway.x + 260) - 14;
    plane.pitch = 0;
    plane.bank = 0;
    plane.speed = 96;
    plane.throttle = 0.18;
    plane.fuel = 24;
    plane.score = 5350;
    plane.ringsHit = world.rings.length;
    plane.state = 'landed';
    plane.landQuality = 'perfect';
    game.screen = 'landed';
    return 'perfect landing on Coral Strip';
  }
  return null;
}
