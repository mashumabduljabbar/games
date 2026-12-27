import { generateId } from '../utils/helpers.js';
import { validateMultiplayerMessage } from '../utils/validators.js';

export const MP_MSG = Object.freeze({
  HELLO: 'HELLO',
  ROOM_UPDATE: 'ROOM_UPDATE',
  READY: 'READY',
  START_GAME: 'START_GAME',
  ROLL_REQUEST: 'ROLL_REQUEST',
  POWERUP_REQUEST: 'POWERUP_REQUEST',
  STATE_SYNC: 'STATE_SYNC',
  PING: 'PING',
  PONG: 'PONG'
});

export function createMessage(type, payload = {}) {
  return {
    type,
    actionId: generateId('act'),
    timestamp: Date.now(),
    payload
  };
}

export function parseMessage(raw) {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return validateMultiplayerMessage(obj) ? obj : null;
  } catch {
    return null;
  }
}
