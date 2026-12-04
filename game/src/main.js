// main.js — Aurelia Drift: the loop that ties ship, world, resources, scan and log together.
// Opens on a desktop browser from static files, plays offline, keyboard + mouse.

import { buildWorld, nearestPlanet, nearestStation, chartedCount, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createShip, applyThrust, updateShip, steerToward, shipSpeed } from './ship.js';
import { createResources, tickClock, burnThrust, tradeAtStation, callTow, missionOver, FUEL_MAX } from './resources.js';
import { createLog, addLogEntry, renderLog } from './log.js';
import { createScanner, tickScanner, fireScan, surveyPlanet, scoopAsteroid } from './scan.js';
import { createInput, thrustDirection, takePressed } from './input.js';
import { createRenderer, resizeRenderer, renderFrame, spawnThrustParticles } from './render.js';
import { createMinimap, drawMinimap } from './minimap.js';

const canvas = document.getElementById('sky');
const els = {
  fuelFill: document.getElementById('fuelFill'),
  fuelValue: document.getElementById('fuelValue'),
  oreValue: document.getElementById('oreValue'),
  creditValue: document.getElementById('creditValue'),
  solValue: document.getElementById('solValue'),
  chartValue: document.getElementById('chartValue'),
  objectiveText: document.getElementById('objectiveText'),
  contextHint: document.getElementById('contextHint'),
  logList: document.getElementById('logList'),
  banner: document.getElementById('banner'),
  endcard: document.getElementById('endcard'),
  endTitle: document.getElementById('endTitle'),
  endText: document.getElementById('endText'),
  scanButton: document.getElementById('scanButton'),
  surveyButton: document.getElementById('surveyButton'),
  dockButton: document.getElementById('dockButton'),
  towButton: document.getElementById('towButton'),
  againButton: document.getElementById('againButton'),
};

const state = {
  world: buildWorld(),
  ship: null,
  res: createResources(),
  log: createLog(),
  scanner: createScanner(),
  camera: { x: 0, y: 0 },
  input: null,
  renderer: null,
  minimap: null,
  bannerTimer: 0,
  over: false,
  scene: 'cover',
};

function showBanner(html, seconds = 5) {
  els.banner.innerHTML = html;
  els.banner.hidden = false;
  state.bannerTimer = seconds;
}

function hideBanner() {
  els.banner.hidden = true;
  state.bannerTimer = 0;
}

function startExpedition() {
  state.world = buildWorld();
  state.res = createResources();
  state.log = createLog();
  state.scanner = createScanner();
  state.over = false;
  const home = state.world.stations[0];
  state.ship = createShip(home.x + 140, home.y + 60);
  state.ship.angle = 0;
  hideBanner();
  els.endcard.hidden = true;
  addLogEntry(state.log, 1, 'Departed Haven Ring. The Reach is uncharted — eight worlds, one skiff, forty Sols.');
  updateHud();
}

function updateHud() {
  const { res, world } = state;
  els.fuelValue.textContent = String(Math.round(res.fuel));
  els.fuelFill.style.width = `${(res.fuel / FUEL_MAX) * 100}%`;
  els.fuelFill.classList.toggle('low', res.fuel < 20);
  els.oreValue.textContent = String(res.ore);
  els.creditValue.textContent = String(res.credits);
  els.solValue.textContent = String(res.sol);
  const charted = chartedCount(world);
  els.chartValue.textContent = `${charted} / 8`;
  els.objectiveText.textContent = charted >= 8
    ? 'All eight worlds charted. Bring Kestrel home to Haven Ring to close the expedition.'
    : `Chart all 8 worlds of the Reach, then bring Kestrel home to Haven Ring before Sol 40. (${charted} charted)`;
  const near = nearestPlanet(world, state.ship.x, state.ship.y);
  const nearStation = nearestStation(world, state.ship.x, state.ship.y);
  const speed = shipSpeed(state.ship);
  if (nearStation.gap < 70 && speed < 60) {
    els.contextHint.textContent = `${nearStation.station.name} in range. Press R to dock and trade: sell ore, refuel.`;
  } else if (near.gap < 60 && speed < 60) {
    els.contextHint.textContent = near.planet.surveyed
      ? `${near.planet.name} already charted. Pick another world on the chart.`
      : `${near.planet.name} in range. Press E to survey it — 2 Sols, ore and a discovery.`;
  } else if (near.gap < 400) {
    els.contextHint.textContent = `Closing on ${near.planet.name}. Slow down inside its ring to survey, or scan first.`;
  } else {
    els.contextHint.textContent = 'Thrust with WASD or arrows. Click open space to set a course. Space scans. E surveys a world up close.';
  }
  els.scanButton.disabled = state.scanner.cooldown > 0 || res.fuel < 2;
  els.surveyButton.disabled = !(near.gap < 60 && speed < 60 && !near.planet.surveyed);
  els.dockButton.disabled = !(nearStation.gap < 70 && speed < 60);
  els.towButton.disabled = res.fuel > 0 || res.credits < 20;
  renderLog(state.log, els.logList);
}

function doScan() {
  const revealed = fireScan(state.scanner, state.res, state.ship, state.world, (found) => {
    if (found.length === 0) {
      addLogEntry(state.log, state.res.sol, 'Scan swept empty space. Nothing new inside range — fly further out.');
    } else {
      for (const p of found) {
        addLogEntry(state.log, state.res.sol, `Scan found ${p.name}: ore ${'●'.repeat(p.ore)}${'○'.repeat(3 - p.ore)}. ${p.surveyed ? 'Already charted.' : 'Worth the fuel to reach.'}`);
      }
    }
  });
  if (revealed === null) {
    if (state.scanner.cooldown > 0) showBanner('Scanner recharging.<small>Give it a few seconds.</small>', 2.5);
    else showBanner('Not enough fuel to scan.<small>Dock at a station or call a tow.</small>', 3);
    return;
  }
  if (revealed.length > 0) {
    const names = revealed.map((p) => p.name).join(', ');
    showBanner(`Scan answered: ${names}.<small>Ore richness is marked under each world.</small>`, 4);
  }
}

function doSurvey() {
  const near = nearestPlanet(state.world, state.ship.x, state.ship.y);
  if (near.gap >= 60 || shipSpeed(state.ship) >= 60) {
    showBanner('Too far or too fast to survey.<small>Drift inside the world’s ring and slow down.</small>', 3);
    return;
  }
  const result = surveyPlanet(near.planet, state.res, state.log, addLogEntry);
  if (!result.ok) {
    showBanner(`${near.planet.name} is already charted.<small>Pick another world on the chart.</small>`, 3);
    return;
  }
  showBanner(`Discovery on ${result.planet.name}: ${result.planet.discovery}<small>${result.bonusLine} Survey took 2 Sols.</small>`, 6);
}

function doDock() {
  const near = nearestStation(state.world, state.ship.x, state.ship.y);
  if (near.gap >= 70 || shipSpeed(state.ship) >= 60) {
    showBanner('No station in docking range.<small>Slow down beside a station ring.</small>', 3);
    return;
  }
  const line = tradeAtStation(state.res);
  addLogEntry(state.log, state.res.sol, `Docked at ${near.station.name}. ${line}`);
  showBanner(`Docked at ${near.station.name}.<small>${line}</small>`, 4);
}

function doTow() {
  if (state.res.fuel > 0) {
    showBanner('Kestrel still has fuel.<small>A tow is only for a dead tank.</small>', 3);
    return;
  }
  const line = callTow(state.res);
  if (!line) {
    showBanner('A tow costs 20 credits and the hold is empty.<small>Sell ore first — or drift and hope.</small>', 4);
    return;
  }
  const home = state.world.stations[0];
  state.ship.x = home.x + 140;
  state.ship.y = home.y + 60;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.waypoint = null;
  addLogEntry(state.log, state.res.sol, line);
  showBanner('Towed home to Haven Ring.<small>30 fuel, 3 Sols lost, pride dented.</small>', 4);
}

function endExpedition(kind) {
  state.over = true;
  const { res } = state;
  const charted = chartedCount(state.world);
  if (kind === 'complete') {
    els.endTitle.textContent = 'The Reach is charted';
    els.endText.textContent = `All eight worlds surveyed in ${res.sol} Sols. ${res.ore} ore in the hold, ${res.credits} credits banked, score ${res.score}. Kestrel is home.`;
    addLogEntry(state.log, res.sol, 'Expedition complete: the Reach is charted. Kestrel home safe.');
  } else {
    els.endTitle.textContent = 'The window closed';
    els.endText.textContent = `Sol 40 passed with ${charted} of 8 worlds charted. The Reach keeps its secrets — fly again and route smarter. Score ${res.score}.`;
    addLogEntry(state.log, res.sol, 'Expedition window closed at Sol 40. The Reach keeps its secrets.');
  }
  els.endcard.hidden = false;
  updateHud();
}

function step(dt) {
  const { ship, res, world } = state;
  const dir = thrustDirection(state.input);
  let burning = false;
  if (dir !== null && res.fuel > 0) {
    applyThrust(ship, dir, dt);
    burnThrust(res, dt);
    burning = true;
    ship.waypoint = null;
  } else if (ship.waypoint && res.fuel > 0) {
    burning = steerToward(ship, ship.waypoint.x, ship.waypoint.y, dt);
    if (burning) burnThrust(res, dt);
    if (!burning) ship.waypoint = null;
  }
  if (!burning && res.fuel <= 0 && ship.waypoint) ship.waypoint = null;
  updateShip(ship, dt, { width: WORLD_WIDTH, height: WORLD_HEIGHT });
  spawnThrustParticles(state.renderer, ship);
  tickClock(res, dt);
  tickScanner(state.scanner, dt);
  // In the discovery scene the scan ring re-fires, so the moment stays on screen.
  if (state.scene === 'discovery' && !state.scanner.pulse) {
    const ostra = world.planets.find((p) => p.id === 'ostra');
    state.scanner.pulse = { x: ostra.x, y: ostra.y, radius: 120, max: res.scanRange };
    state.scanner.pulseTimer = 0;
  }

  // Scoop rocks by flying through them.
  for (const rock of world.asteroids) {
    if (scoopAsteroid(rock, res, ship)) {
      addLogEntry(state.log, res.sol, `Scooped ${rock.ore} ore from a drifting rock.`);
    }
  }

  // Mouse course: a canvas click becomes a world-space waypoint.
  if (state.input.click) {
    const c = state.input.click;
    state.input.click = null;
    const rect = canvas.getBoundingClientRect();
    ship.waypoint = {
      x: c.clientX - rect.left + state.camera.x,
      y: c.clientY - rect.top + state.camera.y,
    };
  }

  if (takePressed(state.input, 'scan')) doScan();
  if (takePressed(state.input, 'survey')) doSurvey();
  if (takePressed(state.input, 'dock')) doDock();
  if (takePressed(state.input, 'tow')) doTow();

  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) hideBanner();
  }

  // Camera follows the ship, clamped to the chart.
  const vw = canvas.width;
  const vh = canvas.height;
  state.camera.x = Math.max(0, Math.min(WORLD_WIDTH - vw, ship.x - vw / 2));
  state.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - vh, ship.y - vh / 2));

  const outcome = missionOver(res, chartedCount(world));
  if (outcome === 'complete') {
    const home = nearestStation(world, ship.x, ship.y);
    if (home.station.home && home.gap < 90) endExpedition('complete');
  } else if (outcome === 'time') {
    endExpedition('time');
  }
  updateHud();
}

// Screenshot scenes: the same live game, started in a named state (?scene=flight, ?scene=discovery).
function applyScene() {
  const scene = new URLSearchParams(window.location.search).get('scene') || 'cover';
  state.scene = scene;
  if (scene === 'flight') {
    const vess = state.world.planets.find((p) => p.id === 'vess');
    const thren = state.world.planets.find((p) => p.id === 'thren');
    const kallo = state.world.planets.find((p) => p.id === 'kallo');
    vess.surveyed = true;
    thren.surveyed = true;
    kallo.scanned = true;
    state.ship.x = 3340;
    state.ship.y = 1350;
    state.ship.vx = 150;
    state.ship.vy = -90;
    state.ship.waypoint = { x: kallo.x, y: kallo.y };
    state.res.fuel = 64;
    state.res.ore = 12;
    state.res.credits = 40;
    state.res.sol = 9;
    addLogEntry(state.log, 9, 'Scan found Kallo: ore ●●○. Worth the fuel to reach.');
    addLogEntry(state.log, 7, 'Thren surveyed: 16 ore. Dune seas hide a vein of amber ore under the third ridge.');
    addLogEntry(state.log, 7, 'Amber vein: +6 ore.');
    addLogEntry(state.log, 4, 'Vess surveyed: 8 ore. Buried survey beacon from the first expedition, still blinking.');
  }
  if (scene === 'discovery') {
    const ostra = state.world.planets.find((p) => p.id === 'ostra');
    ostra.scanned = true;
    ostra.surveyed = true;
    for (const id of ['mott', 'sarn', 'pell']) {
      const p = state.world.planets.find((q) => q.id === id);
      p.surveyed = true;
    }
    state.ship.x = 1500;
    state.ship.y = 3150;
    state.ship.vx = 40;
    state.ship.vy = 10;
    state.res.fuel = 41;
    state.res.ore = 38;
    state.res.credits = 86;
    state.res.sol = 23;
    state.res.score = 640;
    state.scanner.pulse = { x: 1200, y: 3300, radius: 320, max: 900 };
    state.scanner.pulseTimer = 0;
    showBanner('Discovery on Ostra: The Ostra Beacon — an alien relay, older than the Reach, answering your ping.<small>Beacon archive sold to the cartographers: +60 credits. Survey took 2 Sols.</small>', 30);
    addLogEntry(state.log, 23, 'Ostra surveyed: 24 ore. The Ostra Beacon: an alien relay, older than the Reach, answering your ping.');
    addLogEntry(state.log, 23, 'Beacon archive sold to the cartographers: +60 credits.');
    addLogEntry(state.log, 19, 'Pell surveyed: 16 ore. An ocean world. Something vast moves under the storm band.');
    addLogEntry(state.log, 16, 'Sarn surveyed: 24 ore. Shepherd moons herd the ring. A mining cache drifts in the gap.');
    addLogEntry(state.log, 12, 'Mott surveyed: 24 ore. Volcanic vents pour black glass ore across the caldera floor.');
  }
}

function resize() {
  resizeRenderer(state.renderer, window.innerWidth, window.innerHeight);
}

function loop(time) {
  const dt = Math.min(0.05, (time - loop.last) / 1000 || 0.016);
  loop.last = time;
  if (!state.over) step(dt);
  renderFrame(state.renderer, state, time / 1000);
  drawMinimap(state.minimap, state.world, state.ship, state.camera, canvas.width, canvas.height);
  requestAnimationFrame(loop);
}
loop.last = 0;

els.scanButton.addEventListener('click', doScan);
els.surveyButton.addEventListener('click', doSurvey);
els.dockButton.addEventListener('click', doDock);
els.towButton.addEventListener('click', doTow);
els.againButton.addEventListener('click', () => { startExpedition(); applyScene(); });

state.renderer = createRenderer(canvas);
state.minimap = createMinimap(document.getElementById('chart'), () => state.ship);
state.input = createInput(canvas);
window.addEventListener('resize', resize);
resize();
startExpedition();
applyScene();
requestAnimationFrame(loop);
