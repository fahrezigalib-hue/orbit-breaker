// ORBIT BREAKER — all drawing: space, planet, ship, meteors, shots, HUD and
// the title / pause / game-over screens. Canvas 2D only, no external assets.
import {
  CANVAS, CENTRE, PLANET_RADIUS, ORBIT_RADIUS, SHIP_RADIUS, RING_CLOSE,
  RING_MID, COLOURS, START_SHIELD,
} from './config.js';
import { shipPos } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  ctx.fillStyle = COLOURS.space;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const star of world.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 1.5 + star.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLOURS.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Proximity rings: the inner ring is where a break pays triple.
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.20)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, RING_CLOSE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, RING_MID, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Orbit rail the ship rides.
  ctx.strokeStyle = COLOURS.orbitRing;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, ORBIT_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlanet(ctx, world) {
  const glow = ctx.createRadialGradient(
    CENTRE.x, CENTRE.y, PLANET_RADIUS * 0.4,
    CENTRE.x, CENTRE.y, PLANET_RADIUS * 2.1,
  );
  glow.addColorStop(0, 'rgba(45, 212, 255, 0.55)');
  glow.addColorStop(0.55, 'rgba(45, 212, 255, 0.12)');
  glow.addColorStop(1, 'rgba(45, 212, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, PLANET_RADIUS * 2.1, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(
    CENTRE.x - 18, CENTRE.y - 20, 8,
    CENTRE.x, CENTRE.y, PLANET_RADIUS,
  );
  body.addColorStop(0, '#7dd3fc');
  body.addColorStop(0.5, COLOURS.planetCore);
  body.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, PLANET_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  // Craters and a glowing core eye so the planet reads as alive.
  ctx.fillStyle = 'rgba(12, 74, 110, 0.55)';
  ctx.beginPath();
  ctx.arc(CENTRE.x - 22, CENTRE.y + 8, 11, 0, Math.PI * 2);
  ctx.arc(CENTRE.x + 18, CENTRE.y - 16, 8, 0, Math.PI * 2);
  ctx.arc(CENTRE.x + 8, CENTRE.y + 24, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLOURS.planetRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, PLANET_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  if (world.flash > 0) {
    ctx.globalAlpha = Math.min(1, world.flash * 2.5);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, PLANET_RADIUS + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawShip(ctx, world) {
  const ship = shipPos(world);
  const a = world.aimAngle;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.shadowColor = COLOURS.shipGlow;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLOURS.ship;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
  ctx.lineTo(Math.cos(a + 2.5) * SHIP_RADIUS, Math.sin(a + 2.5) * SHIP_RADIUS);
  ctx.lineTo(Math.cos(a - 2.5) * SHIP_RADIUS, Math.sin(a - 2.5) * SHIP_RADIUS);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Aim barrel: a short bright line so the aim direction is unmistakable.
  ctx.strokeStyle = COLOURS.shot;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
  ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
  ctx.stroke();
  ctx.restore();
}

function drawMeteors(ctx, world) {
  for (const meteor of world.meteors) {
    const dist = Math.hypot(meteor.x - CENTRE.x, meteor.y - CENTRE.y);
    // Nearest threat is always the brightest.
    const hot = dist < RING_CLOSE;
    ctx.save();
    ctx.translate(meteor.x, meteor.y);
    ctx.rotate(meteor.rot);
    if (hot) {
      ctx.shadowColor = COLOURS.meteorHot;
      ctx.shadowBlur = 18;
    } else {
      ctx.shadowColor = COLOURS.meteor;
      ctx.shadowBlur = 6;
    }
    ctx.fillStyle = meteor.armoured ? COLOURS.armoured : hot ? COLOURS.meteorHot : COLOURS.meteor;
    ctx.beginPath();
    for (let i = 0; i < meteor.verts.length; i += 1) {
      const ang = (i / meteor.verts.length) * Math.PI * 2;
      const r = meteor.radius * meteor.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (meteor.armoured) {
      // Second hit needed: a bright inner ring says so.
      ctx.strokeStyle = '#ede9fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, meteor.radius * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawShots(ctx, world) {
  for (const shot of world.shots) {
    ctx.save();
    ctx.shadowColor = COLOURS.shot;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = COLOURS.shot;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shot.x - shot.vx * 0.016, shot.y - shot.vy * 0.016);
    ctx.lineTo(shot.x, shot.y);
    ctx.stroke();
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Score, top centre, biggest number on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS.width / 2, 44);
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('S C O R E', CANVAS.width / 2, 60);

  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(`WAVE ${world.wave}`, 20, 36);
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(`KILLS ${world.kills}`, 20, 56);

  // Shield pips, top right: three hexagons, lost ones hollow.
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('SHIELD', CANVAS.width - 20, 24);
  for (let i = 0; i < START_SHIELD; i += 1) {
    const cx = CANVAS.width - 30 - i * 30;
    const cy = 44;
    ctx.beginPath();
    for (let k = 0; k < 6; k += 1) {
      const ang = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * 10;
      const py = cy + Math.sin(ang) * 10;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (i < world.shield) {
      ctx.fillStyle = COLOURS.planetCore;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Combo, under the score while a chain is alive.
  if (world.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(`COMBO x${world.combo}`, CANVAS.width / 2, 84);
  }

  // Wave banner.
  if (world.waveBanner > 0) {
    ctx.globalAlpha = Math.min(1, world.waveBanner);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText(`WAVE ${world.wave}`, CANVAS.width / 2, 150);
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 5, 14, 0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ORBIT BREAKER', CANVAS.width / 2, 170);
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText('Your ship orbits the planet. Meteors fall in. Break them first.', CANVAS.width / 2, 208);
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('MOUSE aim  •  CLICK / SPACE fire  •  P pause  •  R restart', CANVAS.width / 2, 248);
  ctx.fillStyle = COLOURS.text;
  ctx.fillText('Closer breaks pay more — inside the gold ring is TRIPLE points.', CANVAS.width / 2, 276);
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.shipGlow;
  ctx.fillText('CLICK OR PRESS SPACE TO LAUNCH', CANVAS.width / 2, 330);
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('Arrows rotate aim • Armoured meteors take 2 hits • Splitters break into two', CANVAS.width / 2, 500);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(4, 5, 14, 0.72)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.danger;
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', CANVAS.width / 2, 170);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, CANVAS.width / 2, 232);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(`WAVE REACHED  ${world.wave}    •    METEORS BROKEN  ${world.kills}`, CANVAS.width / 2, 270);
  ctx.fillText(`BEST  ${Math.max(world.best, world.score)}`, CANVAS.width / 2, 300);
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.shipGlow;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', CANVAS.width / 2, 360);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4, 5, 14, 0.6)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', CANVAS.width / 2, 270);
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('Press P to resume', CANVAS.width / 2, 304);
}

/** Draw one frame: world first, then the screen overlay for `screen`. */
export function render(ctx, world, screen) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world);
  drawPlanet(ctx, world);
  drawShip(ctx, world);
  drawMeteors(ctx, world);
  drawShots(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
}
