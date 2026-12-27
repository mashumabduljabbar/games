class NotificationManager {
  constructor() {
    this.container = null;
  }

  init(containerEl) {
    this.container = containerEl;
  }

  show(message, type = 'info', duration = 2800) {
    if (!this.container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    this.container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('toast--visible'));
    setTimeout(() => {
      toast.classList.remove('toast--visible');
      setTimeout(() => toast.remove(), 260);
    }, duration);
  }
}

export const notificationManager = new NotificationManager();
