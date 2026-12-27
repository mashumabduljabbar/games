import { webrtcManager } from './webrtc-manager.js';
import { MP_MSG } from './protocol.js';

/**
 * Transport-agnostic session adapter contract (v1.4.0 Jalur A).
 * Separates game engine from local, LAN WebRTC, and future Online (Jalur B) transports.
 */
export class SessionAdapter {
  constructor(mode) {
    this.mode = mode;
  }
  isAvailable() { return false; }
  sendRollRequest() { throw new Error('Not implemented'); }
  sendPowerUpRequest() { throw new Error('Not implemented'); }
  sendQuickChat() { throw new Error('Not implemented'); }
  disconnect() {}
}

export class LocalSessionAdapter extends SessionAdapter {
  constructor(engine) {
    super('local');
    this.engine = engine;
  }
  isAvailable() { return true; }
  sendRollRequest(playerId, rollMeta) {
    return this.engine.executeRoll(playerId, null, rollMeta);
  }
  sendPowerUpRequest(playerId, powerUpId, targetId = null) {
    return this.engine.usePowerUp(playerId, powerUpId, targetId);
  }
  sendQuickChat() { return { ok: true }; }
}

export class LanSessionAdapter extends SessionAdapter {
  constructor(manager = webrtcManager) {
    super('lan');
    this.manager = manager;
  }
  isAvailable() {
    return typeof window !== 'undefined' && typeof window.RTCPeerConnection === 'function';
  }
  sendRollRequest(playerId, rollMeta) {
    return this.manager.send(MP_MSG.ROLL_REQUEST, { playerId, rollMeta });
  }
  sendPowerUpRequest(playerId, powerUpId, targetId = null) {
    return this.manager.send(MP_MSG.POWERUP_REQUEST, { playerId, powerUpId, targetId });
  }
  sendQuickChat(presetId, senderName) {
    return this.manager.send(MP_MSG.QUICK_CHAT, { presetId, senderName });
  }
  disconnect() {
    this.manager.close();
  }
}

/**
 * OnlineSessionAdapter contract (Jalur B — DEFERRED until backend is approved & configured).
 * Does NOT load any external SDK or claim active online connectivity on GitHub Pages.
 */
export class OnlineSessionAdapter extends SessionAdapter {
  constructor() {
    super('online');
  }
  isAvailable() {
    return false;
  }
  getUnavailableReason() {
    return 'Multiplayer online penuh memerlukan layanan tambahan dan belum tersedia.';
  }
}
