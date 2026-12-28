export class AssetManager {
  constructor({ ImageCtor = null } = {}) {
    this.ImageCtor = ImageCtor || globalThis.Image || null;
    this.images = new Map();
    this.loadingPromises = new Map();
  }

  preload(paths = []) {
    if (!this.ImageCtor) {
      return Promise.resolve([]);
    }

    const tasks = paths.map((path) => {
      if (this.images.has(path)) {
        return Promise.resolve(this.images.get(path));
      }
      if (this.loadingPromises.has(path)) {
        return this.loadingPromises.get(path);
      }

      const promise = new Promise((resolve) => {
        const img = new this.ImageCtor();
        img.onload = () => {
          this.images.set(path, img);
          this.loadingPromises.delete(path);
          resolve(img);
        };
        img.onerror = () => {
          this.loadingPromises.delete(path);
          resolve(null);
        };
        img.src = path;
      });

      this.loadingPromises.set(path, promise);
      return promise;
    });

    return Promise.all(tasks);
  }

  get(path) {
    const img = this.images.get(path);
    if (!img) return null;
    if (typeof img.complete === 'boolean' && !img.complete) return null;
    if (typeof img.naturalWidth === 'number' && img.naturalWidth === 0) return null;
    return img;
  }

  has(path) {
    return this.get(path) !== null;
  }
}
