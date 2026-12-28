import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, sanitizePlayerName } from '../src/systems/StorageSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.0.1: saveScoreEntry saves player name, prevents duplicate runId, and does not double-count stats', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);

  const summary = {
    runId: 'run_unique_001',
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    score: 12500,
    enemiesDestroyed: 42,
    bossesDefeated: 1,
    shotsFired: 100,
    shotsHit: 75,
    powerUpsCollected: 4,
    durationSeconds: 135.4,
    reached: 1,
    completed: true,
    bestCombo: 9,
    selectedUnitId: 'starfighter_default',
  };

  // 1. Gameplay stats recorded once on run end
  const statRes = storage.recordGameplayStats(summary);
  assert.equal(statRes.isNewHighScore, true);
  assert.equal(storage.getStats().gamesPlayed, 1);

  // 2. Player saves score with custom alias
  const save1 = storage.saveScoreEntry({ ...summary, playerName: '  Star-Lord <script>  ' });
  assert.equal(save1.ok, true);
  assert.equal(save1.record.playerName, 'Star-Lord script');
  assert.equal(storage.getSettings().playerName, 'Star-Lord script');
  // Stats must NOT be double-counted
  assert.equal(storage.getStats().gamesPlayed, 1);

  // 3. Duplicate runId is blocked
  const save2 = storage.saveScoreEntry({ ...summary, playerName: 'Star-Lord' });
  assert.equal(save2.ok, false);
  assert.equal(save2.duplicate, true);
  assert.equal(storage.getScoreHistory().total, 1);
});

test('v1.0.1: scoreHistory keeps non-Top-10 runs, supports search/filter/sort/pagination, and clearScoreHistory preserves progress', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);

  storage.completeCampaignLevel('modern', 'normal', 1, 15);
  storage.data.achievements.first_blood = { unlockedAt: '2026-12-28T00:00:00Z' };

  // Insert 12 runs (more than Top 10)
  for (let i = 1; i <= 12; i += 1) {
    storage.saveScoreEntry({
      runId: `run_batch_${i}`,
      playerName: i % 2 === 0 ? 'Nova' : 'Quill',
      score: i * 1000,
      visualMode: i <= 6 ? 'classic' : 'modern',
      gameType: 'campaign',
      difficulty: 'normal',
      reached: 1,
      completed: i % 2 === 0,
      timestamp: `2026-12-${String(10 + i).padStart(2, '0')}T10:00:00.000Z`,
    });
  }

  // Top 10 cap on highScores, full 12 in scoreHistory
  assert.equal(storage.getScoreHistory().total, 12);
  const page1 = storage.getScoreHistory({ page: 1, pageSize: 10, sortBy: 'score' });
  assert.equal(page1.items.length, 10);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.items[0].score, 12000);

  // Search + mode filter
  const filtered = storage.getScoreHistory({ search: 'nova', visualMode: 'modern' });
  assert.equal(filtered.total, 3);

  // Export & Import preserves scoreHistory
  const exported = storage.exportJSON();
  const storage2 = new StorageSystem(createMemoryStorage());
  assert.equal(storage2.importJSON(exported), true);
  assert.equal(storage2.getScoreHistory().total, 12);

  // Clear history does NOT delete campaign progress, achievements, or high scores
  storage.clearScoreHistory();
  assert.equal(storage.getScoreHistory().total, 0);
  assert.ok(storage.getCampaignProgress('modern', 'normal').completedLevels.includes(1));
  assert.ok(storage.data.achievements.first_blood);
  assert.ok(storage.getBestScore('modern', 'campaign', 'normal') > 0);
});

test('v1.0.1: sanitizePlayerName handles empty/whitespace safely', () => {
  assert.equal(sanitizePlayerName('   '), 'Pilot');
  assert.equal(sanitizePlayerName('<b>Ace</b>'), 'b Ace /b');
});
