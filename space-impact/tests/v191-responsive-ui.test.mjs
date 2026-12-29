import test from 'node:test';
import assert from 'node:assert/strict';
import { fitFontSize, wrapText, computeBossWarningLayout } from '../src/renderers/CanvasTextHelper.js';
import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';

function createMockCtx() {
  let currentSize = 20;
  return {
    get font() { return `${currentSize}px sans-serif`; },
    set font(val) {
      const m = /(\d+)px/.exec(String(val));
      if (m) currentSize = Number(m[1]);
    },
    measureText(str) {
      return { width: String(str).length * currentSize * 0.62 };
    },
  };
}

test('v1.9.1 responsive UI: Boss Warning layout separates portrait and text with zero overlap', () => {
  const layout = computeBossWarningLayout({ logicalWidth: 960, logicalHeight: 540, hasPortrait: true });
  assert.ok(layout.portrait);
  assert.ok(layout.textBox.x >= layout.portrait.x + layout.portrait.w + 20, 'Text box must not overlap portrait');
  assert.ok(layout.textBox.x + layout.textBox.w <= layout.box.x + layout.box.w - 20, 'Text box must stay inside outer box');

  const ctx = createMockCtx();
  const allBosses = [...CLASSIC_LEVELS, ...MODERN_LEVELS].map((l) => l.boss);
  assert.equal(allBosses.length, 28);

  // Test two-line warning header and all 28 boss names fit inside textBox.w
  for (const line of ['PERINGATAN!', 'MUSUH RAKSASA TERDETEKSI']) {
    fitFontSize(ctx, line, { maxWidth: layout.textBox.w, maxFontSize: 24, minFontSize: 11 });
    assert.ok(ctx.measureText(line).width <= layout.textBox.w, `Warning line overflowed: ${line}`);
  }
  for (const b of allBosses) {
    fitFontSize(ctx, b.name, { maxWidth: layout.textBox.w, maxFontSize: 28, minFontSize: 14 });
    assert.ok(ctx.measureText(b.name).width <= layout.textBox.w, `Boss name overflowed: ${b.name}`);
  }

  // Test text wrapping produces <= 2 lines
  ctx.font = '700 15px sans-serif';
  const wrapped = wrapText(ctx, 'Entitas Penguasa Retakan Dimensi & Multiverse Abadi Yang Sangat Panjang', 200, 2);
  assert.equal(wrapped.length, 2);
});
