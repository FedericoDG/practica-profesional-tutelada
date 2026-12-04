/**
 * Headless verifier for the MOFI deck.
 * Drives Chrome over CDP: navigates, jumps to each slide, measures overflow,
 * and writes one screenshot per requested slide.
 *
 * Usage: node scripts/shoot.mjs <baseUrl> <outDir> [slideNumbers...]
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const baseUrl = process.argv[2] ?? 'http://localhost:8099/';
const outDir = process.argv[3] ?? '/tmp/mofi-shots';
const requested = process.argv.slice(4).map(Number);
const port = 9333;
const profile = '/tmp/mofi-cdp-profile';
const width = Number(process.env.SHOT_W ?? 1600);
const height = Number(process.env.SHOT_H ?? 1000);

await rm(profile, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function endpoint() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(150);
  }
  throw new Error('Chrome DevTools endpoint never came up');
}

const ws = new WebSocket(await endpoint());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let seq = 0;
const pending = new Map();

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};

function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? 'evaluate failed');
  }
  return res.result.value;
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: false,
});

await send('Page.navigate', { url: baseUrl });
await sleep(1500);

const metrics = await evaluate(`(() => {
  const slides = [...document.querySelectorAll('[data-slide]')];
  return slides.map((el, i) => {
    const sheet = el.querySelector('.sheet');
    const body = el.querySelector('.sheet__body');
    return {
      i: i + 1,
      id: el.id,
      h: Math.round(el.getBoundingClientRect().height),
      sheetH: Math.round(sheet.getBoundingClientRect().height),
      bodyScroll: body ? Math.round(body.scrollHeight) : 0,
      bodyClient: body ? Math.round(body.clientHeight) : 0,
      overflowX: Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth),
    };
  });
})()`);

console.log(JSON.stringify({ viewport: { width, height }, slideCount: metrics.length, metrics }, null, 1));

const out = requested.length ? requested : [];
for (const n of out) {
  await evaluate(`(() => {
    const deck = document.querySelector('[data-deck]');
    const track = document.querySelector('.deck__track');
    if (track) track.style.transition = 'none';
    if (window.__deck) window.__deck.go(${n - 1});
    else deck.style.setProperty('--at', '${n - 1}');
    return deck.style.getPropertyValue('--at');
  })()`);
  await sleep(220);
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
  });
  const file = `${outDir}/slide-${String(n).padStart(2, '0')}.png`;
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  console.log(`wrote ${file} at slide=${n}`);
}

ws.close();
chrome.kill('SIGTERM');
