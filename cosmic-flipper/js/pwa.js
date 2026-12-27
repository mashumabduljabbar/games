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
        this.setStatus('Mode Mandiri Offline (file://)');
        this.hideInstallButtons();
        return;
      }

      if (this.isStandalone) {
        this.setStatus('Aplikasi Terpasang');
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
        this.setStatus('Terpasang & Siap Offline');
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
        this.ui.openModal('Instal Aplikasi di iOS / iPadOS', `
          <p>Untuk memasang <strong>Cosmic Flipper – Galactic Mission</strong> di layar utama:</p>
          <ol>
            <li>Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.</li>
            <li>Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
            <li>Ketuk <strong>Tambah (Add)</strong> untuk membuka dalam mode layar penuh offline.</li>
          </ol>
        `);
      }
    }

    registerServiceWorker() {
      const isSecure = global.isSecureContext ||
        global.location.hostname === 'localhost' ||
        global.location.hostname === '127.0.0.1';
      if (!isSecure || !('serviceWorker' in navigator)) {
        this.setStatus('Mode Browser');
        return;
      }

      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && (event.data.type === 'CACHE_READY' || event.data.type === 'CACHE_ACTIVE')) {
          this.setStatus(this.isStandalone ? 'Terpasang • Siap Offline' : 'Siap Offline');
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
          this.setStatus('Mode Online');
        });
    }
  }

  global.CosmicPWA = PWAManager;
})(window);
