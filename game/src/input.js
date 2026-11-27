// Sky Courier — keyboard and mouse input.
// One clear job: turn keys and the pointer into one control object the
// physics step reads, and expose the menu keys the game loop needs.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    pitchUp: false,
    pitchDown: false,
    throttleUp: false,
    throttleDown: false,
    brake: false,
    // -1..1 steering from the mouse: where the pointer sits above/below
    // the plane, or null when the mouse is not steering.
    mouseSteer: null,
    mouseX: 0,
    mouseY: 0,
    clicked: false,
    pressed: new Set(), // keys pressed since last consume
  };

  function key(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(e.code);
    keys.add(e.code);
    sync();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.clicked = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerup', () => {
    input.clicked = false;
  });

  function sync() {
    input.pitchUp = keys.has('KeyA') || keys.has('ArrowLeft');
    input.pitchDown = keys.has('KeyD') || keys.has('ArrowRight');
    input.throttleUp = keys.has('KeyW') || keys.has('ArrowUp');
    input.throttleDown = keys.has('KeyS') || keys.has('ArrowDown');
    input.brake = keys.has('KeyB') || keys.has('Space');
  }

  // Mouse steering: hold the pointer and the plane follows its height.
  // Called each frame with the plane's screen position.
  input.updateMouseSteer = function updateMouseSteer(planeScreenY) {
    if (!input.clicked) {
      input.mouseSteer = null;
      return;
    }
    const dy = input.mouseY - planeScreenY;
    input.mouseSteer = Math.max(-1, Math.min(1, dy / 220));
  };

  // True once if the key was pressed since the last check.
  input.wasPressed = function wasPressed(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };
  input.clearPressed = function clearPressed() {
    input.pressed.clear();
  };

  return input;
}
