export class OrientationSystem {
  constructor({
    windowObj = null,
    documentObj = null,
    onChange = null,
    preference = 'auto',
  } = {}) {
    this.win = windowObj || globalThis.window || null;
    this.doc = documentObj || globalThis.document || null;
    this.onChange = onChange;
    this.preference = preference || 'auto';
    this.lockMode = 'none'; // 'none' | 'native' | 'virtual'
    this.virtualLandscape = false;
    this.state = this.measure();
    this._boundHandlers = [];
    this._rafId = null;
  }

  measure() {
    const vv = this.win?.visualViewport;
    const width = Math.round(vv?.width || this.win?.innerWidth || 960);
    const height = Math.round(vv?.height || this.win?.innerHeight || 540);
    const orientation = width >= height ? 'landscape' : 'portrait';
    const isFullscreen = Boolean(
      this.doc?.fullscreenElement || this.doc?.webkitFullscreenElement
    );
    const isStandalone = Boolean(
      this.win?.matchMedia?.('(display-mode: standalone)')?.matches ||
        this.win?.navigator?.standalone === true
    );
    return {
      width,
      height,
      orientation,
      isPortrait: orientation === 'portrait',
      isLandscape: orientation === 'landscape',
      isFullscreen,
      isStandalone,
      preference: this.preference,
      lockMode: this.lockMode,
      virtualLandscape: this.virtualLandscape,
      virtualRotationDegrees: this.virtualLandscape ? 90 : 0,
    };
  }

  getLockStatusLabel() {
    if (this.preference === 'auto') return 'Otomatis';
    if (this.preference === 'landscape') {
      return this.lockMode === 'native' ? 'Kunci Landscape (Native)' : 'Virtual Landscape';
    }
    if (this.preference === 'portrait') {
      return this.lockMode === 'native' ? 'Kunci Portrait (Native)' : 'Kunci Portrait';
    }
    return 'Otomatis';
  }

  isFullscreenSupported() {
    const el = this.doc?.documentElement;
    return Boolean(el && (el.requestFullscreen || el.webkitRequestFullscreen));
  }

  async toggleFullscreen(targetEl = null) {
    if (!this.isFullscreenSupported()) return false;
    try {
      if (this.doc.fullscreenElement || this.doc.webkitFullscreenElement) {
        if (this.doc.exitFullscreen) await this.doc.exitFullscreen();
        else if (this.doc.webkitExitFullscreen) await this.doc.webkitExitFullscreen();
      } else {
        const el = targetEl || this.doc.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
      this.applyOrientationPreference(this.preference);
      this._notify();
      return true;
    } catch {
      return false;
    }
  }

  getShortBadge() {
    if (this.preference === 'landscape') return '📱🔒 L';
    if (this.preference === 'portrait') return '📱🔒 P';
    return '📱 AUTO';
  }

  async applyOrientationPreference(pref = 'auto', { allowFullscreenAttempt = true } = {}) {
    this.preference = pref || 'auto';
    this.virtualLandscape = false;
    this.lockMode = 'none';

    const scrOri = this.win?.screen?.orientation;
    if (this.preference === 'auto') {
      try {
        if (scrOri && typeof scrOri.unlock === 'function') scrOri.unlock();
      } catch { /* ignore */ }
      this._notify();
      return { ok: true, lockMode: 'none' };
    }

    if (scrOri && typeof scrOri.lock === 'function') {
      // Many mobile browsers (e.g. Chrome Android) require Fullscreen before orientation.lock()
      if (
        allowFullscreenAttempt &&
        this.isFullscreenSupported() &&
        !(this.doc?.fullscreenElement || this.doc?.webkitFullscreenElement)
      ) {
        try {
          const el = this.doc.documentElement;
          if (el.requestFullscreen) await el.requestFullscreen();
          else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        } catch {
          // Non-fatal: still attempt lock directly (works in installed PWA standalone mode)
        }
      }

      try {
        await scrOri.lock(this.preference);
        this.lockMode = 'native';
        this.virtualLandscape = false;
        this._notify();
        return { ok: true, lockMode: 'native' };
      } catch {
        // Fallback below when browser (e.g., Safari iOS) disallows native lock
      }
    }

    // Virtual Landscape fallback when native lock is unavailable/rejected
    const current = this.measure();
    if (this.preference === 'landscape' && current.isPortrait) {
      this.lockMode = 'virtual';
      this.virtualLandscape = true;
      this._notify();
      return { ok: true, lockMode: 'virtual' };
    }

    this._notify();
    return { ok: false, lockMode: 'none' };
  }

  applyBodyClasses(state = this.state) {
    const body = this.doc?.body;
    if (!body || !body.classList) return;
    body.classList.toggle('is-portrait', state.isPortrait);
    body.classList.toggle('is-landscape', state.isLandscape);
    body.classList.toggle('is-fullscreen', state.isFullscreen);
    body.classList.toggle('is-standalone', state.isStandalone);
    body.classList.toggle('is-virtual-landscape', Boolean(state.virtualLandscape));
  }

  _notify() {
    const prev = this.state;
    const next = this.measure();
    this.state = next;
    this.applyBodyClasses(next);
    if (this.onChange) {
      this.onChange(next, prev);
    }
  }

  _scheduleNotify() {
    if (this._rafId !== null) return;
    const raf = this.win?.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
    this._rafId = raf(() => {
      this._rafId = null;
      this._notify();
    });
  }

  attach() {
    if (!this.win) return;
    const handler = () => this._scheduleNotify();

    this.win.addEventListener('resize', handler);
    this.win.addEventListener('orientationchange', handler);
    this._boundHandlers.push([this.win, 'resize', handler]);
    this._boundHandlers.push([this.win, 'orientationchange', handler]);

    if (this.win.visualViewport) {
      this.win.visualViewport.addEventListener('resize', handler);
      this._boundHandlers.push([this.win.visualViewport, 'resize', handler]);
    }
    if (this.win.screen?.orientation?.addEventListener) {
      this.win.screen.orientation.addEventListener('change', handler);
      this._boundHandlers.push([this.win.screen.orientation, 'change', handler]);
    }
    if (this.doc) {
      this.doc.addEventListener('fullscreenchange', handler);
      this._boundHandlers.push([this.doc, 'fullscreenchange', handler]);
    }

    this._notify();
  }

  destroy() {
    for (const [target, evt, fn] of this._boundHandlers) {
      target.removeEventListener(evt, fn);
    }
    this._boundHandlers = [];
  }
}
