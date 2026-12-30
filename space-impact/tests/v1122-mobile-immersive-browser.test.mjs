import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME_BIN = '/usr/bin/google-chrome';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

test(
  'v1.12.2 Real Browser Layout & Multi-Touch Verification across 740x360, 800x360, 844x390, 915x412, 932x430, and 1024x768',
  { skip: !fs.existsSync(CHROME_BIN) || typeof globalThis.WebSocket === 'undefined' },
  async () => {
    const server = http.createServer((req, res) => {
      const urlPath = req.url.split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const fp = path.join(ROOT, rel);
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(fp).pipe(res);
    });

    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const debugPort = 19600 + Math.floor(Math.random() * 300);
    const chrome = spawn(
      CHROME_BIN,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=/tmp/chrome-v1122-test-${Date.now()}`,
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    try {
      let wsUrl = null;
      for (let i = 0; i < 40; i++) {
        try {
          const list = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
          const page = list.find((x) => x.type === 'page');
          if (page?.webSocketDebuggerUrl) {
            wsUrl = page.webSocketDebuggerUrl;
            break;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 150));
      }
      assert.ok(wsUrl, 'Headless Chrome CDP endpoint must initialize');

      const ws = new globalThis.WebSocket(wsUrl);
      await new Promise((r) => ws.addEventListener('open', r));
      let id = 0;
      const pending = new Map();
      const exceptions = [];
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.method === 'Runtime.exceptionThrown') {
          exceptions.push(msg.params?.exceptionDetails?.exception?.description || 'Uncaught exception');
        }
        if (msg.id && pending.has(msg.id)) {
          pending.get(msg.id)(msg);
          pending.delete(msg.id);
        }
      });
      const send = (method, params = {}) =>
        new Promise((resolve) => {
          const cid = ++id;
          pending.set(cid, resolve);
          ws.send(JSON.stringify({ id: cid, method, params }));
        });

      await send('Page.enable');
      await send('Runtime.enable');

      const viewports = [
        [740, 360],
        [800, 360],
        [844, 390],
        [915, 412],
        [932, 430],
        [1024, 768],
      ];

      await send('Emulation.setDeviceMetricsOverride', {
        width: 915,
        height: 412,
        deviceScaleFactor: 2,
        mobile: true,
        screenOrientation: { type: 'landscapePrimary', angle: 90 },
      });
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'pointer', value: 'coarse' },
          { name: 'hover', value: 'none' },
        ],
      });

      await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
      await new Promise((r) => setTimeout(r, 1500));

      // Start Advanced Boss Rush once and resize across all 6 landscape viewports (also verifies rotation/resize never breaks gameplay!)
      await send('Runtime.evaluate', {
        awaitPromise: true,
        expression: `(async () => {
          for (let i = 0; i < 40; i++) {
            const ov = document.getElementById('asset-loading-overlay');
            if (ov && ov.classList.contains('is-hidden')) break;
            await new Promise(r => setTimeout(r, 100));
          }
          const schemeSel = document.getElementById('setting-mobile-scheme');
          if (schemeSel) { schemeSel.value = 'dpad'; schemeSel.dispatchEvent(new Event('change')); }
          document.querySelector('[data-open-panel="setup"]')?.click();
          await new Promise(r => setTimeout(r, 50));
          const modeSel = document.getElementById('setup-mode');
          const typeSel = document.getElementById('setup-type');
          const varSel = document.getElementById('setup-bossrush-variant');
          if (modeSel) { modeSel.value = 'modern'; modeSel.dispatchEvent(new Event('change')); }
          if (typeSel) { typeSel.value = 'bossRush'; typeSel.dispatchEvent(new Event('change')); }
          if (varSel) { varSel.value = 'advanced_original'; varSel.dispatchEvent(new Event('change')); }
          document.querySelector('[data-panel="setup"] .btn-primary')?.click();
          await new Promise(r => setTimeout(r, 200));
        })()`,
      });

      for (const [vw, vh] of viewports) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: vw,
          height: vh,
          deviceScaleFactor: 2,
          mobile: true,
          screenOrientation: { type: 'landscapePrimary', angle: 90 },
        });
        await new Promise((r) => setTimeout(r, 120));

        const snapRes = await send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const rectOf = (sel) => {
              const el = document.querySelector(sel);
              const r = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom, display: cs.display };
            };
            // Test simultaneous multi-touch: D-Pad right + Fire button held together
            const dpad = document.getElementById('dpad-control');
            const fire = document.querySelector('.btn-fire');
            const dr = dpad.getBoundingClientRect();
            const fr = fire.getBoundingClientRect();
            dpad.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 11, clientX: dr.right - 14, clientY: dr.top + dr.height / 2 }));
            fire.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 12, clientX: fr.left + fr.width / 2, clientY: fr.top + fr.height / 2 }));
            const multiState = window.__SPACE_IMPACT__.inputSystem.getState();
            dpad.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 11 }));
            fire.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 12 }));

            return {
              vw: window.innerWidth,
              vh: window.innerHeight,
              sw: document.documentElement.scrollWidth,
              sh: document.documentElement.scrollHeight,
              state: window.__SPACE_IMPACT__.engine.state.current,
              scale: window.__SPACE_IMPACT__.engine.renderer.renderScale,
              root: rectOf('.app-shell'),
              canvas: rectOf('#game-canvas'),
              toolbar: rectOf('.app-header'),
              brand: rectOf('.app-header .brand'),
              debug: rectOf('.app-header .debug-bar'),
              btnMenu: rectOf('#btn-menu'),
              btnRestart: rectOf('#btn-restart'),
              touchControls: rectOf('#touch-controls'),
              dpad: rectOf('#dpad-control'),
              fire: rectOf('.btn-fire'),
              bomb: rectOf('#btn-bomb'),
              pause: rectOf('#btn-pause'),
              fs: rectOf('#btn-fullscreen'),
              ori: rectOf('#btn-orientation-lock'),
              multiState,
            };
          })()`,
        });

        const s = snapRes.result.result.value;
        const label = `${vw}x${vh}`;
        assert.equal(s.state, 'playing', `${label}: engine must remain playing`);
        assert.equal(s.sw, vw, `${label}: zero horizontal scroll`);
        assert.equal(s.sh, vh, `${label}: zero vertical scroll`);
        assert.ok(Math.abs(s.root.w - vw) <= 1 && Math.abs(s.root.h - vh) <= 1, `${label}: gameplay root fills viewport`);
        assert.ok(Math.abs(s.canvas.w - vw) <= 1 && Math.abs(s.canvas.h - vh) <= 1, `${label}: canvas fills gameplay root`);
        assert.ok(s.scale > 0, `${label}: renderer uniform scale > 0`);
        assert.equal(s.brand.display, 'none', `${label}: desktop brand hidden`);
        assert.equal(s.debug.display, 'none', `${label}: desktop debug bar hidden`);
        assert.equal(s.btnMenu.display, 'none', `${label}: Menu Utama hidden in toolbar`);
        assert.equal(s.btnRestart.display, 'none', `${label}: Ulangi hidden in toolbar`);
        assert.ok(s.toolbar.y >= 0 && s.toolbar.y <= 20, `${label}: toolbar at top`);
        assert.ok(s.touchControls.bottom <= s.canvas.bottom + 1, `${label}: no separate control panel below canvas`);

        for (const [name, box] of [
          ['dpad', s.dpad],
          ['fire', s.fire],
          ['bomb', s.bomb],
          ['pause', s.pause],
          ['fullscreen', s.fs],
          ['orientation', s.ori],
        ]) {
          assert.notEqual(box.display, 'none', `${label}: ${name} must be visible`);
          assert.ok(
            box.x >= -1 && box.y >= -1 && box.right <= vw + 1 && box.bottom <= vh + 1,
            `${label}: ${name} (${JSON.stringify(box)}) must be inside gameplay root 0..${vw}x0..${vh}`
          );
        }

        assert.ok(s.multiState.moveX > 0.5 && s.multiState.fire === true, `${label}: simultaneous multi-touch move + fire must work`);
      }

      assert.deepEqual(exceptions, [], `Zero runtime exceptions allowed: ${exceptions.join('; ')}`);
      ws.close();
    } finally {
      chrome.kill('SIGKILL');
      server.close();
    }
  }
);
