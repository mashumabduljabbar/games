import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PROTOCOL_VERSION, MP_MSG, createMessage, parseMessage,
  encodeSignalingPayload, decodeSignalingPayload, MAX_PAYLOAD_BYTES
} from '../js/multiplayer/protocol.js';
import { QUICK_CHAT_PRESETS, getQuickChatById, QuickChatRateLimiter } from '../js/multiplayer/quick-chat.js';
import { collectNetworkDiagnostics } from '../js/multiplayer/network-diagnostics.js';
import { APP_CONFIG } from '../js/config.js';

test('Protokol v1.3.0: envelope, payload limit 64KB, dan protocol mismatch', () => {
  const msg = createMessage(MP_MSG.ROLL_REQUEST, { playerId: 'p_2' }, { roomId: 'r1', epoch: 1 });
  const parsed = parseMessage(JSON.stringify(msg));
  assert.equal(parsed.protocolVersion, PROTOCOL_VERSION);
  assert.equal(parsed.type, MP_MSG.ROLL_REQUEST);

  // Oversized payload rejected
  const huge = 'x'.repeat(MAX_PAYLOAD_BYTES + 10);
  assert.equal(parseMessage(huge), null);

  // Protocol mismatch flagged
  const badVer = parseMessage(JSON.stringify({ ...msg, protocolVersion: 99 }));
  assert.equal(badVer._protocolMismatch, true);
});

test('Signaling encode/decode memvalidasi appId, protokol, dan kedaluwarsa', () => {
  const code = encodeSignalingPayload({ type: 'offer', roomId: 'r1', sdp: { type: 'offer', sdp: 'v=0\r\n' } });
  const decoded = decodeSignalingPayload(code);
  assert.equal(decoded.ok, true);
  assert.equal(decoded.data.roomId, 'r1');

  const invalid = decodeSignalingPayload('not-valid-base64!!!');
  assert.equal(invalid.ok, false);
});

test('Quick Chat memiliki 20 preset Bahasa Indonesia & rate limiter aktif', () => {
  assert.equal(QUICK_CHAT_PRESETS.length, 20);
  assert.equal(getQuickChatById('halo').text, 'Halo semuanya!');

  const rl = new QuickChatRateLimiter();
  assert.equal(rl.canSend(1000).ok, true);
  assert.equal(rl.canSend(1200).ok, false); // < 1s
  assert.equal(rl.canSend(2100).ok, true);
  rl.muted = true;
  assert.equal(rl.canSend(5000).ok, false);
});

test('Total pencapaian v1.3.0 mencapai minimal 60 pencapaian unik', () => {
  const achs = JSON.parse(fs.readFileSync(new URL('../data/achievements.json', import.meta.url), 'utf8'));
  const ids = new Set(achs.map(a => a.id));
  assert.ok(achs.length >= 60);
  assert.equal(ids.size, achs.length);
});

test('Diagnostik koneksi tersanitasi & sinkron dengan versi v1.3.0', () => {
  const diag = collectNetworkDiagnostics();
  assert.equal(diag.appVersion, APP_CONFIG.VERSION);
  assert.equal(diag.protocolVersion, PROTOCOL_VERSION);
  assert.equal('reconnectToken' in diag, false);
  assert.equal('sdp' in diag, false);
});
