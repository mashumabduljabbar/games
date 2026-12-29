import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.10.1 mobile & menu integration: index.html exposes all 4 Boss Rush variants in Setup Menu', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('id="setup-bossrush-variant"'));
  assert.ok(html.includes('value="standard_original"'));
  assert.ok(html.includes('value="advanced_original"'));
  assert.ok(html.includes('value="standard_expanded"'));
  assert.ok(html.includes('value="advanced_expanded"'));
});
