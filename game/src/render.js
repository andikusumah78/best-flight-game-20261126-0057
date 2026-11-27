// Sky Courier — everything on screen: sky, terrain, plane, HUD, screens.
// One clear job: draw one frame of the game from its state, nothing else.
import { VIEW, PALETTE, FLIGHT } from './config.js';
import { objectiveHint } from './world.js';

const CAM_X = 420; // plane's fixed screen x in the chase view
const CAM_Y = 380; // plane's fixed screen y

// Camera: follows the plane, clamped so the world edges stay in frame.
export function cameraFor(plane) {
  const x = Math.max(0, Math.min(plane.x - CAM_X, 12000 - VIEW.width));
  const y = Math.max(-60, Math.min(plane.y - CAM_Y, 240));
  return { x, y };
}

function skyGradient(ctx, night) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (night) {
    g.addColorStop(0, '#0b1530');
    g.addColorStop(0.55, '#1d2f55');
    g.addColorStop(1, '#3a4a6b');
  } else {
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSun(ctx, cam, night) {
  if (night) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(1080 - cam.x * 0.02, 90, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244,241,222,0.25)';
    ctx.beginPath();
    ctx.arc(1080 - cam.x * 0.02, 90, 44, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sx = 1060 - cam.x * 0.02;
  const sy = 86;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.9)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, world, cam) {
  for (const c of world.clouds) {
    const px = c.x - cam.x * (c.layer === 0 ? 0.35 : 0.6);
    const wrapped = ((px % (VIEW.width + 400)) + VIEW.width + 400) % (VIEW.width + 400) - 200;
    const py = c.y - cam.y * 0.4;
    const s = c.s;
    ctx.fillStyle = world.night ? 'rgba(190, 205, 230, 0.55)' : 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(wrapped, py, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(wrapped - 34 * s, py + 6 * s, 36 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(wrapped + 36 * s, py + 5 * s, 40 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Far mountain ridges, drawn as soft silhouettes behind the hills.
function drawRidge(ctx, world, cam) {
  // Distant pale ridge.
  ctx.fillStyle = world.night ? '#26355c' : '#8fb4d8';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let sx = 0; sx <= VIEW.width; sx += 40) {
    const wx = sx + cam.x * 0.55;
    const y = 470 - world.hills(wx * 1.7) * 150 - cam.y * 0.5;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  // Nearer green ridge, so the horizon reads as layered land, not haze.
  ctx.fillStyle = world.night ? '#243d2e' : '#6fae7a';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let sx = 0; sx <= VIEW.width; sx += 40) {
    const wx = sx + cam.x * 0.7;
    const y = 540 - world.hills(wx * 2.3 + 500) * 110 - cam.y * 0.6;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

// Near ground: rolling hill profile filled down to the bottom of the screen.
function drawGround(ctx, world, cam) {
  ctx.fillStyle = world.night ? '#2c4630' : PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(-4, VIEW.height + 4);
  for (let sx = -4; sx <= VIEW.width + 4; sx += 16) {
    const wx = sx + cam.x;
    ctx.lineTo(sx, world.groundY(wx) - cam.y);
  }
  ctx.lineTo(VIEW.width + 4, VIEW.height + 4);
  ctx.closePath();
  ctx.fill();

  // Patchwork fields sitting on the hill line, following the ground curve.
  for (const f of world.fields) {
    const sx0 = f.x - cam.x;
    if (sx0 + f.w < -40 || sx0 > VIEW.width + 40) continue;
    ctx.fillStyle = PALETTE[f.tone];
    ctx.globalAlpha = world.night ? 0.55 : 0.9;
    ctx.beginPath();
    ctx.moveTo(sx0, world.groundY(f.x) - cam.y - 4);
    for (let sx = sx0; sx <= sx0 + f.w; sx += 16) {
      ctx.lineTo(sx, world.groundY(sx + cam.x) - cam.y - 4);
    }
    for (let sx = sx0 + f.w; sx >= sx0; sx -= 16) {
      ctx.lineTo(sx, world.groundY(sx + cam.x) - cam.y + 26);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The river: a blue band where it crosses the ground.
  const rx = world.riverX - cam.x;
  if (rx > -200 && rx < VIEW.width + 200) {
    const gy = world.groundY(world.riverX) - cam.y;
    ctx.fillStyle = world.night ? '#2c5f8a' : PALETTE.river;
    ctx.beginPath();
    ctx.moveTo(rx - world.riverW / 2, gy + 2);
    ctx.lineTo(rx + world.riverW / 2, gy + 2);
    ctx.lineTo(rx + world.riverW / 2 + 30, VIEW.height);
    ctx.lineTo(rx - world.riverW / 2 - 30, VIEW.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx - 10, gy + 40);
    ctx.quadraticCurveTo(rx + 20, gy + 90, rx - 5, gy + 150);
    ctx.stroke();
  }
}

function drawRunways(ctx, world, cam) {
  for (const r of world.runways) {
    const sx = r.x - cam.x;
    if (sx + r.w < 0 || sx > VIEW.width) continue;
    const gy = world.groundY(r.x + r.w / 2) - cam.y;
    ctx.fillStyle = PALETTE.runway;
    ctx.fillRect(sx, gy - 4, r.w, 14);
    // Centre dashes.
    ctx.fillStyle = PALETTE.runwayLine;
    for (let x = sx + 24; x < sx + r.w - 24; x += 64) {
      ctx.fillRect(x, gy + 1, 34, 4);
    }
    // Threshold bars and edge lights.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 8, gy - 2, 10, 10);
    ctx.fillRect(sx + r.w - 18, gy - 2, 10, 10);
    for (let x = sx + 10; x < sx + r.w; x += 70) {
      ctx.fillStyle = world.night ? '#7dff9a' : '#ffe98a';
      ctx.beginPath();
      ctx.arc(x, gy - 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Name painted beside the strip.
    ctx.fillStyle = world.night ? '#cfe0ff' : '#2c3a2c';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.name, sx + 14, gy - 18);
  }
}

function drawScenery(ctx, world, cam) {
  for (const t of world.trees) {
    const sx = t.x - cam.x;
    if (sx < -20 || sx > VIEW.width + 20) continue;
    const gy = world.groundY(t.x) - cam.y;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(sx - 2, gy - 16 * t.s, 4, 16 * t.s);
    ctx.fillStyle = world.night ? '#1f5c2e' : PALETTE.tree;
    ctx.beginPath();
    ctx.arc(sx, gy - 22 * t.s, 12 * t.s, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const h of world.houses) {
    const sx = h.x - cam.x;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    const gy = world.groundY(h.x) - cam.y;
    const w = 34 * h.s;
    const hh = 24 * h.s;
    ctx.fillStyle = PALETTE.houseWall;
    ctx.fillRect(sx - w / 2, gy - hh, w, hh);
    ctx.fillStyle = PALETTE.houseRoof;
    ctx.beginPath();
    ctx.moveTo(sx - w / 2 - 4, gy - hh);
    ctx.lineTo(sx, gy - hh - 14 * h.s);
    ctx.lineTo(sx + w / 2 + 4, gy - hh);
    ctx.closePath();
    ctx.fill();
    // Lit windows at night, dark by day.
    ctx.fillStyle = world.night ? '#ffd76a' : '#3a4a5a';
    ctx.fillRect(sx - w / 4 - 4, gy - hh + 8, 8, 8);
    ctx.fillRect(sx + w / 4 - 4, gy - hh + 8, 8, 8);
  }
  // Harbour town silhouette near the far runway.
  const tx = world.town.x - cam.x;
  if (tx > -300 && tx < VIEW.width + 300) {
    const gy = world.groundY(world.town.x) - cam.y;
    ctx.fillStyle = world.night ? '#1d2f55' : '#5a6b7a';
    for (let i = 0; i < world.town.houses; i++) {
      const hx = tx + i * 26 - 110;
      const hh = 26 + ((i * 37) % 30);
      ctx.fillRect(hx, gy - hh, 20, hh);
      if (world.night) {
        ctx.fillStyle = '#ffd76a';
        ctx.fillRect(hx + 5, gy - hh + 8, 5, 5);
        ctx.fillStyle = '#1d2f55';
      }
    }
  }
}

function drawRings(ctx, world, cam, time) {
  for (const ring of world.rings) {
    const sx = ring.x - cam.x;
    const sy = ring.y - cam.y;
    if (sx < -120 || sx > VIEW.width + 120) continue;
    if (ring.passed) {
      ctx.globalAlpha = 0.25;
    }
    const pulse = 1 + Math.sin(time * 3 + ring.index) * 0.04;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(pulse, pulse);
    ctx.lineWidth = 9;
    ctx.strokeStyle = ring.passed ? '#9aa5b1' : PALETTE.ring;
    ctx.beginPath();
    ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ring.passed ? '#6b7683' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, ring.r - 8, 0, Math.PI * 2);
    ctx.stroke();
    if (!ring.passed) {
      ctx.fillStyle = '#7a5b00';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ring.index), 0, 1);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// The Kite: a little red prop plane in side profile, with lit windows.
function drawPlane(ctx, plane, night) {
  ctx.save();
  ctx.translate(CAM_X, CAM_Y);
  ctx.scale(1.22, 1.22);
  ctx.rotate(plane.pitch * 0.9);
  ctx.rotate(plane.bank * 0.35);

  // Tail wing and fin.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-52, -4);
  ctx.lineTo(-72, -18);
  ctx.lineTo(-64, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-48, -26);
  ctx.lineTo(-58, -2);
  ctx.lineTo(-44, -2);
  ctx.closePath();
  ctx.fill();

  // Main wing (upper, toward viewer) and lower wing.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(26, -46);
  ctx.lineTo(34, -40);
  ctx.lineTo(12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-2, 8);
  ctx.lineTo(22, 30);
  ctx.lineTo(30, 24);
  ctx.lineTo(10, 6);
  ctx.closePath();
  ctx.fill();

  // Fuselage.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-58, -6);
  ctx.quadraticCurveTo(-30, -20, 8, -14);
  ctx.quadraticCurveTo(48, -10, 58, 0);
  ctx.quadraticCurveTo(48, 10, 6, 12);
  ctx.quadraticCurveTo(-32, 12, -58, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-30, -16, 70, 4);

  // Lit cockpit windows.
  ctx.fillStyle = night ? '#ffe9a8' : PALETTE.planeGlass;
  ctx.beginPath();
  ctx.moveTo(18, -12);
  ctx.lineTo(34, -11);
  ctx.lineTo(30, -2);
  ctx.lineTo(16, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -12);
  ctx.lineTo(14, -12);
  ctx.lineTo(12, -3);
  ctx.lineTo(2, -3);
  ctx.closePath();
  ctx.fill();

  // Registration and courier stripe.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SKY-7', -18, 7);

  // Spinning propeller.
  ctx.save();
  ctx.translate(60, -1);
  ctx.rotate(plane.propAngle);
  ctx.fillStyle = 'rgba(40, 40, 40, 0.75)';
  ctx.fillRect(-3, -34, 6, 68);
  ctx.fillRect(-34, -3, 68, 6);
  ctx.restore();
  ctx.fillStyle = '#2c2c2c';
  ctx.beginPath();
  ctx.arc(60, -1, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawObjectiveArrow(ctx, world, plane, cam) {
  const hint = objectiveHint(world, plane.x, plane.y);
  if (hint.kind === 'done') return;
  const sx = hint.x - cam.x;
  const sy = hint.y - cam.y;
  const dx = sx - CAM_X;
  const dy = sy - CAM_Y;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(dist, 300);
  const ax = CAM_X + (dx / dist) * clamped;
  const ay = CAM_Y + (dy / dist) * clamped - 70;
  const angle = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${hint.label}  ${Math.round(dist)}m`, ax, ay - 16);
}

// ---- HUD ----

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 210, 240, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawHud(ctx, plane, world, mission, elapsed) {
  const alt = Math.max(0, Math.round((660 - plane.y) * 3.2));
  const spd = Math.round(plane.speed);
  const hdg = Math.round(plane.heading);
  const vs = Math.round(-plane.verticalSpeed * 3);

  // Top bar: flight instruments, lit like a panel.
  hudPanel(ctx, 16, 14, 300, 64);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALTITUDE', 30, 32);
  ctx.fillText('SPEED', 130, 32);
  ctx.fillText('HEADING', 222, 32);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${alt} ft`, 30, 60);
  ctx.fillText(`${spd} kt`, 130, 60);
  ctx.fillText(`${String(hdg).padStart(3, '0')}°`, 222, 60);

  // Vertical speed + stall warning under the instruments.
  ctx.fillStyle = vs >= 0 ? PALETTE.hudGreen : PALETTE.hudAmber;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`V/S ${vs >= 0 ? '+' : ''}${vs} fpm`, 30, 96);
  if (plane.state === 'flying' && plane.speed < FLIGHT.stallSpeed + 12) {
    ctx.fillStyle = PALETTE.hudRed;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('⚠ STALL — THROTTLE UP', 150, 96);
  }

  // Mission + score, top right.
  hudPanel(ctx, VIEW.width - 316, 14, 300, 64);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(mission.name.toUpperCase(), VIEW.width - 30, 32);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${plane.score.toLocaleString()} pts`, VIEW.width - 30, 60);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudGreen;
  ctx.fillText(`RINGS ${plane.ringsHit}/${world.rings.length}   ${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`, VIEW.width - 30, 96);

  // Fuel gauge, bottom left.
  hudPanel(ctx, 16, VIEW.height - 92, 260, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 30, VIEW.height - 70);
  const fw = 200;
  ctx.fillStyle = '#1c2f45';
  ctx.fillRect(30, VIEW.height - 58, fw, 16);
  ctx.fillStyle = plane.fuel < 25 ? PALETTE.hudRed : plane.fuel < 55 ? PALETTE.hudAmber : PALETTE.hudGreen;
  ctx.fillRect(30, VIEW.height - 58, (fw * plane.fuel) / 100, 16);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.round(plane.fuel)}%`, 30, VIEW.height - 26);

  // Throttle lever, bottom left next to fuel.
  const tx = 300;
  hudPanel(ctx, tx, VIEW.height - 92, 90, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('THR', tx + 14, VIEW.height - 70);
  ctx.fillStyle = '#1c2f45';
  ctx.fillRect(tx + 40, VIEW.height - 62, 10, 44);
  const leverY = VIEW.height - 62 + 44 - plane.throttle * 44;
  ctx.fillStyle = PALETTE.hudGreen;
  ctx.fillRect(tx + 32, leverY - 4, 26, 8);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, tx + 56, VIEW.height - 26);

  // Artificial horizon, bottom centre.
  const hx = VIEW.width / 2;
  const hy = VIEW.height - 54;
  const hr = 38;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#3f7ec2';
  ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(plane.bank * 0.6);
  ctx.translate(0, plane.pitch * 60);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-hr, 0, hr * 2, hr * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-hr, 0);
  ctx.lineTo(hr, 0);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = PALETTE.hudAmber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy);
  ctx.lineTo(hx - 4, hy);
  ctx.moveTo(hx + 4, hy);
  ctx.lineTo(hx + 16, hy);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(180, 210, 240, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', hx, hy + hr + 14);

  // Compass tape, bottom right.
  hudPanel(ctx, VIEW.width - 316, VIEW.height - 92, 300, 76);
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('COMPASS', VIEW.width - 302, VIEW.height - 70);
  const cx = VIEW.width - 166;
  const cy = VIEW.height - 44;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const marks = [0, 45, 90, 135, 180, 225, 270, 315];
  for (const m of marks) {
    let d = ((m - plane.heading + 540) % 360) - 180;
    if (Math.abs(d) > 70) continue;
    const mx = cx + d * 1.6;
    ctx.fillText(m === 0 ? 'N' : m === 90 ? 'E' : m === 180 ? 'S' : m === 270 ? 'W' : String(m), mx, cy);
  }
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx - 6, cy - 36);
  ctx.lineTo(cx + 6, cy - 36);
  ctx.closePath();
  ctx.fill();

  // Ring toast message.
  if (plane.message && plane.time - plane.messageAt < 2.2) {
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plane.message, VIEW.width / 2, 150);
  }
}

function dimOverlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 12, 24, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function centreText(ctx, text, y, size, color, weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y);
}

// ---- Full frame ----

export function drawFrame(ctx, game) {
  const { world, plane, mission, screen, time } = game;
  const cam = cameraFor(plane);
  skyGradient(ctx, world.night);
  drawSun(ctx, cam, world.night);
  drawClouds(ctx, world, cam);
  drawRidge(ctx, world, cam);
  drawGround(ctx, world, cam);
  drawRunways(ctx, world, cam);
  drawScenery(ctx, world, cam);
  drawRings(ctx, world, cam, time);
  drawPlane(ctx, plane, world.night);

  // Cockpit frame: a soft vignette so the view reads as a cockpit.
  const vig = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95,
  );
  vig.addColorStop(0, 'rgba(8, 14, 26, 0)');
  vig.addColorStop(1, 'rgba(8, 14, 26, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  if (screen === 'title' || screen === 'mission') {
    dimOverlay(ctx, 0.55);
    centreText(ctx, 'SKY COURIER', 210, 84, '#ffffff');
    centreText(ctx, 'Island Run — a little prop plane, a long route, golden rings', 262, 24, '#cfe6ff', 'normal');
    if (screen === 'mission') {
      centreText(ctx, mission.name, 340, 40, PALETTE.hudAmber);
      wrapText(ctx, mission.brief, VIEW.width / 2, 390, 760, 26, 24, '#eaf6ff');
      centreText(ctx, `Rings: ${mission.rings}   Fuel: ${Math.round(mission.fuel)}%`, 480, 22, '#cfe6ff', 'normal');
      centreText(ctx, 'Press ENTER or click to take off', 560, 26, PALETTE.hudGreen);
    } else {
      centreText(ctx, 'Choose your sortie', 340, 30, PALETTE.hudAmber);
      game.missions.forEach((m, i) => {
        const y = 410 + i * 62;
        const sel = i === game.selectedMission;
        ctx.fillStyle = sel ? 'rgba(255, 201, 60, 0.25)' : 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.roundRect(VIEW.width / 2 - 330, y - 32, 660, 50, 10);
        ctx.fill();
        centreText(ctx, `${sel ? '▸ ' : ''}${i + 1}. ${m.name} — ${m.rings} rings, ${Math.round(m.fuel)}% fuel`, y, 24, sel ? '#ffffff' : '#cfe6ff');
      });
      centreText(ctx, '↑ ↓ to choose · ENTER to fly · M to mute', 640, 22, '#9fb8cc', 'normal');
    }
    centreText(ctx, 'W/S throttle · A/D pitch · hold mouse to steer · B brake · R restart', 700, 20, '#9fb8cc', 'normal');
    return;
  }

  if (screen === 'flying') {
    drawObjectiveArrow(ctx, world, plane, cam);
    drawHud(ctx, plane, world, mission, plane.time);
    return;
  }

  if (screen === 'landed' || screen === 'done') {
    drawHud(ctx, plane, world, mission, plane.time);
    dimOverlay(ctx, 0.35);
    const title = screen === 'done' ? 'ROUTE COMPLETE!' : plane.landQuality === 'perfect' ? 'PERFECT LANDING!' : 'TOUCHDOWN!';
    centreText(ctx, title, 210, 64, PALETTE.hudGreen);
    centreText(ctx, `Score ${plane.score.toLocaleString()} pts · Rings ${plane.ringsHit}/${world.rings.length} · Time ${Math.floor(plane.time / 60)}:${String(Math.floor(plane.time % 60)).padStart(2, '0')}`, 280, 26, '#ffffff');
    centreText(ctx, 'ENTER — next sortie · R — fly it again', 330, 24, '#cfe6ff', 'normal');
    return;
  }

  if (screen === 'crashed') {
    drawHud(ctx, plane, world, mission, plane.time);
    dimOverlay(ctx, 0.5);
    centreText(ctx, 'CRASHED', 200, 72, PALETTE.hudRed);
    centreText(ctx, plane.crashReason, 265, 24, '#ffffff');
    centreText(ctx, `Score ${plane.score.toLocaleString()} pts · Rings ${plane.ringsHit}/${world.rings.length}`, 315, 24, '#cfe6ff', 'normal');
    centreText(ctx, 'R — try again · ENTER — back to missions', 360, 24, '#cfe6ff', 'normal');
  }
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight, size, color) {
  ctx.fillStyle = color;
  ctx.font = `normal ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = w;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, cx, yy);
}
