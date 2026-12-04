// input.js — keyboard and mouse: the only two ways to fly Kestrel.
// WASD or arrows thrust; a click sets an autopilot course; keys fire the actions.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    click: null, // {x, y} in world coordinates, consumed by main.js
    pressed: new Set(), // keys pressed since the last frame (edge-triggered actions)
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) {
      input.keys.add(KEYMAP[e.code]);
      e.preventDefault();
    }
    if (e.code === 'Space') { input.pressed.add('scan'); e.preventDefault(); }
    if (e.code === 'KeyE') input.pressed.add('survey');
    if (e.code === 'KeyR') input.pressed.add('dock');
    if (e.code === 'KeyT') input.pressed.add('tow');
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) input.keys.delete(KEYMAP[e.code]);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('click', (e) => {
    // Clicks on HUD buttons are not canvas clicks; the canvas only sees open space.
    if (e.target !== canvas) return;
    input.click = { clientX: e.clientX, clientY: e.clientY };
  });

  return input;
}

// The thrust direction the held keys ask for, or null when no thrust key is down.
export function thrustDirection(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x === 0 && y === 0) return null;
  return Math.atan2(y, x);
}

export function takePressed(input, name) {
  if (!input.pressed.has(name)) return false;
  input.pressed.delete(name);
  return true;
}
