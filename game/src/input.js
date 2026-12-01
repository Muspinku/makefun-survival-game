// Embervale — keyboard and mouse.
// One clear job: turn keys and clicks into one tidy input state the game
// loop reads, and remember what was just pressed (not merely held).

export function makeInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    space: false,
    mouseX: 0, mouseY: 0, mouseDown: false,
    pressed: new Set(),
    clickedAt: null,
  };
  const keys = new Map([
    ['KeyW', 'up'], ['ArrowUp', 'up'],
    ['KeyS', 'down'], ['ArrowDown', 'down'],
    ['KeyA', 'left'], ['ArrowLeft', 'left'],
    ['KeyD', 'right'], ['ArrowRight', 'right'],
  ]);
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const dir = keys.get(e.code);
    if (dir) input[dir] = true;
    if (e.code === 'Space') input.space = true;
    if (!e.repeat) input.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const dir = keys.get(e.code);
    if (dir) input[dir] = false;
    if (e.code === 'Space') input.space = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - r.left;
    input.mouseY = e.clientY - r.top;
    input.mouseDown = true;
    input.clickedAt = { x: input.mouseX, y: input.mouseY };
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}

/** Was `code` pressed since the last frame? Consumes the press. */
export function wasPressed(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

/** Clear presses consumed by menus so they do not leak into play. */
export function clearPresses(input) {
  input.pressed.clear();
  input.clickedAt = null;
}
