/**
 * PWA Update Management System (v1.11.6)
 * - Semantic version comparison (e.g., 1.11.6 > 1.11.5)
 * - Network-only / no-store version.json check
 * - Persistent update progress & runtime verification after reload
 * - Safe applyUpdate() that awaits installing -> waiting -> SKIP_WAITING -> controllerchange
 * - Zero user-data deletion; scoped cache repair (space-impact-cache-* only)
 */

const UPDATE_META_STORAGE_KEY = 'space_impact_update_meta_v1';
const CACHE_PREFIX = 'space-impact-cache-';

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
    storageObj = null,
    isGameplayActive = () => false,
    onSaveBeforeUpdate = () => {},
    onStateChange = null,
  } = {}) {
    this.currentVersion = currentVersion || '1.11.6';
    this.versionUrl = versionUrl;
    this.fetchFn = fetchFn || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    this.navigatorObj = navigatorObj || globalThis.navigator || null;
    this.reloadFn = reloadFn || (() => globalThis.location?.reload?.());
    this.storageObj = storageObj || (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
    this.isGameplayActive = isGameplayActive;
    this.onSaveBeforeUpdate = onSaveBeforeUpdate;
    this.onStateChange = typeof onStateChange === 'function' ? onStateChange : null;

    this.registration = null;
    this.waitingWorker = null;
    this._reloading = false;
    this._deferred = false;

    const persisted = this._loadMeta();

    this.state = {
      installedVersion: this.currentVersion,
      latestVersion: persisted.lastKnownLatestVersion || this.currentVersion,
      lastCheckedAt: persisted.lastCheckedAt || null,
      lastUpdatedAt: persisted.lastUpdatedAt || null,
      lastError: persisted.lastError || '',
      pendingTargetVersion: persisted.pendingTargetVersion || null,
      status: 'idle', // 'idle' | 'checking' | 'up_to_date' | 'update_available' | 'updating' | 'ready_to_reload' | 'offline' | 'error'
      message: 'Belum diperiksa.',
      changelogSummary: '',
      updateAvailable: false,
      canApplyNow: false,
      canRetry: false,
    };

    this._reconcilePendingUpdate(persisted);
  }

  _loadMeta() {
    if (!this.storageObj) return {};
    try {
      const raw = this.storageObj.getItem(UPDATE_META_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveMeta(patch = {}) {
    if (!this.storageObj) return;
    try {
      const prev = this._loadMeta();
      this.storageObj.setItem(UPDATE_META_STORAGE_KEY, JSON.stringify({ ...prev, ...patch }));
    } catch {
      // ignore storage quota error
    }
  }

  _emitState() {
    if (this.onStateChange) {
      try {
        this.onStateChange(this.getState());
      } catch {
        // non-fatal
      }
    }
  }

  _reconcilePendingUpdate(persisted) {
    if (!persisted?.inProgress || !persisted?.pendingTargetVersion) return;
    const cmp = compareSemver(this.currentVersion, persisted.pendingTargetVersion);
    if (cmp !== null && cmp >= 0) {
      const now = new Date().toISOString();
      this.state.lastUpdatedAt = now;
      this.state.pendingTargetVersion = null;
      this.state.lastError = '';
      this.state.status = 'up_to_date';
      this.state.message = `Pembaruan ke v${this.currentVersion} berhasil diverifikasi.`;
      this._saveMeta({
        inProgress: false,
        pendingTargetVersion: null,
        lastUpdatedAt: now,
        lastError: '',
        lastKnownLatestVersion: this.currentVersion,
      });
    } else {
      this.state.status = 'update_available';
      this.state.updateAvailable = true;
      this.state.canApplyNow = true;
      this.state.canRetry = true;
      this.state.latestVersion = persisted.pendingTargetVersion;
      this.state.lastError = `Pembaruan ke v${persisted.pendingTargetVersion} belum selesai (masih v${this.currentVersion}).`;
      this.state.message = `Pembaruan ke v${persisted.pendingTargetVersion} belum selesai. Tekan Perbarui atau Coba Lagi.`;
      this._saveMeta({ inProgress: false, lastError: this.state.lastError });
    }
  }

  attachRegistration(reg) {
    this.registration = reg || null;
    if (!reg) return;

    if (reg.waiting) {
      this.waitingWorker = reg.waiting;
      this.state.updateAvailable = true;
      this.state.canApplyNow = true;
      if (this.state.status === 'idle' || this.state.status === 'up_to_date') {
        this.state.status = 'update_available';
        this.state.message = 'Pembaruan siap dipasang.';
      }
      this._emitState();
    }

    if (typeof reg.addEventListener === 'function') {
      reg.addEventListener('updatefound', () => {
        const nextWorker = reg.installing;
        if (!nextWorker) return;
        nextWorker.addEventListener('statechange', () => {
          if (nextWorker.state === 'installed' && this.navigatorObj?.serviceWorker?.controller) {
            this.waitingWorker = nextWorker;
            this.state.updateAvailable = true;
            this.state.canApplyNow = true;
            if (this.state.status !== 'updating') {
              this.state.status = 'update_available';
              this.state.message = 'Pembaruan siap dipasang.';
            }
            this._emitState();
          }
        });
      });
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
    this._emitState();
    return this.getState();
  }

  async checkForUpdates({ timeoutMs = 6000 } = {}) {
    const online = this.navigatorObj && typeof this.navigatorObj.onLine === 'boolean'
      ? this.navigatorObj.onLine
      : true;
    this.state.lastCheckedAt = new Date().toISOString();
    this._saveMeta({ lastCheckedAt: this.state.lastCheckedAt });

    if (!online) {
      this.state.status = 'offline';
      this.state.message = 'Perangkat sedang offline. Sambungkan internet untuk memeriksa pembaruan.';
      this.state.canRetry = true;
      this._emitState();
      return this.getState();
    }

    if (!this.fetchFn) {
      this.state.status = 'error';
      this.state.lastError = 'Fetch API tidak tersedia.';
      this.state.message = this.state.lastError;
      this.state.canRetry = true;
      this._saveMeta({ lastError: this.state.lastError });
      this._emitState();
      return this.getState();
    }

    this.state.status = 'checking';
    this.state.message = 'Memeriksa versi terbaru...';
    this.state.canRetry = false;
    this._emitState();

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
      this.state.lastError = '';
      this._saveMeta({ lastKnownLatestVersion: data.version, lastError: '' });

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
            // SW update check failure is non-fatal during check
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
      const errMsg =
        err?.name === 'AbortError'
          ? 'Pemeriksaan pembaruan timeout. Silakan coba lagi.'
          : `Gagal memeriksa pembaruan (${err?.message || 'jaringan'}).`;
      this.state.lastError = errMsg;
      this.state.message = errMsg;
      this._saveMeta({ lastError: errMsg });
    } finally {
      if (timer) clearTimeout(timer);
    }

    this._emitState();
    return this.getState();
  }

  _waitForInstallingWorker(worker, timeoutMs = 25000) {
    return new Promise((resolve, reject) => {
      if (!worker) {
        resolve(null);
        return;
      }
      if (worker.state === 'installed') {
        resolve(worker);
        return;
      }
      if (worker.state === 'redundant') {
        reject(new Error('SW_REDUNDANT'));
        return;
      }
      const timer = setTimeout(() => reject(new Error('SW_INSTALL_TIMEOUT')), timeoutMs);
      const onChange = () => {
        if (worker.state === 'installed') {
          clearTimeout(timer);
          worker.removeEventListener?.('statechange', onChange);
          resolve(worker);
        } else if (worker.state === 'redundant') {
          clearTimeout(timer);
          worker.removeEventListener?.('statechange', onChange);
          reject(new Error('SW_REDUNDANT'));
        }
      };
      worker.addEventListener?.('statechange', onChange);
    });
  }

  _waitForControllerChange(timeoutMs = 5000) {
    return new Promise((resolve) => {
      const sw = this.navigatorObj?.serviceWorker;
      if (!sw || typeof sw.addEventListener !== 'function') {
        resolve(false);
        return;
      }
      let settled = false;
      const done = (changed) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sw.removeEventListener?.('controllerchange', onCtrl);
        resolve(changed);
      };
      const onCtrl = () => done(true);
      const timer = setTimeout(() => done(false), timeoutMs);
      sw.addEventListener('controllerchange', onCtrl);
    });
  }

  async applyUpdate({ installTimeoutMs = 25000, controllerTimeoutMs = 5000 } = {}) {
    if (this._reloading) {
      return { ok: false, reason: 'ALREADY_RELOADING', state: this.getState() };
    }
    if (this.isGameplayActive()) {
      this.state.message = 'Selesaikan atau jeda permainan terlebih dahulu sebelum memperbarui.';
      this._emitState();
      return { ok: false, reason: 'GAMEPLAY_ACTIVE', state: this.getState() };
    }

    this.state.status = 'updating';
    this.state.message = 'Menyimpan data & mengunduh pembaruan...';
    this.state.canRetry = false;
    this.state.lastError = '';
    this._saveMeta({
      inProgress: true,
      pendingTargetVersion: this.state.latestVersion || null,
      lastError: '',
    });
    this._emitState();

    try {
      // 1. Preserve user progress & settings (never clear LocalStorage/IndexedDB)
      this.onSaveBeforeUpdate();

      // 2. Ask Service Worker registration to fetch newest worker and wait for install
      if (this.registration?.update) {
        await this.registration.update();
        if (this.registration.waiting) {
          this.waitingWorker = this.registration.waiting;
        } else if (this.registration.installing) {
          this.state.message = 'Mengunduh aset versi terbaru...';
          this._emitState();
          const installed = await this._waitForInstallingWorker(this.registration.installing, installTimeoutMs);
          if (installed) {
            this.waitingWorker = installed;
          }
        }
      }

      // 3. Activate waiting worker and wait for controllerchange BEFORE reloading
      if (this.waitingWorker && typeof this.waitingWorker.postMessage === 'function') {
        this._reloading = true;
        this.state.status = 'ready_to_reload';
        this.state.message = 'Mengaktifkan versi terbaru & memuat ulang...';
        this._emitState();

        const ctrlPromise = this._waitForControllerChange(controllerTimeoutMs);
        this.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        await ctrlPromise;
        this.reloadFn();
        return { ok: true, reloaded: true, state: this.getState() };
      }

      // 4. Fallback: if no SW registration exists (e.g. non-SW environment), still allow reload
      if (!this.registration) {
        this._reloading = true;
        this.state.status = 'ready_to_reload';
        this.state.message = 'Memuat ulang ke versi terbaru...';
        this._emitState();
        this.reloadFn();
        return { ok: true, reloaded: true, state: this.getState() };
      }

      // 5. Registration exists but no waiting worker became available — report explicitly
      const errMsg = 'Service Worker baru belum siap. Coba lagi atau gunakan Perbaiki Cache Aplikasi.';
      this.state.status = 'error';
      this.state.canRetry = true;
      this.state.lastError = errMsg;
      this.state.message = errMsg;
      this._saveMeta({ inProgress: false, lastError: errMsg });
      this._emitState();
      return { ok: false, reason: 'NO_WAITING_WORKER', state: this.getState() };
    } catch (err) {
      this._reloading = false;
      const errMsg =
        err?.message === 'SW_INSTALL_TIMEOUT'
          ? 'Unduhan aset pembaruan timeout. Periksa koneksi lalu Coba Lagi.'
          : `Gagal menerapkan pembaruan (${err?.message || 'error'}). Data Anda tetap aman.`;
      this.state.status = 'error';
      this.state.canRetry = true;
      this.state.lastError = errMsg;
      this.state.message = errMsg;
      this._saveMeta({ inProgress: false, lastError: errMsg });
      this._emitState();
      return { ok: false, reason: 'APPLY_FAILED', state: this.getState() };
    }
  }

  _sendSwMessage(worker, payload, timeoutMs = 4000) {
    return new Promise((resolve) => {
      if (!worker || typeof MessageChannel === 'undefined') {
        resolve(null);
        return;
      }
      const ch = new MessageChannel();
      const cleanup = () => {
        try { ch.port1.close(); } catch {}
        try { ch.port2.close(); } catch {}
      };
      const timer = setTimeout(() => { cleanup(); resolve(null); }, timeoutMs);
      ch.port1.onmessage = (e) => {
        clearTimeout(timer);
        cleanup();
        resolve(e.data || null);
      };
      try {
        worker.postMessage(payload, [ch.port2]);
      } catch {
        clearTimeout(timer);
        cleanup();
        resolve(null);
      }
    });
  }

  async getDiagnostics({ offlineStatusText = '' } = {}) {
    const swContainer = this.navigatorObj?.serviceWorker || null;
    const activeWorker = this.registration?.active || swContainer?.controller || null;
    let swDiag = null;
    if (activeWorker) {
      const res = await this._sendSwMessage(activeWorker, { type: 'GET_DIAGNOSTICS' }, 4000);
      if (res?.ok && res.data) swDiag = res.data;
    }

    let cacheNames = [];
    if (typeof globalThis.caches?.keys === 'function') {
      try {
        const allKeys = await globalThis.caches.keys();
        cacheNames = allKeys.filter((k) => k.startsWith(CACHE_PREFIX));
      } catch {
        cacheNames = [];
      }
    }

    let storageEstimate = null;
    try {
      if (this.navigatorObj?.storage?.estimate) {
        const est = await this.navigatorObj.storage.estimate();
        const usageBytes = est?.usage || 0;
        const quotaBytes = est?.quota || 0;
        storageEstimate = {
          usageBytes,
          quotaBytes,
          usageMB: +(usageBytes / (1024 * 1024)).toFixed(2),
          quotaMB: +(quotaBytes / (1024 * 1024)).toFixed(2),
          insufficient: quotaBytes > 0 && (quotaBytes - usageBytes) < 2 * 1024 * 1024,
        };
      }
    } catch {
      storageEstimate = null;
    }

    const swState = this.registration?.waiting
      ? 'waiting (pembaruan siap)'
      : this.registration?.installing
        ? 'installing (mengunduh)'
        : activeWorker?.state || (swContainer ? 'belum terdaftar' : 'tidak didukung');

    const totalAssetsCount = swDiag?.totalAssets ?? 0;
    const cachedAssetsCount = swDiag?.cachedCount ?? 0;
    const missingAssetsCount = swDiag?.missingCount ?? 0;
    const percent = swDiag?.percent ?? (totalAssetsCount > 0 ? Math.round((cachedAssetsCount / totalAssetsCount) * 100) : 0);
    const failedAssets = Array.isArray(swDiag?.failedAssets) ? swDiag.failedAssets : [];

    return {
      installedVersion: this.currentVersion,
      latestVersion: this.state.latestVersion,
      swVersion: swDiag?.swVersion || 'Tidak diketahui',
      swState,
      swScope: swDiag?.scope || this.registration?.scope || './',
      activeCacheName: swDiag?.cacheName || cacheNames[0] || 'Belum ada cache',
      assetManifestVersion: swDiag?.assetManifestVersion || this.currentVersion,
      cachedAssetsCount,
      missingAssetsCount,
      totalAssetsCount,
      percent,
      failedAssets,
      lastVerifiedAt: swDiag?.lastVerifiedAt || new Date().toISOString(),
      storageEstimate,
      offlineStatus: offlineStatusText || (totalAssetsCount > 0 && missingAssetsCount === 0 ? 'Siap Offline' : 'Offline Belum Siap'),
      lastCheckedAt: this.state.lastCheckedAt,
      lastUpdatedAt: this.state.lastUpdatedAt,
      lastError: this.state.lastError || 'Tidak ada',
    };
  }

  async recoverMissingAssets({ timeoutMs = 60000 } = {}) {
    this.onSaveBeforeUpdate();
    const online = this.navigatorObj && typeof this.navigatorObj.onLine === 'boolean'
      ? this.navigatorObj.onLine
      : true;
    if (!online) {
      return { ok: false, reason: 'OFFLINE', error: 'Koneksi internet terputus. Unduhan akan dilanjutkan saat online.' };
    }
    const activeWorker = this.registration?.active || this.navigatorObj?.serviceWorker?.controller || null;
    if (!activeWorker) {
      return { ok: false, reason: 'NO_ACTIVE_SW', error: 'Service Worker belum aktif.' };
    }
    const res = await this._sendSwMessage(activeWorker, { type: 'RECOVER_MISSING_ASSETS' }, timeoutMs);
    if (res?.ok && res.data) {
      if (res.data.missingCount === 0) {
        this.state.lastError = '';
        this._saveMeta({ lastError: '' });
      }
      return { ok: true, data: res.data };
    }
    return { ok: false, reason: 'RECOVER_FAILED', error: res?.error || 'Gagal mengunduh aset yang hilang.' };
  }

  formatDiagnosticsReport(diag) {
    if (!diag) return 'Diagnostik tidak tersedia.';
    const lines = [
      '=== SPACE IMPACT: REBORN — LAPORAN DIAGNOSTIK ===',
      `Versi Aplikasi   : v${diag.installedVersion}`,
      `Versi SW         : v${diag.swVersion} (${diag.swState})`,
      `Versi Manifest   : v${diag.assetManifestVersion}`,
      `Cache Aktif      : ${diag.activeCacheName}`,
      `Status Offline   : ${diag.offlineStatus}`,
      `Aset Wajib       : ${diag.totalAssetsCount}`,
      `Aset Valid       : ${diag.cachedAssetsCount} (${diag.percent ?? 0}%)`,
      `Aset Gagal/Hilang: ${diag.missingAssetsCount}`,
      `Pemeriksaan Akhir: ${diag.lastVerifiedAt || '-'}`,
      diag.storageEstimate
        ? `Kapasitas Cache  : ${diag.storageEstimate.usageMB} MB / ${diag.storageEstimate.quotaMB} MB`
        : 'Kapasitas Cache  : Tidak tersedia',
    ];
    if (Array.isArray(diag.failedAssets) && diag.failedAssets.length > 0) {
      lines.push('--- Daftar Aset Gagal/Hilang ---');
      diag.failedAssets.slice(0, 30).forEach((item, idx) => {
        lines.push(`${idx + 1}. ${item.path} (${item.reason})`);
      });
      if (diag.failedAssets.length > 30) {
        lines.push(`... dan ${diag.failedAssets.length - 30} aset lainnya.`);
      }
    }
    return lines.join('\n');
  }

  async repairCache() {
    this.onSaveBeforeUpdate();
    const activeWorker = this.registration?.active || this.navigatorObj?.serviceWorker?.controller || null;
    if (activeWorker) {
      const res = await this._sendSwMessage(activeWorker, { type: 'REPAIR_CACHE' }, 60000);
      if (res?.ok) {
        this.state.lastError = '';
        this._saveMeta({ lastError: '' });
        return { ok: true, data: res.data };
      }
    }
    return { ok: false, error: 'Service Worker tidak aktif untuk memperbaiki cache.' };
  }
}
