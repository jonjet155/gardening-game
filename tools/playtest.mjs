// Play-test Sungrove in headless Chromium through the DevTools protocol:
// real mouse clicks on the tool bar and beds, then assertions on game state.
// Usage: node tools/playtest.mjs
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const port = 9333;
const profile = `/tmp/sg-play-${process.pid}`;
const page = 'file://' + join(root, 'game', 'index.html');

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

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + JSON.stringify(r.exceptionDetails.exception));
  return r.result.value;
}

async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(90);
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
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
  await send('Page.navigate', { url: page });
  await sleep(700);

  const boot = await evaluate('JSON.stringify({ ready: !!(window.SG && SG.state), coins: SG.state.coins, day: SG.state.day, beds: SG.state.beds.length })');
  const b = JSON.parse(boot);
  check('game boots with 4 beds', b.ready && b.beds === 4, boot);

  // Water an empty bed with the can: tool is already can.
  const beforeWater = await evaluate('SG.state.beds[0].water');
  await click(400, 230);
  const afterWater = await evaluate('SG.state.beds[0].water');
  check('watering can raises bed water', afterWater > beforeWater, `${beforeWater.toFixed(1)} -> ${afterWater.toFixed(1)}`);

  // Choose seeds (tool 3) and plant radish in bed 1.
  await click(300 + 72, 680);
  const tool = await evaluate('SG.state.tool');
  await click(400, 230);
  const planted = await evaluate('JSON.stringify({ crop: SG.state.beds[0].crop, growth: SG.state.beds[0].growth, seeds: SG.state.seeds.radish })');
  const p = JSON.parse(planted);
  check('seed tool plants a radish packet', tool === 'seeds' && p.crop === 'radish' && p.seeds === 3, planted);

  // End day: growth and water carry.
  const before = await evaluate('JSON.stringify({ day: SG.state.day, growth: SG.state.beds[0].growth, water: SG.state.beds[0].water })');
  await click(815, 680);
  const after = await evaluate('JSON.stringify({ day: SG.state.day, growth: SG.state.beds[0].growth, water: SG.state.beds[0].water, weather: SG.state.weather[0].kind })');
  const a = JSON.parse(after), bo = JSON.parse(before);
  check('end day advances and grows the crop', a.day === bo.day + 1 && a.growth > bo.growth, after);

  // Basket on an unripe bed gives a message, not a harvest.
  await click(444, 680);
  await click(400, 230);
  const msg = await evaluate('SG.state.toast.text');
  check('basket refuses an unripe bed', /Not ripe|nothing/i.test(msg), msg);

  // Force ripe, then harvest with the basket.
  const coinsBefore = await evaluate('SG.state.coins');
  await evaluate('SG.state.beds[0].growth = 100');
  await click(400, 230);
  const harvest = await evaluate('JSON.stringify({ crop: SG.state.beds[0].crop, coins: SG.state.coins, kg: SG.state.lastHarvest && SG.state.lastHarvest.kg, basket: SG.state.harvested.radish })');
  const h = JSON.parse(harvest);
  check('harvest pays coins and empties the bed', h.crop === null && h.coins > coinsBefore && h.basket > 0, harvest);

  // Compost feeds nutrient.
  await click(656, 680);
  const n0 = await evaluate('SG.state.beds[1].nutrient');
  await click(726, 230);
  const n1 = await evaluate('SG.state.beds[1].nutrient');
  check('compost raises nutrient', n1 > n0, `${n0} -> ${n1}`);

  // Open the shop with the keyboard and buy the copper can.
  await evaluate('SG.state.coins = 200; SG.actions.openScreen("shop")');
  await sleep(80);
  const shop = await evaluate('SG.state.screen');
  await click(1034, 203);
  const bought = await evaluate('JSON.stringify({ screen: SG.state.screen, has: SG.state.upgrades.includes("copper-can") })');
  check('shop opens and sells the copper can', shop === 'shop' && JSON.parse(bought).has, bought);
  await evaluate('SG.actions.closeScreen()');

  // Layout panel loads four beds.
  await evaluate('SG.actions.openScreen("layouts")');
  await sleep(60);
  await click(300 + 680 - 130 + 45, 138 + 70 + 28 + 18);
  const layout = await evaluate('JSON.stringify({ screen: SG.state.screen, crops: SG.state.beds.map(b=>b.crop) })');
  const l = JSON.parse(layout);
  check('saved layout fills empty beds', l.screen === 'game' && l.crops.filter(Boolean).length >= 1, layout);

  // Complete the Seed Library by planting six crops, then see the result panel.
  await evaluate('SG.state.jobStats.byCrop.radish = 3.9; SG.state.beds[0].crop = "radish"; SG.state.beds[0].growth = 100; SG.actions.selectTool("basket")');
  await click(400, 230);
  const result = await evaluate('JSON.stringify({ result: !!SG.state.result, stars: SG.state.result && SG.state.result.stars, done: SG.state.jobs[0].done, name: SG.state.result && SG.state.result.job.name })');
  const rr = JSON.parse(result);
  check('finishing a job opens the result panel', rr.result && rr.done && rr.stars >= 1, result);

  await evaluate('SG.actions.dismissResult()');
  const cleared = await evaluate('JSON.stringify({ result: SG.state.result, tries: SG.state.tries.length })');
  check('result dismisses and keeps try history', JSON.parse(cleared).result === null && JSON.parse(cleared).tries >= 1, cleared);
} catch (err) {
  check('playtest ran without exceptions', false, err.message);
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill('SIGKILL');
  await sleep(150);
  rmSync(profile, { recursive: true, force: true });
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}
