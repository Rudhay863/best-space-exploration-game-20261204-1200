// scan.js — scanning and surveying: the two verbs that turn flying into exploring.
// A scan answers what is nearby; a survey lands the discovery and its bonus.

export const SCAN_COOLDOWN_SECONDS = 5;
export const SURVEY_SOL_COST = 2;

export function createScanner() {
  return {
    cooldown: 0,
    pulse: null, // {x, y, radius, max} — the expanding ring the renderer draws
    pulseTimer: 0,
  };
}

export function tickScanner(scanner, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (scanner.pulse) {
    scanner.pulse.radius += 620 * dt;
    scanner.pulseTimer += dt;
    if (scanner.pulse.radius >= scanner.pulse.max || scanner.pulseTimer > 2.2) scanner.pulse = null;
  }
}

// Fire a scan from the ship. Returns the planets it revealed, or null when it cannot fire.
export function fireScan(scanner, res, ship, world, onReveal) {
  if (scanner.cooldown > 0) return null;
  if (res.fuel < 2) return null;
  res.fuel = Math.max(0, res.fuel - 2);
  scanner.cooldown = SCAN_COOLDOWN_SECONDS;
  scanner.pulse = { x: ship.x, y: ship.y, radius: 10, max: res.scanRange };
  scanner.pulseTimer = 0;
  const revealed = [];
  for (const p of world.planets) {
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d <= res.scanRange && !p.scanned) {
      p.scanned = true;
      revealed.push(p);
    }
  }
  if (onReveal) onReveal(revealed);
  return revealed;
}

// Survey a planet up close: slow, near, and worth the Sol it costs.
// Returns a result object the caller turns into log lines and a banner.
export function surveyPlanet(planet, res, log, addEntry) {
  if (planet.surveyed) return { ok: false, reason: 'already charted' };
  planet.surveyed = true;
  const oreFound = planet.ore * 8;
  res.ore += oreFound;
  res.sol += SURVEY_SOL_COST;
  res.score += 100 + oreFound * 2;
  addEntry(log, res.sol, `${planet.name} surveyed: ${oreFound} ore. ${planet.discovery}`);
  let bonusLine = '';
  const b = planet.bonus;
  if (b.kind === 'credits') { res.credits += b.amount; res.score += 25; }
  if (b.kind === 'ore') { res.ore += b.amount; res.score += 25; }
  if (b.kind === 'fuel') { res.fuel = Math.min(100, res.fuel + b.amount); res.score += 25; }
  if (b.kind === 'scan') { res.scanRange = res.scanRange * b.amount; res.score += 25; }
  bonusLine = b.text;
  addEntry(log, res.sol, bonusLine);
  return { ok: true, planet, oreFound, bonusLine };
}

// Scoop a rock by flying through it: small ore, no Sol cost, the reward for going further.
export function scoopAsteroid(rock, res, ship) {
  if (rock.taken) return false;
  if (Math.hypot(rock.x - ship.x, rock.y - ship.y) > rock.radius + 18) return false;
  rock.taken = true;
  res.ore += rock.ore;
  res.score += rock.ore * 3;
  return true;
}
