import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.0.0 version consistency across version.json, game.config.js, and sw.js', () => {
  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(versionJson.version, '1.13.0');
  assert.equal(versionJson.status, 'stable');
  assert.equal(GAME_CONFIG.version, '1.13.0');
  assert.ok(swText.includes("SW_VERSION = '1.13.0'"), "sw.js cache must match SW_VERSION = '1.13.0'");
});

test('manifest.webmanifest is valid JSON, uses relative paths, and all listed icons exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.id, './');
  assert.ok(manifest.icons.length >= 8);

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('./'), `Icon path must be relative: ${icon.src}`);
    const abs = path.join(ROOT, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing manifest icon: ${icon.src}`);
  }
});

test('StorageSystem.importJSON validates input and rolls back safely on invalid/corrupted data', () => {
  const map = new Map();
  const mem = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
  const storage = new StorageSystem(mem);
  storage.recordRun({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal', score: 7777 });

  assert.equal(storage.importJSON('{corrupt'), false);
  assert.equal(storage.importJSON('[]'), false);
  assert.equal(storage.importJSON(JSON.stringify({ schemaVersion: 'invalid' })), false);
  assert.equal(
    storage.getBestScore('classic', 'campaign', 'normal'),
    7777,
    'Existing save data must be preserved via rollback after failed import'
  );
});

test('restartGame() preserves active Modern/Classic campaign level and does NOT fall back to Vanguard Core', async () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const { GameEngine } = await import('../src/core/GameEngine.js');
  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 1,
  });
  assert.equal(engine.levelSystem.active, true);
  assert.equal(engine.levelSystem.getActiveBossConfig().id, 'modern_01');

  // Simulate clicking "Ulangi" / "Main Lagi"
  engine.restartGame();
  assert.equal(engine.levelSystem.active, true);
  assert.equal(engine.levelSystem.currentLevelNumber, 1);
  assert.equal(engine.levelSystem.getActiveBossConfig().id, 'modern_01');
  engine.stopLoop();
});
