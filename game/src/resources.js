// resources.js — the expedition's economy: fuel, ore, credits and the Sol clock.
// Every number the HUD shows comes from here, and every spend goes through here.

export const FUEL_MAX = 100;
export const THRUST_BURN_PER_SECOND = 7;
export const SCAN_COST = 2;
export const ORE_PRICE = 6; // credits per unit of ore at a station
export const REFUEL_PRICE_PER_UNIT = 0.5; // credits per unit of fuel
export const TOW_COST = 20;
export const MISSION_SOL_LIMIT = 40;

export function createResources() {
  return {
    fuel: FUEL_MAX,
    ore: 0,
    credits: 50,
    sol: 1,
    solProgress: 0, // seconds of play banked toward the next Sol
    scanRange: 900,
    score: 0,
  };
}

// One Sol passes every 24 seconds of flight; surveys and tows add whole Sols.
export function tickClock(res, dt) {
  res.solProgress += dt;
  while (res.solProgress >= 24) {
    res.solProgress -= 24;
    res.sol += 1;
  }
}

export function burnThrust(res, dt) {
  const spent = Math.min(res.fuel, THRUST_BURN_PER_SECOND * dt);
  res.fuel -= spent;
  return spent;
}

export function canScan(res) {
  return res.fuel >= SCAN_COST;
}

export function spendScan(res) {
  res.fuel = Math.max(0, res.fuel - SCAN_COST);
}

export function addOre(res, n) {
  res.ore += n;
}

export function addCredits(res, n) {
  res.credits += n;
}

export function addFuel(res, n) {
  res.fuel = Math.min(FUEL_MAX, res.fuel + n);
}

// Trade at a station: sell all ore, then top the tank up as far as credits allow.
// Returns a line for the log.
export function tradeAtStation(res) {
  const lines = [];
  if (res.ore > 0) {
    const earned = res.ore * ORE_PRICE;
    res.credits += earned;
    lines.push(`Sold ${res.ore} ore for ${earned} credits.`);
    res.ore = 0;
  }
  const missing = FUEL_MAX - res.fuel;
  if (missing > 0 && res.credits > 0) {
    const afford = Math.floor(res.credits / REFUEL_PRICE_PER_UNIT);
    const bought = Math.min(missing, afford);
    if (bought > 0) {
      const cost = Math.ceil(bought * REFUEL_PRICE_PER_UNIT);
      res.credits -= cost;
      res.fuel += bought;
      lines.push(`Refuelled ${bought} fuel for ${cost} credits.`);
    }
  }
  if (lines.length === 0) lines.push('Nothing to trade: tank full, hold empty.');
  return lines.join(' ');
}

// Out of fuel far from help: a tug drags Kestrel to Haven Ring.
export function callTow(res) {
  if (res.credits < TOW_COST) return null;
  res.credits -= TOW_COST;
  res.fuel = 30;
  res.sol += 3;
  res.score = Math.max(0, res.score - 50);
  return 'Tug hauled Kestrel back to Haven Ring: 30 fuel, 3 Sols lost.';
}

export function missionOver(res, charted) {
  if (charted >= 8) return 'complete';
  if (res.sol > MISSION_SOL_LIMIT) return 'time';
  return null;
}
