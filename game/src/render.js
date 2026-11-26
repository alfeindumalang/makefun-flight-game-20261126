// Every pixel of Langit Nusantara: the dawn sky, the sea and its islands,
// the golden rings, the plane in chase view, the lit instruments and the
// menu screens. The renderer never changes the world; it only reads it, so
// the same draw call serves live play and the screenshot scenes.

import { VIEW, PLANE, GAME, RINGS, ISLANDS, RUNWAY, COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const W = VIEW.width;
const H = VIEW.height;
const HORIZON = VIEW.horizon;
const FT_PER_NM = 6076;

// How strongly a world point pulls toward the viewer as it nears the
// plane: 1 at about a mile out, shrinking fast with distance ahead.
function depthFactor(aheadNm) {
  return 1 / (0.25 + Math.max(0, aheadNm) * 0.55);
}

// Project a world point (lateral nm, altitude ft, distance nm) onto the
// screen, seen from the plane. Returns {x, y, f} with f the depth factor.
function project(world, lateral, alt, dist) {
  const ahead = dist - world.dist;
  const f = depthFactor(ahead);
  const x = W / 2 + (lateral - world.lateral) * 300 * f;
  const y = HORIZON - (alt - world.alt) * 0.055 * f;
  return { x, y, f };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 40);

  // The low sun, right of centre, with a soft halo.
  const sunX = 980;
  const sunY = 205;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 217, 138, 0.9)');
  halo.addColorStop(1, 'rgba(255, 217, 138, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Far volcanoes on the horizon, two parallax layers.
  for (const layer of [0, 1]) {
    const base = layer === 0 ? COLORS.rockFar : COLORS.rock;
    const height = layer === 0 ? 46 : 78;
    const shift = ((world.dist * (layer === 0 ? 6 : 14)) % 420) - 40;
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(-40, HORIZON + 2);
    for (let i = 0; i < 5; i += 1) {
      const peakX = shift + i * 300 + (layer === 0 ? 130 : 40);
      const peakH = height * (0.6 + ((i * 37 + layer * 61) % 50) / 100);
      ctx.lineTo(peakX - 130, HORIZON + 2);
      ctx.lineTo(peakX, HORIZON + 2 - peakH);
      ctx.lineTo(peakX + 130, HORIZON + 2);
    }
    ctx.lineTo(W + 40, HORIZON + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting clouds, soft white puffs above the horizon.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  for (const cloud of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.size, cloud.size * 0.32 * cloud.puff, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cloud.x + cloud.size * 0.5, cloud.y + 6, cloud.size * 0.6, cloud.size * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSea(ctx, world) {
  const sea = ctx.createLinearGradient(0, HORIZON, 0, H);
  sea.addColorStop(0, COLORS.seaShallow);
  sea.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Wave streaks rushing toward the viewer, faster when the plane is fast.
  const scroll = (world.dist * 900) % 46;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i += 1) {
    const y = HORIZON + 26 + ((i * 46 + scroll) % 420);
    const spread = (y - HORIZON) / (H - HORIZON);
    const len = 60 + spread * 420;
    const cx = W / 2 - world.lateral * 120 * spread;
    ctx.globalAlpha = 0.08 + spread * 0.22;
    ctx.beginPath();
    ctx.moveTo(cx - len / 2, y);
    ctx.lineTo(cx + len / 2, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // A faint dotted guide line down the course, so the eye finds the way.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 8; i += 1) {
    const y = HORIZON + 30 + i * 52;
    const r = 2 + i * 0.7;
    ctx.beginPath();
    ctx.arc(W / 2 - world.lateral * 60 * (i / 8), y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIslandShape(ctx, x, y, w, h, peak, f) {
  // Sand rim, green body, and a volcano cone when the island is tall.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.leaf;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.08, w * 0.82, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.leafDark;
  ctx.beginPath();
  ctx.ellipse(x - w * 0.18, y - h * 0.14, w * 0.4, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (peak > 650) {
    const coneH = Math.min(150, peak * 0.09 * f);
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.3, y - h * 0.1);
    ctx.lineTo(x, y - h * 0.1 - coneH);
    ctx.lineTo(x + w * 0.3, y - h * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.07, y - h * 0.1 - coneH * 0.72);
    ctx.lineTo(x, y - h * 0.1 - coneH);
    ctx.lineTo(x + w * 0.07, y - h * 0.1 - coneH * 0.72);
    ctx.closePath();
    ctx.fill();
  }
}

function drawIslands(ctx, world) {
  // Far islands first so nearer ones overlap them.
  const sorted = [...ISLANDS].sort((a, b) => b.dist - a.dist);
  for (const island of sorted) {
    const ahead = island.dist - world.dist;
    if (ahead < -1 || ahead > 26) continue;
    const pos = project(world, island.lateral, 0, island.dist);
    const w = Math.max(14, island.size * 95 * pos.f);
    const h = Math.max(6, island.size * 26 * pos.f);
    drawIslandShape(ctx, pos.x, pos.y, w, h, island.peak, pos.f);
  }

  // The runway island at the end of the course.
  const ahead = RUNWAY.dist - world.dist;
  if (ahead > -1 && ahead < 30) {
    const pos = project(world, RUNWAY.lateral, 0, RUNWAY.dist);
    const w = Math.max(20, RUNWAY.size * 95 * pos.f);
    const h = Math.max(8, RUNWAY.size * 26 * pos.f);
    drawIslandShape(ctx, pos.x, pos.y, w, h, 0, pos.f);
    // The runway strip itself: a grey band with white dashes, seen from
    // behind as the plane comes in on its heading.
    const stripW = w * 0.9;
    const stripH = Math.max(5, h * 0.55);
    ctx.fillStyle = '#3a4148';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y - h * 0.12, stripW / 2, stripH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f7fa';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(pos.x + i * stripW * 0.18, pos.y - h * 0.12, Math.max(2, stripW * 0.035), Math.max(1.5, stripH * 0.28), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pos.f > 0.25) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(Math.max(12, 26 * pos.f))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('RWY 09', pos.x, pos.y - h * 0.12 - stripH);
    }
  }
}

function drawRings(ctx, world) {
  const ring = world.ringsPassed < RINGS.length ? RINGS[world.ringsPassed] : null;
  for (let i = world.ringsPassed; i < RINGS.length; i += 1) {
    const target = RINGS[i];
    const ahead = target.dist - world.dist;
    if (ahead < -0.5 || ahead > GAME.ringAhead) continue;
    const pos = project(world, target.lateral, target.alt, target.dist);
    const radius = Math.max(10, Math.min(430, 165 * pos.f));
    const isNext = i === world.ringsPassed;
    ctx.save();
    ctx.shadowColor = COLORS.ringGlow;
    ctx.shadowBlur = isNext ? 26 : 10;
    ctx.strokeStyle = isNext ? COLORS.ring : 'rgba(255, 201, 60, 0.55)';
    ctx.lineWidth = Math.max(3, 9 * pos.f);
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, radius, radius * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(1.5, 2.5 * pos.f);
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, radius * 0.82, radius * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // The distance and the chevron only show once the ring is close
    // enough to matter; far away it is a small gold dot on the horizon and
    // the label would clutter the screen.
    if (isNext && ahead <= 5.2) {
      // Distance to the next ring, in nautical miles.
      ctx.fillStyle = COLORS.hudAmber;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${ahead.toFixed(1)} NM`, pos.x, pos.y + radius + 30);
      // A chevron above the ring so the eye finds it at a glance.
      ctx.fillStyle = COLORS.ring;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y - radius - 34);
      ctx.lineTo(pos.x - 12, pos.y - radius - 16);
      ctx.lineTo(pos.x + 12, pos.y - radius - 16);
      ctx.closePath();
      ctx.fill();
    }
  }

  // When the next ring sits off the frame, an arrow on the edge points at it.
  if (ring) {
    const pos = project(world, ring.lateral, ring.alt, ring.dist);
    const offX = pos.x < 60 || pos.x > W - 60;
    const offY = pos.y < 90 || pos.y > H - 90;
    if ((offX || offY) && ring.dist - world.dist > 0.5) {
      const ax = Math.max(50, Math.min(W - 50, pos.x));
      const ay = Math.max(110, Math.min(H - 60, pos.y));
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.atan2(pos.y - ay, pos.x - ax));
      ctx.fillStyle = COLORS.ring;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -12);
      ctx.lineTo(-12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawPlane(ctx, world, time) {
  // The plane in chase view, banking with the turn and bobbing gently.
  const bob = Math.sin(time * 2.1) * 3;
  const cx = W / 2;
  const cy = 478 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((world.bank * Math.PI) / 180);
  ctx.scale(1, 1);

  // Main wings, wide and slightly swept, with red tips.
  ctx.fillStyle = COLORS.planeWhite;
  ctx.beginPath();
  ctx.moveTo(-178, 6);
  ctx.lineTo(-150, -16);
  ctx.lineTo(-40, -8);
  ctx.lineTo(40, -8);
  ctx.lineTo(150, -16);
  ctx.lineTo(178, 6);
  ctx.lineTo(120, 16);
  ctx.lineTo(-120, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.planeRed;
  ctx.fillRect(-178, -4, 26, 14);
  ctx.fillRect(152, -4, 26, 14);
  // Navigation lights: red on the left, green on the right.
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-182, 2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#39ff88';
  ctx.beginPath();
  ctx.arc(182, 2, 6, 0, Math.PI * 2);
  ctx.fill();

  // Fuselage, narrowing away from the viewer toward the nose.
  ctx.fillStyle = COLORS.planeWhite;
  ctx.beginPath();
  ctx.moveTo(-26, 78);
  ctx.lineTo(-20, -58);
  ctx.quadraticCurveTo(0, -84, 20, -58);
  ctx.lineTo(26, 78);
  ctx.quadraticCurveTo(0, 92, -26, 78);
  ctx.fill();
  // Red cheatline down the fuselage.
  ctx.fillStyle = COLORS.planeRed;
  ctx.beginPath();
  ctx.moveTo(-22, 30);
  ctx.lineTo(-17, -52);
  ctx.lineTo(17, -52);
  ctx.lineTo(22, 30);
  ctx.closePath();
  ctx.fill();
  // Dark canopy strip near the nose.
  ctx.fillStyle = COLORS.planeDark;
  ctx.beginPath();
  ctx.ellipse(0, -46, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tailplane and fin, close to the viewer at the bottom.
  ctx.fillStyle = COLORS.planeWhite;
  ctx.beginPath();
  ctx.moveTo(-72, 66);
  ctx.lineTo(-58, 48);
  ctx.lineTo(58, 48);
  ctx.lineTo(72, 66);
  ctx.lineTo(30, 76);
  ctx.lineTo(-30, 76);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.planeRed;
  ctx.beginPath();
  ctx.moveTo(-8, 78);
  ctx.lineTo(-4, 34);
  ctx.lineTo(4, 34);
  ctx.lineTo(8, 78);
  ctx.closePath();
  ctx.fill();

  // Engine glow at the tail while the throttle is open.
  if (world.speed > PLANE.startSpeed) {
    const glow = ctx.createRadialGradient(0, 84, 2, 0, 84, 26);
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.9)');
    glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 84, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudBack;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHUD(ctx, world) {
  const minutes = Math.floor(world.timeLeft / 60);
  const seconds = Math.floor(world.timeLeft % 60);
  const clock = `${minutes}:${String(seconds).padStart(2, '0')}`;

  // Left panel: the flight instruments, lit amber and cyan.
  panel(ctx, 16, 14, 330, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('ALTITUDE', 30, 36);
  ctx.fillText('SPEED', 30, 62);
  ctx.fillText('HEADING', 30, 88);
  ctx.fillStyle = COLORS.hudAmber;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${Math.round(world.alt).toLocaleString('en-US')} FT`, 130, 38);
  ctx.fillText(`${Math.round(world.speed)} KT`, 130, 64);
  ctx.fillText(`${String(Math.round(world.heading)).padStart(3, '0')}°`, 130, 90);

  // Compass strip across the top centre.
  ctx.fillStyle = COLORS.hudBack;
  roundRect(ctx, 470, 14, 340, 34, 8);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(470, 14, 340, 34);
  ctx.clip();
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const hdg = Math.round(world.heading + d);
    const x = 640 + d * 2.4;
    const label = ((hdg % 360) + 360) % 360;
    const name = label === 0 ? 'N' : label === 90 ? 'E' : label === 180 ? 'S' : label === 270 ? 'W' : String(label);
    ctx.fillText(name, x, 36);
  }
  ctx.restore();
  ctx.fillStyle = COLORS.ring;
  ctx.beginPath();
  ctx.moveTo(640, 14);
  ctx.lineTo(632, 26);
  ctx.lineTo(648, 26);
  ctx.closePath();
  ctx.fill();

  // Right panel: mission progress.
  panel(ctx, W - 346, 14, 330, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SKOR', W - 332, 36);
  ctx.fillText('CINCIN', W - 332, 62);
  ctx.fillText('WAKTU', W - 332, 88);
  ctx.fillStyle = world.timeLeft < 20 ? COLORS.hudRed : COLORS.hudAmber;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(String(world.score), W - 250, 38);
  ctx.fillStyle = COLORS.hudAmber;
  ctx.fillText(`${world.ringsPassed}/8`, W - 250, 64);
  ctx.fillText(clock, W - 250, 90);

  // Lives as small plane marks under the right panel.
  for (let i = 0; i < GAME.lives; i += 1) {
    const x = W - 330 + i * 30;
    const y = 128;
    ctx.fillStyle = i < world.lives ? COLORS.hudGreen : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x - 9, y + 7);
    ctx.lineTo(x + 9, y + 7);
    ctx.closePath();
    ctx.fill();
  }

  // Attitude indicator, bottom left: a little horizon that banks with us.
  const ax = 78;
  const ay = H - 78;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, 44, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(ax, ay);
  ctx.rotate((-world.bank * Math.PI) / 180);
  ctx.fillStyle = '#2f6fb0';
  ctx.fillRect(-46, -46, 92, 46);
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-46, 0, 92, 46);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-46, -2, 92, 4);
  ctx.restore();
  ctx.strokeStyle = COLORS.hudCyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudAmber;
  ctx.beginPath();
  ctx.moveTo(ax, ay - 6);
  ctx.lineTo(ax - 14, ay + 8);
  ctx.lineTo(ax + 14, ay + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', ax, ay + 62);

  // Throttle bar, bottom right.
  const bx = W - 52;
  const by = H - 132;
  ctx.fillStyle = COLORS.hudBack;
  roundRect(ctx, bx - 14, by - 10, 30, 120, 8);
  ctx.fill();
  const frac = (world.speed - PLANE.minSpeed) / (PLANE.maxSpeed - PLANE.minSpeed);
  ctx.fillStyle = COLORS.hudGreen;
  ctx.fillRect(bx - 8, by + 96 - frac * 96, 16, frac * 96);
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THR', bx + 1, by + 126);

  // Floating messages from the world, centre top under the HUD.
  ctx.textAlign = 'center';
  world.messages.forEach((message, i) => {
    ctx.globalAlpha = Math.min(1, message.ttl);
    ctx.fillStyle = COLORS.hudAmber;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(message.text, W / 2, 150 + i * 38);
  });
  ctx.globalAlpha = 1;

  // Golden flash when a ring is cleared.
  if (world.flash > 0) {
    const glow = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 700);
    glow.addColorStop(0, `rgba(255, 201, 60, ${0.35 * (world.flash / 0.4)})`);
    glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  // Low altitude warning bar.
  if (world.alt < 320 && world.status === 'fly') {
    const blink = Math.floor(world.elapsed * 4) % 2 === 0;
    if (blink) {
      ctx.fillStyle = 'rgba(214, 48, 48, 0.85)';
      roundRect(ctx, W / 2 - 190, H - 56, 380, 40, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TARIK KE ATAS — LAUT DI BAWAH!', W / 2, H - 28);
    }
  }
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('LANGIT NUSANTARA', W / 2, 168);
  ctx.fillStyle = COLORS.ring;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('MISI CINCIN — TERBANG MELINTASI KEPULAUAN', W / 2, 214);

  panel(ctx, W / 2 - 330, 258, 660, 190);
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TERBANG LEWATI 8 CINCIN EMAS MENUJU LANDASAN', W / 2, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText('Keyboard:  ← → belok   •   ↑ ↓ naik / turun   •   Shift gas   •   Spasi mulai', W / 2, 330);
  ctx.fillText('Mouse:  gerakkan untuk mengarahkan   •   tahan klik untuk gas   •   P jeda   •   M suara', W / 2, 360);
  ctx.fillText('Tiap cincin +100 poin dan +4 detik. Jatuh ke laut kehilangan 1 nyawa.', W / 2, 390);
  ctx.fillStyle = COLORS.hudAmber;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Waktu 120 detik  •  3 nyawa  •  Landasan di Pulau Runway 09', W / 2, 424);

  // The start button; main.js reads its bounds for clicks.
  ctx.fillStyle = COLORS.ring;
  roundRect(ctx, W / 2 - 150, 486, 300, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#1d2b12';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('MULAI TERBANG', W / 2, 528);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  ctx.fillText('atau tekan Spasi', W / 2, 580);
  if (best > 0) {
    ctx.fillStyle = COLORS.hudAmber;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`SKOR TERBAIK: ${best}`, W / 2, 616);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('JEDA', W / 2, 330);
  ctx.font = '24px sans-serif';
  ctx.fillText('Tekan P atau Esc untuk lanjut terbang', W / 2, 380);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  if (world.won) {
    ctx.fillStyle = COLORS.ring;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('MISI SELESAI!', W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    ctx.fillText('Semua 8 cincin dilewati — selamat datang di Pulau Runway 09.', W / 2, 300);
  } else {
    ctx.fillStyle = COLORS.hudRed;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('MISI GAGAL', W / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '26px sans-serif';
    const reason = world.lives <= 0 ? 'Pesawat jatuh ke laut.' : 'Waktu habis sebelum semua cincin dilewati.';
    ctx.fillText(reason, W / 2, 300);
  }
  panel(ctx, W / 2 - 260, 340, 520, 150);
  ctx.fillStyle = COLORS.hudCyan;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('SKOR AKHIR', W / 2, 378);
  ctx.fillStyle = COLORS.hudAmber;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(String(world.score), W / 2, 436);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Cincin ${world.ringsPassed}/8  •  Sisa waktu ${Math.max(0, Math.ceil(world.timeLeft))} detik  •  Nyawa ${world.lives}`, W / 2, 470);

  ctx.fillStyle = COLORS.ring;
  roundRect(ctx, W / 2 - 170, 528, 340, 60, 12);
  ctx.fill();
  ctx.fillStyle = '#1d2b12';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('TERBANG LAGI', W / 2, 567);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  ctx.fillText('atau tekan Spasi', W / 2, 616);
}

// The one draw call: scene, plane, instruments, then the screen on top.
export function render(ctx, world, screen, best, time) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, world);
  drawSea(ctx, world);
  drawIslands(ctx, world);
  drawRings(ctx, world);
  drawPlane(ctx, world, time);
  drawHUD(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_PAUSE) drawPaused(ctx);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
}
