import { createMessage, parseMessage, MP_MSG } from './protocol.js';

/**
 * Offline-first WebRTC DataChannel Manager using manual SDP + ICE exchange.
 * Does NOT rely on external STUN/TURN servers so it works on local Wi-Fi / hotspot.
 */
export class WebRTCManager {
  constructor() {
    this.role = null; // 'host' | 'client'
    this.pc = null;
    this.dc = null;
    this.connected = false;
    this.processedActionIds = new Set();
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

  emitStatus(status, detail = '') {
    this.connected = status === 'connected';
    if (this.onStatusCb) this.onStatusCb(status, detail);
  }

  close() {
    try { this.dc?.close(); } catch { /* ignore */ }
    try { this.pc?.close(); } catch { /* ignore */ }
    this.dc = null;
    this.pc = null;
    this.connected = false;
    this.role = null;
    this.processedActionIds.clear();
  }

  createPeer() {
    // Empty iceServers for local-network offline-first signaling
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') this.emitStatus('connected', 'Terhubung dengan perangkat lawan.');
      else if (st === 'disconnected') this.emitStatus('disconnected', 'Koneksi pemain terputus. Mencoba menghubungkan kembali...');
      else if (st === 'failed' || st === 'closed') this.emitStatus('closed', 'Koneksi berakhir.');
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

  bindDataChannel(dc) {
    this.dc = dc;
    dc.onopen = () => this.emitStatus('connected', 'Saluran data aktif!');
    dc.onclose = () => this.emitStatus('closed', 'Saluran data ditutup.');
    dc.onerror = () => this.emitStatus('error', 'Terjadi kesalahan saluran data.');
    dc.onmessage = (ev) => {
      const msg = parseMessage(ev.data);
      if (!msg) return;
      if (this.processedActionIds.has(msg.actionId)) return;
      this.processedActionIds.add(msg.actionId);
      if (this.processedActionIds.size > 300) {
        const first = this.processedActionIds.values().next().value;
        this.processedActionIds.delete(first);
      }
      if (msg.type === MP_MSG.PING) {
        this.send(MP_MSG.PONG, {});
        return;
      }
      if (this.onMessageCb) this.onMessageCb(msg);
    };
  }

  async createHostOffer() {
    if (!WebRTCManager.isSupported()) {
      throw new Error('Browser ini tidak mendukung WebRTC.');
    }
    this.close();
    this.role = 'host';
    this.pc = this.createPeer();
    const dc = this.pc.createDataChannel('ular-tangga-sync', { ordered: true });
    this.bindDataChannel(dc);

    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await this.waitIceGathering(this.pc);
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.pc.localDescription))));
  }

  async acceptHostAnswer(encodedAnswer) {
    if (!this.pc || this.role !== 'host') throw new Error('Host belum membuat kode undangan.');
    const desc = JSON.parse(decodeURIComponent(escape(atob(encodedAnswer.trim()))));
    await this.pc.setRemoteDescription(new RTCSessionDescription(desc));
  }

  async joinWithOffer(encodedOffer) {
    if (!WebRTCManager.isSupported()) {
      throw new Error('Browser ini tidak mendukung WebRTC.');
    }
    this.close();
    this.role = 'client';
    this.pc = this.createPeer();
    this.pc.ondatachannel = (ev) => this.bindDataChannel(ev.channel);

    const desc = JSON.parse(decodeURIComponent(escape(atob(encodedOffer.trim()))));
    await this.pc.setRemoteDescription(new RTCSessionDescription(desc));
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await this.waitIceGathering(this.pc);
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.pc.localDescription))));
  }

  send(type, payload = {}) {
    if (!this.dc || this.dc.readyState !== 'open') return false;
    const msg = createMessage(type, payload);
    this.dc.send(JSON.stringify(msg));
    return true;
  }
}

export const webrtcManager = new WebRTCManager();
