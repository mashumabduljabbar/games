export function detectPwaEnvironment(win = globalThis.window, nav = globalThis.navigator) {
  const ua = String(nav?.userAgent || '');
  const maxTouchPoints = Number(nav?.maxTouchPoints || 0);

  const isStandalone = Boolean(
    win?.matchMedia?.('(display-mode: standalone)')?.matches ||
    win?.matchMedia?.('(display-mode: fullscreen)')?.matches ||
    nav?.standalone === true
  );

  const isIphoneOrIpod = /iphone|ipod/i.test(ua);
  const isIpad = /ipad/i.test(ua) || (/macintosh/i.test(ua) && maxTouchPoints > 1);
  const isIos = isIphoneOrIpod || isIpad;
  const isAndroid = /android/i.test(ua);

  const isSafari =
    isIos &&
    /safari/i.test(ua) &&
    !/crios|fxios|edgios|opios/i.test(ua);

  let platform = 'desktop';
  if (isIpad) platform = 'ipad';
  else if (isIphoneOrIpod) platform = 'iphone';
  else if (isAndroid) platform = 'android';

  return {
    platform,
    isIos,
    isIpad,
    isAndroid,
    isSafari,
    isStandalone,
  };
}

export class PwaInstallSystem {
  constructor({
    win = globalThis.window,
    nav = globalThis.navigator,
    installButton = null,
    iosModal = null,
    onStatusChange = null,
  } = {}) {
    this.win = win;
    this.nav = nav;
    this.installButton = installButton;
    this.iosModal = iosModal;
    this.onStatusChange = onStatusChange;

    this.deferredPrompt = null;
    this.installed = false;
    this.env = detectPwaEnvironment(win, nav);
    this._cleanups = [];

    if (this.env.isStandalone) {
      this.installed = true;
    }
  }

  init() {
    if (!this.win) return;

    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      this.deferredPrompt = event;
      this.updateButtonVisibility();
    };

    const onAppInstalled = () => {
      this.deferredPrompt = null;
      this.installed = true;
      this.updateButtonVisibility();
      this.onStatusChange?.('Aplikasi terpasang sebagai PWA');
    };

    this.win.addEventListener?.('beforeinstallprompt', onBeforeInstallPrompt);
    this.win.addEventListener?.('appinstalled', onAppInstalled);

    this._cleanups.push(() => {
      this.win.removeEventListener?.('beforeinstallprompt', onBeforeInstallPrompt);
      this.win.removeEventListener?.('appinstalled', onAppInstalled);
    });

    if (this.installButton) {
      const onClick = () => {
        this.triggerInstall();
      };
      this.installButton.addEventListener('click', onClick);
      this._cleanups.push(() => {
        this.installButton.removeEventListener('click', onClick);
      });
    }

    this.updateButtonVisibility();
  }

  canShowInstallButton() {
    if (this.installed || this.env.isStandalone) return false;
    if (this.deferredPrompt) return true;
    if (this.env.isIos) return true;
    return false;
  }

  updateButtonVisibility() {
    if (!this.installButton) return;
    const visible = this.canShowInstallButton();
    this.installButton.style.display = visible ? '' : 'none';
    this.installButton.hidden = !visible;
  }

  async triggerInstall() {
    if (this.installed || this.env.isStandalone) {
      return { status: 'already_standalone' };
    }

    // Native browser install flow (Android Chrome / Desktop Chromium)
    if (this.deferredPrompt && typeof this.deferredPrompt.prompt === 'function') {
      const promptEvent = this.deferredPrompt;
      this.deferredPrompt = null;
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      const outcome = choice?.outcome || 'dismissed';
      if (outcome === 'accepted') {
        this.installed = true;
        this.updateButtonVisibility();
        this.onStatusChange?.('Instalasi dikonfirmasi pengguna');
        return { status: 'accepted' };
      }
      this.updateButtonVisibility();
      this.onStatusChange?.('Instalasi dibatalkan');
      return { status: 'dismissed' };
    }

    // iOS / iPadOS visual guide (never fake native install, never use navigator.share)
    if (this.env.isIos) {
      this.openIosGuide();
      return { status: 'ios_guide_shown' };
    }

    return { status: 'unsupported' };
  }

  openIosGuide() {
    if (this.iosModal) {
      this.iosModal.classList.remove('is-hidden');
      this.iosModal.setAttribute('aria-hidden', 'false');
    }
  }

  closeIosGuide() {
    if (this.iosModal) {
      this.iosModal.classList.add('is-hidden');
      this.iosModal.setAttribute('aria-hidden', 'true');
    }
  }

  destroy() {
    for (const fn of this._cleanups) fn();
    this._cleanups = [];
  }
}
