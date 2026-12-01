// Take Sungrove's four 1280×720 screenshots from its own staged scenes.
// Opens game/index.html?shot=... in headless Chromium through the DevTools
// protocol and writes JPEGs straight from the rendered surface.
// Usage: node tools/shoot.mjs
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const outDir = join(root, 'screenshots');
const port = 9334;
const profile = `/tmp/sg-shots-${process.pid}`;
const base = 'file://' + join(root, 'game', 'index.html');
const shots = [
  ['1-cover.jpg', 'cover'],
  ['2-play.jpg', 'play'],
  ['3-growth.jpg', 'growth'],
  ['4-end.jpg', 'end']
];

mkdirSync(outDir, { recursive: true });

const chrome = spawn('chromium', [
  '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1280,720', '--force-device-scale-factor=1',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
let nextId = 1;
const waiting = new Map();

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const t = list.find((x) => x.type === 'page');
      if (t) return t;
    } catch {}
    await sleep(100);
  }
  throw new Error('no chromium page target');
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

try {
  const t = await target();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiting.has(msg.id)) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) w.reject(new Error(msg.error.message)); else w.resolve(msg.result);
    }
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  for (const [file, scene] of shots) {
    await send('Page.navigate', { url: `${base}?shot=${scene}` });
    await sleep(650);
    const ready = await send('Runtime.evaluate', {
      expression: 'JSON.stringify({ shot: SG.state.shot, beds: SG.state.beds.map(b => ({ crop: b.crop, growth: b.growth })) })',
      returnByValue: true
    });
    const info = JSON.parse(ready.result.value);
    if (info.shot !== scene) throw new Error(`scene ${scene} did not apply: ${ready.result.value}`);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, fromSurface: true });
    const bytes = Buffer.from(shot.data, 'base64');
    writeFileSync(join(outDir, file), bytes);
    console.log(`${file}  ${(bytes.length / 1024).toFixed(1)} KiB  scene=${info.shot}  beds=${info.beds.map(b => b.crop + '@' + Math.round(b.growth) + '%').join(' ')}`);
  }
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill('SIGKILL');
  await sleep(150);
  rmSync(profile, { recursive: true, force: true });
}
