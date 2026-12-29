import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { renderClassicBossThumbnail } from '../src/ui/BossCodexController.js';

test('v1.11.1 Boss Codex CSS enforces wide 95vw container, 6->4->3->2->1 responsive grid, uniform cards, and pixelated Classic art', () => {
  const css = fs.readFileSync(path.resolve('src/styles/main.css'), 'utf8');
  assert.ok(css.includes('.menu-card.is-codex'), 'Must define wide .menu-card.is-codex container');
  assert.ok(css.includes('width: min(95vw, 1360px)'), 'Codex container must use up to 95vw on desktop');
  assert.ok(css.includes('repeat(6, minmax(0, 1fr))'), 'Desktop wide grid must support 6 columns');
  assert.ok(css.includes('repeat(4, minmax(0, 1fr))'), 'Laptop grid must support 4 columns');
  assert.ok(css.includes('repeat(3, minmax(0, 1fr))'), 'Tablet grid must support 3 columns');
  assert.ok(css.includes('repeat(2, minmax(0, 1fr))'), 'Mobile portrait grid must support 2 columns');
  assert.ok(css.includes('object-fit: contain'), 'Boss thumbnails must use object-fit: contain');
  assert.ok(css.includes('image-rendering: pixelated'), 'Classic pixel art must use nearest-neighbor scaling');
  assert.ok(css.includes('appearance: none'), 'Cards and controls must remove native browser white button styling');
});

test('v1.11.1 Classic Boss procedural LCD thumbnails generate & cache cleanly for all 8 Classic bosses', () => {
  let fillRectCalls = 0;
  let smoothingDisabled = false;
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        set imageSmoothingEnabled(v) {
          if (v === false) smoothingDisabled = true;
        },
        fillRect() { fillRectCalls += 1; },
        strokeRect() {},
      }),
      toDataURL: () => 'data:image/png;base64,MOCK_CLASSIC_LCD',
    }),
  };

  for (let lvl = 1; lvl <= 8; lvl += 1) {
    const url = renderClassicBossThumbnail(lvl);
    assert.ok(url && url.startsWith('data:image/png'), `Classic boss ${lvl} must generate PNG data URL`);
  }
  assert.ok(fillRectCalls > 100, 'Classic pixel art must render actual pixel blocks');
  assert.equal(smoothingDisabled, true, 'Classic pixel art must disable imageSmoothingEnabled');

  // Cached second call should not re-render
  const before = fillRectCalls;
  renderClassicBossThumbnail(1);
  assert.equal(fillRectCalls, before, 'Classic thumbnail must be cached in memory');
  delete globalThis.document;
});
