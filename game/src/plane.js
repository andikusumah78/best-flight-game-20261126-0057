// Sky Courier — the aeroplane: state, physics and scoring events.
// One clear job: how the plane moves, stalls, lands and crashes, and what
// the pilot earns for flying it well.
import { FLIGHT, SCORE } from './config.js';
import { nextRing } from './world.js';

export function newPlane(world, mission) {
  return {
    x: world.startX,
    y: world.startY,
    // Pitch in radians: 0 = level, negative = nose up (screen y is down).
    pitch: 0,
    speed: 0,
    throttle: 0.55,
    fuel: mission.fuel,
    heading: 90, // degrees, east along the route
    score: 0,
    ringsHit: 0,
    combo: 0,
    state: 'ready', // ready | flying | landed | crashed | done
    crashReason: '',
    landQuality: '',
    time: 0,
    propAngle: 0,
    bank: 0,
    verticalSpeed: 0,
    lastRingAt: -99,
    message: '',
    messageAt: 0,
  };
}

export function resetPlane(world, mission) {
  return newPlane(world, mission);
}

// One physics step. `ctl` is {pitchUp, pitchDown, throttleUp, throttleDown,
// brake, mouseSteer} from input.js. Returns an event string or ''.
export function stepPlane(plane, world, ctl, dt) {
  if (plane.state !== 'flying') return '';
  plane.time += dt;

  // Throttle: W/S or Up/Down adjust it; it decays toward the lever setting.
  if (ctl.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.6);
  if (ctl.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.6);
  if (ctl.brake) plane.throttle = Math.max(0, plane.throttle - dt * 1.4);

  // Pitch: A/D or Left/Right; mouse drag steers toward the pointer.
  let pitchInput = 0;
  if (ctl.pitchUp) pitchInput -= 1;
  if (ctl.pitchDown) pitchInput += 1;
  if (ctl.mouseSteer !== null) {
    pitchInput += Math.max(-1, Math.min(1, ctl.mouseSteer * 2.2));
  }
  plane.pitch += pitchInput * FLIGHT.pitchRate * dt;
  plane.pitch = Math.max(-1.1, Math.min(1.1, plane.pitch));
  // Hands off the stick, the Kite gently levels itself: full steering
  // keeps full authority, a light touch keeps most of the damping.
  const damping = 1.1 * (1 - Math.min(1, Math.abs(pitchInput)));
  plane.pitch -= plane.pitch * damping * dt;
  plane.bank = pitchInput * 0.5 + (plane.bank - pitchInput * 0.5) * Math.max(0, 1 - dt * 4);

  // Speed: thrust minus drag; climbing bleeds speed, diving gains it.
  const climb = -Math.sin(plane.pitch);
  plane.speed += (plane.throttle * FLIGHT.thrust - FLIGHT.drag * plane.speed * plane.speed * 0.02 - climb * 42) * dt;
  plane.speed = Math.max(0, Math.min(FLIGHT.maxSpeed, plane.speed));

  // Lift: fast enough and the wings hold you; slow and you sink.
  // Screen y grows downward, so a positive vertical speed is a descent:
  // nose-up pitch (negative) gives a negative, climbing, vertical speed.
  const lift = Math.min(1, plane.speed * FLIGHT.liftAtSpeed);
  const sinkRate = FLIGHT.gravity * (1 - lift);
  plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed * 0.95 + sinkRate * 0.9;
  plane.x += Math.cos(plane.pitch) * plane.speed * dt;
  plane.y += plane.verticalSpeed * dt;
  plane.propAngle += (4 + plane.throttle * 26) * dt;

  // Fuel burns with throttle; empty tank means gliding only.
  plane.fuel = Math.max(0, plane.fuel - plane.throttle * FLIGHT.fuelBurn * dt);
  if (plane.fuel <= 0 && plane.throttle > 0.15) plane.throttle = 0.15;

  // Heading drifts with pitch: nose up turns the compass a touch north.
  plane.heading = 90 - plane.pitch * 28;
  if (plane.heading < 0) plane.heading += 360;

  // Rings: fly through the hoop and it counts.
  const ring = nextRing(world);
  if (ring) {
    const dx = plane.x - ring.x;
    const dy = plane.y - ring.y;
    if (Math.hypot(dx, dy) < ring.r) {
      ring.passed = true;
      plane.ringsHit += 1;
      plane.combo += 1;
      const pts = SCORE.ring + SCORE.ringComboStep * (plane.combo - 1);
      plane.score += pts;
      plane.fuel = Math.min(100, plane.fuel + FLIGHT.fuelRingBonus);
      plane.message = `RING ${ring.index}  +${pts}`;
      plane.messageAt = plane.time;
      plane.lastRingAt = plane.time;
      return 'ring';
    }
  }

  // On a ring-only route the sortie is won the moment the last ring is
  // flown through — no dead flight home over the hills.
  if (!nextRing(world) && world.runways.length === 1) {
    plane.state = 'done';
    plane.score += Math.max(0, Math.round((300 - plane.time) * SCORE.timeBonusPerSec));
    return 'done';
  }

  // Past the end of the world the sortie is over: rings missed stay missed.
  if (plane.x > world.length - 100) {
    plane.state = 'done';
    if (!ring) plane.score += Math.max(0, Math.round((300 - plane.time) * SCORE.timeBonusPerSec));
    return 'done';
  }

  // Ground: check every runway first — a gentle touchdown on tarmac lands.
  const ground = world.groundY(plane.x);
  const onRunway = world.runways.some((r) => plane.x > r.x && plane.x < r.x + r.w);
  if (plane.y + 14 >= ground) {
    const descent = plane.verticalSpeed;
    const level = Math.abs(plane.pitch) < 0.28;
    if (onRunway && descent < 55 && plane.speed < 190 && level) {
      plane.state = 'landed';
      plane.y = ground - 14;
      plane.landQuality = descent < 22 && plane.speed < 130 ? 'perfect' : 'soft';
      plane.score += plane.landQuality === 'perfect' ? SCORE.landingPerfect : SCORE.landingSoft;
      return 'landed';
    }
    plane.state = 'crashed';
    plane.crashReason = onRunway
      ? 'Too fast on the runway — the Kite cartwheeled off the strip.'
      : 'Terrain strike — the Kite came down in the fields.';
    return 'crashed';
  }

  // Out of the skybox or past the world edge.
  if (plane.y < 20) {
    plane.y = 20;
    plane.pitch = Math.max(plane.pitch, 0);
  }
  if (plane.x < 60) plane.x = 60;
  return '';
}

// Stall warning for the HUD: true when the wings are barely holding on.
export function isStalling(plane) {
  return plane.state === 'flying' && plane.speed < FLIGHT.stallSpeed + 12;
}
