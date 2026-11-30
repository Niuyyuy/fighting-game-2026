// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and match over. A ?shot=start|fight|special|end query stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BLOCK,
  EVENT_HIT,
  EVENT_KO,
  EVENT_MATCH,
  createWorld,
  resetMatch,
  tickAmbient,
  updateWorld,
} from './world.js';
import { createInput } from './input.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';
import { playBell, playBlock, playHit, playJump, playKo, playSpecial, playSwing, unlockAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** localStorage key for how many matches have been fought to the end. */
const MATCHES_KEY = 'ladle-cleaver-matches';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readMatches() {
  try {
    return Number.parseInt(window.localStorage.getItem(MATCHES_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveMatches(value) {
  try {
    window.localStorage.setItem(MATCHES_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the count then lasts this visit only.
  }
}

/** Play the sounds an update's events call for. */
function playEvents(events) {
  if (events & EVENT_HIT) playHit();
  if (events & EVENT_BLOCK) playBlock();
  if (events & 32) playJump();
  if (events & 64) playSpecial();
  if (events & 128) playSwing();
  if (events & 256) playBell();
  if (events & EVENT_KO) playKo();
}

/** The one-line announcement screen readers hear. */
function announce(screen) {
  const [one, two] = world.fighters;
  if (screen === SCREEN_TITLE) {
    status.textContent = 'Ladle and Cleaver, night market duel. Press Enter to fight.';
    return;
  }
  if (screen === SCREEN_OVER) {
    status.textContent = `${world.banner} ${one.name} ${one.roundsWon}, ${two.name} ${two.roundsWon}. Press R for a rematch.`;
    return;
  }
  status.textContent =
    `Round ${world.round}. ${one.name} ${one.health} health, ${two.name} ${two.health} health, ` +
    `${Math.ceil(world.timeLeft)} seconds left.`;
}

/** Whether a click at logical (x, y) hits the centred button of its screen. */
function onButton(click, y, height) {
  return (
    click.x >= 490 && click.x <= 790 && click.y >= y && click.y <= y + height
  );
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, readMatches());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let matches = readMatches();
  let accumulator = 0;
  let last = performance.now();
  announce(screen);

  function startFight() {
    unlockAudio();
    resetMatch(world);
    screen = SCREEN_PLAY;
    announce(screen);
  }

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;
    const state = input.read();

    if (screen === SCREEN_TITLE) {
      if (state.confirm || state.clicks.length > 0) startFight();
      while (accumulator >= STEP) {
        tickAmbient(world, STEP);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      if (state.pause) {
        screen = SCREEN_PAUSED;
        announce(screen);
      } else {
        // Pressed keys fire on the first step only; held keys stay down for
        // every step this frame, so a tap is never read twice.
        let stepState = state;
        while (accumulator >= STEP) {
          const events = updateWorld(world, stepState, STEP);
          playEvents(events);
          stepState = {
            one: { held: state.one.held, pressed: {} },
            two: { held: state.two.held, pressed: {} },
          };
          if (events & EVENT_MATCH) {
            matches += 1;
            saveMatches(matches);
            screen = SCREEN_OVER;
            announce(screen);
          }
          accumulator -= STEP;
          if (screen !== SCREEN_PLAY) break;
        }
        // The clock and health change without a step boundary: announce
        // sparingly, once a second, so the live region stays quiet.
        if (Math.floor(now / 1000) !== Math.floor((now - elapsed * 1000) / 1000)) announce(screen);
      }
    } else if (screen === SCREEN_PAUSED) {
      if (state.pause || state.clicks.length > 0) {
        screen = SCREEN_PLAY;
        announce(screen);
      }
    } else if (screen === SCREEN_OVER) {
      const clicked = state.clicks.some((click) => onButton(click, 440, 64));
      if (state.rematch || state.confirm || clicked) startFight();
    }

    renderer.draw(world, screen, matches);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
