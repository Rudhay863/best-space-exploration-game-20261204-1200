// ship.js — Kestrel's motion: thrust, drift, and the autopilot that flies a clicked course.
// Fuel is spent by the caller (resources.js); this file only moves the ship.

export const SHIP_THRUST = 340; // pixels per second squared
export const SHIP_DRAG = 0.22; // gentle drag per second, so drift fades slowly
export const SHIP_MAX_SPEED = 420;

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    thrustAngle: 0,
    waypoint: null, // {x, y} set by a mouse click, flown by the autopilot
    trail: [], // recent positions, drawn as an engine wake
  };
}

// Steer toward a point with the same thrust the keys use. Returns true while burning.
export function steerToward(ship, tx, ty, dt) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 26) return false;
  const want = Math.atan2(dy, dx);
  // Ease off as we close in, so the ship settles instead of orbiting the point.
  const power = Math.min(1, dist / 220);
  applyThrust(ship, want, dt, power);
  return true;
}

export function applyThrust(ship, angle, dt, power = 1) {
  ship.vx += Math.cos(angle) * SHIP_THRUST * power * dt;
  ship.vy += Math.sin(angle) * SHIP_THRUST * power * dt;
  ship.thrusting = true;
  ship.thrustAngle = angle;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
}

export function updateShip(ship, dt, world) {
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls at the edge of the charted Reach.
  if (ship.x < 60) { ship.x = 60; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > world.width - 60) { ship.x = world.width - 60; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 60) { ship.y = 60; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > world.height - 60) { ship.y = world.height - 60; ship.vy = -Math.abs(ship.vy) * 0.4; }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 24) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
  ship.thrusting = false;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
