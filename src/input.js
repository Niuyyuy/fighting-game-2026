// The keyboard and the mouse, read as two players' controls. Each frame the
// game asks for `held` (still down) and `pressed` (went down this frame), so a
// tap is never lost between frames and a held key never re-triggers a punch.
// Clicks land on the canvas as {x, y} in logical pixels for the buttons.

import { VIEW } from './config.js';

const PLAYER_ONE = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

const PLAYER_TWO = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'KeyK',
  kick: 'KeyL',
  special: 'Semicolon',
};

/** Confirm / start / rematch, and pause. */
const SHARED = { confirm: 'Enter', pause: 'KeyP', rematch: 'KeyR' };

/** Read one player's keys out of the raw key sets. */
function readPlayer(map, down, pressed) {
  const out = { held: {}, pressed: {} };
  for (const [action, code] of Object.entries(map)) {
    out.held[action] = down.has(code);
    out.pressed[action] = pressed.has(code);
  }
  return out;
}

/**
 * Attach listeners to `canvas` and return the per-frame reader. `read()`
 * returns the two players plus shared keys and any clicks since the last
 * read; clicks are consumed, so a button never fires twice.
 */
export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const clicks = [];

  function onKey(event) {
    if (event.repeat) return;
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    down.add(event.code);
    pressed.add(event.code);
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    clicks.push({ x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY });
  }
  function onBlur() {
    down.clear();
    pressed.clear();
  }

  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    read() {
      const state = {
        one: readPlayer(PLAYER_ONE, down, pressed),
        two: readPlayer(PLAYER_TWO, down, pressed),
        confirm: pressed.has(SHARED.confirm),
        pause: pressed.has(SHARED.pause),
        rematch: pressed.has(SHARED.rematch),
        clicks: clicks.splice(0, clicks.length),
      };
      pressed.clear();
      return state;
    },
  };
}
