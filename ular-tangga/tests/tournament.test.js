import test from 'node:test';
import assert from 'node:assert/strict';
import { createTournament, recordTournamentRound } from '../js/core/tournament.js';
import { createMessage, parseMessage, MP_MSG } from '../js/multiplayer/protocol.js';
import { validateBackupData } from '../js/utils/validators.js';

test('Turnamen menghitung poin dan menentukan juara', () => {
  const trn = createTournament({
    totalRounds: 3,
    players: [
      { id: 'p1', name: 'Satu', characterId: 'harimau', color: '#f00', isBot: false },
      { id: 'p2', name: 'Dua', characterId: 'panda', color: '#00f', isBot: false },
      { id: 'p3', name: 'Tiga', characterId: 'kelinci', color: '#0f0', isBot: true }
    ]
  });

  recordTournamentRound(trn, ['p1', 'p2', 'p3']);
  recordTournamentRound(trn, ['p2', 'p1', 'p3']);
  recordTournamentRound(trn, ['p1', 'p3', 'p2']);

  assert.equal(trn.completed, true);
  assert.equal(trn.championId, 'p1');
  assert.equal(trn.standings[0].points, 8);
});

test('Protokol multiplayer memvalidasi pesan dan menolak pesan rusak', () => {
  const msg = createMessage(MP_MSG.ROLL_REQUEST, { playerId: 'p_2' });
  const parsed = parseMessage(JSON.stringify(msg));
  assert.equal(parsed.type, MP_MSG.ROLL_REQUEST);
  assert.equal(parseMessage('{"bad":true}'), null);
  assert.equal(parseMessage('bukan json'), null);
});

test('Validasi backup JSON menolak file asing', () => {
  assert.equal(validateBackupData({ app: 'other', schemaVersion: 1, payload: {} }).valid, false);
  assert.equal(validateBackupData({ app: 'ular-tangga-nusantara', schemaVersion: 1, payload: {} }).valid, true);
});
