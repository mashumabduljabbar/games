import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_CONFIG } from '../src/config/game.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.9.0 RC release readiness: version 1.9.0 synced across version.json, game.config.js, sw.js, and RC docs exist', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.equal(v.version, '1.12.2');
  assert.equal(GAME_CONFIG.version, '1.12.2');
  assert.ok(sw.includes("SW_VERSION = '1.12.2'"));

  const requiredDocs = [
    'prompts/v1.9.0_prompt.md',
    'RELEASE_NOTES_v1.9.0.md',
    'RELEASE_CANDIDATE_REPORT_v1.9.0.md',
    'UAT_CHECKLIST_v1.9.0.md',
    'BUG_REGISTER_v1.9.0.md',
    'PERFORMANCE_REPORT_v1.9.0.md',
    'COMPATIBILITY_MATRIX_v1.9.0.md',
    'RELEASE_READINESS_v2.0.0.md',
  ];
  for (const d of requiredDocs) {
    assert.ok(fs.existsSync(path.join(ROOT, d)), `Missing RC doc: ${d}`);
  }
});
