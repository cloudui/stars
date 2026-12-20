// Drives headless Chrome through a page of the site and reports back: screenshots, values read from the page,
// console errors, frame times. It starts its own Vite server (port 5197) for as long as it runs, and asks Chrome
// for the real GPU (Metal), so soft points and shaders look as they do in a browser.
//
// Run from the repo root: node scripts/drive.mjs steps.json
// steps.json: { "width": 1440, "height": 900, "scale": 1, "mobile": false, "steps": [ ... ] }, each step any of:
//   "go": "constellations?c=Ori"   open a page (then waits "wait" ms, 2500 if not given)
//   "wait": 500                     wait
//   "move": [x, y]                  move the mouse; "click": [x, y]; "drag": [x0, y0, x1, y1]; "wheel": [x, y, deltaY]
//   "eval": "window.__sky.state"    run JavaScript in the page and print what it returns (a promise is awaited)
//   "shot": "/path/to/file.png"     save a screenshot
// A page left alone draws no frames here (nothing is watching), so glides and fades stall: skip them with the
// page's own jump() and frame(), or keep frames coming with an eval that loops on requestAnimationFrame, which
// is also how to time them.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { createServer } = await import(process.cwd() + '/node_modules/vite/dist/node/index.js');

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const PORT = 5197, DBG = 9333;
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const profile = mkdtempSync(join(tmpdir(), 'cdp-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run',
  '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', `--window-size=${spec.width},${spec.height}`, 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${DBG}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ } }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0; const waiting = new Map(), logs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  if (m.method === 'Runtime.exceptionThrown') logs.push(`exception: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`);
};
const send = (method, params = {}) => new Promise((r) => { const k = ++id; waiting.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: spec.width, height: spec.height, deviceScaleFactor: spec.scale ?? 1, mobile: !!spec.mobile });
if (spec.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
try {
  for (const s of spec.steps) {
    if (s.go) { await send('Page.navigate', { url: `http://localhost:${PORT}/${s.go}` }); await sleep(s.wait ?? 2500); }
    else if (s.wait) await sleep(s.wait);
    if (s.move) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.move[0], y: s.move[1] }); await sleep(250); }
    if (s.click) { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: s.click[0], y: s.click[1], button: 'left', clickCount: 1 }); await sleep(300); }
    if (s.drag) { const [x0, y0, x1, y1] = s.drag; await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 }); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 }); for (let i = 1; i <= 8; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / 8, y: y0 + (y1 - y0) * i / 8, button: 'left', buttons: 1 }); await sleep(30); } await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 }); await sleep(200); }
    if (s.wheel) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: s.wheel[0], y: s.wheel[1], deltaX: 0, deltaY: s.wheel[2] }); await sleep(300); }
    if (s.eval) {
      const r = await send('Runtime.evaluate', { expression: s.eval, awaitPromise: true, returnByValue: true });
      const v = r.result?.exceptionDetails ? `THREW ${r.result.exceptionDetails.exception?.description}` : r.result?.result?.value;
      console.log(`> ${s.eval.slice(0, 70)}\n${typeof v === 'string' ? v : JSON.stringify(v)}`);
    }
    if (s.shot) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(s.shot, Buffer.from(r.result.data, 'base64')); console.log(`shot ${s.shot}`); }
    if (logs.length) { console.log(logs.splice(0).join('\n')); }
  }
} finally {
  ws.close(); chrome.kill(); await server.close();
}
process.exit(0);
