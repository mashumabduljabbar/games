/**
 * Global SweetAlert-style DialogSystem (100% local, PWA offline compatible, Bahasa Indonesia).
 * Replaces all native browser alert(), confirm(), and prompt() calls.
 */
export const DIALOG_TYPES = Object.freeze({
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
  CONFIRM: 'confirm',
  INPUT: 'input',
  LOADING: 'loading',
});

const TYPE_META = Object.freeze({
  success: { icon: '✓', accent: '#22c55e', defaultTitle: 'Berhasil' },
  error: { icon: '✕', accent: '#ef4444', defaultTitle: 'Terjadi Kesalahan' },
  warning: { icon: '⚠', accent: '#f59e0b', defaultTitle: 'Peringatan' },
  info: { icon: 'i', accent: '#38bdf8', defaultTitle: 'Informasi' },
  confirm: { icon: '?', accent: '#a855f7', defaultTitle: 'Konfirmasi' },
  input: { icon: '✎', accent: '#38bdf8', defaultTitle: 'Masukkan Data' },
  loading: { icon: '◌', accent: '#38bdf8', defaultTitle: 'Memproses...' },
});

export class DialogSystem {
  constructor({ documentRef = null, onBeforeOpen = null, onAfterClose = null } = {}) {
    this.doc = documentRef || globalThis.document || null;
    this.onBeforeOpen = typeof onBeforeOpen === 'function' ? onBeforeOpen : null;
    this.onAfterClose = typeof onAfterClose === 'function' ? onAfterClose : null;
    this._overlay = null;
    this._activeResolve = null;
    this._isOpen = false;
    this._submitting = false;
    this._keyHandler = null;
    this._lastFocus = null;
  }

  isOpen() {
    return this._isOpen;
  }

  _ensureOverlay() {
    if (!this.doc) return null;
    if (this._overlay && this.doc.body.contains(this._overlay)) {
      return this._overlay;
    }
    const el = this.doc.createElement('div');
    el.id = 'global-dialog-overlay';
    el.className = 'dialog-overlay is-hidden';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    this.doc.body.appendChild(el);
    this._overlay = el;
    return el;
  }

  _escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  show({
    type = DIALOG_TYPES.INFO,
    title = '',
    message = '',
    detailsHtml = '',
    confirmText = 'OK',
    cancelText = null,
    inputPlaceholder = '',
    inputDefaultValue = '',
    inputMaxLength = 24,
    allowBackdropClose = true,
  } = {}) {
    // Headless / Node test environment fallback
    if (!this.doc) {
      if (type === DIALOG_TYPES.CONFIRM) return Promise.resolve({ confirmed: true, value: null });
      if (type === DIALOG_TYPES.INPUT) return Promise.resolve({ confirmed: true, value: inputDefaultValue });
      return Promise.resolve({ confirmed: true, value: null });
    }

    if (this._isOpen) {
      this.close({ confirmed: false, value: null });
    }

    const meta = TYPE_META[type] || TYPE_META.info;
    const overlay = this._ensureOverlay();
    this._lastFocus = this.doc.activeElement || null;
    this._isOpen = true;
    this._submitting = false;
    if (this.onBeforeOpen) this.onBeforeOpen();

    const showCancel = cancelText !== null && type !== DIALOG_TYPES.LOADING;
    const showInput = type === DIALOG_TYPES.INPUT;
    const showButtons = type !== DIALOG_TYPES.LOADING;

    overlay.innerHTML = `
      <div class="dialog-card dialog-type-${this._escapeHtml(type)}" style="--dialog-accent: ${meta.accent}">
        <div class="dialog-icon-ring" aria-hidden="true">${meta.icon}</div>
        <h3 class="dialog-title">${this._escapeHtml(title || meta.defaultTitle)}</h3>
        ${message ? `<p class="dialog-message">${this._escapeHtml(message)}</p>` : ''}
        ${detailsHtml ? `<div class="dialog-details">${detailsHtml}</div>` : ''}
        ${
          showInput
            ? `<input type="text" class="dialog-input" id="dialog-text-input" maxlength="${inputMaxLength}" placeholder="${this._escapeHtml(inputPlaceholder)}" value="${this._escapeHtml(inputDefaultValue)}" autocomplete="off" />`
            : ''
        }
        ${
          showButtons
            ? `<div class="dialog-actions">
                 ${showCancel ? `<button type="button" class="btn dialog-btn-cancel" id="dialog-btn-cancel">${this._escapeHtml(cancelText)}</button>` : ''}
                 <button type="button" class="btn btn-primary dialog-btn-confirm" id="dialog-btn-confirm">${this._escapeHtml(confirmText)}</button>
               </div>`
            : ''
        }
      </div>
    `;
    overlay.classList.remove('is-hidden');

    return new Promise((resolve) => {
      this._activeResolve = resolve;
      const inputEl = overlay.querySelector('#dialog-text-input');
      const btnConfirm = overlay.querySelector('#dialog-btn-confirm');
      const btnCancel = overlay.querySelector('#dialog-btn-cancel');

      const finish = (confirmed) => {
        if (this._submitting) return;
        this._submitting = true;
        const val = inputEl ? inputEl.value.trim() : null;
        this.close({ confirmed, value: val });
      };

      if (btnConfirm) btnConfirm.addEventListener('click', () => finish(true));
      if (btnCancel) btnCancel.addEventListener('click', () => finish(false));
      if (allowBackdropClose && type !== DIALOG_TYPES.LOADING) {
        overlay.onclick = (e) => {
          if (e.target === overlay) finish(false);
        };
      } else {
        overlay.onclick = null;
      }

      this._keyHandler = (e) => {
        if (!this._isOpen) return;
        if (e.key === 'Escape' && type !== DIALOG_TYPES.LOADING) {
          e.preventDefault();
          finish(false);
        } else if (e.key === 'Enter' && type !== DIALOG_TYPES.LOADING) {
          e.preventDefault();
          finish(true);
        }
      };
      this.doc.addEventListener('keydown', this._keyHandler);

      setTimeout(() => {
        if (inputEl) {
          inputEl.focus();
          inputEl.select();
        } else if (btnConfirm) {
          btnConfirm.focus();
        }
      }, 15);
    });
  }

  close(result = { confirmed: false, value: null }) {
    if (!this._isOpen) return;
    this._isOpen = false;
    if (this._keyHandler && this.doc) {
      this.doc.removeEventListener('keydown', this._keyHandler);
      this._keyHandler = null;
    }
    if (this._overlay) {
      this._overlay.classList.add('is-hidden');
      this._overlay.innerHTML = '';
    }
    const resolver = this._activeResolve;
    this._activeResolve = null;
    if (this.onAfterClose) this.onAfterClose();
    if (this._lastFocus && typeof this._lastFocus.focus === 'function') {
      try {
        this._lastFocus.focus();
      } catch (_) {}
    }
    if (resolver) resolver(result);
  }

  success(title, message = '', confirmText = 'OK') {
    return this.show({ type: DIALOG_TYPES.SUCCESS, title, message, confirmText });
  }

  error(title, message = '', confirmText = 'Tutup') {
    return this.show({ type: DIALOG_TYPES.ERROR, title, message, confirmText });
  }

  warning(title, message = '', confirmText = 'Mengerti') {
    return this.show({ type: DIALOG_TYPES.WARNING, title, message, confirmText });
  }

  info(title, message = '', confirmText = 'OK') {
    return this.show({ type: DIALOG_TYPES.INFO, title, message, confirmText });
  }

  async confirm(title, message = '', { confirmText = 'Ya, Lanjutkan', cancelText = 'Batal', type = DIALOG_TYPES.CONFIRM } = {}) {
    const res = await this.show({
      type,
      title,
      message,
      confirmText,
      cancelText,
    });
    return Boolean(res.confirmed);
  }

  async prompt(title, message = '', { defaultValue = '', placeholder = '', confirmText = 'Simpan', cancelText = 'Batal' } = {}) {
    const res = await this.show({
      type: DIALOG_TYPES.INPUT,
      title,
      message,
      inputDefaultValue: defaultValue,
      inputPlaceholder: placeholder,
      confirmText,
      cancelText,
    });
    return res.confirmed ? res.value : null;
  }

  async scoreSave({ score = 0, levelLabel = '-', modeLabel = '-', difficultyLabel = '-', defaultName = 'Pilot' } = {}) {
    const detailsHtml = `
      <div class="dialog-score-grid">
        <div><span>Skor Akhir</span><strong>${Number(score).toLocaleString('id-ID')}</strong></div>
        <div><span>Progres</span><strong>${this._escapeHtml(levelLabel)}</strong></div>
        <div><span>Mode</span><strong>${this._escapeHtml(modeLabel)}</strong></div>
        <div><span>Kesulitan</span><strong>${this._escapeHtml(difficultyLabel)}</strong></div>
      </div>
    `;
    const res = await this.show({
      type: DIALOG_TYPES.INPUT,
      title: 'Simpan Skor Permainan',
      message: 'Masukkan nama pilot untuk menyimpan rekor Anda:',
      detailsHtml,
      inputDefaultValue: defaultName || 'Pilot',
      inputPlaceholder: 'Nama Pilot',
      confirmText: 'Simpan Skor',
      cancelText: 'Lewati',
    });
    return {
      saved: Boolean(res.confirmed),
      playerName: (res.value || defaultName || 'Pilot').slice(0, 24),
    };
  }
}

export const globalDialog = new DialogSystem();
