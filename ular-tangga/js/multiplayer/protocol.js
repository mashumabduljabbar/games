import { APP_CONFIG } from '../config.js';
import { generateId } from '../utils/helpers.js';

export const PROTOCOL_VERSION = APP_CONFIG.PROTOCOL_VERSION || 1;
export const MAX_PAYLOAD_BYTES = 65536; // 64 KB limit per message

export const MP_MSG = Object.freeze({
  HELLO: 'HELLO',
  HELLO_ACK: 'HELLO_ACK',
  JOIN_REQUEST: 'JOIN_REQUEST',
  JOIN_ACCEPTED: 'JOIN_ACCEPTED',
  JOIN_REJECTED: 'JOIN_REJECTED',
  ROOM_UPDATE: 'ROOM_UPDATE',
  READY_CHANGED: 'READY_CHANGED',
  ROOM_SETTINGS_CHANGED: 'ROOM_SETTINGS_CHANGED',
  START_GAME: 'START_GAME',
  ACTION_REQUEST: 'ACTION_REQUEST',
  ACTION_REJECTED: 'ACTION_REJECTED',
  ROLL_REQUEST: 'ROLL_REQUEST',
  POWERUP_REQUEST: 'POWERUP_REQUEST',
  DICE_CHARGE_START: 'DICE_CHARGE_START',
  DICE_CHARGE_CANCEL: 'DICE_CHARGE_CANCEL',
  STATE_SYNC: 'STATE_SYNC',
  GAME_STATE_SNAPSHOT: 'GAME_STATE_SNAPSHOT',
  QUICK_CHAT: 'QUICK_CHAT',
  PING: 'PING',
  PONG: 'PONG',
  PLAYER_DISCONNECTED: 'PLAYER_DISCONNECTED',
  RECONNECT_REQUEST: 'RECONNECT_REQUEST',
  RECONNECT_ACCEPTED: 'RECONNECT_ACCEPTED',
  HOST_PAUSE: 'HOST_PAUSE',
  SESSION_CLOSED: 'SESSION_CLOSED',
  ERROR: 'ERROR'
});

const VALID_TYPES = new Set(Object.values(MP_MSG));

export function createMessage(type, payload = {}, meta = {}) {
  return {
    protocolVersion: PROTOCOL_VERSION,
    type,
    roomId: meta.roomId || null,
    sessionId: meta.sessionId || null,
    epoch: Number(meta.epoch || 1),
    actionId: generateId('msg'),
    messageId: generateId('msg'),
    senderId: meta.senderId || null,
    sequence: Number(meta.sequence || 0),
    stateVersion: Number(meta.stateVersion || 0),
    timestamp: Date.now(),
    payload
  };
}

export function parseMessage(raw) {
  try {
    if (typeof raw === 'string' && raw.length > MAX_PAYLOAD_BYTES) {
      return null;
    }
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (!VALID_TYPES.has(obj.type)) return null;
    if (typeof obj.actionId !== 'string' && typeof obj.messageId !== 'string') return null;
    if (obj.protocolVersion !== undefined && obj.protocolVersion !== PROTOCOL_VERSION) {
      return { ...obj, _protocolMismatch: true };
    }
    return obj;
  } catch {
    return null;
  }
}

export function encodeSignalingPayload(obj) {
  const envelope = {
    appId: 'ular-tangga-nusantara',
    protocolVersion: PROTOCOL_VERSION,
    createdAt: Date.now(),
    expiresAt: Date.now() + 15 * 60 * 1000, // 15 min
    ...obj
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(envelope))));
}

export function decodeSignalingPayload(encoded) {
  try {
    if (typeof encoded !== 'string' || encoded.length > MAX_PAYLOAD_BYTES) {
      return { ok: false, error: 'Kode koneksi terlalu besar atau kosong.' };
    }
    const parsed = JSON.parse(decodeURIComponent(escape(atob(encoded.trim()))));
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Format kode koneksi tidak valid.' };
    }
    // Backward compatibility with raw RTCSessionDescription
    if (!parsed.appId && (parsed.type === 'offer' || parsed.type === 'answer')) {
      return { ok: true, data: { sdp: parsed, protocolVersion: PROTOCOL_VERSION } };
    }
    if (parsed.appId !== 'ular-tangga-nusantara') {
      return { ok: false, error: 'Kode koneksi bukan milik Ular Tangga Nusantara.' };
    }
    if (parsed.protocolVersion !== PROTOCOL_VERSION) {
      return { ok: false, error: 'Versi protokol tidak kompatibel. Silakan periksa pembaruan aplikasi.' };
    }
    if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
      return { ok: false, error: 'Kode koneksi sudah kedaluwarsa. Buat kode baru.' };
    }
    if (!parsed.sdp || !parsed.sdp.sdp) {
      return { ok: false, error: 'Data SDP tidak ditemukan.' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, error: 'Kode koneksi rusak atau tidak dapat dibaca.' };
  }
}
