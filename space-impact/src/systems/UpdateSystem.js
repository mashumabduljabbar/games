/**
 * PWA Update Management System (v1.7.0)
 * - Semantic version comparison (e.g., 1.10.0 > 1.9.0)
 * - Network-first / no-cache version.json check
 * - Safe applyUpdate() with active-gameplay guard, single-reload lock,
 *   registration.update(), waiting worker SKIP_WAITING, and zero user-data deletion.
 */

export function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(cleaned);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || null,
    normalized: `${match[1]}.${match[2]}.${match[3]}${match[4] ? `-${match[4]}` : ''}`,
  };
}

/**
 * Returns 1 if a > b, -1 if a < b, 0 if equal, or null if either is invalid.
 */
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return null;

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;

  if (pa.prerelease && !pb.prerelease) return -1;
  if (!pa.prerelease && pb.prerelease) return 1;
  if (pa.prerelease && pb.prerelease) {
    return pa.prerelease === pb.prerelease ? 0 : pa.prerelease > pb.prerelease ? 1 : -1;
  }
  return 0;
}

export class UpdateSystem {
  constructor({
    currentVersion,
    versionUrl = './version.json',
    fetchFn = null,
    navigatorObj = null,
    reloadFn = null,
    isGameplayActive = () => false,
    onSaveBeforeUpdate = () => {},
  } = {}) {
    this.currentVersion = currentVersion || '1.7.0';
    this.versionUrl = versionUrl;
    this.fetchFn = fetchFn || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    this.navigatorObj = navigatorObj || globalThis.navigator || null;
    this.reloadFn = reloadFn || (() => globalThis.location?.reload?.());
    this.isGameplayActive = isGameplayActive;
    this.onSaveBeforeUpdate = onSaveBeforeUpdate;

    this.registration = null;
    this.waitingWorker = null;
    this._reloading = false;
    this._deferred = false;

    this.state = {
      installedVersion: this.currentVersion,
      latestVersion: this.currentVersion,
      lastCheckedAt: null,
      status: 'idle', // 'idle' | 'checking' | 'up_to_date' | 'update_available' | 'updating' | 'ready_to_reload' | 'offline' | 'error'
      message: 'Belum diperiksa.',
      changelogSummary: '',
      updateAvailable: false,
      canApplyNow: false,
      canRetry: false,
    };
  }

  attachRegistration(reg) {
    this.registration = reg || null;
    if (reg?.waiting) {
      this.waitingWorker = reg.waiting;
      this.state.updateAvailable = true;
      this.state.canApplyNow = true;
      this.state.status = 'update_available';
      this.state.message = 'Pembaruan siap dipasang.';
    }
  }

  getState() {
    const online = this.navigatorObj && typeof this.navigatorObj.onLine === 'boolean'
      ? this.navigatorObj.onLine
      : true;
    return {
      ...this.state,
      online,
      deferred: this._deferred,
    };
  }

  deferUpdate() {
    this._deferred = true;
    return this.getState();
  }

  async checkForUpdates({ timeoutMs = 6000 } = {}) {
    const online = this.navigatorObj && typeof this.navigatorObj.onLine === 'boolean'
      ? this.navigatorObj.onLine
      : true;
    this.state.lastCheckedAt = new Date().toISOString();

    if (!online) {
      this.state.status = 'offline';
      this.state.message = 'Perangkat sedang offline. Sambungkan internet untuk memeriksa pembaruan.';
      this.state.canRetry = true;
      return this.getState();
    }

    if (!this.fetchFn) {
      this.state.status = 'error';
      this.state.message = 'Fetch API tidak tersedia.';
      this.state.canRetry = true;
      return this.getState();
    }

    this.state.status = 'checking';
    this.state.message = 'Memeriksa versi terbaru...';
    this.state.canRetry = false;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const url = `${this.versionUrl}${this.versionUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
      const res = await this.fetchFn(url, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!res || !res.ok) {
        throw new Error(`HTTP ${res?.status || 'ERROR'}`);
      }
      const data = await res.json();
      const cmp = compareSemver(data?.version, this.currentVersion);
      if (cmp === null) {
        throw new Error('INVALID_VERSION');
      }

      this.state.latestVersion = data.version;
      this.state.changelogSummary = data.summary || '';

      if (cmp > 0) {
        this._deferred = false;
        this.state.status = 'update_available';
        this.state.updateAvailable = true;
        this.state.canApplyNow = true;
        this.state.message = `Versi baru v${data.version} tersedia!`;
        if (this.registration?.update) {
          try {
            await this.registration.update();
            if (this.registration.waiting) {
              this.waitingWorker = this.registration.waiting;
            }
          } catch {
            // SW update check failure is non-fatal here
          }
        }
      } else {
        this.state.status = 'up_to_date';
        this.state.updateAvailable = false;
        this.state.canApplyNow = Boolean(this.waitingWorker);
        this.state.message = 'Aplikasi Sudah Versi Terbaru.';
      }
    } catch (err) {
      this.state.status = 'error';
      this.state.canRetry = true;
      this.state.message =
        err?.name === 'AbortError'
          ? 'Pemeriksaan pembaruan timeout. Silakan coba lagi.'
          : 'Gagal memeriksa pembaruan. Periksa koneksi lalu coba lagi.';
    } finally {
      if (timer) clearTimeout(timer);
    }

    return this.getState();
  }

  async applyUpdate() {
    if (this._reloading) {
      return { ok: false, reason: 'ALREADY_RELOADING', state: this.getState() };
    }
    if (this.isGameplayActive()) {
      this.state.message = 'Selesaikan atau jeda permainan terlebih dahulu sebelum memperbarui.';
      return { ok: false, reason: 'GAMEPLAY_ACTIVE', state: this.getState() };
    }

    this.state.status = 'updating';
    this.state.message = 'Menyimpan data & menyiapkan pembaruan...';
    this.state.canRetry = false;

    try {
      // 1. Preserve user progress & settings (never clear LocalStorage/IndexedDB)
      this.onSaveBeforeUpdate();

      // 2. Ask Service Worker registration to fetch newest worker if available
      if (this.registration?.update) {
        await this.registration.update();
        if (this.registration.waiting) {
          this.waitingWorker = this.registration.waiting;
        }
      }

      // 3. Activate waiting worker safely and reload exactly once
      this._reloading = true;
      if (this.waitingWorker && typeof this.waitingWorker.postMessage === 'function') {
        this.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
      this.state.status = 'ready_to_reload';
      this.state.message = 'Memuat ulang ke versi terbaru...';
      this.reloadFn();
      return { ok: true, reloaded: true, state: this.getState() };
    } catch {
      this._reloading = false;
      this.state.status = 'error';
      this.state.canRetry = true;
      this.state.message = 'Gagal menerapkan pembaruan. Data Anda tetap aman; silakan Coba Lagi.';
      return { ok: false, reason: 'APPLY_FAILED', state: this.getState() };
    }
  }
}
