#!/usr/bin/env node
// End-to-end UI test through real Chromium input (CDP): no npm deps, uses local Chrome.
// Serves web/, drives the game with trusted mouse/keyboard events (hatch -> name form ->
// live pet -> tap -> drag food out of fridge -> bath -> dial -> calendar/Esc),
// asserts game state, collects console errors and saves screenshots.
//
//   node tests/e2e/browser-e2e.mjs [--out DIR] [--headed]
//
// Set CHROME=/path/to/chrome to override browser detection.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WEB = path.join(ROOT, 'web');
const args = process.argv.slice(2);
const OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : fs.mkdtempSync(path.join(os.tmpdir(), 'hzmdong-e2e-'));
const HEADED = args.includes('--headed');
fs.mkdirSync(OUT, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.png': 'image/png' };

function serveStatic(root) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(root, rel === '/' ? 'index.html' : rel);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function freePort() {
  return new Promise(resolve => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

function findChrome() {
  const list = [process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/google-chrome',
    '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  const hit = list.find(p => fs.existsSync(p));
  if (!hit) throw new Error('Chrome not found; set CHROME=/path/to/chrome');
  return hit;
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.seq = 0; this.pending = new Map(); this.handlers = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.handlers.get(msg.method) || []) fn(msg.params);
      }
    });
  }
  on(method, fn) { if (!this.handlers.has(method)) this.handlers.set(method, []); this.handlers.get(method).push(fn); }
  send(method, params = {}) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function main() {
  const { server, port: webPort } = await serveStatic(WEB);
  const debugPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hzmdong-chrome-'));
  const chrome = spawn(findChrome(), [
    ...(HEADED ? [] : ['--headless=new']),
    ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--mute-audio', '--hide-scrollbars', '--window-size=1100,860', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  chrome.stderr.on('data', d => { stderr += d; });

  const results = [];
  const shots = [];
  const ok = (name, extra = '') => { results.push(['PASS', name, extra]); console.log('  PASS', name, extra); };
  const fail = (name, extra = '') => { results.push(['FAIL', name, extra]); console.log('  FAIL', name, extra); throw new Error(`${name} ${extra}`); };
  const check = (cond, name, extra = '') => cond ? ok(name, extra) : fail(name, extra);

  let ws;
  try {
    // wait for devtools endpoint
    let target = null;
    for (let i = 0; i < 100 && !target; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        target = list.find(t => t.type === 'page');
      } catch { /* not up yet */ }
      if (!target) await sleep(100);
    }
    if (!target) throw new Error('DevTools endpoint not ready. ' + stderr.slice(-400));
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const cdp = new CDP(ws);
    const errors = [];
    cdp.on('Runtime.exceptionThrown', p => errors.push('exception: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text)));
    cdp.on('Runtime.consoleAPICalled', p => { if (p.type === 'error') errors.push('console.error: ' + p.args.map(a => a.value ?? a.description).join(' ')); });
    cdp.on('Log.entryAdded', p => { if (p.entry.level === 'error') errors.push('log: ' + p.entry.text); });
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });

    const ev = async expression => {
      const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error('page eval: ' + expression.slice(0, 80) + ' -> ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    };
    const evJSON = async expr => JSON.parse(await ev(`JSON.stringify(${expr})`));
    const waitFor = async (expr, timeout = 5000, label = expr) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await ev(expr)) return true;
        await sleep(50);
      }
      throw new Error('timeout waiting for ' + label);
    };

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${webPort}/index.html` });
    await waitFor("typeof Npc!=='undefined'&&typeof Modules!=='undefined'&&Modules.list().length===20&&typeof g!=='undefined'", 10000, 'game boot');
    await waitFor("Npc.inspect().stats.ticks>2", 3000, 'first animation frames');
    check(true, 'boot', `modules=${await ev('Modules.list().length')} reflexes=${await ev('Npc.inspect().reflexes.length')} actions=${await ev('Npc.inspect().actions.length')}`);

    // ---- trusted input helpers ----
    const mouse = (type, x, y, buttons, extra = {}) => cdp.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? (buttons ? 'left' : 'none') : 'left', buttons, pointerType: 'mouse', clickCount: type === 'mouseMoved' ? 0 : 1, ...extra });
    const clickAt = async (x, y) => { await mouse('mouseMoved', x, y, 0); await mouse('mousePressed', x, y, 1); await sleep(50); await mouse('mouseReleased', x, y, 0); await sleep(80); };
    const dragAt = async (from, to, { steps = 12, stepMs = 30 } = {}) => {
      await mouse('mouseMoved', from.x, from.y, 0);
      await mouse('mousePressed', from.x, from.y, 1);
      await sleep(70);
      for (let i = 1; i <= steps; i++) {
        await mouse('mouseMoved', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps, 1);
        await sleep(stepMs);
      }
      await sleep(70);
      await mouse('mouseReleased', to.x, to.y, 0);
      await sleep(150);
    };
    const roomClient = async (gx, gy) => {
      const r = await evJSON(`(()=>{const b=canvas.getBoundingClientRect();return {l:b.left,t:b.top,w:b.width,h:b.height,W,H}})()`);
      return { x: r.l + (gx + 100) * r.w / r.W, y: r.t + (gy + 8) * r.h / r.H };
    };
    const modalClient = async (gx, gy) => {
      const r = await evJSON(`(()=>{const b=paperView.getBoundingClientRect();return {l:b.left,t:b.top,w:b.width,h:b.height}})()`);
      return { x: r.l + gx * r.w / 464, y: r.t + gy * r.h / 400 };
    };
    const clickRoom = async (gx, gy) => { const p = await roomClient(gx, gy); await clickAt(p.x, p.y); };
    const shot = async name => {
      const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(OUT, name + '.png');
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      shots.push(file);
      return file;
    };

    // 1) 冰箱面板 → 加速冷冻 → 点托盘孵化 → 取名面板
    check(await ev('g.stage') === 'start', 'fresh profile starts at egg stage');
    await clickRoom(94, 198);
    await sleep(150);
    check(await ev('panel') === 'fridge', 'click fridge opens fridge panel');
    await ev('g.elapsed = CHILL');
    const tray = await modalClient(176, 105);
    await clickAt(tray.x, tray.y);
    await sleep(200);
    check(await ev('g.stage') === 'name' && await ev('panel') === 'name', 'tap frozen tray hatches to name panel');
    await shot('01-name-panel');

    // 2) 真实 DOM 表单：输入名字 → 选女孩 → 确认
    const box = await evJSON(`(()=>{const o={};for(const id of ['given','girl','boy','ok']){const r=document.getElementById(id).getBoundingClientRect();o[id]={x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}return o})()`);
    await clickAt(box.given.x, box.given.y);
    await cdp.send('Input.insertText', { text: '桃' });
    await sleep(80);
    check(await ev('given.value') === '桃', 'name input keeps single grapheme');
    await clickAt(box.girl.x, box.girl.y);
    await sleep(80);
    check(await ev('g.gender') === 1, 'girl button sets gender');
    await clickAt(box.ok.x, box.ok.y);
    await waitFor("g.stage==='live'", 3000, 'live after naming');
    check(await ev('g.name') === '桃冻', 'name submitted as 桃冻');
    await sleep(900);
    await shot('02-live');

    // 3) 真实点击小冻 → 开心跳一下
    const s0 = await ev('Npc.inspect().stats.stimuli');
    let p = await evJSON('({x:pet.x,y:pet.y,t:t,jump:pet.jump,at:pet.at})');
    let c = await roomClient(p.x, p.y - 14);
    await clickAt(c.x, c.y);
    await sleep(250);
    let p2 = await evJSON('({t:t,jump:pet.jump,at:pet.at,at0:pet.at})');
    check(await ev('Npc.inspect().stats.stimuli') > s0 && p2.jump > p2.t, 'tap pet fires player:tap-pet and pet jumps');

    // 4) 开冰箱面板 → 拖出 solid 食材 → 拖到小冻身上喂食
    await clickRoom(94, 198);
    await waitFor("panel==='fridge'", 2000, 'fridge panel open');
    const slot = await modalClient(120, 191);
    const slotOut = await modalClient(120, 150);   // 面板内往下拖 41 个面板像素，越过 12px 取出阈值
    p = await evJSON('({x:pet.x,y:pet.y})');
    const petPoint = await roomClient(p.x, p.y - 13);
    await mouse('mouseMoved', slot.x, slot.y, 0);
    await mouse('mousePressed', slot.x, slot.y, 1);
    await sleep(80);
    await mouse('mouseMoved', slotOut.x, slotOut.y, 1);   // 面板内越过拖拽阈值 → 取出食材并关面板
    await sleep(120);
    const dbg = await evJSON('({panel, carry, drag: drag && { k: drag.k, moved: drag.moved, x: drag.x, y: drag.y }, hit: hit(120, 191)})');
    check(await ev('panel') === '' && await ev('drag && drag.k') === 'solid', 'dragging shelf item closes fridge and keeps item on pointer', JSON.stringify(dbg));
    await mouse('mouseMoved', petPoint.x, petPoint.y, 1);
    await sleep(120);
    await mouse('mouseReleased', petPoint.x, petPoint.y, 0);
    await sleep(400);
    check(await ev('g.meal > 0') && await ev("pet.at") === 'rest', 'dropping food on pet feeds it (player:drop → kitchen:drop-food → pet:ate)');
    await shot('03-fed');

    // 5) 把小冻拖进浴缸 → 点浴缸开淋浴（bathed）
    p = await evJSON('({x:pet.x,y:pet.y})');
    const from = await roomClient(p.x, p.y - 14);
    const to = await roomClient(53, 289);
    await dragAt(from, to, { steps: 16, stepMs: 30 });
    await sleep(300);
    check(await ev('pet.at') === 'bath', 'dragging pet to tub lands it in the bath');
    await clickRoom(67, 325);
    await sleep(300);
    check(await ev('room.wet') === true && await ev('g.bath > 0'), 'clicking tub starts shower and bathes the pet');
    await shot('04-bath');

    // 6) 拖动调光旋钮 → g.lightDial 改变
    const dial0 = await ev('g.lightDial ?? null');
    const dfrom = await roomClient(320, 72);
    const dto = await roomClient(320, 128);
    await dragAt(dfrom, dto, { steps: 8, stepMs: 30 });
    await sleep(250);
    const dial1 = await ev('g.lightDial ?? null');
    check(dial1 !== null && dial1 !== dial0, 'dragging light dial sets g.lightDial', `${dial0} → ${dial1}`);
    await sleep(300);
    await shot('05-dial');

    // 7) 点日历打开面板 → 真实 Esc 键关闭
    await clickRoom(469, 185);
    await sleep(200);
    check(await ev('panel') === 'calendar', 'clicking calendar opens calendar panel');
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await sleep(200);
    check(await ev('panel') === '', 'Escape closes calendar panel (ui:escape)');

    const stats = await evJSON('Npc.inspect().stats');
    ok('stimulus/reflex totals', JSON.stringify(stats));
    check(errors.length === 0, 'no console errors', errors.join(' | '));
    await shot('06-final');
    console.log(`\nOK — ${results.length} checks passed, screenshots in ${OUT}`);
    for (const f of shots) console.log('  shot:', f);
  } finally {
    try { ws?.close(); } catch { /* ignore */ }
    chrome.kill('SIGTERM');
    server.close();
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

main().catch(err => { console.error('\nE2E FAILED:', err.message); process.exitCode = 1; });
