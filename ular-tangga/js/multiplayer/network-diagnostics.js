import { APP_CONFIG } from '../config.js';
import { PROTOCOL_VERSION } from './protocol.js';
import { WebRTCManager, webrtcManager } from './webrtc-manager.js';

/**
 * Collects sanitized network & multiplayer diagnostics (no tokens, no full SDP).
 */
export function collectNetworkDiagnostics() {
  const hasWindow = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  return {
    appVersion: APP_CONFIG.VERSION,
    buildId: APP_CONFIG.BUILD_ID,
    protocolVersion: PROTOCOL_VERSION,
    webrtcSupported: WebRTCManager.isSupported(),
    dataChannelSupported: WebRTCManager.isSupported(),
    secureContext: hasWindow ? Boolean(window.isSecureContext) : false,
    cameraApiAvailable: hasNav && Boolean(navigator.mediaDevices?.getUserMedia),
    barcodeDetectorAvailable: hasWindow && typeof window.BarcodeDetector === 'function',
    role: webrtcManager.role || 'none',
    connectedPeers: webrtcManager.getConnectedPeerCount(),
    averageLatencyMs: webrtcManager.getAverageLatencyMs(),
    checkedAt: new Date().toISOString()
  };
}
