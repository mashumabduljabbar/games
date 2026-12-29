import { loadSettings, saveSettings } from '../storage/settings.js';

/**
 * Procedural Web Audio API synthesizer for zero-dependency offline music & SFX.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.musicTimer = null;
    this.currentTrack = null;
    this.settings = loadSettings();
    this.lastError = null;
    this.bindGlobalUnlock();
  }

  bindGlobalUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('touchstart', unlock, true);
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      this.lastError = 'Web Audio API tidak didukung browser ini.';
      return null;
    }
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch((e) => { this.lastError = e?.message || 'Resume gagal'; });
      }
      // iOS/iPadOS Safari unlock: play a 1-sample silent buffer inside user gesture
      if (!this.unlocked && this.ctx) {
        const silentBuf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      }
    } catch (e) {
      this.lastError = e?.message || 'Gagal inisialisasi audio';
    }
    return this.ctx;
  }

  getDiagnostics() {
    return {
      contextState: this.ctx ? this.ctx.state : 'uninitialized',
      unlocked: this.unlocked,
      musicEnabled: Boolean(this.settings.musicEnabled),
      sfxEnabled: Boolean(this.settings.sfxEnabled),
      lastError: this.lastError
    };
  }

  refreshSettings() {
    this.settings = loadSettings();
    if (!this.settings.musicEnabled) {
      this.stopMusic();
    } else if (this.currentTrack && !this.musicTimer) {
      this.playMusic(this.currentTrack);
    }
  }

  toggleMute() {
    const next = !(this.settings.musicEnabled || this.settings.sfxEnabled);
    this.settings = saveSettings({ musicEnabled: next, sfxEnabled: next });
    if (!next) this.stopMusic();
    else if (this.currentTrack) this.playMusic(this.currentTrack);
    return next;
  }

  playTone(freq, duration = 0.12, type = 'sine', volScale = 1, delay = 0) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      const vol = Math.max(0.001, (this.settings.sfxVolume ?? 0.7) * 0.22 * volScale);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch { /* ignore audio errors */ }
  }

  vibrate(pattern = 20) {
    if (!this.settings.hapticEnabled) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch { /* ignore unsupported */ }
  }

  playSfx(name) {
    if (!this.settings.sfxEnabled) return;
    switch (name) {
      case 'click':
        this.playTone(540, 0.06, 'triangle', 0.6);
        break;
      case 'charge_start':
        this.playTone(320, 0.08, 'sine', 0.55);
        this.vibrate(15);
        break;
      case 'dice_release':
        this.playTone(460, 0.08, 'triangle', 0.7);
        this.vibrate(25);
        break;
      case 'dice':
        [280, 360, 440, 520, 610].forEach((f, i) => this.playTone(f, 0.05, 'square', 0.35, i * 0.055));
        break;
      case 'dice_stop':
        this.playTone(680, 0.09, 'triangle', 0.65);
        this.vibrate(20);
        break;
      case 'extra_turn':
        [523, 659, 784].forEach((f, i) => this.playTone(f, 0.1, 'triangle', 0.8, i * 0.07));
        this.vibrate([25, 40, 25]);
        break;
      case 'step':
        this.playTone(420, 0.06, 'sine', 0.5);
        break;
      case 'ladder':
        [330, 392, 494, 587, 659, 784].forEach((f, i) => this.playTone(f, 0.11, 'triangle', 0.8, i * 0.07));
        break;
      case 'snake':
        [520, 440, 360, 290, 220].forEach((f, i) => this.playTone(f, 0.12, 'sawtooth', 0.45, i * 0.08));
        break;
      case 'powerup_get':
        [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, 0.1, 'triangle', 0.75, i * 0.06));
        break;
      case 'powerup_use':
        [440, 554, 659, 880].forEach((f, i) => this.playTone(f, 0.09, 'sine', 0.8, i * 0.05));
        break;
      case 'turn':
        this.playTone(494, 0.08, 'sine', 0.5);
        this.playTone(587, 0.1, 'sine', 0.5, 0.08);
        break;
      case 'win':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.playTone(f, 0.18, 'triangle', 0.9, i * 0.11));
        break;
      case 'achievement':
        [587, 740, 880, 1175].forEach((f, i) => this.playTone(f, 0.15, 'triangle', 0.85, i * 0.09));
        break;
      default:
        this.playTone(480, 0.06, 'sine', 0.4);
    }
  }

  playMusic(track = 'menu') {
    this.currentTrack = track;
    if (!this.settings.musicEnabled || !this.unlocked) return;
    this.stopMusic();

    // Pentatonic Nusantara-inspired gentle loop
    const menuNotes = [262, 294, 330, 392, 440, 392, 330, 294];
    const gameNotes = [294, 330, 392, 440, 523, 440, 392, 330];
    const notes = track === 'game' ? gameNotes : menuNotes;
    let step = 0;

    this.musicTimer = setInterval(() => {
      if (!this.settings.musicEnabled || document.hidden) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = notes[step % notes.length];
      step++;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const vol = Math.max(0.001, (this.settings.musicVolume ?? 0.35) * 0.09);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      } catch { /* ignore */ }
    }, 520);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audioManager = new AudioManager();
