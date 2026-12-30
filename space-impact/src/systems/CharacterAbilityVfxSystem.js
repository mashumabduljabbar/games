/**
 * CharacterAbilityVfxSystem (v1.13.0)
 * Modular, PNG-backed visual effects renderer for all 7 playable characters'
 * Special Skills and Ultimates. Reuses existing high-res VFX & Shield PNGs
 * without placeholders, with activation, attack, impact, and fade-out phases.
 */

const VFX_ASSETS = Object.freeze({
  lightning: './assets/modern/vfx/lightning_bolt.png',
  missile: './assets/modern/vfx/mechanical_missile.png',
  cosmicBeam: './assets/modern/vfx/cosmic_beam.png',
  temporalRift: './assets/modern/vfx/temporal_rift.png',
  gravitySingularity: './assets/modern/vfx/gravity_singularity.png',
  energyShockwave: './assets/modern/vfx/energy_shockwave.png',
  cosmicOrb: './assets/modern/vfx/cosmic_orb.png',
  shieldCosmic: './assets/modern/vfx/shields/shield_cosmic.png',
  shieldTemporal: './assets/modern/vfx/shields/shield_temporal.png',
  shieldReality: './assets/modern/vfx/shields/shield_reality.png',
  shieldImpact: './assets/modern/vfx/shields/shield_impact.png',
});

export class CharacterAbilityVfxSystem {
  constructor(assetManager = null) {
    this.assetManager = assetManager;
    this.time = 0;
  }

  _img(path) {
    const img = this.assetManager?.get?.(path);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  update(dt) {
    this.time += Math.min(0.05, Math.max(0, dt || 0));
  }

  render(ctx, { effects = [], player = null, characterCombat = null, reducedEffects = false } = {}) {
    if (!ctx) return;

    // 1. Render active sustained skill auras/fields (Binary Charge, Time Distortion, Reality Manipulation, Gravity Pulse, Radiant Surge)
    if (characterCombat?.isCharacterActive?.() && characterCombat.skillActiveRemaining > 0 && player?.active) {
      const skillId = characterCombat.profile?.specialSkill?.id;
      const maxDur = Math.max(0.1, characterCombat.profile?.specialSkill?.duration || 4);
      const ratio = Math.max(0, Math.min(1, characterCombat.skillActiveRemaining / maxDur));
      const fade = Math.min(1, characterCombat.skillActiveRemaining * 2.5);

      ctx.save();
      if (skillId === 'binary-charge') {
        this._renderAura(ctx, player.x, player.y, 46, VFX_ASSETS.shieldCosmic, '#facc15', fade, reducedEffects);
      } else if (skillId === 'radiant-surge') {
        this._renderAura(ctx, player.x, player.y, 50, VFX_ASSETS.shieldCosmic, '#fde047', fade, reducedEffects);
      } else if (skillId === 'time-distortion') {
        const radius = characterCombat.profile.specialSkill.fieldRadius || 340;
        this._renderField(ctx, player.x + 120, player.y, radius * 0.45, VFX_ASSETS.temporalRift, '#4ade80', fade * 0.72, reducedEffects);
      } else if (skillId === 'reality-manipulation') {
        const radius = characterCombat.profile.specialSkill.fieldRadius || 280;
        this._renderField(ctx, player.x + 180, player.y, radius * 0.48, VFX_ASSETS.shieldReality, '#c084fc', fade * 0.8, reducedEffects);
      } else if (skillId === 'gravity-pulse') {
        const radius = characterCombat.profile.specialSkill.fieldRadius || 260;
        this._renderField(ctx, player.x + 180, player.y, radius * 0.48, VFX_ASSETS.gravitySingularity, '#a855f7', fade * 0.85, reducedEffects);
      }
      ctx.restore();
      void ratio;
    }

    // 2. Render transient activeVisualEffects (chain-lightning, missile-launch, ultimate-wave, etc.)
    if (!Array.isArray(effects) || effects.length === 0) return;

    for (const fx of effects) {
      if (!fx || fx.timer <= 0) continue;
      const maxT = Math.max(0.01, fx.maxTimer || 0.5);
      const progress = Math.max(0, Math.min(1, 1 - fx.timer / maxT));
      const alpha = Math.max(0, Math.min(1, fx.timer / Math.min(0.28, maxT)));

      ctx.save();
      if (fx.type === 'chain-lightning') {
        this._renderChainLightning(ctx, fx, alpha, reducedEffects);
      } else if (fx.type === 'missile-launch') {
        this._renderMissileLaunch(ctx, fx, progress, alpha);
      } else if (fx.type === 'ultimate-wave') {
        this._renderUltimate(ctx, fx, progress, alpha, reducedEffects);
      } else if (fx.type === 'skill-activation') {
        this._renderActivationBurst(ctx, fx, progress, alpha);
      }
      ctx.restore();
    }
  }

  _renderAura(ctx, x, y, radius, assetPath, color, alpha, reducedEffects) {
    const pulse = reducedEffects ? 1 : 0.94 + Math.sin(this.time * 9) * 0.08;
    const r = radius * pulse;
    const img = this._img(assetPath);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.72 * alpha;
    if (img) {
      ctx.translate(x, y);
      if (!reducedEffects) ctx.rotate(this.time * 1.1);
      ctx.drawImage(img, -r, -r, r * 2, r * 2);
    } else {
      const grad = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.7, color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderField(ctx, x, y, radius, assetPath, color, alpha, reducedEffects) {
    const img = this._img(assetPath);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    if (img) {
      ctx.translate(x, y);
      if (!reducedEffects) ctx.rotate(this.time * 0.85);
      const size = radius * 2;
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _renderChainLightning(ctx, fx, alpha, reducedEffects) {
    const pts = fx.points || [];
    if (pts.length < 2) return;
    const boltImg = this._img(VFX_ASSETS.lightning);
    const impactImg = this._img(VFX_ASSETS.shieldImpact);

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.x, a.y);
      ctx.rotate(angle);
      if (boltImg) {
        ctx.drawImage(boltImg, 0, -24, dist, 48);
      } else {
        ctx.strokeStyle = fx.color || '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const segs = reducedEffects ? 2 : 5;
        for (let s = 1; s < segs; s += 1) {
          const t = s / segs;
          const jitter = Math.sin(this.time * 40 + s * 3.1 + i) * 10;
          ctx.lineTo(dist * t, jitter);
        }
        ctx.lineTo(dist, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Impact flash at each target node
      if (impactImg) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(impactImg, b.x - 28, b.y - 28, 56, 56);
        ctx.restore();
      }
    }
  }

  _renderMissileLaunch(ctx, fx, progress, alpha) {
    const img = this._img(VFX_ASSETS.shieldImpact);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.8;
    const size = 36 + progress * 34;
    if (img) {
      ctx.drawImage(img, fx.x - size / 2, fx.y - size / 2, size, size);
    }
  }

  _renderActivationBurst(ctx, fx, progress, alpha) {
    const img = this._img(VFX_ASSETS.energyShockwave);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.75;
    const size = 48 + progress * 90;
    if (img) {
      ctx.drawImage(img, fx.x - size / 2, fx.y - size / 2, size, size);
    }
  }

  _renderUltimate(ctx, fx, progress, alpha, reducedEffects) {
    const ultId = fx.ultimateId || 'generic';
    ctx.globalCompositeOperation = 'lighter';

    if (ultId === 'unibeam-overload') {
      // Concentrated chest beam stretching right across the arena
      const beamImg = this._img(VFX_ASSETS.cosmicBeam);
      const beamH = (74 + Math.sin(this.time * 28) * 10) * (1 - progress * 0.3);
      ctx.globalAlpha = alpha;
      if (beamImg) {
        ctx.drawImage(beamImg, fx.x, fx.y - beamH / 2, 920, beamH);
      } else {
        ctx.fillStyle = fx.color || '#fbbf24';
        ctx.fillRect(fx.x, fx.y - beamH / 3, 920, (beamH * 2) / 3);
      }
      return;
    }

    if (ultId === 'bifrost-thunderstorm') {
      const boltImg = this._img(VFX_ASSETS.lightning);
      const waveImg = this._img(VFX_ASSETS.energyShockwave);
      const r = 60 + progress * 460;
      ctx.globalAlpha = alpha * 0.85;
      if (waveImg) {
        ctx.drawImage(waveImg, fx.x - r, fx.y - r, r * 2, r * 2);
      }
      if (boltImg && !reducedEffects) {
        for (let i = 0; i < 4; i += 1) {
          const bx = 220 + i * 180;
          ctx.drawImage(boltImg, bx - 44, 0, 88, 540);
        }
      }
      return;
    }

    // Expanding signature wave for Binary Explosion, Temporal Collapse, Reality Collapse, Void Collapse, Eternal Flare
    const assetByUlt = {
      'binary-explosion': VFX_ASSETS.cosmicOrb,
      'temporal-collapse': VFX_ASSETS.temporalRift,
      'reality-collapse': VFX_ASSETS.shieldReality,
      'void-collapse': VFX_ASSETS.gravitySingularity,
      'eternal-flare': VFX_ASSETS.energyShockwave,
    };
    const img = this._img(assetByUlt[ultId] || VFX_ASSETS.energyShockwave);
    const radius = 50 + progress * 520;
    ctx.globalAlpha = alpha * 0.9;
    if (img) {
      ctx.translate(fx.x, fx.y);
      if (!reducedEffects) ctx.rotate(progress * Math.PI * 1.2);
      ctx.drawImage(img, -radius, -radius, radius * 2, radius * 2);
    } else {
      ctx.strokeStyle = fx.color || '#38bdf8';
      ctx.lineWidth = 8 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
