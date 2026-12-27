import { escapeText } from '../utils/helpers.js';

/**
 * Priority Notification Queue + Player Turn Popup Manager (v1.1.0).
 * Priority: 1 = Game Over/Win, 2 = Major Event, 3 = Turn Change, 4 = Achievement/Reward, 5 = General Info.
 */
class NotificationManager {
  constructor() {
    this.container = null;
    this.queue = [];
    this.showing = false;
    this.seenEventIds = new Set();
    this.activeTimer = null;
    this.activePopup = null;
  }

  init(containerEl) {
    this.container = containerEl;
  }

  clearAll() {
    this.queue = [];
    this.showing = false;
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.activePopup) {
      this.activePopup.remove();
      this.activePopup = null;
    }
    if (this.container) this.container.innerHTML = '';
  }

  show(message, type = 'info', duration = 2600, { priority = 5, eventId = null } = {}) {
    if (!this.container) return;
    if (eventId) {
      if (this.seenEventIds.has(eventId)) return;
      this.seenEventIds.add(eventId);
      if (this.seenEventIds.size > 200) {
        const first = this.seenEventIds.values().next().value;
        this.seenEventIds.delete(first);
      }
    }

    this.queue.push({ message, type, duration, priority });
    this.queue.sort((a, b) => a.priority - b.priority);
    if (!this.showing) this.processNext();
  }

  processNext() {
    if (!this.container || this.queue.length === 0) {
      this.showing = false;
      return;
    }
    this.showing = true;
    const item = this.queue.shift();
    const toast = document.createElement('div');
    toast.className = `toast toast--${item.type}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = item.message;
    this.container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('toast--visible'));
    this.activeTimer = setTimeout(() => {
      toast.classList.remove('toast--visible');
      setTimeout(() => {
        toast.remove();
        this.processNext();
      }, 220);
    }, item.duration);
  }

  /**
   * Shows a non-blocking auto-closing Player Turn Popup (tap to skip).
   * mode: 'normal' | 'cepat' | 'nonaktif'
   */
  showTurnPopup({
    title = 'GILIRAN BERMAIN',
    playerName = 'Pemain',
    subtitle = '',
    emoji = '🎲',
    color = '#F59E0B',
    position = 0,
    durationMs = 1500,
    mode = 'normal'
  } = {}) {
    if (mode === 'nonaktif' || typeof document === 'undefined') {
      return Promise.resolve();
    }
    const actualDuration = mode === 'cepat' ? Math.max(550, Math.round(durationMs * 0.55)) : durationMs;

    if (this.activePopup) {
      this.activePopup.remove();
      this.activePopup = null;
    }

    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (popup.parentNode) {
          popup.classList.remove('turn-popup--visible');
          setTimeout(() => popup.remove(), 180);
        }
        if (this.activePopup === popup) this.activePopup = null;
        resolve();
      };

      const popup = document.createElement('div');
      popup.className = 'turn-popup-backdrop';
      popup.setAttribute('role', 'status');
      popup.setAttribute('aria-live', 'polite');
      popup.innerHTML = `
        <div class="turn-popup-card" style="border-color:${escapeText(color)};">
          <div class="turn-popup__badge" style="background:${escapeText(color)};">${escapeText(title)}</div>
          <div class="turn-popup__avatar" style="background:${escapeText(color)};">${escapeText(emoji)}</div>
          <div class="turn-popup__name">${escapeText(playerName)}</div>
          <div class="turn-popup__sub">${escapeText(subtitle)}</div>
          ${position > 0 ? `<div class="turn-popup__pos">Posisi saat ini: Kotak ${position}</div>` : ''}
          <div class="turn-popup__hint">Ketuk untuk lewati</div>
        </div>
      `;

      popup.addEventListener('click', finish);
      document.body.appendChild(popup);
      this.activePopup = popup;
      requestAnimationFrame(() => popup.classList.add('turn-popup--visible'));
      const timer = setTimeout(finish, actualDuration);
    });
  }
}

export const notificationManager = new NotificationManager();
