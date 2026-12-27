import { APP_CONFIG } from '../config.js';

const MP_SESSION_KEY = `${APP_CONFIG.STORAGE_PREFIX}mp_session_checkpoint`;

export function saveMultiplayerCheckpoint({ roomId, sessionId, role, epoch, roomName, gameState }) {
  try {
    if (typeof localStorage === 'undefined') return false;
    const payload = {
      roomId,
      sessionId,
      role,
      epoch: epoch || 1,
      roomName: roomName || 'Ruangan Nusantara',
      savedAt: Date.now(),
      gameState
    };
    localStorage.setItem(MP_SESSION_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadMultiplayerCheckpoint() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(MP_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearMultiplayerCheckpoint() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(MP_SESSION_KEY);
    }
  } catch { /* ignore */ }
}
