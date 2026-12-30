/**
 * BossCinematicSystem (v1.14.0)
 * Data-driven, snapshot-based boss cinematic presentation for all 20 Modern bosses:
 * - Entrance portal (portal_frost, portal_inferno, portal_shadow, portal_cosmic, portal_temporal, portal_prismatic)
 * - Phase transformation (transformation_lightning, transformation_shockwave, dimensional_fracture)
 * - Defeat sequence (defeat_armor_shards, defeat_cosmic_burst, defeat_disintegration)
 *
 * Guarantees:
 * - Never re-emits boss:defeated, boss:phase, or level:completed (zero duplicate rewards).
 * - Independent of deleted/inactive boss entities (uses immutable visual snapshots).
 * - Idempotent skip(), clean reset(), balanced ctx.save()/restore().
 */

export const CINEMATIC_VFX_PATHS = Object.freeze({
  portal_frost: './assets/modern/vfx/cinematics/portal_frost.png',
  portal_inferno: './assets/modern/vfx/cinematics/portal_inferno.png',
  portal_shadow: './assets/modern/vfx/cinematics/portal_shadow.png',
  portal_cosmic: './assets/modern/vfx/cinematics/portal_cosmic.png',
  portal_temporal: './assets/modern/vfx/cinematics/portal_temporal.png',
  portal_prismatic: './assets/modern/vfx/cinematics/portal_prismatic.png',
  transformation_lightning: './assets/modern/vfx/cinematics/transformation_lightning.png',
  transformation_shockwave: './assets/modern/vfx/cinematics/transformation_shockwave.png',
  dimensional_fracture: './assets/modern/vfx/cinematics/dimensional_fracture.png',
  defeat_armor_shards: './assets/modern/vfx/cinematics/defeat_armor_shards.png',
  defeat_cosmic_burst: './assets/modern/vfx/cinematics/defeat_cosmic_burst.png',
  defeat_disintegration: './assets/modern/vfx/cinematics/defeat_disintegration.png',
});

export const BOSS_CINEMATIC_THEME_MAP = Object.freeze({
  laufey: { portal: 'portal_frost', phase: 'transformation_lightning', defeat: 'defeat_armor_shards' },
  grandmaster: { portal: 'portal_prismatic', phase: 'transformation_shockwave', defeat: 'defeat_cosmic_burst' },
  'high-evolutionary': { portal: 'portal_prismatic', phase: 'transformation_shockwave', defeat: 'defeat_armor_shards' },
  ronan: { portal: 'portal_cosmic', phase: 'transformation_shockwave', defeat: 'defeat_armor_shards' },
  hela: { portal: 'portal_shadow', phase: 'transformation_lightning', defeat: 'defeat_disintegration' },
  surtur: { portal: 'portal_inferno', phase: 'transformation_shockwave', defeat: 'defeat_cosmic_burst' },
  ego: { portal: 'portal_cosmic', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  gorr: { portal: 'portal_shadow', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  galactus: { portal: 'portal_cosmic', phase: 'dimensional_fracture', defeat: 'defeat_cosmic_burst' },
  arishem: { portal: 'portal_cosmic', phase: 'transformation_shockwave', defeat: 'defeat_cosmic_burst' },
  thanos: { portal: 'portal_prismatic', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  dormammu: { portal: 'portal_shadow', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  ultron: { portal: 'portal_inferno', phase: 'transformation_lightning', defeat: 'defeat_armor_shards' },
  kang: { portal: 'portal_temporal', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  doom: { portal: 'portal_prismatic', phase: 'dimensional_fracture', defeat: 'defeat_cosmic_burst' },
  'nexus-sentinel': { portal: 'portal_prismatic', phase: 'dimensional_fracture', defeat: 'defeat_armor_shards' },
  'omega-architect': { portal: 'portal_inferno', phase: 'transformation_lightning', defeat: 'defeat_armor_shards' },
  'chronos-prime': { portal: 'portal_temporal', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  'void-sovereign': { portal: 'portal_shadow', phase: 'dimensional_fracture', defeat: 'defeat_disintegration' },
  'eternal-origin': { portal: 'portal_cosmic', phase: 'transformation_shockwave', defeat: 'defeat_cosmic_burst' },
});

export function getBossCinematicProfile(bossIdOrStyle) {
  const key = String(bossIdOrStyle || '').toLowerCase();
  if (BOSS_CINEMATIC_THEME_MAP[key]) return BOSS_CINEMATIC_THEME_MAP[key];
  for (const [k, v] of Object.entries(BOSS_CINEMATIC_THEME_MAP)) {
    if (key.includes(k)) return v;
  }
  return {
    portal: 'portal_cosmic',
    phase: 'transformation_shockwave',
    defeat: 'defeat_cosmic_burst',
  };
}

export class BossCinematicSystem {
  constructor({ enabled = true, skipSeen = false, intensity = 'medium' } = {}) {
    this.enabled = enabled;
    this.skipSeen = skipSeen;
    this.intensity = intensity; // 'low' | 'medium' | 'high'
    this.seenBosses = new Set();
    this.reset();
  }

  reset() {
    this.active = null; // { type: 'entrance'|'phase'|'defeat', bossKey, x, y, width, height, timer, maxTimer, profile, skipped }
    this.time = 0;
  }

  configure({ enabled, skipSeen, intensity } = {}) {
    if (typeof enabled === 'boolean') this.enabled = enabled;
    if (typeof skipSeen === 'boolean') this.skipSeen = skipSeen;
    if (typeof intensity === 'string') this.intensity = intensity;
  }

  isPlaying() {
    return Boolean(this.active && this.active.timer > 0);
  }

  triggerEntrance(boss) {
    if (!this.enabled || !boss) return false;
    const key = boss.bossStyle || boss.id || boss.name || 'boss';
    if (this.skipSeen && this.seenBosses.has(key)) return false;
    this.seenBosses.add(key);

    this.active = {
      type: 'entrance',
      bossKey: key,
      name: boss.name || 'Boss',
      x: Number.isFinite(boss.entryX) ? boss.entryX : (Number.isFinite(boss.x) ? boss.x : 780),
      y: Number.isFinite(boss.y) ? boss.y : 270,
      width: boss.width || 160,
      height: boss.height || 160,
      timer: 1.8,
      maxTimer: 1.8,
      profile: getBossCinematicProfile(key),
      skipped: false,
    };
    return true;
  }

  triggerPhase(boss, phaseIndex = 1) {
    if (!this.enabled || !boss) return false;
    const key = boss.bossStyle || boss.id || boss.name || 'boss';
    this.active = {
      type: 'phase',
      bossKey: key,
      phaseIndex,
      x: Number.isFinite(boss.x) ? boss.x : 760,
      y: Number.isFinite(boss.y) ? boss.y : 270,
      width: boss.width || 160,
      height: boss.height || 160,
      timer: 0.95,
      maxTimer: 0.95,
      profile: getBossCinematicProfile(key),
      skipped: false,
    };
    return true;
  }

  triggerDefeat(boss) {
    if (!this.enabled || !boss) return false;
    const key = boss.bossStyle || boss.id || boss.name || 'boss';
    this.active = {
      type: 'defeat',
      bossKey: key,
      x: Number.isFinite(boss.x) ? boss.x : 760,
      y: Number.isFinite(boss.y) ? boss.y : 270,
      width: boss.width || 160,
      height: boss.height || 160,
      timer: 1.45,
      maxTimer: 1.45,
      profile: getBossCinematicProfile(key),
      skipped: false,
    };
    return true;
  }

  skip() {
    if (!this.active || this.active.skipped) return false;
    this.active.skipped = true;
    this.active.timer = 0;
    this.active = null;
    return true;
  }

  update(dt, { paused = false } = {}) {
    if (paused) return;
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));
    this.time += safeDt;
    if (!this.active) return;
    this.active.timer -= safeDt;
    if (this.active.timer <= 0) {
      this.active = null;
    }
  }

  _img(assetManager, key) {
    const path = CINEMATIC_VFX_PATHS[key];
    if (!path) return null;
    const img = assetManager?.get?.(path);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  render(ctx, assetManager, { reducedEffects = false } = {}) {
    if (!ctx || !this.active || this.active.timer <= 0) return;

    const fx = this.active;
    const maxT = Math.max(0.01, fx.maxTimer);
    const progress = Math.max(0, Math.min(1, 1 - fx.timer / maxT));
    const fadeIn = Math.min(1, progress * 4);
    const fadeOut = Math.min(1, (1 - progress) * 3.5);
    const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    const low = reducedEffects || this.intensity === 'low';
    const baseSize = Math.max(180, Math.max(fx.width, fx.height) * 1.65);

    ctx.save();
    try {
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(fx.x, fx.y);

      if (fx.type === 'entrance') {
        const portalImg = this._img(assetManager, fx.profile.portal);
        const scale = 0.45 + Math.sin(progress * Math.PI) * 0.72;
        const size = baseSize * scale;
        ctx.globalAlpha = alpha * (low ? 0.65 : 0.92);
        if (!low) ctx.rotate(this.time * 1.15);
        if (portalImg) {
          ctx.drawImage(portalImg, -size / 2, -size / 2, size, size);
        }
      } else if (fx.type === 'phase') {
        const phaseImg = this._img(assetManager, fx.profile.phase);
        const shockImg = this._img(assetManager, 'transformation_shockwave');
        const size = baseSize * (0.65 + progress * 0.9);
        ctx.globalAlpha = alpha * (low ? 0.6 : 0.95);
        if (phaseImg) {
          ctx.save();
          if (!low) ctx.rotate(progress * 0.9);
          ctx.drawImage(phaseImg, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
        if (shockImg && !low) {
          const s2 = baseSize * (0.5 + progress * 1.35);
          ctx.globalAlpha = alpha * 0.7;
          ctx.drawImage(shockImg, -s2 / 2, -s2 / 2, s2, s2);
        }
      } else if (fx.type === 'defeat') {
        const burstImg = this._img(assetManager, 'defeat_cosmic_burst');
        const shardsImg = this._img(assetManager, fx.profile.defeat);
        const disintImg = this._img(assetManager, 'defeat_disintegration');

        const sBurst = baseSize * (0.55 + progress * 1.45);
        if (burstImg) {
          ctx.globalAlpha = alpha * (low ? 0.65 : 0.95);
          ctx.drawImage(burstImg, -sBurst / 2, -sBurst / 2, sBurst, sBurst);
        }
        if (shardsImg) {
          const sShards = baseSize * (0.7 + progress * 1.2);
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          if (!low) ctx.rotate(progress * 1.35);
          ctx.drawImage(shardsImg, -sShards / 2, -sShards / 2, sShards, sShards);
          ctx.restore();
        }
        if (disintImg && !low) {
          const sDis = baseSize * (0.8 + progress * 0.9);
          ctx.globalAlpha = alpha * 0.7;
          ctx.drawImage(disintImg, -sDis / 2, -sDis / 2, sDis, sDis);
        }
      }
    } finally {
      ctx.restore();
    }
  }
}
