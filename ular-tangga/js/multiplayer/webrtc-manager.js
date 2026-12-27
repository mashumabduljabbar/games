import {
  createMessage, parseMessage, encodeSignalingPayload, decodeSignalingPayload, MP_MSG
} from './protocol.js';
import { generateId } from '../utils/helpers.js';

/**
 * Star-Topology Multi-Peer WebRTC DataChannel Manager (v1.3.0).
 * - Host supports up to 5 remote player peers + 2 spectator peers (max 7 peers).
 * - Offline-first: iceServers = [] (no external STUN/TURN required on LAN/hotspot).
 * - Built-in heartbeat PING/PONG every 3s with RTT latency measurement.
 * - Replay & duplicate action protection via processedActionIds.
 */
export class WebRTCManager {
  constructor() {
    this.role = null; // 'host' | 'client' | 'spectator'
    this.roomId = null;
    this.sessionId = null;
    this.epoch = 1;
    this.localPlayerId = null;
    this.reconnectToken = null;
    this.peers = new Map(); // peerId -> { pc, dc, status, rttMs, lastPongAt, playerInfo, isSpectator }
    this.processedActionIds = new Set();
    this.heartbeatTimer = null;
    this.onMessageCb = null;
    this.onStatusCb = null;
  }

  static isSupported() {
    return typeof window !== 'undefined' && typeof window.RTCPeerConnection === 'function';
  }

  setHandlers({ onMessage, onStatus }) {
    this.onMessageCb = onMessage;
    this.onStatusCb = onStatus;
  }

  emitStatus(status, detail = '', peerId = null) {
    if (this.onStatusCb) this.onStatusCb(status, detail, peerId);
  }

  initHostRoom(roomName = 'Ruangan Nusantara') {
    this.close();
    this.role = 'host';
    this.roomId = generateId('room');
    this.sessionId = generateId('sess');
    this.epoch = 1;
    this.localPlayerId = 'p_1';
    this.roomName = roomName;
    this.startHeartbeat();
    return { roomId: this.roomId, sessionId: this.sessionId, epoch: this.epoch };
  }

  close() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    for (const [, p] of this.peers.entries()) {
      try { p.dc?.close(); } catch { /* ignore */ }
      try { p.pc?.close(); } catch { /* ignore */ }
    }
    this.peers.clear();
    this.processedActionIds.clear();
    this.role = null;
  }

  getConnectedPeerCount() {
    let n = 0;
    for (const p of this.peers.values()) {
      if (p.dc && p.dc.readyState === 'open') n++;
    }
    return n;
  }

  getAverageLatencyMs() {
    const vals = [];
    for (const p of this.peers.values()) {
      if (typeof p.rttMs === 'number') vals.push(p.rttMs);
    }
    if (!vals.length) return null;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }

  createPeerConnection(peerId) {
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      const entry = this.peers.get(peerId);
      if (entry) entry.status = st;
      if (st === 'connected') this.emitStatus('connected', 'Terhubung dengan perangkat!', peerId);
      else if (st === 'disconnected') this.emitStatus('disconnected', 'Koneksi pemain terputus. Menunggu reconnect...', peerId);
      else if (st === 'failed' || st === 'closed') this.emitStatus('closed', 'Koneksi berakhir.', peerId);
    };
    return pc;
  }

  waitIceGathering(pc, timeoutMs = 2500) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') return resolve();
      const timer = setTimeout(resolve, timeoutMs);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  bindDataChannel(peerId, dc) {
    const entry = this.peers.get(peerId);
    if (entry) entry.dc = dc;

    dc.onopen = () => {
      if (entry) {
        entry.status = 'connected';
        entry.lastPongAt = Date.now();
      }
      this.emitStatus('connected', 'Saluran data aktif!', peerId);
    };
    dc.onclose = () => {
      if (entry) entry.status = 'closed';
      this.emitStatus('closed', 'Saluran data ditutup.', peerId);
    };
    dc.onerror = () => this.emitStatus('error', 'Terjadi kesalahan saluran data.', peerId);
    dc.onmessage = (ev) => {
      const msg = parseMessage(ev.data);
      if (!msg) return;
      if (msg._protocolMismatch) {
        this.emitStatus('error', 'Versi protokol tidak kompatibel. Silakan periksa pembaruan aplikasi.', peerId);
        return;
      }
      const dedupKey = msg.messageId || msg.actionId;
      if (this.processedActionIds.has(dedupKey)) return;
      this.processedActionIds.add(dedupKey);
      if (this.processedActionIds.size > 400) {
        const first = this.processedActionIds.values().next().value;
        this.processedActionIds.delete(first);
      }

      if (msg.type === MP_MSG.PING) {
        this.sendToPeer(peerId, MP_MSG.PONG, { pingAt: msg.payload?.pingAt || Date.now() });
        return;
      }
      if (msg.type === MP_MSG.PONG) {
        if (entry && msg.payload?.pingAt) {
          entry.rttMs = Math.max(1, Date.now() - msg.payload.pingAt);
          entry.lastPongAt = Date.now();
        }
        return;
      }

      if (this.onMessageCb) this.onMessageCb(msg, peerId);
    };
  }

  startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();
      for (const [peerId, entry] of this.peers.entries()) {
        if (entry.dc && entry.dc.readyState === 'open') {
          this.sendToPeer(peerId, MP_MSG.PING, { pingAt: now });
        }
      }
    }, 3000);
  }

  /**
   * Host creates a dedicated offer for a new incoming peer slot.
   */
  async createHostOffer({ isSpectator = false } = {}) {
    if (!WebRTCManager.isSupported()) throw new Error('Browser ini tidak mendukung WebRTC.');
    if (this.role !== 'host') this.initHostRoom();
    if (this.peers.size >= 7) throw new Error('Kapasitas koneksi ruangan sudah penuh.');

    const peerId = generateId('peer');
    const pc = this.createPeerConnection(peerId);
    const dc = pc.createDataChannel('ular-tangga-sync', { ordered: true });
    this.peers.set(peerId, { pc, dc, status: 'connecting', rttMs: null, lastPongAt: Date.now(), isSpectator });
    this.bindDataChannel(peerId, dc);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this.waitIceGathering(pc);

    const offerCode = encodeSignalingPayload({
      type: 'offer',
      roomId: this.roomId,
      sessionId: this.sessionId,
      peerId,
      isSpectator,
      sdp: pc.localDescription
    });

    return { peerId, offerCode };
  }

  async acceptHostAnswer(peerId, encodedAnswer) {
    const entry = this.peers.get(peerId);
    if (!entry || this.role !== 'host') throw new Error('Slot koneksi peer tidak ditemukan.');
    const decoded = decodeSignalingPayload(encodedAnswer);
    if (!decoded.ok) throw new Error(decoded.error);
    await entry.pc.setRemoteDescription(new RTCSessionDescription(decoded.data.sdp));
  }

  async joinWithOffer(encodedOffer, { asSpectator = false } = {}) {
    if (!WebRTCManager.isSupported()) throw new Error('Browser ini tidak mendukung WebRTC.');
    const decoded = decodeSignalingPayload(encodedOffer);
    if (!decoded.ok) throw new Error(decoded.error);

    this.close();
    this.role = (asSpectator || decoded.data.isSpectator) ? 'spectator' : 'client';
    this.roomId = decoded.data.roomId || generateId('room');
    this.sessionId = decoded.data.sessionId || generateId('sess');
    this.reconnectToken = generateId('tok');

    const hostPeerId = 'host';
    const pc = this.createPeerConnection(hostPeerId);
    this.peers.set(hostPeerId, { pc, dc: null, status: 'connecting', rttMs: null, lastPongAt: Date.now(), isSpectator: false });
    pc.ondatachannel = (ev) => this.bindDataChannel(hostPeerId, ev.channel);

    await pc.setRemoteDescription(new RTCSessionDescription(decoded.data.sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this.waitIceGathering(pc);
    this.startHeartbeat();

    return encodeSignalingPayload({
      type: 'answer',
      roomId: this.roomId,
      sessionId: this.sessionId,
      sdp: pc.localDescription
    });
  }

  sendToPeer(peerId, type, payload = {}) {
    const entry = this.peers.get(peerId);
    if (!entry || !entry.dc || entry.dc.readyState !== 'open') return false;
    const msg = createMessage(type, payload, {
      roomId: this.roomId,
      sessionId: this.sessionId,
      epoch: this.epoch,
      senderId: this.localPlayerId
    });
    entry.dc.send(JSON.stringify(msg));
    return true;
  }

  broadcast(type, payload = {}) {
    let sent = 0;
    for (const peerId of this.peers.keys()) {
      if (this.sendToPeer(peerId, type, payload)) sent++;
    }
    return sent > 0;
  }

  // Backward-compatible send() helper
  send(type, payload = {}) {
    return this.broadcast(type, payload);
  }
}

export const webrtcManager = new WebRTCManager();
