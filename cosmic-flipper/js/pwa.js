(function (global) {
  'use strict';

  class PWAManager {
    constructor(ui) {
      this.ui = ui;
      this.deferredPrompt = null;
      this.waitingWorker = null;
      this.isFileMode = global.location.protocol === 'file:';
      this.isStandalone =
        (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
        global.navigator.standalone === true;
      this.isIOS = /iphone|ipad|ipod/i.test(global.navigator.userAgent || '');

      this.statusBadge = document.getElementById('pwaStatusBadge');
      this.menuStatus = document.getElementById('menuOfflineStatus');
      this.btnInstallMenu = document.getElementById('btnInstallMenu');
      this.btnInstallSide = document.getElementById('btnInstallSide');
      this.updateBanner = document.getElementById('updateBanner');
      this.btnApplyUpdate = document.getElementById('btnApplyUpdate');
      this.btnDismissUpdate = document.getElementById('btnDismissUpdate');
    }

    init(isGameActiveFn) {
      this.isGameActiveFn = isGameActiveFn || (() => false);

      if (this.isFileMode) {
        this.setStatus('Standalone Offline (file://)');
        this.hideInstallButtons();
        return;
      }

      if (this.isStandalone) {
        this.setStatus('Installed App');
        this.hideInstallButtons();
      } else if (this.isIOS) {
        this.showInstallButtons();
      }

      global.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredPrompt = e;
        if (!this.isStandalone) this.showInstallButtons();
      });

      global.addEventListener('appinstalled', () => {
        this.deferredPrompt = null;
        this.isStandalone = true;
        this.hideInstallButtons();
        this.setStatus('Installed & Offline Ready');
      });

      const handleInstall = () => this.promptInstall();
      if (this.btnInstallMenu) this.btnInstallMenu.addEventListener('click', handleInstall);
      if (this.btnInstallSide) this.btnInstallSide.addEventListener('click', handleInstall);

      if (this.btnApplyUpdate) {
        this.btnApplyUpdate.addEventListener('click', () => {
          if (this.waitingWorker) {
            this.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          }
          this.updateBanner.classList.add('hidden');
        });
      }
      if (this.btnDismissUpdate) {
        this.btnDismissUpdate.addEventListener('click', () => this.updateBanner.classList.add('hidden'));
      }

      this.registerServiceWorker();
    }

    setStatus(text) {
      if (this.statusBadge) this.statusBadge.textContent = text;
      if (this.menuStatus) this.menuStatus.textContent = text;
    }

    showInstallButtons() {
      if (this.btnInstallMenu) this.btnInstallMenu.classList.remove('hidden');
      if (this.btnInstallSide) this.btnInstallSide.classList.remove('hidden');
    }

    hideInstallButtons() {
      if (this.btnInstallMenu) this.btnInstallMenu.classList.add('hidden');
      if (this.btnInstallSide) this.btnInstallSide.classList.add('hidden');
    }

    promptInstall() {
      if (this.deferredPrompt) {
        this.deferredPrompt.prompt();
        this.deferredPrompt.userChoice.then(() => {
          this.deferredPrompt = null;
        }).catch(() => {});
        return;
      }
      if (this.isIOS && !this.isStandalone) {
        this.ui.openModal('Install on iOS / iPadOS', `
          <p>To install <strong>Cosmic Flipper</strong> on your home screen:</p>
          <ol>
            <li>Tap the <strong>Share</strong> button in Safari.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> to launch in fullscreen offline mode.</li>
          </ol>
        `);
      }
    }

    registerServiceWorker() {
      const isSecure = global.isSecureContext ||
        global.location.hostname === 'localhost' ||
        global.location.hostname === '127.0.0.1';
      if (!isSecure || !('serviceWorker' in navigator)) {
        this.setStatus('Browser Mode');
        return;
      }

      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && (event.data.type === 'CACHE_READY' || event.data.type === 'CACHE_ACTIVE')) {
          this.setStatus(this.isStandalone ? 'Installed • Offline Ready' : 'Offline Ready');
        }
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!this.isGameActiveFn()) {
          global.location.reload();
        }
      });

      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((reg) => {
          if (reg.waiting) {
            this.waitingWorker = reg.waiting;
            this.updateBanner.classList.remove('hidden');
          }
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                this.waitingWorker = nw;
                this.updateBanner.classList.remove('hidden');
              }
            });
          });
        })
        .catch(() => {
          this.setStatus('Online Mode');
        });
    }
  }

  global.CosmicPWA = PWAManager;
})(window);
