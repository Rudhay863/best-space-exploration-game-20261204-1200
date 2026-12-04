// world.js — the Aurelia Reach: its planets, stations, rocks and anomalies.
// Nothing here knows about drawing or input; it only describes what is out there.

export const WORLD_WIDTH = 6400;
export const WORLD_HEIGHT = 4200;

export function buildWorld() {
  const planets = [
    {
      id: 'vess', name: 'Vess', x: 1150, y: 2050, radius: 64,
      colors: ['#b98a5a', '#7d5a38'], ring: false,
      ore: 1, discovery: 'Buried survey beacon from the first expedition, still blinking.',
      bonus: { kind: 'credits', amount: 25, text: 'Beacon salvage: +25 credits.' },
    },
    {
      id: 'thren', name: 'Thren', x: 2600, y: 700, radius: 78,
      colors: ['#d8a24a', '#a8762e'], ring: false,
      ore: 2, discovery: 'Dune seas hide a vein of amber ore under the third ridge.',
      bonus: { kind: 'ore', amount: 6, text: 'Amber vein: +6 ore.' },
    },
    {
      id: 'kallo', name: 'Kallo', x: 3600, y: 1200, radius: 70,
      colors: ['#7fae8a', '#4d7a58'], ring: false,
      ore: 2, discovery: 'A freshwater lake the charts never listed, ringed by green shallows.',
      bonus: { kind: 'fuel', amount: 20, text: 'Lake ice refined: +20 fuel.' },
    },
    {
      id: 'iri', name: 'Iri', x: 4800, y: 900, radius: 60,
      colors: ['#a8d8e8', '#6fa8c0'], ring: false,
      ore: 2, discovery: 'An ion bloom over the pole. Scans reach twice as far from here.',
      bonus: { kind: 'scan', amount: 2, text: 'Ion bloom: scan range doubled.' },
    },
    {
      id: 'mott', name: 'Mott', x: 5600, y: 2100, radius: 84,
      colors: ['#c65a3a', '#7e2f1c'], ring: false,
      ore: 3, discovery: 'Volcanic vents pour black glass ore across the caldera floor.',
      bonus: { kind: 'ore', amount: 10, text: 'Black glass haul: +10 ore.' },
    },
    {
      id: 'sarn', name: 'Sarn', x: 4600, y: 3200, radius: 130,
      colors: ['#d8b878', '#9a7a3e'], ring: true,
      ore: 3, discovery: 'Shepherd moons herd the ring. A mining cache drifts in the gap.',
      bonus: { kind: 'credits', amount: 40, text: 'Ring cache: +40 credits.' },
    },
    {
      id: 'pell', name: 'Pell', x: 2800, y: 3400, radius: 92,
      colors: ['#4a90c8', '#2a5a88'], ring: false,
      ore: 2, discovery: 'An ocean world. Something vast moves under the storm band.',
      bonus: { kind: 'fuel', amount: 25, text: 'Storm hydrogen skimmed: +25 fuel.' },
    },
    {
      id: 'ostra', name: 'Ostra', x: 1200, y: 3300, radius: 58,
      colors: ['#b48ad8', '#6e4a9a'], ring: false,
      ore: 3, discovery: 'The Ostra Beacon: an alien relay, older than the Reach, answering your ping.',
      bonus: { kind: 'credits', amount: 60, text: 'Beacon archive sold to the cartographers: +60 credits.' },
    },
  ];

  for (const p of planets) {
    p.scanned = false;
    p.surveyed = false;
    p.angle = 0;
  }

  const stations = [
    { id: 'haven', name: 'Haven Ring', x: 800, y: 2100, radius: 46, home: true },
    { id: 'waystation', name: 'Waystation Kallo', x: 3300, y: 1550, radius: 40, home: false },
  ];

  // A seeded scatter of mineable rocks across the middle belt.
  const asteroids = [];
  let seed = 20261204;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 42; i++) {
    asteroids.push({
      x: 1700 + rand() * 3400,
      y: 1750 + rand() * 900,
      radius: 8 + rand() * 14,
      ore: 1 + Math.floor(rand() * 3),
      taken: false,
      spin: rand() * Math.PI * 2,
    });
  }

  const anomalies = [
    { id: 'bloom', name: 'Ion bloom', x: 4800, y: 700, radius: 120 },
    { id: 'relic', name: 'Derelict relay', x: 1500, y: 3050, radius: 90 },
  ];

  return { planets, stations, asteroids, anomalies };
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

export function nearestStation(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = Math.hypot(s.x - x, s.y - y) - s.radius;
    if (d < bestD) { bestD = d; best = s; }
  }
  return { station: best, gap: bestD };
}

export function chartedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}
