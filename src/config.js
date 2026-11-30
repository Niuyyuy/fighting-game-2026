// The numbers behind Ladle & Cleaver: the arena, the fighters, the moves and
// the match rules. Nothing here touches the browser; world.js reads these and
// render.js draws from them, so tuning a fight means editing this file only.

/** The canvas's logical size; the renderer scales it to the window. */
export const VIEW = { width: 1280, height: 720 };
/** The floor line the fighters stand on, in logical pixels. */
export const GROUND_Y = 606;
/** One fixed simulation step, seconds. */
export const STEP = 1 / 60;
/** How long a round lasts before the healthier chef takes it. */
export const ROUND_TIME = 60;
/** Rounds a chef must win to take the match. */
export const ROUNDS_TO_WIN = 2;
/** Horizontal walk speed, pixels per second. */
export const WALK_SPEED = 270;
/** The upward speed of a jump, pixels per second. */
export const JUMP_SPEED = 840;
/** Gravity pulling a jumping chef back down, pixels per second squared. */
export const GRAVITY = 2500;
/** A fighter's body box, used for facing, separation and drawing. */
export const FIGHTER = { width: 62, height: 148 };
/** The closest two chefs may stand, centre to centre. */
export const MIN_GAP = 72;
/** How far a chef is knocked back by a hit, and how long the stun lasts. */
export const HIT_PUSH = 120;

/** Every attack: its reach, damage, frame timing, stun and knockback. */
export const MOVES = {
  punch: { range: 104, damage: 6, startup: 4, active: 3, recover: 9, hitstun: 13, push: 110 },
  kick: { range: 132, damage: 10, startup: 8, active: 4, recover: 15, hitstun: 19, push: 170 },
  special: { range: 158, damage: 18, startup: 12, active: 6, recover: 24, hitstun: 32, push: 280 },
};
/** Seconds before a chef may throw another special. */
export const SPECIAL_COOLDOWN = 6;
/** A blocked hit still chips this much health and staggers this long (frames). */
export const BLOCK_CHIP = 1;
export const BLOCK_STUN = 7;

/** The two chefs: their names, colours and weapons. */
export const CHEFS = [
  {
    name: 'MIRA',
    title: 'Ladle of the Dawn Stall',
    apron: '#d9392b',
    shirt: '#f5e6c8',
    skin: '#e8b98a',
    hat: '#f5e6c8',
    weapon: 'ladle',
    accent: '#ffb03a',
  },
  {
    name: 'DANU',
    title: 'Cleaver of the Midnight Wok',
    apron: '#2b5fd9',
    shirt: '#e8ecf5',
    skin: '#c98d5f',
    hat: '#2b5fd9',
    weapon: 'cleaver',
    accent: '#7fe3ff',
  },
];
