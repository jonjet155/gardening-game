// Local mirror of the sealed gate's file rules, plus the dossier comparison and
// the vendored-library byte check. Usage: node tools/gate-check.mjs <output-dir>
import { readFileSync, readdirSync, statSync, existsSync, lstatSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { htmlFacts, readGameTree, buildDossier, canonicalJson, DOSSIER_MAX_BYTES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from '../vendor/makefun-game.ts';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = process.argv[2] ?? join(root, 'out');
const gameDir = join(out, 'game');
const shotsDir = join(out, 'screenshots');
const checks = [];
function ok(name, pass, detail) {
  checks.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

// 1. game tree
const tree = readGameTree(gameDir, {
  max_files: 993, max_bytes: 48 * 1024 * 1024, path_max_bytes: GAME_PATH_MAX_BYTES
});
ok('game entries ≤ 993', tree.count <= 993, `${tree.count} entries`);
ok('game bytes ≤ 48 MiB', tree.totalBytes <= 48 * 1024 * 1024, `${tree.totalBytes} bytes`);
const longPaths = tree.files.filter((f) => Buffer.byteLength(f.path) > 1000);
ok('every path ≤ 1000 bytes', longPaths.length === 0, longPaths.map((f) => f.path).join(', ') || 'all short');
const index = join(gameDir, 'index.html');
ok('index.html is a regular file ≤ 1 MiB', existsSync(index) && lstatSync(index).isFile() && statSync(index).size <= INDEX_HTML_MAX_BYTES, `${statSync(index).size} bytes`);
const symlinks = [];
(function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isSymbolicLink()) symlinks.push(p);
    else if (e.isDirectory()) walk(p);
  }
})(gameDir);
ok('no symlinks under game/', symlinks.length === 0, symlinks.join(', ') || 'plain tree');

// 2. references in the page
const html = readFileSync(index, 'utf8');
const facts = htmlFacts(html);
const badRefs = [];
for (const tag of facts.scripts) {
  if (tag.src) {
    if (/^[a-z]+:/i.test(tag.src) || tag.src.startsWith('//')) badRefs.push(tag.src);
    else if (!existsSync(join(gameDir, tag.src.replace(/^\//, '')))) badRefs.push(tag.src);
  }
}
for (const tag of [...facts.links, ...facts.resources]) {
  const ref = tag.href || tag.src;
  if (!ref) continue;
  if (ref.startsWith('data:')) continue;
  if (/^[a-z]+:/i.test(ref) || ref.startsWith('//')) badRefs.push(ref);
  else if (!existsSync(join(gameDir, ref.replace(/^\//, '')))) badRefs.push(ref);
}
ok('page references are local files', badRefs.length === 0, badRefs.join(', ') || 'all local');
const net = [];
for (const f of tree.files.filter((f) => f.cls === 'source' && /\.(js|html)$/.test(f.path))) {
  const text = readFileSync(join(gameDir, f.path), 'utf8');
  if (/https?:|fetch\s*\(|XMLHttpRequest|import\s*\(/.test(text)) net.push(f.path);
}
ok('no network calls or dynamic imports in source', net.length === 0, net.join(', ') || 'none');

// 3. every script parses as a module
const unparsed = [];
for (const f of tree.files.filter((f) => f.cls === 'source' && /\.(js|mjs)$/.test(f.path))) {
  const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(join(gameDir, f.path)), encoding: 'utf8' });
  if (r.status !== 0) unparsed.push(f.path + ': ' + (r.stderr.split('\n')[0] || 'parse error'));
}
ok('all game scripts parse as modules', unparsed.length === 0, unparsed.join('; ') || `${tree.files.filter((f) => /\.js$/.test(f.path)).length} files`);

// 4. screenshots
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}
const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort() : [];
const shotProblems = [];
if (shots.length < 3 || shots.length > 4) shotProblems.push(`${shots.length} screenshots (need 3-4)`);
for (const name of shots) {
  const p = join(shotsDir, name);
  const st = statSync(p);
  if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) shotProblems.push(name + ': bad name');
  if (st.size > 262144) shotProblems.push(name + ': ' + st.size + ' bytes');
  const buf = readFileSync(p);
  const png = buf[0] === 0x89 && buf[1] === 0x50;
  const jpg = buf[0] === 0xff && buf[1] === 0xd8;
  if (!png && !jpg) { shotProblems.push(name + ': not PNG/JPEG'); continue; }
  let dim = null;
  if (png) dim = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  else dim = jpegSize(buf);
  if (!dim || Math.max(dim.w, dim.h) > 1280 || Math.min(dim.w, dim.h) < 480) shotProblems.push(name + ': ' + JSON.stringify(dim));
}
ok('screenshots: 3-4, names, ≤256 KiB, 1280×480+', shotProblems.length === 0, shotProblems.join('; ') || shots.join(', '));

// 5. dossier matches a fresh build from this output
const caps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
const fresh = buildDossier(out, caps);
const onDisk = readFileSync(join(out, 'dossier.json'));
ok('dossier.json matches buildDossier byte for byte', Buffer.compare(fresh, onDisk) === 0, `${onDisk.length} bytes, max ${DOSSIER_MAX_BYTES}`);
ok('dossier ≤ 1.5 MiB', onDisk.length <= 1.5 * 1024 * 1024, `${onDisk.length} bytes`);
const dossier = JSON.parse(onDisk.toString('utf8'));
const idxIndex = dossier.text.indexOf('## game/index.html');
const idxSrc = dossier.text.indexOf('## game/src/');
ok('dossier lists index.html first among sources', idxIndex >= 0 && (idxSrc < 0 || idxIndex < idxSrc), `index at ${idxIndex}, src at ${idxSrc}`);

// 6. vendored library is the kit's exact copy
const kitVendor = '/data/home/workspace/makefun/garden-kit/best-gardening-game-20261201-2200-kit/starter/vendor/makefun-game.ts';
const same = existsSync(kitVendor) && Buffer.compare(readFileSync(kitVendor), readFileSync(join(root, 'vendor/makefun-game.ts'))) === 0;
ok('vendor/makefun-game.ts unchanged', same, 'byte-identical to kit copy');

const failed = checks.filter((c) => !c.pass).length;
console.log(`\n${checks.length - failed}/${checks.length} gate checks passed`);
console.log('game source files:', Object.fromEntries(tree.files.filter((f) => f.cls === 'source').map((f) => [f.path, f.bytes])));
process.exit(failed ? 1 : 0);
