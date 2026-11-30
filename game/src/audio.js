// Every sound in the game, synthesised live with WebAudio: no audio files,
// no network, just oscillators and a little noise. The context is created on
// the first real key press or click, so a staged screenshot stays silent and
// a browser that blocks autoplay never complains.

let context = null;

/** Create the audio context on demand; null when the browser refuses. */
function audio() {
  if (context !== null) return context;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

/** Call from a user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  const ctx = audio();
  if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
}

/** One short tone: frequency sliding from `from` to `to` over `seconds`. */
function tone(from, to, seconds, type, gainValue, delay = 0) {
  const ctx = audio();
  if (ctx === null) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** A burst of filtered noise, for impacts and the crowd's gasp. */
function noise(seconds, gainValue, frequency, delay = 0) {
  const ctx = audio();
  if (ctx === null) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** A fist (or ladle) landing: a low thump plus a snap. */
export function playHit() {
  tone(180, 60, 0.12, 'sine', 0.5);
  noise(0.08, 0.25, 1200);
}

/** A blocked blow: a dull wooden clack. */
export function playBlock() {
  tone(320, 180, 0.07, 'square', 0.16);
  noise(0.05, 0.12, 2400);
}

/** A whiffed swing: a quick whoosh. */
export function playSwing() {
  noise(0.14, 0.14, 900);
}

/** A jump: a small rising blip. */
export function playJump() {
  tone(280, 520, 0.12, 'sine', 0.12);
}

/** The special: a rising sizzle that ends in a crack. */
export function playSpecial() {
  tone(220, 980, 0.3, 'sawtooth', 0.14);
  noise(0.3, 0.2, 3200, 0.05);
  tone(140, 40, 0.22, 'sine', 0.45, 0.3);
}

/** The round bell: two clear rings. */
export function playBell() {
  tone(880, 880, 0.5, 'sine', 0.22);
  tone(880, 880, 0.5, 'sine', 0.22, 0.55);
}

/** The knockout: a deep boom and the crowd's gasp. */
export function playKo() {
  tone(90, 28, 0.7, 'sine', 0.6);
  noise(0.5, 0.2, 700, 0.05);
  tone(520, 780, 0.35, 'sine', 0.1, 0.15);
}
