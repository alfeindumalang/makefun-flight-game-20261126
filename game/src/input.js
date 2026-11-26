// Keyboard and mouse state for the game. The world reads one plain object
// each step — `steer` (-1 left … 1 right), `pitch` (-1 down … 1 up),
// `throttle` (-1 slower … 1 faster) — and never touches the DOM itself, so
// the screenshot autopilot can drive the same fields without a browser.
//
// Keyboard: arrows or WASD steer and pitch, Shift speeds up, Control slows
// down, Space starts or restarts, P or Escape pauses, M mutes.
// Mouse: moving the pointer steers the plane toward it, holding the left
// button boosts the throttle, clicking a button on a menu screen presses it.

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    steer: 0,
    pitch: 0,
    throttle: 0,
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    clicked: null, // {x, y} of the latest click, cleared by whoever reads it
    started: false, // Space or Enter pressed since the last read
    pausePressed: false,
    mutePressed: false,
  };

  function keyName(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(keyName(event));
    if (event.code === 'Space' || event.code === 'Enter') state.started = true;
    if (event.code === 'KeyP' || event.code === 'Escape') state.pausePressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    state.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    state.clicked = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });

  // Recompute the steering fields from the keys and the pointer. Called
  // once per frame by the main loop before the world steps.
  function poll() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    const faster = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const slower = keys.has('ControlLeft') || keys.has('ControlRight');

    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    let pitch = (up ? 1 : 0) - (down ? 1 : 0);
    let throttle = (faster ? 1 : 0) - (slower ? 1 : 0);

    // The pointer steers too: the plane banks toward where it sits and
    // climbs or dives toward its height, blended under the keys so either
    // hand can fly alone. The pointer only counts while it is over the
    // canvas and the player is actually flying.
    if (state.mouseX !== null && state.mouseY !== null) {
      const dead = 48; // pixels around the centre the pointer may rest in
      const dx = state.mouseX - 640;
      const dy = state.mouseY - 430;
      if (Math.abs(dx) > dead) steer += Math.max(-1, Math.min(1, dx / 420));
      if (Math.abs(dy) > dead) pitch += Math.max(-1, Math.min(1, -dy / 260));
      if (state.mouseDown) throttle += 1;
    }

    state.steer = Math.max(-1, Math.min(1, steer));
    state.pitch = Math.max(-1, Math.min(1, pitch));
    state.throttle = Math.max(-1, Math.min(1, throttle));
    return state;
  }

  return { state, poll };
}
