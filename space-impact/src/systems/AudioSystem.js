export class AudioSystem {
  constructor({
    enabled = true,
    sfxEnabled = true,
    musicEnabled = true,
    volume = 0.8,
    AudioContextCtor = null,
  } = {}) {
    this.enabled = enabled;
    this.sfxEnabled = sfxEnabled;
    this.musicEnabled = musicEnabled;
    this.volume = volume;
    this.AudioContextCtor =
      AudioContextCtor ||
      globalThis.AudioContext ||
      globalThis.webkitAudioContext ||
      null;
    this.ctx = null;
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._unlocked = false;
    this._lifecycleBound = false;
  }

  unlock() {
    if (!this.AudioContextCtor) return false;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new this.AudioContextCtor();
      }
      if ((this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') && this.ctx.resume) {
        this.ctx.resume().catch(() => {});
      }
      // Synchronous 1-sample silent buffer unlock required by iOS/iPadOS Safari & installed PWA
      if (!this._unlocked && this.ctx && typeof this.ctx.createBuffer === 'function' && typeof this.ctx.createBufferSource === 'function') {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this._unlocked = true;
      }
      this.attachLifecycleListeners();
      return true;
    } catch {
      return false;
    }
  }

  attachLifecycleListeners() {
    if (this._lifecycleBound || typeof globalThis.window === 'undefined') return;
    this._lifecycleBound = true;
    const resumeIfNeeded = () => {
      if (this.enabled && this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.ctx.resume?.().catch(() => {});
      }
    };
    globalThis.document?.addEventListener('visibilitychange', () => {
      if (globalThis.document.hidden) this.suspend();
      else resumeIfNeeded();
    });
    globalThis.window.addEventListener('pageshow', resumeIfNeeded);
    globalThis.window.addEventListener('pagehide', () => this.suspend());
  }

  getStatus() {
    return {
      state: this.ctx ? this.ctx.state : 'uninitialized',
      unlocked: this._unlocked,
      enabled: this.enabled,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      volume: this.volume,
    };
  }

  testSfx() {
    this.unlock();
    return this._playTone({ type: 'triangle', startFreq: 523.25, endFreq: 783.99, duration: 0.14, gain: 0.25 });
  }

  testMusic() {
    this.unlock();
    this._playTone({ type: 'sine', startFreq: 261.63, duration: 0.14, gain: 0.2, delay: 0 });
    this._playTone({ type: 'sine', startFreq: 329.63, duration: 0.14, gain: 0.2, delay: 0.15 });
    return this._playTone({ type: 'sine', startFreq: 392.0, duration: 0.18, gain: 0.22, delay: 0.3 });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.stopMusic();
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (!this.musicEnabled) {
      this.stopMusic();
    }
  }

  startMusic(theme = 'classic') {
    if (!this.enabled || !this.musicEnabled) return false;
    if (!this.unlock()) return false;
    // Prevent duplicate BGM loops when switching themes
    this.stopMusic();

    const themes = {
      classic: {
        type: 'triangle',
        tempoMs: 180,
        notes: [220, 261.63, 329.63, 261.63, 196, 246.94, 293.66, 246.94],
      },
      classic_boss: {
        type: 'square',
        tempoMs: 115,
        notes: [220, 233.08, 261.63, 233.08, 293.66, 261.63, 233.08, 196],
      },
      modern_boss: {
        type: 'sawtooth',
        tempoMs: 125,
        notes: [146.83, 174.61, 220, 207.65, 174.61, 164.81, 196, 220],
      },
      jotunheim: {
        type: 'sine',
        tempoMs: 240,
        notes: [293.66, 349.23, 440, 392, 261.63, 329.63, 392, 349.23],
      },
      sakaar: {
        type: 'sawtooth',
        tempoMs: 150,
        notes: [164.81, 220, 246.94, 329.63, 196, 246.94, 293.66, 392],
      },
      counter_earth: {
        type: 'triangle',
        tempoMs: 190,
        notes: [185, 220, 277.18, 329.63, 174.61, 220, 261.63, 349.23],
      },
      xandar: {
        type: 'triangle',
        tempoMs: 165,
        notes: [261.63, 329.63, 392, 523.25, 293.66, 349.23, 440, 392],
      },
      asgard: {
        type: 'sine',
        tempoMs: 210,
        notes: [293.66, 440, 523.25, 440, 329.63, 493.88, 587.33, 440],
      },
      muspelheim: {
        type: 'sawtooth',
        tempoMs: 135,
        notes: [130.81, 146.83, 164.81, 146.83, 196, 164.81, 146.83, 130.81],
      },
      ego: {
        type: 'sine',
        tempoMs: 225,
        notes: [329.63, 392, 493.88, 659.25, 293.66, 369.99, 440, 587.33],
      },
      shadow_realm: {
        type: 'triangle',
        tempoMs: 260,
        notes: [146.83, 155.56, 146.83, 130.81, 123.47, 130.81, 146.83, 110],
      },
      knowhere: {
        type: 'sawtooth',
        tempoMs: 145,
        notes: [110, 130.81, 164.81, 196, 146.83, 174.61, 220, 164.81],
      },
      celestial_realm: {
        type: 'sine',
        tempoMs: 230,
        notes: [130.81, 196, 261.63, 329.63, 146.83, 220, 293.66, 392],
      },
      titan: {
        type: 'sawtooth',
        tempoMs: 140,
        notes: [146.83, 174.61, 220, 261.63, 196, 174.61, 146.83, 130.81],
      },
      dark_dimension: {
        type: 'triangle',
        tempoMs: 245,
        notes: [155.56, 185, 220, 185, 138.59, 164.81, 196, 155.56],
      },
      shattered_universe: {
        type: 'square',
        tempoMs: 130,
        notes: [220, 277.18, 329.63, 440, 246.94, 311.13, 369.99, 493.88],
      },
      tva: {
        type: 'triangle',
        tempoMs: 160,
        notes: [261.63, 293.66, 329.63, 293.66, 246.94, 261.63, 293.66, 246.94],
      },
      battleworld: {
        type: 'sawtooth',
        tempoMs: 120,
        notes: [146.83, 164.81, 196, 220, 261.63, 220, 196, 164.81],
      },
      escape: {
        type: 'square',
        tempoMs: 105,
        notes: [329.63, 392, 440, 523.25, 440, 392, 329.63, 293.66],
      },
      ending: {
        type: 'sine',
        tempoMs: 260,
        notes: [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 261.63],
      },
    };
    const activeTheme = themes[theme] || themes.classic;
    this.currentMusicTheme = theme;
    this._bgmStep = 0;
    this._bgmTimer = setInterval(() => {
      if (!this.enabled || !this.musicEnabled) return;
      if (!this.ctx || this.ctx.state === 'suspended') return;
      const freq = activeTheme.notes[this._bgmStep % activeTheme.notes.length];
      this._bgmStep += 1;
      this._playToneRaw({
        type: activeTheme.type,
        startFreq: freq,
        duration: 0.14,
        gain: activeTheme.type === 'sawtooth' ? 0.08 : 0.12,
      });
    }, activeTheme.tempoMs);
    return true;
  }

  stopMusic() {
    if (this._bgmTimer !== null) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  suspend() {
    if (this.ctx && this.ctx.suspend) {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.enabled && this.ctx.resume) {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, Number(volume) || 0));
  }

  _ensureContext() {
    if (!this.enabled || !this.sfxEnabled || !this.AudioContextCtor) return null;
    if (!this.ctx) {
      this.ctx = new this.AudioContextCtor();
    }
    if (this.ctx.state === 'suspended' && this.ctx.resume) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _playToneRaw({
    type = 'square',
    startFreq = 440,
    endFreq = null,
    duration = 0.08,
    gain = 0.22,
    delay = 0,
  }) {
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended' && this.ctx.resume) {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gain * this.volume);
    amp.gain.setValueAtTime(peak, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
    return true;
  }

  _playTone(opts) {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    return this._playToneRaw(opts);
  }

  playShoot() {
    return this._playTone({
      type: 'square',
      startFreq: 760,
      endFreq: 260,
      duration: 0.07,
      gain: 0.22,
    });
  }

  playExplosion() {
    return this._playTone({
      type: 'sawtooth',
      startFreq: 180,
      endFreq: 45,
      duration: 0.16,
      gain: 0.18,
    });
  }

  playHeal() {
    this._playTone({ type: 'sine', startFreq: 440, duration: 0.08, gain: 0.16, delay: 0 });
    return this._playTone({ type: 'sine', startFreq: 660, duration: 0.12, gain: 0.18, delay: 0.08 });
  }

  playShieldUp() {
    return this._playTone({ type: 'triangle', startFreq: 300, endFreq: 880, duration: 0.16, gain: 0.18 });
  }

  playShieldBroken() {
    return this._playTone({ type: 'sawtooth', startFreq: 520, endFreq: 120, duration: 0.18, gain: 0.2 });
  }

  playBuffExpiring() {
    return this._playTone({ type: 'square', startFreq: 587, duration: 0.06, gain: 0.12 });
  }

  playPowerUp() {
    this._playTone({ type: 'square', startFreq: 523, duration: 0.06, gain: 0.12, delay: 0 });
    this._playTone({ type: 'square', startFreq: 659, duration: 0.06, gain: 0.12, delay: 0.06 });
    return this._playTone({ type: 'square', startFreq: 784, duration: 0.09, gain: 0.14, delay: 0.12 });
  }

  playDamage() {
    return this._playTone({
      type: 'sawtooth',
      startFreq: 140,
      endFreq: 70,
      duration: 0.18,
      gain: 0.2,
    });
  }

  playMegaBomb() {
    return this._playTone({
      type: 'triangle',
      startFreq: 320,
      endFreq: 35,
      duration: 0.35,
      gain: 0.25,
    });
  }

  playPhaseTransition() {
    this._playTone({ type: 'sawtooth', startFreq: 220, endFreq: 440, duration: 0.12, gain: 0.2, delay: 0 });
    return this._playTone({ type: 'square', startFreq: 440, endFreq: 660, duration: 0.16, gain: 0.22, delay: 0.12 });
  }

  playBossWarning() {
    this._playTone({ type: 'square', startFreq: 440, duration: 0.12, gain: 0.15, delay: 0 });
    return this._playTone({ type: 'square', startFreq: 330, duration: 0.16, gain: 0.15, delay: 0.15 });
  }

  playHit() {
    return this._playTone({
      type: 'square',
      startFreq: 520,
      endFreq: 380,
      duration: 0.04,
      gain: 0.08,
    });
  }

  playExtraLife() {
    this._playTone({ type: 'square', startFreq: 523, duration: 0.07, gain: 0.14, delay: 0 });
    this._playTone({ type: 'square', startFreq: 659, duration: 0.07, gain: 0.14, delay: 0.07 });
    this._playTone({ type: 'square', startFreq: 784, duration: 0.07, gain: 0.14, delay: 0.14 });
    return this._playTone({ type: 'square', startFreq: 1046, duration: 0.14, gain: 0.16, delay: 0.21 });
  }

  playLevelClear() {
    this._playTone({ type: 'square', startFreq: 440, duration: 0.08, gain: 0.14, delay: 0 });
    this._playTone({ type: 'square', startFreq: 554, duration: 0.08, gain: 0.14, delay: 0.09 });
    return this._playTone({ type: 'square', startFreq: 659, duration: 0.16, gain: 0.16, delay: 0.18 });
  }

  playNewRecord() {
    this._playTone({ type: 'square', startFreq: 659, duration: 0.08, gain: 0.15, delay: 0 });
    this._playTone({ type: 'square', startFreq: 784, duration: 0.08, gain: 0.15, delay: 0.08 });
    return this._playTone({ type: 'square', startFreq: 1046, duration: 0.18, gain: 0.17, delay: 0.16 });
  }

  playGameOver() {
    this._playTone({ type: 'square', startFreq: 392, duration: 0.12, gain: 0.14, delay: 0 });
    this._playTone({ type: 'square', startFreq: 330, duration: 0.12, gain: 0.14, delay: 0.14 });
    return this._playTone({ type: 'square', startFreq: 262, duration: 0.24, gain: 0.16, delay: 0.28 });
  }

  playLevelUp() {
    this._playTone({ type: 'triangle', startFreq: 523.25, duration: 0.08, gain: 0.16, delay: 0 });
    this._playTone({ type: 'triangle', startFreq: 659.25, duration: 0.08, gain: 0.16, delay: 0.08 });
    this._playTone({ type: 'triangle', startFreq: 783.99, duration: 0.09, gain: 0.17, delay: 0.16 });
    return this._playTone({ type: 'triangle', startFreq: 1046.5, duration: 0.2, gain: 0.19, delay: 0.25 });
  }

  playRankPromotion() {
    this._playTone({ type: 'square', startFreq: 523.25, duration: 0.09, gain: 0.15, delay: 0 });
    this._playTone({ type: 'square', startFreq: 659.25, duration: 0.09, gain: 0.15, delay: 0.09 });
    this._playTone({ type: 'square', startFreq: 783.99, duration: 0.09, gain: 0.16, delay: 0.18 });
    this._playTone({ type: 'triangle', startFreq: 1046.5, duration: 0.12, gain: 0.18, delay: 0.27 });
    return this._playTone({ type: 'triangle', startFreq: 1318.51, duration: 0.26, gain: 0.2, delay: 0.39 });
  }
}
