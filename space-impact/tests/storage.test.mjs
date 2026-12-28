import test from 'node:test';
import assert from 'node:assert/strict';

import {
  StorageSystem,
  STORAGE_SCHEMA_VERSION,
  STORAGE_KEY,
} from '../src/systems/StorageSystem.js';
import { getDifficultyConfig } from '../src/config/difficulty.config.js';
import { GameEngine } from '../src/core/GameEngine.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('StorageSystem saves settings, high scores per mode/type/difficulty, and stats', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);

  storage.updateSettings({ visualMode: 'modern', difficulty: 'hard', lcdTheme: 'blue' });
  const r1 = storage.recordRun({
    visualMode: 'modern',
    gameType: 'survival',
    difficulty: 'hard',
    score: 1200,
    enemiesDestroyed: 8,
    bossesDefeated: 1,
    bestCombo: 5,
  });

  assert.equal(r1.isNewHighScore, true);
  assert.equal(r1.highScore, 1200);

  // Reload from same storage -> data persists, never overwritten with defaults
  const reloaded = new StorageSystem(mem);
  assert.equal(reloaded.getSettings().visualMode, 'modern');
  assert.equal(reloaded.getSettings().lcdTheme, 'blue');
  assert.equal(reloaded.getHighScores()[0].score, 1200);
  assert.equal(reloaded.getStats().gamesPlayed, 1);
  assert.equal(reloaded.getStats().bossesDefeated, 1);
});

test('StorageSystem migrates older schema and handles corrupted JSON safely', () => {
  const mem = createMemoryStorage();

  // Corrupted JSON should fall back to defaults without throwing
  mem.setItem(STORAGE_KEY, '{broken_json');
  const recovered = new StorageSystem(mem);
  assert.equal(recovered.data.schemaVersion, STORAGE_SCHEMA_VERSION);
  assert.equal(recovered.getSettings().difficulty, 'normal');

  // Legacy schema v0 with existing high score should preserve high score
  mem.setItem(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: 0,
      highScores: {
        'classic:campaign:normal': {
          score: 5000,
          visualMode: 'classic',
          gameType: 'campaign',
          difficulty: 'normal',
        },
      },
    })
  );
  const migrated = new StorageSystem(mem);
  assert.equal(migrated.data.schemaVersion, STORAGE_SCHEMA_VERSION);
  assert.equal(migrated.getHighScores()[0].score, 5000);
});

test('StorageSystem resetProgress preserves settings and export/import JSON works', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  storage.updateSettings({ audioEnabled: false });
  storage.recordRun({ score: 900, enemiesDestroyed: 5 });

  const exported = storage.exportJSON();
  storage.resetProgress();

  assert.equal(storage.getHighScores().length, 0);
  assert.equal(storage.getStats().gamesPlayed, 0);
  assert.equal(storage.getSettings().audioEnabled, false, 'Settings must be preserved on reset');

  assert.equal(storage.importJSON(exported), true);
  assert.equal(storage.getHighScores()[0].score, 900);
  assert.equal(storage.importJSON('not-json'), false);
});

test('Difficulty config applies to GameEngine starting lives and score multiplier', () => {
  const easy = getDifficultyConfig('easy');
  const hard = getDifficultyConfig('hard');

  const engine = new GameEngine({
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  engine.startGame({ visualMode: 'classic', gameType: 'campaign', difficulty: 'easy' });
  assert.equal(engine.player.lives, easy.startingLives);
  assert.equal(engine.scoreSystem.baseMultiplier, easy.scoreMultiplier);

  engine.startGame({ visualMode: 'modern', gameType: 'survival', difficulty: 'hard' });
  assert.equal(engine.player.lives, hard.startingLives);
  assert.equal(engine.scoreSystem.baseMultiplier, hard.scoreMultiplier);
});
