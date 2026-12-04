// main.ts — Aurelia Drift's hand-in program (Node 22, standard library only).
//
// It copies game/ and screenshots/ from this repository into the output directory
// (/output, or MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from vendor/makefun-game.ts. It runs twice and writes the same
// bytes both times: the copy is a plain recursive copy in sorted order, and the
// dossier is deterministic in its inputs.

import { buildDossier } from './vendor/makefun-game.ts';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  const entries = readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of entries) {
    const src = join(srcDir, entry.name);
    const dest = join(destDir, entry.name);
    const st = lstatSync(src);
    if (st.isSymbolicLink()) throw new Error(`refusing to copy symbolic link: ${src}`);
    if (st.isDirectory()) {
      copyTree(src, dest);
    } else if (st.isFile()) {
      copyFileSync(src, dest);
    } else {
      throw new Error(`refusing to copy special file: ${src}`);
    }
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!statSync(gameDir).isDirectory()) throw new Error('game/: no such directory');
  if (!statSync(shotsDir).isDirectory()) throw new Error('screenshots/: no such directory');
  // Sanity: the page the game opens must be there before anything is handed in.
  readFileSync(join(gameDir, 'index.html'));

  mkdirSync(OUTPUT_DIR, { recursive: true });
  // A second run starts clean, so both runs write the same bytes.
  rmSync(join(OUTPUT_DIR, 'game'), { recursive: true, force: true });
  rmSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true, force: true });
  rmSync(join(OUTPUT_DIR, 'dossier.json'), { force: true });

  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  if (!existsSync(join(OUTPUT_DIR, 'dossier.json'))) throw new Error('dossier.json was not written');
}

main();
