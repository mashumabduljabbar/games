import { getCategorizedModernAssets } from '../config/assets.config.js';
import { GAME_CONFIG } from '../config/game.config.js';

export const ASSET_PRELOAD_STATES = Object.freeze({
  INITIALIZING: 'INITIALIZING',
  CHECKING_CACHE: 'CHECKING_CACHE',
  DOWNLOADING: 'DOWNLOADING',
  DECODING: 'DECODING',
  VALIDATING: 'VALIDATING',
  READY: 'READY',
  ERROR: 'ERROR',
});

export const ASSET_READINESS_STORAGE_KEY = 'space_impact_asset_readiness_v1';

export function computeManifestHash(entries = []) {
  let hash = 2166136261;
  for (const item of entries) {
    const str = `${item.category || ''}:${item.path || ''}`;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export class AssetPreloader {
  constructor({
    assetManager,
    appVersion = GAME_CONFIG.version,
    manifestEntries = null,
    storage = null,
    cachesApi = null,
    onStateChange = null,
  } = {}) {
    this.assetManager = assetManager;
    this.appVersion = appVersion;
    this.manifestEntries = Array.isArray(manifestEntries) ? manifestEntries : getCategorizedModernAssets();
    this.manifestHash = computeManifestHash(this.manifestEntries);
    this.storage = storage || globalThis.localStorage || null;
    this.cachesApi = cachesApi !== undefined ? cachesApi : globalThis.caches || null;
    this.onStateChange = typeof onStateChange === 'function' ? onStateChange : null;

    this.state = ASSET_PRELOAD_STATES.INITIALIZING;
    this.progress = {
      completed: 0,
      loaded: 0,
      total: this.manifestEntries.length,
      percent: 0,
      category: 'Inisialisasi',
      failed: [],
      mode: 'full', // 'quick' | 'incremental' | 'full'
      offlineReady: false,
    };
    this._activeRun = null;
  }

  readMetadata() {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(ASSET_READINESS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  writeMetadata(meta) {
    if (!this.storage) return;
    try {
      this.storage.setItem(ASSET_READINESS_STORAGE_KEY, JSON.stringify(meta));
    } catch (_) {
      // Ignore storage quota errors cleanly
    }
  }

  _emit(nextState, patch = {}) {
    this.state = nextState;
    this.progress = { ...this.progress, ...patch };
    if (this.onStateChange) {
      this.onStateChange(this.getSnapshot());
    }
  }

  isReady() {
    return this.state === ASSET_PRELOAD_STATES.READY && this.progress.failed.length === 0;
  }

  getState() {
    return this.state;
  }

  getSnapshot() {
    return {
      state: this.state,
      ready: this.isReady(),
      appVersion: this.appVersion,
      manifestHash: this.manifestHash,
      ...this.progress,
    };
  }

  async _verifyCacheStorage() {
    if (!this.cachesApi || typeof this.cachesApi.open !== 'function') {
      return { supported: false, valid: false };
    }
    try {
      const cacheName = `space-impact-cache-v${this.appVersion}`;
      const cache = await this.cachesApi.open(cacheName);
      const keys = await cache.keys();
      // Require at least a meaningful subset of precached assets to consider cache populated
      const minExpected = Math.min(10, this.manifestEntries.length);
      return { supported: true, valid: keys.length >= minExpected, count: keys.length };
    } catch (_) {
      return { supported: true, valid: false, count: 0 };
    }
  }

  async start({ concurrency = 6, retries = 2 } = {}) {
    if (this._activeRun) return this._activeRun;
    if (this.isReady()) return this.getSnapshot();

    this._activeRun = this._run({ concurrency, retries }).finally(() => {
      this._activeRun = null;
    });
    return this._activeRun;
  }

  async retry({ concurrency = 4, retries = 2 } = {}) {
    this._activeRun = null;
    this.state = ASSET_PRELOAD_STATES.INITIALIZING;
    return this.start({ concurrency, retries });
  }

  async _run({ concurrency, retries }) {
    this._emit(ASSET_PRELOAD_STATES.CHECKING_CACHE, {
      completed: 0,
      loaded: 0,
      total: this.manifestEntries.length,
      percent: 0,
      category: 'Memeriksa Cache Lokal',
      failed: [],
    });

    const prevMeta = this.readMetadata();
    const versionMatches =
      prevMeta &&
      prevMeta.appVersion === this.appVersion &&
      prevMeta.manifestHash === this.manifestHash &&
      prevMeta.status === ASSET_PRELOAD_STATES.READY;

    const cacheCheck = await this._verifyCacheStorage();
    const isQuickHydration = Boolean(versionMatches && (cacheCheck.valid || !cacheCheck.supported));
    const mode = isQuickHydration
      ? 'quick'
      : prevMeta && prevMeta.appVersion !== this.appVersion
        ? 'incremental'
        : 'full';

    this._emit(ASSET_PRELOAD_STATES.DOWNLOADING, {
      mode,
      category: isQuickHydration ? 'Menyiapkan Cache Lokal' : 'Mengunduh Aset',
    });

    const result = await this.assetManager.preloadWithProgress(this.manifestEntries, {
      concurrency,
      retries,
      onProgress: (p) => {
        const nextState = p.percent >= 95 ? ASSET_PRELOAD_STATES.DECODING : ASSET_PRELOAD_STATES.DOWNLOADING;
        this._emit(nextState, {
          completed: p.completed,
          loaded: p.loaded,
          total: p.total,
          percent: p.percent,
          category: p.category,
          mode,
        });
      },
    });

    this._emit(ASSET_PRELOAD_STATES.VALIDATING, {
      completed: result.total,
      loaded: result.loaded,
      total: result.total,
      percent: result.total > 0 ? Math.round((result.loaded / result.total) * 100) : 100,
      category: 'Memvalidasi Aset',
      failed: result.failed,
      mode,
    });

    if (!result.ready) {
      this._emit(ASSET_PRELOAD_STATES.ERROR, {
        failed: result.failed,
        offlineReady: false,
        category: 'Gagal Memuat Sebagian Aset',
      });
      return this.getSnapshot();
    }

    const postCache = await this._verifyCacheStorage();
    const offlineReady = postCache.supported ? postCache.valid : true;

    this.writeMetadata({
      appVersion: this.appVersion,
      manifestVersion: this.appVersion,
      manifestHash: this.manifestHash,
      totalRequired: result.total,
      totalValidated: result.loaded,
      status: ASSET_PRELOAD_STATES.READY,
      lastValidatedAt: new Date().toISOString(),
    });

    this._emit(ASSET_PRELOAD_STATES.READY, {
      completed: result.total,
      loaded: result.loaded,
      total: result.total,
      percent: 100,
      failed: [],
      offlineReady,
      category: 'Siap Dimainkan Offline',
    });

    return this.getSnapshot();
  }
}
