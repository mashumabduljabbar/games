class PwaManager {
  constructor() {
    this.deferredPrompt = null;
    this.isInstalled = false;
    this.offlineReady = false;
    this.updateAvailable = false;
    this.registration = null;
    this.listeners = new Set();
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
      navigator.serviceWorker
        .register('./service-worker.js', { scope: './' })
        .then((reg) => {
          this.registration = reg;
          if (reg.active) {
            this.offlineReady = true;
            this.emit();
          }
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
        })
        .catch(() => {
          this.offlineReady = false;
          this.emit();
        });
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
    }
    window.location.reload();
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
