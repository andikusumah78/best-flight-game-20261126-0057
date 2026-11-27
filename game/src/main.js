// Sky Courier — game loop, screens and mission flow.
// One clear job: own the game state machine and drive update + render.
import { VIEW, MISSIONS, FLIGHT } from './config.js';
import { buildWorld } from './world.js';
import { newPlane, stepPlane } from './plane.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawFrame } from './render.js';
import { applyShot } from './shots.js';

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();

  const game = {
    missions: MISSIONS,
    selectedMission: 0,
    mission: MISSIONS[0],
    world: buildWorld(MISSIONS[0]),
    plane: null,
    screen: 'title', // title | mission | flying | landed | crashed | done
    time: 0,
    frozen: false,
  };
  game.plane = newPlane(game.world, game.mission);

  function loadMission(index) {
    game.selectedMission = index;
    game.mission = MISSIONS[index];
    game.world = buildWorld(game.mission);
    game.plane = newPlane(game.world, game.mission);
    game.screen = 'mission';
    game.time = 0;
  }

  function takeOff() {
    game.plane.state = 'flying';
    game.plane.speed = 95;
    game.screen = 'flying';
    audio.unlock();
  }

  function restart() {
    game.world = buildWorld(game.mission);
    game.plane = newPlane(game.world, game.mission);
    game.screen = 'mission';
    game.time = 0;
  }

  // Screenshot staging: ?shot=N freezes a composed frame.
  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  if (shotParam) {
    const n = Number(shotParam);
    loadMission(1); // Island Hop: rings + a far runway in one world
    const caption = applyShot(game, n);
    if (caption) {
      document.title = `Sky Courier — shot ${n}`;
      // One render, then sit still: the frame is frozen for capture.
      drawFrame(ctx, game);
      return { game, input, audio };
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.frozen) game.time += dt;

    if (input.wasPressed('KeyM')) {
      const muted = audio.toggleMute();
      game.muteNote = muted ? 'Muted' : 'Sound on';
    }

    if (game.screen === 'title') {
      if (input.wasPressed('ArrowDown')) game.selectedMission = (game.selectedMission + 1) % MISSIONS.length;
      if (input.wasPressed('ArrowUp')) game.selectedMission = (game.selectedMission - 1 + MISSIONS.length) % MISSIONS.length;
      if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter')) {
        audio.unlock();
        audio.click();
        loadMission(game.selectedMission);
      }
      if (input.clicked) {
        // Click a mission row to pick it.
        const my = input.mouseY;
        const idx = Math.floor((my - 378) / 62);
        if (idx >= 0 && idx < MISSIONS.length) {
          audio.unlock();
          audio.click();
          loadMission(idx);
        }
        input.clicked = false;
      }
    } else if (game.screen === 'mission') {
      if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter')) takeOff();
      if (input.wasPressed('Escape')) game.screen = 'title';
      if (input.clicked) {
        takeOff();
        input.clicked = false;
      }
    } else if (game.screen === 'flying') {
      input.updateMouseSteer(380);
      const event = stepPlane(game.plane, game.world, input, dt);
      if (event === 'ring') audio.ring();
      if (event === 'landed') {
        audio.land();
        game.screen = 'landed';
      }
      if (event === 'crashed') {
        audio.crash();
        game.screen = 'crashed';
      }
      if (event === 'done') {
        audio.land();
        game.screen = 'done';
      }
      audio.setEngine(game.plane.throttle, game.plane.speed, true);
      if (input.wasPressed('KeyR')) restart();
    } else if (game.screen === 'landed' || game.screen === 'done' || game.screen === 'crashed') {
      audio.setEngine(0, 0, false);
      if (input.wasPressed('KeyR')) restart();
      if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter')) {
        if (game.screen === 'crashed') {
          game.screen = 'title';
        } else {
          loadMission((game.selectedMission + 1) % MISSIONS.length);
        }
      }
    }

    drawFrame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { game, input, audio };
}

// Boot when the page loads.
const canvas = document.getElementById('game');
if (canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  startGame(canvas);
}
