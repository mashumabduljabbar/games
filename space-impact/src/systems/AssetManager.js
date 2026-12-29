export class AssetManager {
  constructor({ ImageCtor = null } = {}) {
    this.ImageCtor = ImageCtor || globalThis.Image || null;
    this.images = new Map();
    this.loadingPromises = new Map();
    this.failedAssets = new Map();
  }

  _isValidImage(img) {
    if (!img) return false;
    if (typeof img.complete === 'boolean' && !img.complete) return false;
    if (typeof img.naturalWidth === 'number' && img.naturalWidth <= 0) return false;
    if (typeof img.naturalHeight === 'number' && img.naturalHeight <= 0) return false;
    return true;
  }

  async loadOne(path, { retries = 2, retryDelayMs = 200 } = {}) {
    if (!path) return { path, ok: false, error: 'Empty asset path' };
    if (!this.ImageCtor) return { path, ok: true, img: null, skipped: true };

    const existing = this.images.get(path);
    if (existing && this._isValidImage(existing)) {
      this.failedAssets.delete(path);
      return { path, ok: true, img: existing };
    }

    if (this.loadingPromises.has(path)) {
      return this.loadingPromises.get(path);
    }

    const runAttempt = async (attempt) => {
      const result = await new Promise((resolve) => {
        const img = new this.ImageCtor();
        img.onload = async () => {
          try {
            if (typeof img.decode === 'function') {
              await img.decode();
            }
          } catch (_) {
            // Some browsers reject decode() on SVG or already-decoded images; verify dimensions below
          }
          if (this._isValidImage(img)) {
            this.images.set(path, img);
            this.failedAssets.delete(path);
            resolve({ path, ok: true, img });
          } else {
            resolve({ path, ok: false, error: 'Invalid image dimensions (naturalWidth/Height = 0)' });
          }
        };
        img.onerror = () => {
          resolve({ path, ok: false, error: `Failed to load image: ${path}` });
        };
        img.src = path;
      });

      if (!result.ok && attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs * (attempt + 1)));
        return runAttempt(attempt + 1);
      }

      if (!result.ok) {
        this.failedAssets.set(path, result.error);
      }
      return result;
    };

    const promise = runAttempt(0).finally(() => {
      this.loadingPromises.delete(path);
    });
    this.loadingPromises.set(path, promise);
    return promise;
  }

  preload(paths = []) {
    if (!this.ImageCtor) {
      return Promise.resolve([]);
    }
    const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
    return Promise.all(uniquePaths.map((path) => this.loadOne(path).then((r) => (r.ok ? r.img : null))));
  }

  async preloadWithProgress(entries = [], { concurrency = 6, retries = 2, onProgress = null } = {}) {
    const normalized = [];
    const seen = new Set();
    for (const entry of entries) {
      const path = typeof entry === 'string' ? entry : entry?.path;
      const category = typeof entry === 'string' ? 'Umum' : entry?.category || 'Umum';
      if (!path || seen.has(path)) continue;
      seen.add(path);
      normalized.push({ path, category });
    }

    const total = normalized.length;
    if (total === 0) {
      return { ready: true, total: 0, loaded: 0, failed: [] };
    }

    let loaded = 0;
    let completed = 0;
    const failed = [];
    let cursor = 0;
    const limit = Math.max(1, Math.min(concurrency, total));

    const worker = async () => {
      while (cursor < total) {
        const idx = cursor;
        cursor += 1;
        const item = normalized[idx];
        const res = await this.loadOne(item.path, { retries });
        completed += 1;
        if (res.ok) {
          loaded += 1;
        } else {
          failed.push({ path: item.path, category: item.category, error: res.error || 'Unknown error' });
        }
        if (typeof onProgress === 'function') {
          onProgress({
            completed,
            loaded,
            failedCount: failed.length,
            total,
            percent: Math.round((completed / total) * 100),
            category: item.category,
            path: item.path,
          });
        }
      }
    };

    await Promise.all(Array.from({ length: limit }, () => worker()));
    return {
      ready: failed.length === 0,
      total,
      loaded,
      failed,
    };
  }

  /**
   * Pure synchronous getter. NEVER returns a Promise and NEVER triggers per-frame network requests.
   */
  get(path) {
    if (!path) return null;
    const img = this.images.get(path);
    if (!img || !this._isValidImage(img)) return null;
    return img;
  }

  has(path) {
    return this.get(path) !== null;
  }

  getAssetStatus(path) {
    if (!path) return 'unloaded';
    if (this.has(path)) return 'loaded';
    if (this.loadingPromises.has(path)) return 'loading';
    if (this.failedAssets.has(path)) return 'failed';
    return 'unloaded';
  }
}
