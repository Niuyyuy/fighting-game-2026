// The screenshot scenes behind ?shot=start|fight|special|end. Each one plays
// the real rules forward from a fresh world with scripted inputs for a fixed
// number of steps, so the frame is what a real fight looks like and the same
// seed always gives the same frame. Nothing is posed by hand: the walk, the
// punch, the special and the knockout all go through updateWorld.

import { STEP } from './config.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, updateWorld } from './world.js';

const IDLE = { held: {}, pressed: {} };
const WALK_RIGHT = { held: { right: true }, pressed: {} };

/** A two-player input with player one holding `held` and pressing `pressed`. */
function inputFor(held, pressed) {
  return { one: { held, pressed }, two: IDLE };
}

/** Step the world `count` times with the same scripted input. */
function stepMany(world, input, count) {
  for (let i = 0; i < count; i += 1) updateWorld(world, input, STEP);
}

/** Walk player one up to the other chef, then stop. */
function walkIntoRange(world) {
  for (let step = 0; step < 240; step += 1) {
    const [one, two] = world.fighters;
    // A punch reaches at 104 centre to centre; stop just inside it.
    if (Math.abs(two.x - one.x) <= 100) break;
    updateWorld(world, inputFor({ right: true }, {}), STEP);
  }
}

/**
 * Set `world` to the named scene (start, fight, special or end; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'fight' && name !== 'special' && name !== 'end') {
    // Title: both chefs on their marks, the market behind them, nothing moves.
    stepMany(world, { one: IDLE, two: IDLE }, 30);
    return { screen: 'title' };
  }
  if (name === 'fight') {
    // Mid-round: Mira walks in and lands a punch — Danu recoils in a burst
    // of sparks, his health bar already dented, the clock running.
    stepMany(world, { one: IDLE, two: IDLE }, 100);
    walkIntoRange(world);
    updateWorld(world, inputFor({}, { punch: true }), STEP);
    stepMany(world, { one: IDLE, two: IDLE }, 6);
    return { screen: 'play' };
  }
  if (name === 'special') {
    // The special: Mira's ladle whirls up in flame and catches Danu flush.
    stepMany(world, { one: IDLE, two: IDLE }, 100);
    walkIntoRange(world);
    updateWorld(world, inputFor({}, { special: true }), STEP);
    stepMany(world, { one: IDLE, two: IDLE }, 14);
    return { screen: 'play' };
  }
  // End: Mira fights the round out for real — kick after kick until Danu
  // drops, the K.O. banner up and Mira standing over him.
  stepMany(world, { one: IDLE, two: IDLE }, 100);
  for (let step = 0; step < 3000; step += 1) {
    const [one, two] = world.fighters;
    if (world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END) break;
    if (world.phase !== PHASE_FIGHT) {
      updateWorld(world, { one: IDLE, two: IDLE }, STEP);
      continue;
    }
    const gap = Math.abs(two.x - one.x);
    if (one.state === 'idle' || one.state === 'walk') {
      // A kick reaches at 132 centre to centre; swing just inside it.
      if (gap <= 128) updateWorld(world, inputFor({}, { kick: true }), STEP);
      else updateWorld(world, inputFor({ right: true }, {}), STEP);
    } else {
      updateWorld(world, { one: IDLE, two: IDLE }, STEP);
    }
  }
  return { screen: 'play' };
}
