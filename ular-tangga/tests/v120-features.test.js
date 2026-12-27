import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compareSemver, validateVersionManifest } from '../js/services/update-manager.js';
import { ICONS } from '../js/utils/icons.js';
import { POWERUP_DEFS, applyPowerUpEffect } from '../js/core/powerups.js';
import { generateDailyChallengesForDate } from '../js/core/daily-challenge.js';
import { requiredXpForLevel } from '../js/storage/profiles.js';
import { createGameState } from '../js/core/game-state.js';
import { GameEngine } from '../js/core/game-engine.js';
import { APP_CONFIG } from '../js/config.js';

test('App Update Manager: SemVer comparator & version.json validation', () => {
  assert.equal(compareSemver('1.2.10', '1.2.9'), 1);
  assert.equal(compareSemver('1.3.0', '1.2.10'), 1);
  assert.equal(compareSemver('2.0.0', '2.0.0-rc.1'), 1);
  assert.equal(compareSemver('1.2.0', '1.2.0'), 0);
  assert.equal(compareSemver('1.1.0', '1.2.0'), -1);

  const vj = JSON.parse(fs.readFileSync(new URL('../version.json', import.meta.url), 'utf8'));
  assert.equal(validateVersionManifest(vj), true);
  assert.equal(vj.version, APP_CONFIG.VERSION);
  assert.equal(vj.buildId, APP_CONFIG.BUILD_ID);
});

test('Inventaris konten v1.2.0 memenuhi target minimum', () => {
  const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
  assert.ok(read('../data/characters.json').length >= 24);
  assert.ok(read('../data/themes.json').length >= 10);
  assert.ok(read('../data/dice-skins.json').length >= 12);
  assert.ok(read('../data/accessories.json').length >= 16);
  assert.ok(read('../data/powerups.json').length >= 12);
  assert.ok(POWERUP_DEFS.length >= 12);
  assert.ok(read('../data/achievements.json').length >= 50);
});

test('Ikon Keluar Aplikasi menggunakan SVG Power lokal (bukan Unicode)', () => {
  assert.ok(ICONS.power.includes('<svg'));
  assert.ok(ICONS.power.includes('M12 2v10'));
  assert.ok(!ICONS.power.includes('⏻'));
});

test('Team Mode: friendly fire nonaktif & kemenangan tim bekerja', () => {
  const state = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, mode: 'team', teamVictoryRule: 'first', boardSize: 36, boardType: 'fixed', powerUpMode: true },
    playersConfig: [
      { id: 'p_1', name: 'A1', teamId: 'tim_merah', teamName: 'Tim Merah' },
      { id: 'p_2', name: 'B1', teamId: 'tim_biru', teamName: 'Tim Biru' },
      { id: 'p_3', name: 'A2', teamId: 'tim_merah', teamName: 'Tim Merah' },
      { id: 'p_4', name: 'B2', teamId: 'tim_biru', teamName: 'Tim Biru' }
    ]
  });
  state.players[0].powerUps.push('bekukan');
  // Trying to target teammate p_3 falls back to opposing team p_2
  const res = applyPowerUpEffect(state, state.players[0], 'bekukan', 'p_3');
  assert.equal(res.ok, true);
  assert.equal(res.target.teamId, 'tim_biru');

  state.players[0].position = 34;
  const engine = new GameEngine(state);
  const roll = engine.executeRoll('p_1', 2);
  assert.equal(roll.gameOver, true);
  assert.equal(state.winningTeamId, 'tim_merah');
});

test('Daily Challenge deterministik (3 per hari) & formula XP level', () => {
  const c1 = generateDailyChallengesForDate('2026-12-27');
  const c2 = generateDailyChallengesForDate('2026-12-27');
  assert.equal(c1.length, 3);
  assert.deepEqual(c1.map(x => x.id), c2.map(x => x.id));
  assert.equal(requiredXpForLevel(1), 100);
  assert.equal(requiredXpForLevel(2), 125);
  assert.equal(requiredXpForLevel(5), 200);
});
