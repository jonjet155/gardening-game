// Sungrove — hand in the game.
// Node 22, standard library only. The game is the static folder beside this
// file; this program copies game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it), then writes
// dossier.json with the kit's vendored buildDossier. Paths resolve from this
// script's own location, so it runs from any working directory.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

mkdirSync(out, { recursive: true });

// A fresh tree each run, so two runs write the same bytes even when the
// output directory already holds an older copy.
for (const name of ['game', 'screenshots']) {
  rmSync(join(out, name), { recursive: true, force: true });
}
rmSync(join(out, 'dossier.json'), { force: true });

cpSync(gameDir, join(out, 'game'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
}));

console.log(`Sungrove handed in to ${out}`);
console.log(`  game/        ${existsSync(join(out, 'game')) ? 'copied' : 'MISSING'}`);
console.log(`  screenshots/ ${existsSync(join(out, 'screenshots')) ? 'copied' : 'MISSING'}`);
console.log('  dossier.json written');
