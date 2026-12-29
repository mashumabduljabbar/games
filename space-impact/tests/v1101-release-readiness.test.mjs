import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { compareSemver } from '../src/systems/UpdateSystem.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.10.1 release readiness: semver 1.10.1 > 1.10.0 > 1.9.1 and version synced', () => {
  assert.equal(compareSemver('1.10.1', '1.10.0'), 1);
  assert.equal(compareSemver('1.10.0', '1.9.1'), 1);
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  assert.equal(v.version, '1.10.10');
  assert.equal(GAME_CONFIG.version, '1.10.10');
  assert.ok(fs.existsSync(path.join(ROOT, 'prompts', 'v1.10.1_prompt.md')));
  assert.ok(fs.existsSync(path.join(ROOT, 'RELEASE_NOTES_v1.10.1.md')));
  assert.ok(fs.existsSync(path.join(ROOT, 'BUG_REGISTER_v1.10.1.md')));
});
