// render.js — everything the eye sees: parallax stars, nebula wash, planets,
// stations, rocks, Kestrel and her engine wake, the scan pulse and the labels.
// All art is drawn here from numbers; no image file is loaded.

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  let seed = 977;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    stars.push({
      x: rand() * 6400, y: rand() * 4200,
      size: 0.8 + rand() * 2.0,
      depth: 0.25 + rand() * 0.75,
      twinkle: rand() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 1200, y: 800, r: 900, color: 'rgba(64, 90, 140, 0.20)' },
    { x: 5200, y: 3400, r: 1100, color: 'rgba(120, 70, 110, 0.16)' },
    { x: 3400, y: 2400, r: 800, color: 'rgba(50, 110, 100, 0.14)' },
    { x: 1500, y: 2100, r: 850, color: 'rgba(50, 110, 100, 0.16)' },
  ];
  return { ctx, stars, nebulae, particles: [] };
}

export function resizeRenderer(renderer, width, height) {
  renderer.ctx.canvas.width = width;
  renderer.ctx.canvas.height = height;
}

function drawStars(renderer, cam, time) {
  const { ctx, stars } = renderer;
  for (const s of stars) {
    const sx = (s.x - cam.x * s.depth) % 6400;
    const sy = (s.y - cam.y * s.depth) % 4200;
    const px = sx < 0 ? sx + 6400 : sx;
    const py = sy < 0 ? sy + 4200 : sy;
    const screenX = px - cam.x;
    const screenY = py - cam.y;
    if (screenX < -4 || screenX > ctx.canvas.width + 4 || screenY < -4 || screenY > ctx.canvas.height + 4) continue;
    const tw = 0.7 + 0.3 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw * s.depth;
    ctx.fillStyle = '#dfeaf2';
    ctx.fillRect(screenX, screenY, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(renderer, cam) {
  const { ctx, nebulae } = renderer;
  for (const n of nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > ctx.canvas.width + n.r || sy < -n.r || sy > ctx.canvas.height + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -p.radius * 3 || sx > ctx.canvas.width + p.radius * 3 || sy < -p.radius * 3 || sy > ctx.canvas.height + p.radius * 3) return;
  if (p.ring) {
    ctx.strokeStyle = 'rgba(216, 184, 120, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.7, p.radius * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius);
  g.addColorStop(0, p.colors[0]);
  g.addColorStop(1, p.colors[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface shading: a slow-turning band and a terminator shadow.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(sx - p.radius, sy - p.radius * 0.2 + Math.sin(time * 0.2 + p.x) * 6, p.radius * 2, p.radius * 0.16);
  // Surface marks: a few darker patches, fixed per world, so each planet reads as a place.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 4; i++) {
    const a = p.x * 0.37 + i * 1.7;
    const mx = sx + Math.cos(a) * p.radius * 0.55;
    const my = sy + Math.sin(a * 1.3) * p.radius * 0.5;
    ctx.beginPath();
    ctx.arc(mx, my, p.radius * (0.12 + (i % 2) * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(sx + p.radius * 0.45, sy + p.radius * 0.3, p.radius * 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (p.surveyed) {
    ctx.strokeStyle = '#59d6c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name plate, always legible.
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,7,12,0.65)';
  const label = p.surveyed ? `${p.name} · charted` : p.name;
  const w = ctx.measureText(label).width;
  ctx.fillRect(sx - w / 2 - 6, sy + p.radius + 8, w + 12, 22);
  ctx.fillStyle = p.scanned ? '#ffd9a0' : '#e8eef4';
  ctx.fillText(label, sx, sy + p.radius + 24);
  if (p.scanned && !p.surveyed) {
    const pips = '●'.repeat(p.ore) + '○'.repeat(3 - p.ore);
    ctx.fillStyle = '#ffb454';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`ore ${pips}`, sx, sy + p.radius + 44);
  }
}

function drawStation(ctx, s, cam, time) {
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.4 + s.x) * 0.08);
  ctx.strokeStyle = '#9fb0bd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#59d6c9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-s.radius, 0);
  ctx.lineTo(s.radius, 0);
  ctx.moveTo(0, -s.radius);
  ctx.lineTo(0, s.radius);
  ctx.stroke();
  ctx.restore();
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8eef4';
  ctx.fillText(s.name, sx, sy + s.radius + 20);
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  // Engine wake: a fading trail of the last positions.
  ctx.strokeStyle = 'rgba(255, 180, 84, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ship.trail.forEach((t, i) => {
    const px = t.x - cam.x;
    const py = t.y - cam.y;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb454';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#59d6c9';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Waypoint marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - cam.x;
    const wy = ship.waypoint.y - cam.y;
    ctx.strokeStyle = '#59d6c9';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(wx, wy, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.strokeStyle = 'rgba(89, 214, 201, 0.25)';
    ctx.stroke();
  }
}

export function spawnThrustParticles(renderer, ship) {
  if (!ship.thrusting) return;
  const back = ship.thrustAngle + Math.PI;
  renderer.particles.push({
    x: ship.x + Math.cos(back) * 14,
    y: ship.y + Math.sin(back) * 14,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 40,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 40,
    life: 0.5 + Math.random() * 0.3,
    max: 0.8,
  });
}

export function renderFrame(renderer, state, time) {
  const { ctx } = renderer;
  const cam = state.camera;
  ctx.fillStyle = '#04070c';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawNebulae(renderer, cam);
  drawStars(renderer, cam, time);

  // Scan pulse: an expanding ring that answers what is near.
  const pulse = state.scanner.pulse;
  if (pulse) {
    const sx = pulse.x - cam.x;
    const sy = pulse.y - cam.y;
    const alpha = Math.max(0, 1 - pulse.radius / pulse.max);
    ctx.strokeStyle = `rgba(89, 214, 201, ${0.75 * alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, pulse.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(89, 214, 201, ${0.25 * alpha})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(sx, sy, pulse.radius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const a of state.world.anomalies) {
    const sx = a.x - cam.x;
    const sy = a.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, a.radius);
    g.addColorStop(0, 'rgba(89, 214, 201, 0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, a.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb0bd';
    ctx.fillText(a.name, sx, sy + a.radius + 16);
  }

  for (const rock of state.world.asteroids) {
    if (rock.taken) continue;
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (sx < -30 || sx > ctx.canvas.width + 30 || sy < -30 || sy > ctx.canvas.height + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.spin);
    ctx.fillStyle = '#8a7a62';
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.4);
    ctx.lineTo(-rock.radius * 0.3, -rock.radius);
    ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
    ctx.lineTo(rock.radius, rock.radius * 0.5);
    ctx.lineTo(0, rock.radius);
    ctx.lineTo(-rock.radius * 0.8, rock.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const p of state.world.planets) drawPlanet(ctx, p, cam, time);
  for (const s of state.world.stations) drawStation(ctx, s, cam, time);

  // Thrust particles.
  for (let i = renderer.particles.length - 1; i >= 0; i--) {
    const pt = renderer.particles[i];
    pt.life -= 1 / 60;
    if (pt.life <= 0) { renderer.particles.splice(i, 1); continue; }
    pt.x += pt.vx / 60;
    pt.y += pt.vy / 60;
    ctx.globalAlpha = pt.life / pt.max;
    ctx.fillStyle = '#ffb454';
    ctx.fillRect(pt.x - cam.x - 1.5, pt.y - cam.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, state.ship, cam);

  // Range ring around the ship: what a scan would reach.
  ctx.strokeStyle = 'rgba(89, 214, 201, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(state.ship.x - cam.x, state.ship.y - cam.y, state.res.scanRange, 0, Math.PI * 2);
  ctx.stroke();
}
