// The fight itself: two chefs, their states, the round clock and the match.
// No drawing and no browser here — step() advances one fixed step and returns
// what happened as bit flags, so the caller can play a sound or show a banner
// without the world knowing about screens. Deterministic: the same inputs
// from the same start always give the same fight.

import {
  BLOCK_CHIP,
  BLOCK_STUN,
  CHEFS,
  FIGHTER,
  GRAVITY,
  GROUND_Y,
  HIT_PUSH,
  JUMP_SPEED,
  MIN_GAP,
  MOVES,
  ROUND_TIME,
  ROUNDS_TO_WIN,
  SPECIAL_COOLDOWN,
  STEP,
  VIEW,
  WALK_SPEED,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

/** A fresh fighter standing at `x`, facing `facing` (1 right, -1 left). */
function createFighter(index, x, facing) {
  return {
    index,
    chef: CHEFS[index],
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    health: 100,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    attackFrame: 0,
    hitDone: false,
    blocking: false,
    onGround: true,
    specialReadyIn: 0,
    flash: 0,
    ko: false,
  };
}

/** A fresh match: round 1, both chefs at full health, intro banner up. */
export function createWorld(random) {
  const world = {
    random,
    fighters: [createFighter(0, 330, 1), createFighter(1, 950, -1)],
    phase: PHASE_INTRO,
    phaseTime: 0,
    round: 1,
    timeLeft: ROUND_TIME,
    timerAcc: 0,
    winner: null,
    roundWinner: null,
    particles: [],
    floaters: [],
    banner: 'ROUND 1',
    bannerSub: 'First to win 2 rounds takes the stall',
  };
  return world;
}

/** Put both chefs back on their marks for a new round, health restored. */
function resetRound(world) {
  for (const [index, fighter] of world.fighters.entries()) {
    const fresh = createFighter(index, index === 0 ? 330 : 950, index === 0 ? 1 : -1);
    fresh.roundsWon = fighter.roundsWon;
    world.fighters[index] = fresh;
  }
  world.timeLeft = ROUND_TIME;
  world.timerAcc = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  world.roundWinner = null;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = 'First to win 2 rounds takes the stall';
}

/** Start a whole new match from round 1. */
export function resetMatch(world) {
  world.round = 1;
  world.winner = null;
  for (const fighter of world.fighters) fighter.roundsWon = 0;
  resetRound(world);
  world.phase = PHASE_INTRO;
  world.phaseTime = 0;
}

/** A burst of sparks at (x, y): `count` embers flying out, seeded. */
function spawnSparks(world, x, y, count, colour) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = 120 + world.random() * 320;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + world.random() * 0.25,
      age: 0,
      size: 2 + world.random() * 4,
      colour,
    });
  }
}

/** A puff of dust where a chef lands or is knocked back. */
function spawnDust(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x: x + (world.random() - 0.5) * 40,
      y: y - world.random() * 8,
      vx: (world.random() - 0.5) * 90,
      vy: -20 - world.random() * 50,
      life: 0.35 + world.random() * 0.2,
      age: 0,
      size: 4 + world.random() * 6,
      colour: '#cbb28a',
    });
  }
}

/** Floating damage text that rises and fades. */
function spawnFloater(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, age: 0, life: 0.9 });
}

/** The special's flame arc: a fan of embers around the attacker. */
function spawnFlames(world, fighter) {
  const originX = fighter.x + fighter.facing * 70;
  const originY = fighter.y - 95;
  for (let i = 0; i < 26; i += 1) {
    const angle = -Math.PI / 2 + (world.random() - 0.5) * 1.9;
    const speed = 180 + world.random() * 320;
    world.particles.push({
      x: originX + (world.random() - 0.5) * 30,
      y: originY + (world.random() - 0.5) * 50,
      vx: Math.cos(angle) * speed * fighter.facing * 0.7,
      vy: Math.sin(angle) * speed,
      life: 0.35 + world.random() * 0.3,
      age: 0,
      size: 3 + world.random() * 6,
      colour: world.random() < 0.5 ? '#ff7a1a' : '#ffc93a',
    });
  }
}

/** Whether `attacker`'s active hit can reach `defender` right now. */
function inReach(attacker, defender, move) {
  const gap = Math.abs(defender.x - attacker.x) - FIGHTER.width / 2 - FIGHTER.width / 2;
  const toward = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 0;
  return toward && gap <= move.range - FIGHTER.width;
}

/** Resolve one attack's active frames against the other chef. */
function resolveAttack(world, attacker, defender, move) {
  if (attacker.hitDone) return 0;
  if (!inReach(attacker, defender, move)) return 0;
  attacker.hitDone = true;
  const hitX = defender.x - defender.facing * 20;
  const hitY = defender.y - 95;
  if (defender.blocking && defender.onGround && defender.facing === -attacker.facing) {
    defender.health = Math.max(0, defender.health - BLOCK_CHIP);
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.attack = null;
    defender.vx = attacker.facing * move.push * 0.25;
    defender.flash = BLOCK_STUN;
    spawnSparks(world, hitX, hitY, 6, '#9fd8ff');
    spawnFloater(world, hitX, hitY - 30, 'BLOCK', '#9fd8ff');
    return EVENT_BLOCK;
  }
  defender.health = Math.max(0, defender.health - move.damage);
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.attack = null;
  defender.vx = attacker.facing * move.push;
  defender.flash = move.hitstun;
  spawnSparks(world, hitX, hitY, 14, '#ffd23a');
  spawnDust(world, defender.x, defender.y, 5);
  spawnFloater(world, hitX, hitY - 30, `-${move.damage}`, '#ffd23a');
  if (defender.health <= 0) {
    defender.ko = true;
    defender.state = 'ko';
    defender.stateTime = 0;
    return EVENT_HIT | EVENT_KO;
  }
  return EVENT_HIT;
}

/** Start `move` for a fighter that is free to act. */
function startAttack(fighter, moveName) {
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attack = moveName;
  fighter.attackFrame = 0;
  fighter.hitDone = false;
  fighter.vx = 0;
}

/** One fighter's step: movement, jumping, blocking, attacks, stun. */
function stepFighter(world, fighter, foe, input) {
  fighter.stateTime += STEP;
  fighter.flash = Math.max(0, fighter.flash - 1);
  fighter.specialReadyIn = Math.max(0, fighter.specialReadyIn - STEP);
  const move = fighter.attack !== null ? MOVES[fighter.attack] : null;

  if (fighter.state === 'ko' || fighter.state === 'win') {
    fighter.vx *= 0.86;
    fighter.x += fighter.vx * STEP;
    return 0;
  }
  if (fighter.state === 'hit') {
    fighter.x += fighter.vx * STEP;
    fighter.vx *= 0.86;
    // Hitstun ends when the flash counter runs out.
    if (fighter.flash === 0) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
    return 0;
  }
  if (fighter.state === 'attack') {
    fighter.attackFrame += 1;
    const total = move.startup + move.active + move.recover;
    if (fighter.attackFrame === move.startup + 1 && fighter.attack === 'special') {
      spawnFlames(world, fighter);
    }
    if (fighter.attackFrame > move.startup && fighter.attackFrame <= move.startup + move.active) {
      const event = resolveAttack(world, fighter, foe, move);
      if (event !== 0) return event;
    }
    if (fighter.attackFrame >= total) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.attack = null;
    }
    return 0;
  }

  // Free to act: face the foe, walk, jump, block or strike.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
  fighter.blocking = Boolean(input.held.block) && fighter.onGround;
  if (fighter.blocking) {
    fighter.state = 'block';
    fighter.vx = 0;
    return 0;
  }
  fighter.state = 'idle';
  let events = 0;
  if (input.held.left && !input.held.right) {
    fighter.vx = -WALK_SPEED;
    fighter.state = 'walk';
  } else if (input.held.right && !input.held.left) {
    fighter.vx = WALK_SPEED;
    fighter.state = 'walk';
  } else {
    fighter.vx = 0;
  }
  fighter.x += fighter.vx * STEP;
  if (!fighter.onGround) fighter.state = 'jump';
  if (input.pressed.jump && fighter.onGround) {
    fighter.vy = -JUMP_SPEED;
    fighter.onGround = false;
    fighter.state = 'jump';
    events |= 32; // jumped
  }
  if (input.pressed.special && fighter.specialReadyIn <= 0) {
    fighter.specialReadyIn = SPECIAL_COOLDOWN;
    startAttack(fighter, 'special');
    return events | 64; // special thrown
  }
  if (input.pressed.punch) {
    startAttack(fighter, 'punch');
    return events | 128; // swung
  }
  if (input.pressed.kick) {
    startAttack(fighter, 'kick');
    return events | 128; // swung
  }
  return events;
}

/** Keep the chefs inside the arena and apart from each other. */
function separate(world) {
  const [a, b] = world.fighters;
  const half = VIEW.width - 40;
  for (const fighter of world.fighters) {
    fighter.x = Math.max(40 + FIGHTER.width / 2, Math.min(half - FIGHTER.width / 2, fighter.x));
  }
  const gap = b.x - a.x;
  if (Math.abs(gap) < MIN_GAP) {
    const push = (MIN_GAP - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= push * dir;
    b.x += push * dir;
    a.x = Math.max(40 + FIGHTER.width / 2, Math.min(half - FIGHTER.width / 2, a.x));
    b.x = Math.max(40 + FIGHTER.width / 2, Math.min(half - FIGHTER.width / 2, b.x));
  }
  // Vertical motion: gravity, landing, and the floor.
  for (const fighter of world.fighters) {
    if (!fighter.onGround) {
      fighter.vy += GRAVITY * STEP;
      fighter.y += fighter.vy * STEP;
      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        fighter.onGround = true;
        spawnDust(world, fighter.x, GROUND_Y, 4);
      }
    }
  }
}

/** Advance the particles and floaters one step. */
function stepEffects(world) {
  for (const particle of world.particles) {
    particle.age += STEP;
    particle.x += particle.vx * STEP;
    particle.y += particle.vy * STEP;
    particle.vy += 500 * STEP;
    particle.vx *= 0.98;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const floater of world.floaters) {
    floater.age += STEP;
    floater.y -= 42 * STEP;
  }
  world.floaters = world.floaters.filter((f) => f.age < f.life);
}

/** Advance only the clock and the effects: the title screen's ambience. */
export function tickAmbient(world, dt) {
  world.phaseTime += dt;
  stepEffects(world);
}

/** End a round: crown its winner, or open the next round. Returns events. */
function endRound(world, winnerIndex, byTimeout) {
  const winner = world.fighters[winnerIndex];
  const loser = world.fighters[1 - winnerIndex];
  winner.roundsWon += 1;
  world.roundWinner = winnerIndex;
  loser.ko = true;
  loser.state = 'ko';
  loser.stateTime = 0;
  winner.state = 'win';
  winner.stateTime = 0;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.phase = PHASE_MATCH_END;
    world.phaseTime = 0;
    world.winner = winnerIndex;
    world.banner = `${winner.chef.name} WINS THE STALL!`;
    world.bannerSub = byTimeout ? 'Time up — the healthier chef takes it' : 'Knockout in the night market';
    return EVENT_KO | EVENT_ROUND | EVENT_MATCH;
  }
  world.phase = PHASE_ROUND_END;
  world.phaseTime = 0;
  world.banner = byTimeout ? 'TIME!' : 'K.O.!';
  world.bannerSub = `${winner.chef.name} takes round ${world.round}`;
  return EVENT_KO | EVENT_ROUND;
}

/**
 * Advance the world one fixed step with both players' input. Returns the
 * event flags for the sounds and banners the caller should play.
 */
export function updateWorld(world, input, dt) {
  let events = 0;
  world.phaseTime += dt;
  stepEffects(world);

  if (world.phase === PHASE_INTRO) {
    if (world.phaseTime >= 1.6) {
      world.phase = PHASE_FIGHT;
      world.phaseTime = 0;
      world.banner = 'FIGHT!';
      world.bannerSub = '';
      events |= 256; // bell
    }
    return events;
  }
  if (world.phase === PHASE_ROUND_END) {
    if (world.phaseTime >= 2.2) {
      world.round += 1;
      resetRound(world);
      world.phase = PHASE_INTRO;
      world.phaseTime = 0;
    }
    return events;
  }
  if (world.phase === PHASE_MATCH_END) {
    return events;
  }

  // PHASE_FIGHT: the clock, then both chefs.
  world.timerAcc += dt;
  if (world.timerAcc >= 1) {
    world.timerAcc -= 1;
    world.timeLeft -= 1;
  }
  const idleInput = { held: {}, pressed: {} };
  const inputOne = input?.one ?? idleInput;
  const inputTwo = input?.two ?? idleInput;
  events |= stepFighter(world, world.fighters[0], world.fighters[1], inputOne);
  events |= stepFighter(world, world.fighters[1], world.fighters[0], inputTwo);
  separate(world);

  if (events & EVENT_KO) {
    const loserIndex = world.fighters[0].ko ? 0 : 1;
    return events | endRound(world, 1 - loserIndex, false);
  }
  if (world.timeLeft <= 0) {
    const [a, b] = world.fighters;
    const winnerIndex = a.health === b.health ? (a.x < b.x ? 0 : 1) : a.health > b.health ? 0 : 1;
    return events | endRound(world, winnerIndex, true);
  }
  return events;
}
