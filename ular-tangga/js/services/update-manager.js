import { APP_CONFIG } from '../config.js';
import { pwaManager } from './pwa-manager.js';

const UPDATE_PREFS_KEY = `${APP_CONFIG.STORAGE_PREFIX}update_prefs`;
const AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

/**
 * Semantic Versioning comparator (supports prerelease like 2.0.0-rc.1 < 2.0.0).
 * Returns: 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a, b) {
  const parse = (v) => {
    const clean = String(v || '0.0.0').replace(/^v/i, '').trim();
    const [core, pre] = clean.split('-');
    const nums = core.split('.').map(n => parseInt(n, 10) || 0);
    while (nums.length < 3) nums.push(0);
    return { nums, pre: pre || null };
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa.nums[i] > pb.nums[i]) return 1;
    if (pa.nums[i] < pb.nums[i]) return -1;
  }
  if (pa.pre && !pb.pre) return -1;
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && pb.pre) {
    if (pa.pre > pb.pre) return 1;
    if (pa.pre < pb.pre) return -1;
  }
  return 0;
}

export function validateVersionManifest(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  if (obj.appId !== 'ular-tangga-nusantara') return false;
  if (typeof obj.version !== 'string' || !/^\d+\.\d+\.\d+/.test(obj.version)) return false;
  if (typeof obj.buildId !== 'string' || !obj.buildId.trim()) return false;
  return true;
}

class UpdateManager {
  constructor() {
    this.latestRemote = null;
    this.lastCheckedAt = null;
    this.status = 'idle'; // 'idle' | 'checking' | 'available' | 'up_to_date' | 'offline' | 'error'
    this.listeners = new Set();
    this.loadPrefs();
  }

  loadPrefs() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(UPDATE_PREFS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        this.lastCheckedAt = parsed.lastCheckedAt || null;
        this.latestRemote = parsed.latestRemote || null;
        this.dismissedVersion = parsed.dismissedVersion || null;
      }
    } catch { /* ignore */ }
  }

  savePrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(UPDATE_PREFS_KEY, JSON.stringify({
          lastCheckedAt: this.lastCheckedAt,
          latestRemote: this.latestRemote,
          dismissedVersion: this.dismissedVersion || null
        }));
      }
    } catch { /* ignore */ }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this);
  }

  isUpdateAvailable(remote = this.latestRemote) {
    if (pwaManager.updateAvailable) return true;
    if (!remote || !validateVersionManifest(remote)) return false;
    const cmp = compareSemver(remote.version, APP_CONFIG.VERSION);
    if (cmp > 0) return true;
    if (cmp === 0 && remote.buildId && remote.buildId !== APP_CONFIG.BUILD_ID) return true;
    return false;
  }

  async checkForUpdates({ manual = false, timeoutMs = 6000 } = {}) {
    if (!manual && this.lastCheckedAt && (Date.now() - this.lastCheckedAt) < AUTO_CHECK_INTERVAL_MS) {
      return { status: this.status, remote: this.latestRemote, throttled: true };
    }

    this.status = 'checking';
    this.emit();

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const base = typeof document !== 'undefined' ? document.baseURI : 'http://localhost/';
      const url = new URL('./version.json', base);
      url.searchParams.set('_', String(Date.now()));

      const res = await fetch(url.toString(), {
        cache: 'no-store',
        signal: controller?.signal
      });
      if (timer) clearTimeout(timer);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!validateVersionManifest(data)) {
        this.status = 'error';
        this.emit();
        return { status: 'error', error: 'Metadata versi tidak valid.' };
      }

      this.latestRemote = data;
      this.lastCheckedAt = Date.now();
      this.savePrefs();

      // Also ask Service Worker to check for updates
      await pwaManager.checkForUpdate().catch(() => false);

      if (this.isUpdateAvailable(data)) {
        this.status = 'available';
      } else {
        this.status = 'up_to_date';
      }
      this.emit();
      return { status: this.status, remote: data };
    } catch {
      if (timer) clearTimeout(timer);
      this.status = 'offline';
      this.emit();
      return { status: 'offline', error: 'Tidak dapat memeriksa pembaruan. Hubungkan perangkat ke internet dan coba kembali.' };
    }
  }

  dismissCurrentPrompt() {
    if (this.latestRemote) {
      this.dismissedVersion = `${this.latestRemote.version}-${this.latestRemote.buildId}`;
      this.savePrefs();
    }
  }

  shouldShowAutoPopup() {
    if (!this.isUpdateAvailable()) return false;
    const key = this.latestRemote ? `${this.latestRemote.version}-${this.latestRemote.buildId}` : 'sw';
    return this.dismissedVersion !== key;
  }

  async applySafeUpdate(onStage) {
    if (onStage) onStage('Memeriksa pembaruan...');
    await pwaManager.checkForUpdate().catch(() => false);
    if (onStage) onStage('Memasang pembaruan & memulai ulang aplikasi...');
    pwaManager.applyUpdate();
  }
}

export const updateManager = new UpdateManager();
