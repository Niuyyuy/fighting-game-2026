// Everything the eye sees: the night-market arena, the two chefs, the health
// bars, the round clock and the banners. It only reads the world — it never
// changes it — so the same world always paints the same frame.

import { CHEFS, FIGHTER, GROUND_Y, MOVES, ROUND_TIME, VIEW } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The canvas scaled to the window, keeping the 1280x720 view. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.round(VIEW.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(VIEW.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    /** Paint the world under `screen`, with the title or result overlay. */
    draw(world, screen, best) {
      ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
      drawArena(ctx, world);
      drawFighters(ctx, world);
      drawEffects(ctx, world);
      drawHud(ctx, world);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
      if (screen === SCREEN_PAUSED) drawPaused(ctx);
      if (screen === SCREEN_OVER) drawOver(ctx, world);
      if (screen === SCREEN_PLAY && world.phase !== PHASE_FIGHT) drawBanner(ctx, world);
    },
  };
}

/** A rounded rectangle path, for bars and panels. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The market at dusk: sky, string lights, stalls, lanterns and cobbles. */
function drawArena(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#241031');
  sky.addColorStop(0.55, '#4a1e3f');
  sky.addColorStop(0.8, '#7a2d33');
  sky.addColorStop(1, '#2a1218');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars and the moon over the rooftops.
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 317) % VIEW.width;
    const y = (i * 173) % 180;
    ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f7e8c0';
  ctx.beginPath();
  ctx.arc(1120, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241031';
  ctx.beginPath();
  ctx.arc(1132, 84, 30, 0, Math.PI * 2);
  ctx.fill();

  // Rooftops and stall awnings across the back.
  drawStall(ctx, 60, 430, 250, '#8c2f2f', '#e8a13a');
  drawStall(ctx, 340, 452, 200, '#2f6b4f', '#f5e6c8');
  drawStall(ctx, 940, 452, 200, '#6b2f5e', '#ffd23a');
  drawStall(ctx, 1160, 430, 240, '#8c2f2f', '#e8a13a');

  // String lights sagging between the stalls, swaying with the clock.
  ctx.strokeStyle = '#3a2430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(320, 210, 640, 160);
  ctx.quadraticCurveTo(960, 210, 1280, 150);
  ctx.stroke();
  for (let i = 0; i < 24; i += 1) {
    const t = i / 23;
    const x = t * VIEW.width;
    const y = 150 + Math.sin(t * Math.PI) * 55 - 12 + Math.sin(world.phaseTime * 2 + i) * 2;
    ctx.fillStyle = ['#ffd23a', '#ff7a5c', '#7fe3ff', '#ff9ecf'][i % 4];
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Paper lanterns hanging by the stalls.
  drawLantern(ctx, 300, 250, '#ff5a3c');
  drawLantern(ctx, 980, 250, '#ffb03a');

  // The cobbled ground and the painted fighting circle.
  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
  ground.addColorStop(0, '#4a3423');
  ground.addColorStop(1, '#241610');
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, GROUND_Y + 58, 460, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(640, GROUND_Y + 58, 380, 19, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 97) % VIEW.width;
    ctx.fillRect(x, GROUND_Y + 8 + ((i * 53) % 90), 34, 4);
  }
}

/** One market stall: posts, a striped awning and a counter with goods. */
function drawStall(ctx, x, y, width, colour, awning) {
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(x, y, 10, 150);
  ctx.fillRect(x + width - 10, y, 10, 150);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y + 60, width, 90);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? awning : colour;
    ctx.fillRect(x + (i * width) / 6, y + 34, width / 6, 28);
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 8, y + 150, width + 16, 12);
  ctx.fillStyle = '#ffd23a';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 30 + i * 52, y + 96, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff7a5c';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + 118, 12, 0, Math.PI * 2);
  ctx.fill();
}

/** A glowing paper lantern on a short string. */
function drawLantern(ctx, x, y, colour) {
  ctx.strokeStyle = '#3a2430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 60);
  ctx.lineTo(x, y - 18);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x - 3, y - 24, 6, 48);
  ctx.fillStyle = '#e8a13a';
  ctx.fillRect(x - 8, y - 30, 16, 5);
  ctx.fillRect(x - 8, y + 25, 16, 5);
}

/** Both chefs, with a soft shadow under each. */
function drawFighters(ctx, world) {
  for (const fighter of world.fighters) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 8, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The loser lies flat; draw them first so the winner stands over.
  const ordered = [...world.fighters].sort((a, b) => (a.state === 'ko' ? -1 : 0) - (b.state === 'ko' ? -1 : 0));
  for (const fighter of ordered) drawChef(ctx, fighter, world);
}

/** One chef, posed by state: idle sway, walk, jump, block, attack, hit, KO. */
function drawChef(ctx, fighter, world) {
  const chef = fighter.chef;
  const flash = fighter.flash > 0 && Math.floor(world.phaseTime * 20) % 2 === 0;
  const x = fighter.x;
  const feet = fighter.y;
  const dir = fighter.facing;
  const bob = fighter.state === 'walk' ? Math.sin(world.phaseTime * 14) * 3 : Math.sin(world.phaseTime * 2.4) * 2;
  const lean = fighter.state === 'hit' ? -dir * 0.22 : fighter.state === 'block' ? -dir * 0.08 : 0;

  ctx.save();
  ctx.translate(x, feet);
  ctx.rotate(lean);

  if (fighter.state === 'ko') {
    // Flat on the cobbles, hat askew, weapon dropped beside.
    ctx.rotate(dir * 0.08);
    drawBody(ctx, chef, -FIGHTER.height * 0.18, true);
    ctx.fillStyle = chef.hat;
    ctx.beginPath();
    ctx.arc(-FIGHTER.width * 0.7, -14, 16, 0, Math.PI * 2);
    ctx.fill();
    drawWeapon(ctx, chef, FIGHTER.width * 0.8, -8, dir, true);
    ctx.restore();
    return;
  }

  const crouch = fighter.state === 'block' ? 10 : 0;
  const top = -FIGHTER.height + crouch + bob * 0.3;
  const attack = fighter.attack !== null ? MOVES[fighter.attack] : null;
  const frame = fighter.attackFrame;
  const lunging = attack !== null && frame > attack.startup && frame <= attack.startup + attack.active;
  const winding = attack !== null && frame <= attack.startup;
  const extend = lunging ? 1 : winding ? -0.4 : 0;

  // Legs: two apron-coloured strides, apart while walking.
  const stride = fighter.state === 'walk' ? 12 : 6;
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-16, -52 + crouch, 12, 52 - crouch);
  ctx.fillRect(6 - stride * 0.4, -52 + crouch, 12, 52 - crouch);

  drawBody(ctx, chef, top, false);

  // The weapon arm: raised to strike, tucked to block, resting otherwise.
  const armY = top + 52;
  const reach = 34 + extend * 46;
  ctx.strokeStyle = chef.shirt;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, armY);
  ctx.lineTo(dir * reach, armY + (fighter.state === 'block' ? -14 : 6));
  ctx.stroke();
  drawWeapon(ctx, chef, dir * (reach + 8), armY + (fighter.state === 'block' ? -14 : 6), dir, false);

  // The free arm: a fist up in guard, or flailing on a hit.
  const guardY = fighter.state === 'hit' ? armY - 26 : armY - 6;
  ctx.strokeStyle = chef.skin;
  ctx.beginPath();
  ctx.moveTo(-dir * 6, armY + 4);
  ctx.lineTo(-dir * 26, guardY);
  ctx.stroke();

  if (flash) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-FIGHTER.width / 2 - 6, top - 58, FIGHTER.width + 12, FIGHTER.height + 6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // The special's glow ring while it is winding up.
  if (fighter.attack === 'special' && winding) {
    ctx.strokeStyle = chef.accent;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(world.phaseTime * 18);
    ctx.beginPath();
    ctx.arc(x, feet - 80, 52 + frame * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** A chef's torso, apron, head and hat (or headband). */
function drawBody(ctx, chef, top, lying) {
  const h = lying ? 26 : 96;
  // Apron torso.
  ctx.fillStyle = chef.apron;
  if (lying) {
    ctx.fillRect(-52, -h, 104, h);
  } else {
    roundRect(ctx, -24, top + 40, 48, 58, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-24, top + 62, 48, 4);
  }
  // Head.
  ctx.fillStyle = chef.skin;
  ctx.beginPath();
  ctx.arc(0, top + 22, 20, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: closed crosses when down, open dots otherwise.
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 2;
  if (lying) {
    ctx.beginPath();
    ctx.moveTo(-10, top + 18);
    ctx.lineTo(-2, top + 26);
    ctx.moveTo(-2, top + 18);
    ctx.lineTo(-10, top + 26);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#241610';
    ctx.beginPath();
    ctx.arc(6, top + 20, 2.4, 0, Math.PI * 2);
    ctx.arc(14, top + 20, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hat: Mira's tall toque, Danu's tied headband.
  if (chef.weapon === 'ladle') {
    ctx.fillStyle = chef.hat;
    ctx.beginPath();
    ctx.ellipse(0, top + 2, 22, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-22, top - 12, 44, 16);
    ctx.beginPath();
    ctx.ellipse(0, top - 12, 22, 8, 0, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = chef.hat;
    ctx.fillRect(-20, top + 4, 40, 9);
    ctx.beginPath();
    ctx.moveTo(18, top + 8);
    ctx.lineTo(34, top + 2);
    ctx.lineTo(34, top + 16);
    ctx.closePath();
    ctx.fill();
  }
}

/** The weapon in hand: Mira's ladle, Danu's cleaver. */
function drawWeapon(ctx, chef, x, y, dir, dropped) {
  ctx.save();
  ctx.translate(x, y);
  if (chef.weapon === 'ladle') {
    ctx.rotate(dropped ? 1.2 : dir * 0.5);
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.fillStyle = '#dfe3ea';
    ctx.beginPath();
    ctx.arc(0, 34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8c2f2f';
    ctx.beginPath();
    ctx.arc(0, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(dropped ? 0.9 : dir * -0.35);
    ctx.fillStyle = '#dfe3ea';
    ctx.fillRect(-4, -6, 34, 26);
    ctx.fillStyle = '#3a2430';
    ctx.fillRect(-12, 2, 10, 10);
    ctx.strokeStyle = '#9aa0aa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(28, 16);
    ctx.stroke();
  }
  ctx.restore();
}

/** Sparks, dust and floating damage numbers. */
function drawEffects(ctx, world) {
  for (const particle of world.particles) {
    const fade = 1 - particle.age / particle.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * fade + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  for (const floater of world.floaters) {
    ctx.globalAlpha = 1 - floater.age / floater.life;
    ctx.fillStyle = floater.colour;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

/** Health bars, names, round pips, the clock and the special cooldown. */
function drawHud(ctx, world) {
  const [one, two] = world.fighters;
  drawHealthBar(ctx, 48, 28, 480, one, false);
  drawHealthBar(ctx, VIEW.width - 48 - 480, 28, 480, two, true);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#241610';
  roundRect(ctx, VIEW.width / 2 - 46, 20, 92, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(world.timeLeft))), VIEW.width / 2, 66);

  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#f5e6c8';
  ctx.fillText(`ROUND ${world.round}`, VIEW.width / 2, 106);

  // Round pips under each name.
  drawPips(ctx, 48, 92, one);
  drawPips(ctx, VIEW.width - 48, 92, two, true);
}

function drawHealthBar(ctx, x, y, width, fighter, rightAligned) {
  const chef = fighter.chef;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 4, y - 4, width + 8, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#3a1210';
  roundRect(ctx, x, y, width, 26, 6);
  ctx.fill();
  const healthWidth = (width * Math.max(0, fighter.health)) / 100;
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, '#ffb03a');
  gradient.addColorStop(1, '#e33d2b');
  ctx.fillStyle = gradient;
  if (rightAligned) {
    roundRect(ctx, x + width - healthWidth, y, healthWidth, 26, 6);
  } else {
    roundRect(ctx, x, y, healthWidth, 26, 6);
  }
  ctx.fill();
  if (fighter.health <= 25) {
    ctx.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * Math.sin(Date.now() / 120)})`;
    ctx.lineWidth = 3;
    roundRect(ctx, x - 4, y - 4, width + 8, 34, 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = rightAligned ? 'right' : 'left';
  ctx.fillText(`${chef.name} — ${chef.title}`, rightAligned ? x + width : x, y + 52);
  // Special readiness: a small ladle/cleaver dot that fills as it cools down.
  const ready = fighter.specialReadyIn <= 0;
  ctx.fillStyle = ready ? chef.accent : 'rgba(245,230,200,0.35)';
  ctx.beginPath();
  ctx.arc(rightAligned ? x + width - 8 : x + 8, y + 44, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = ready ? chef.accent : 'rgba(245,230,200,0.6)';
  ctx.textAlign = rightAligned ? 'left' : 'right';
  ctx.fillText(ready ? 'SPECIAL READY' : `SPECIAL ${fighter.specialReadyIn.toFixed(0)}s`, rightAligned ? x + width - 24 : x + 24, y + 49);
}

function drawPips(ctx, x, y, fighter, rightAligned = false) {
  for (let i = 0; i < 2; i += 1) {
    const px = rightAligned ? x - i * 26 - 10 : x + i * 26;
    ctx.fillStyle = i < fighter.roundsWon ? '#ffd23a' : 'rgba(245,230,200,0.25)';
    ctx.beginPath();
    ctx.arc(px, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The big centre banner: ROUND 1, FIGHT!, K.O.! and the winner. */
function drawBanner(ctx, world) {
  const show = world.phase === PHASE_INTRO || world.phase === PHASE_ROUND_END || world.phase === PHASE_MATCH_END;
  if (!show) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,8,20,0.45)';
  ctx.fillRect(0, 250, VIEW.width, 130);
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, VIEW.width / 2, 330);
  ctx.shadowBlur = 0;
  if (world.bannerSub !== '') {
    ctx.fillStyle = '#f5e6c8';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(world.bannerSub, VIEW.width / 2, 368);
  }
}

/** The title screen: the duel's name, the chefs and both control schemes. */
function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(16,6,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('LADLE & CLEAVER', VIEW.width / 2, 130);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Night Market Duel', VIEW.width / 2, 172);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Two rival chefs. One stall. First to win 2 rounds takes the night market.', VIEW.width / 2, 210);

  drawChefCard(ctx, 330, 300, CHEFS[0], ['A / D — move', 'W — jump', 'S — block', 'F — punch', 'G — kick', 'H — special']);
  drawChefCard(ctx, 950, 300, CHEFS[1], ['← / → — move', '↑ — jump', '↓ — block', 'K — punch', 'L — kick', '; — special']);

  ctx.fillStyle = '#241610';
  roundRect(ctx, VIEW.width / 2 - 150, 560, 300, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', VIEW.width / 2, 600);
  ctx.fillStyle = 'rgba(245,230,200,0.75)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('P pauses · R rematches · blocking stops all but 1 chip damage', VIEW.width / 2, 652);
  if (best > 0) {
    ctx.fillText(`Matches fought in this browser: ${best}`, VIEW.width / 2, 682);
  }
}

function drawChefCard(ctx, x, y, chef, controls) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, x - 190, y - 30, 380, 210, 16);
  ctx.fill();
  ctx.fillStyle = chef.apron;
  roundRect(ctx, x - 190, y - 30, 380, 52, 16);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(chef.name, x, y + 6);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(chef.title, x, y + 48);
  ctx.textAlign = 'left';
  ctx.font = '17px system-ui, sans-serif';
  controls.forEach((line, i) => {
    ctx.fillText(line, x - 160, y + 82 + i * 22);
  });
}

/** The pause overlay. */
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16,6,22,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 340);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Press P or click to keep fighting', VIEW.width / 2, 388);
}

/** The match-over panel: the winner, the score and the rematch button. */
function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(16,6,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const winner = world.fighters[world.winner];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(world.banner, VIEW.width / 2, 300);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(
    `${winner.chef.name} ${winner.roundsWon} — ${world.fighters[1 - world.winner].roundsWon} ${world.fighters[1 - world.winner].chef.name}`,
    VIEW.width / 2,
    350,
  );
  ctx.fillText(world.bannerSub, VIEW.width / 2, 388);
  ctx.fillStyle = '#241610';
  roundRect(ctx, VIEW.width / 2 - 150, 440, 300, 64, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('REMATCH — CLICK OR PRESS R', VIEW.width / 2, 480);
}
