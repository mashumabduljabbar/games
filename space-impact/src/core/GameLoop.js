export class GameLoop {
  constructor({
    onUpdate,
    onRender,
    maxDeltaSeconds = 0.05,
    raf = null,
    cancelRaf = null,
    now = null,
  }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.maxDeltaSeconds = maxDeltaSeconds;
    this.raf = raf || ((cb) => globalThis.requestAnimationFrame(cb));
    this.cancelRaf = cancelRaf || ((id) => globalThis.cancelAnimationFrame(id));
    this.now = now || (() => (globalThis.performance ? globalThis.performance.now() : Date.now()));

    this.running = false;
    this.frameId = null;
    this.lastTimestamp = 0;
    this.fps = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return false;
    this.running = true;
    this.lastTimestamp = this.now();
    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.frameId = this.raf(this._tick);
    return true;
  }

  stop() {
    if (!this.running) return false;
    this.running = false;
    if (this.frameId !== null) {
      this.cancelRaf(this.frameId);
      this.frameId = null;
    }
    return true;
  }

  resetClock() {
    this.lastTimestamp = this.now();
  }

  _tick(timestamp) {
    if (!this.running) return;

    const current = typeof timestamp === 'number' ? timestamp : this.now();
    const rawDt = (current - this.lastTimestamp) / 1000;
    this.lastTimestamp = current;

    const dt = Math.min(Math.max(rawDt, 0), this.maxDeltaSeconds);

    this._fpsFrames += 1;
    this._fpsTimer += rawDt > 0 ? rawDt : 0;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }

    try {
      if (this.onUpdate) {
        this.onUpdate(dt);
      }
      if (this.onRender) {
        this.onRender();
      }
    } catch (err) {
      if (globalThis.console && typeof globalThis.console.error === 'function') {
        globalThis.console.error('[GameLoop] Frame error recovered:', err);
      }
    }

    if (this.running) {
      this.frameId = this.raf(this._tick);
    }
  }
}
