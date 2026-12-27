import { fairRandomInt } from '../utils/random.js';
import { generateId } from '../utils/helpers.js';

/**
 * Dynamic Power Meter Controller (v1.1.0):
 * - Oscillates 0% -> 100% -> 0% -> 100% smoothly via requestAnimationFrame + performance.now().
 * - Randomized full cycle duration between 650ms and 900ms per roll so rhythm cannot be memorized.
 * - Max hold duration: 5000ms (auto-releases once).
 * - Safe cancellation on blur, visibilitychange, pointercancel, pause, or exit.
 */
export class PowerMeterController {
  constructor({ onUpdate, onRelease, onCancel, maxHoldMs = 5000 } = {}) {
    this.onUpdate = onUpdate;
    this.onRelease = onRelease;
    this.onCancel = onCancel;
    this.maxHoldMs = maxHoldMs;
    this.active = false;
    this.rafId = null;
    this.startTime = 0;
    this.cycleDurationMs = 760;
    this.currentPower = 0;
    this.rollId = null;
    this.released = false;
  }

  start() {
    if (this.active) return false;
    this.active = true;
    this.released = false;
    this.rollId = generateId('roll');
    this.cycleDurationMs = fairRandomInt(650, 900);
    this.startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.currentPower = 5;

    const tick = (now) => {
      if (!this.active) return;
      const elapsed = Math.max(0, now - this.startTime);
      if (elapsed >= this.maxHoldMs) {
        this.currentPower = this.computeTrianglePower(this.maxHoldMs);
        if (this.onUpdate) this.onUpdate(this.currentPower, this.maxHoldMs);
        this.release(true);
        return;
      }
      this.currentPower = this.computeTrianglePower(elapsed);
      if (this.onUpdate) this.onUpdate(this.currentPower, elapsed);
      this.rafId = requestAnimationFrame(tick);
    };

    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(tick);
    }
    return true;
  }

  computeTrianglePower(elapsedMs) {
    const phase = (elapsedMs % this.cycleDurationMs) / this.cycleDurationMs; // 0..1
    const tri = phase <= 0.5 ? phase * 2 : (1 - phase) * 2; // 0..1..0
    return Math.max(1, Math.min(100, Math.round(tri * 100)));
  }

  release(autoReleased = false) {
    if (!this.active || this.released) return null;
    this.released = true;
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const holdDurationMs = Math.min(this.maxHoldMs, Math.max(20, Math.round(now - this.startTime)));
    const power = Math.max(5, Math.min(100, this.currentPower || 5));
    const meta = {
      rollId: this.rollId,
      holdDurationMs,
      power,
      timestamp: now,
      autoReleased,
      method: 'interactive'
    };
    if (this.onRelease) this.onRelease(meta);
    return meta;
  }

  cancel() {
    if (!this.active) return;
    this.active = false;
    this.released = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.currentPower = 0;
    if (this.onCancel) this.onCancel();
  }
}
