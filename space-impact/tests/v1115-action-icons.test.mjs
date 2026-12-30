import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const ROOT = new URL('../', import.meta.url);

test('v1.12.1 Action Icons: PNG tersedia dan SHA-256 sesuai manifest', () => {
  const fireBuf = fs.readFileSync(new URL('assets/ui/mobile/icon-fire.png', ROOT));
  const bombBuf = fs.readFileSync(new URL('assets/ui/mobile/icon-bomb.png', ROOT));

  assert.equal(
    crypto.createHash('sha256').update(fireBuf).digest('hex'),
    'b956f8e789de23b93b77fe59edf1867cbe3159d5989d3f12830e484816abf3df'
  );
  assert.equal(
    crypto.createHash('sha256').update(bombBuf).digest('hex'),
    '69cf2a19eb51fad8274daf9f78b40aad625792664b08c859544385d71f6814be'
  );
});

test('v1.12.1 DOM, CSS & SW: tombol rounded-square, pointer-events:none, & precached', () => {
  const html = fs.readFileSync(new URL('index.html', ROOT), 'utf8');
  const css = fs.readFileSync(new URL('src/styles/main.css', ROOT), 'utf8');
  const sw = fs.readFileSync(new URL('sw.js', ROOT), 'utf8');

  assert.ok(html.includes('./assets/ui/mobile/icon-fire.png'));
  assert.ok(html.includes('./assets/ui/mobile/icon-bomb.png'));
  assert.ok(css.includes('.action-btn-icon') && css.includes('pointer-events: none'));
  assert.ok(css.includes('border-radius: 18px') && css.includes('border-radius: 16px'));
  assert.ok(sw.includes('./assets/ui/mobile/icon-fire.png'));
  assert.ok(sw.includes('./assets/ui/mobile/icon-bomb.png'));
  assert.ok(sw.includes("SW_VERSION = '1.13.0'"));
});
