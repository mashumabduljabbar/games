class PwaManager {
  constructor() {
    this.deferredPrompt = null;
    this.isInstalled = false;
    this.offlineReady = false;
    this.updateAvailable = false;
    this.registration = null;
    this.listeners = new Set();
    this.reloading = false;
  }

  init() {
    if (typeof window === 'undefined') return;
    this.isInstalled =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator?.standalone === true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.emit();
    });

    window.addEventListener('appinstalled', () => {
      this.isInstalled = true;
      this.deferredPrompt = null;
      this.emit();
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (this.reloading) return;
        this.reloading = true;
        window.location.reload();
      });

      navigator.serviceWorker
        .register('./service-worker.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          this.registration = reg;

          // If a new SW is already waiting from a previous visit
          if (reg.waiting && navigator.serviceWorker.controller) {
            this.updateAvailable = true;
          }
          if (reg.active) {
            this.offlineReady = true;
          }
          this.emit();

          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  this.updateAvailable = true;
                } else {
                  this.offlineReady = true;
                }
                this.emit();
              }
            });
          });

          // Actively check for updates on launch and when returning to foreground
          reg.update().catch(() => {});
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.registration) {
              this.registration.update().catch(() => {});
            }
          });
        })
        .catch(() => {
          this.offlineReady = false;
          this.emit();
        });
    }
  }

  async checkForUpdate() {
    if (!this.registration) return false;
    try {
      await this.registration.update();
      if (this.registration.waiting) {
        this.updateAvailable = true;
        this.emit();
        return true;
      }
      // Wait for an installing worker to finish precaching before concluding
      const installing = this.registration.installing;
      if (installing) {
        await new Promise((resolve) => {
          const timeout = setTimeout(resolve, 12000);
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' || installing.state === 'redundant') {
              clearTimeout(timeout);
              resolve();
            }
          });
        });
        if (this.registration.waiting) {
          this.updateAvailable = true;
          this.emit();
          return true;
        }
      }
      return this.updateAvailable;
    } catch {
      return false;
    }
  }

  canInstall() {
    return Boolean(this.deferredPrompt) && !this.isInstalled;
  }

  async promptInstall() {
    if (!this.deferredPrompt) return false;
    this.deferredPrompt.prompt();
    const result = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;
    if (result?.outcome === 'accepted') {
      this.isInstalled = true;
    }
    this.emit();
    return result?.outcome === 'accepted';
  }

  applyUpdate() {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this);
  }
}

export const pwaManager = new PwaManager();
