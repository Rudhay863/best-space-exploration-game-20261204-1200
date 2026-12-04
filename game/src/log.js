// log.js — the discovery log: every find Kestrel records, newest first.
// The log is the game's memory; the HUD renders exactly what this file holds.

export function createLog() {
  return { entries: [] };
}

export function addLogEntry(log, sol, text) {
  log.entries.unshift({ sol, text });
  if (log.entries.length > 40) log.entries.length = 40;
}

export function logCount(log) {
  return log.entries.length;
}

// Renders the log into the page's <ol id="logList">. Called every frame; cheap when unchanged.
export function renderLog(log, listEl) {
  const shown = log.entries.slice(0, 8);
  const key = shown.map((e) => `${e.sol}:${e.text}`).join('|');
  if (listEl.dataset.key === key) return;
  listEl.dataset.key = key;
  listEl.innerHTML = '';
  for (const e of shown) {
    const li = document.createElement('li');
    const sol = document.createElement('span');
    sol.className = 'log-sol';
    sol.textContent = `Sol ${e.sol}`;
    li.appendChild(sol);
    li.appendChild(document.createTextNode(e.text));
    listEl.appendChild(li);
  }
}
