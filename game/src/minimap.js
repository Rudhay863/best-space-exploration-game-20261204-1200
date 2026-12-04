// minimap.js — the chart of the Reach: a small live map of the whole system.
// Planets show in their own colours once scanned, dim before that; stations are
// squares, Kestrel is the amber mark, and the frame shows what the main view holds.
// Clicking the chart sets an autopilot course, the same as clicking open space.

export function createMinimap(canvas, getShip) {
  const ctx = canvas.getContext('2d');
  const scaleX = canvas.width / 6400;
  const scaleY = canvas.height / 4200;
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const ship = getShip();
    if (!ship) return;
    ship.waypoint = {
      x: ((e.clientX - rect.left) / rect.width) * 6400,
      y: ((e.clientY - rect.top) / rect.height) * 4200,
    };
  });
  return { ctx, canvas, scaleX, scaleY };
}

export function drawMinimap(minimap, world, ship, camera, viewW, viewH) {
  const { ctx, canvas, scaleX, scaleY } = minimap;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(4, 7, 12, 0.55)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const p of world.planets) {
    const x = p.x * scaleX;
    const y = p.y * scaleY;
    ctx.beginPath();
    ctx.arc(x, y, p.surveyed ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = p.scanned ? p.colors[0] : 'rgba(159, 176, 189, 0.45)';
    ctx.fill();
    if (p.surveyed) {
      ctx.strokeStyle = '#59d6c9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const s of world.stations) {
    ctx.fillStyle = '#e8eef4';
    ctx.fillRect(s.x * scaleX - 3, s.y * scaleY - 3, 6, 6);
  }
  // The frame: what the main view currently holds.
  ctx.strokeStyle = 'rgba(89, 214, 201, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(camera.x * scaleX, camera.y * scaleY, viewW * scaleX, viewH * scaleY);
  // Kestrel.
  const sx = ship.x * scaleX;
  const sy = ship.y * scaleY;
  ctx.fillStyle = '#ffb454';
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 180, 84, 0.6)';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, Math.PI * 2);
  ctx.stroke();
}
