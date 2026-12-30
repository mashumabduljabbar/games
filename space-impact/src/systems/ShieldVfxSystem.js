import { MODERN_ASSETS_MANIFEST } from '../config/assets.config.js';

/**
 * Modular, object-pooled Shield VFX System (v1.12.3).
 * Renders all 12 transparent PNG Shield VFX assets from AssetManager proportional to each unit
 * (horizontal for ships, vertical for humanoid characters), with Formation, Regeneration,
 * Impact, and Break/Expiration animations, plus thematic Boss Shields.
 */

export const BOSS_SHIELD_THEMES = Object.freeze({
  ice: { primary: '#7dd3fc', secondary: '#e0f2fe', glow: '#38bdf8', label: 'Ice Shield' },
  fire: { primary: '#f97316', secondary: '#fef08a', glow: '#ef4444', label: 'Fire Shield' },
  cosmic: { primary: '#c084fc', secondary: '#f0abfc', glow: '#a855f7', label: 'Cosmic Shield' },
  mechanical: { primary: '#38bdf8', secondary: '#bae6fd', glow: '#0ea5e9', label: 'Mechanical Shield' },
  temporal: { primary: '#2dd4bf', secondary: '#99f6e4', glow: '#14b8a6', label: 'Temporal Shield' },
  reality: { primary: '#f43f5e', secondary: '#fde047', glow: '#e11d48', label: 'Reality Shield' },
});

const QUALITY_SHIELD_CAPS = Object.freeze({
  low: { hexRings: 0, sparks: 6, shards: 6, wave: false },
  medium: { hexRings: 1, sparks: 12, shards: 10, wave: true },
  high: { hexRings: 2, sparks: 18, shards: 14, wave: true },
});

export class ShieldVfxSystem {
  constructor() {
    this.formationTimer = 0;
    this.formationDuration = 0.45;
    this.regenTimer = 0;
    this.regenDuration = 0.4;
    this.impacts = Array.from({ length: 6 }, () => ({
      active: false, x: 0, y: 0, angle: 0, timer: 0, maxTimer: 0.36, color: '#22d3ee',
    }));
    this.sparks = Array.from({ length: 32 }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.35, size: 3, color: '#67e8f9',
    }));
    this.shards = Array.from({ length: 18 }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, life: 0, maxLife: 0.55, size: 8, color: '#22d3ee',
    }));
  }

  getUnitShieldRadii(player) {
    const hw = (player?.width || 48) / 2;
    const hh = (player?.height || 26) / 2;
    const isCharacter = player?.shipConfig?.type === 'character';
    if (isCharacter) {
      return { rx: Math.round(hw + 16), ry: Math.round(hh + 22) };
    }
    return { rx: Math.round(hw + 22), ry: Math.round(hh + 15) };
  }

  triggerFormation() {
    this.formationTimer = this.formationDuration;
  }

  triggerRegeneration() {
    this.regenTimer = this.regenDuration;
  }

  triggerImpact(playerX, playerY, hitX = null, hitY = null, color = '#67e8f9', quality = 'medium') {
    const caps = QUALITY_SHIELD_CAPS[quality] || QUALITY_SHIELD_CAPS.medium;
    const ix = Number.isFinite(hitX) ? hitX : playerX + 26;
    const iy = Number.isFinite(hitY) ? hitY : playerY;
    const angle = Math.atan2(iy - playerY, ix - playerX);

    const slot = this.impacts.find((s) => !s.active) || this.impacts[0];
    slot.active = true;
    slot.x = ix;
    slot.y = iy;
    slot.angle = angle;
    slot.timer = 0.36;
    slot.maxTimer = 0.36;
    slot.color = color;

    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < caps.sparks; i += 1) {
      const sp = this.sparks[i];
      if (sp.active) continue;
      const spread = angle + (Math.random() - 0.5) * 1.9;
      const spd = 90 + Math.random() * 170;
      sp.active = true;
      sp.x = ix;
      sp.y = iy;
      sp.vx = Math.cos(spread) * spd;
      sp.vy = Math.sin(spread) * spd;
      sp.life = 0.22 + Math.random() * 0.18;
      sp.maxLife = sp.life;
      sp.size = 2.5 + Math.random() * 2.5;
      sp.color = color;
      spawned += 1;
    }
  }

  triggerBreak(x, y, rx = 44, ry = 28, color = '#22d3ee', quality = 'medium') {
    const caps = QUALITY_SHIELD_CAPS[quality] || QUALITY_SHIELD_CAPS.medium;
    let spawned = 0;
    for (let i = 0; i < this.shards.length && spawned < caps.shards; i += 1) {
      const sh = this.shards[i];
      if (sh.active) continue;
      const a = (Math.PI * 2 * spawned) / Math.max(1, caps.shards) + (Math.random() - 0.5) * 0.25;
      const spd = 75 + Math.random() * 125;
      sh.active = true;
      sh.x = x + Math.cos(a) * rx * 0.85;
      sh.y = y + Math.sin(a) * ry * 0.85;
      sh.vx = Math.cos(a) * spd;
      sh.vy = Math.sin(a) * spd;
      sh.rot = a;
      sh.vrot = (Math.random() - 0.5) * 7;
      sh.life = 0.45 + Math.random() * 0.15;
      sh.maxLife = sh.life;
      sh.size = 7 + Math.random() * 5;
      sh.color = color;
      spawned += 1;
    }
  }

  update(dt) {
    if (this.formationTimer > 0) this.formationTimer = Math.max(0, this.formationTimer - dt);
    if (this.regenTimer > 0) this.regenTimer = Math.max(0, this.regenTimer - dt);

    for (let i = 0; i < this.impacts.length; i += 1) {
      const imp = this.impacts[i];
      if (!imp.active) continue;
      imp.timer -= dt;
      if (imp.timer <= 0) imp.active = false;
    }
    for (let i = 0; i < this.sparks.length; i += 1) {
      const sp = this.sparks[i];
      if (!sp.active) continue;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) sp.active = false;
    }
    for (let i = 0; i < this.shards.length; i += 1) {
      const sh = this.shards[i];
      if (!sh.active) continue;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.vrot * dt;
      sh.life -= dt;
      if (sh.life <= 0) sh.active = false;
    }
  }

  _drawHexCell(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  renderPlayerShield(ctx, player, time = 0, quality = 'medium', assetManager = null) {
    if (!player || player.shieldTimer <= 0) return;
    const caps = QUALITY_SHIELD_CAPS[quality] || QUALITY_SHIELD_CAPS.medium;
    const { rx, ry } = this.getUnitShieldRadii(player);
    const lowWarn = player.shieldTimer <= 3;
    const warnBlink = lowWarn ? 0.55 + 0.45 * Math.sin(time * 18) : 1;

    const formProg = this.formationTimer > 0 ? 1 - this.formationTimer / this.formationDuration : 1;
    const scale = 0.65 + 0.35 * formProg;
    const drawRx = rx * scale;
    const drawRy = ry * scale;

    const surfaceImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.energy_surface);
    const hexImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.hex_pattern);
    const actImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.activation);
    const regenImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.regeneration);

    ctx.save();
    if (surfaceImg) {
      ctx.globalAlpha = (0.8 + 0.14 * Math.sin(time * 5)) * warnBlink;
      ctx.drawImage(surfaceImg, -drawRx, -drawRy, drawRx * 2, drawRy * 2);
    }
    if (hexImg && caps.hexRings > 0) {
      ctx.save();
      ctx.globalAlpha = (0.55 + 0.18 * Math.sin(time * 6)) * warnBlink;
      ctx.rotate(time * 0.35);
      ctx.drawImage(hexImg, -drawRx, -drawRy, drawRx * 2, drawRy * 2);
      ctx.restore();
    }
    if (actImg && this.formationTimer > 0) {
      ctx.globalAlpha = (this.formationTimer / this.formationDuration) * 0.95;
      ctx.drawImage(actImg, -drawRx * 1.15, -drawRy * 1.15, drawRx * 2.3, drawRy * 2.3);
    }
    if (regenImg && this.regenTimer > 0) {
      const rp = 1 - this.regenTimer / this.regenDuration;
      ctx.globalAlpha = (1 - rp) * 0.95;
      ctx.drawImage(regenImg, -drawRx * (1 + rp * 0.25), -drawRy * (1 + rp * 0.25), drawRx * 2 * (1 + rp * 0.25), drawRy * 2 * (1 + rp * 0.25));
    }
    if (lowWarn || !surfaceImg) {
      ctx.strokeStyle = lowWarn ? '#fbbf24' : '#22d3ee';
      ctx.lineWidth = lowWarn ? 2.8 : 2.0;
      ctx.globalAlpha = 0.8 * warnBlink;
      ctx.beginPath();
      ctx.ellipse(0, 0, drawRx, drawRy, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderWorldEffects(ctx, assetManager = null) {
    const impactImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.impact);
    const breakImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.break);
    ctx.save();
    for (let i = 0; i < this.impacts.length; i += 1) {
      const imp = this.impacts[i];
      if (!imp.active) continue;
      const p = 1 - imp.timer / imp.maxTimer;
      ctx.globalAlpha = Math.max(0, 1 - p);
      if (impactImg) {
        const sz = 54 + p * 44;
        ctx.drawImage(impactImg, imp.x - sz / 2, imp.y - sz / 2, sz, sz);
      } else {
        ctx.strokeStyle = imp.color;
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, 10 + p * 34, imp.angle - 0.9, imp.angle + 0.9);
        ctx.stroke();
      }
    }

    for (let i = 0; i < this.sparks.length; i += 1) {
      const sp = this.sparks[i];
      if (!sp.active) continue;
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.fillRect(sp.x - sp.size / 2, sp.y - sp.size / 2, sp.size, sp.size);
    }

    for (let i = 0; i < this.shards.length; i += 1) {
      const sh = this.shards[i];
      if (!sh.active) continue;
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.globalAlpha = Math.max(0, sh.life / sh.maxLife);
      if (breakImg && i === 0) {
        ctx.drawImage(breakImg, -52, -52, 104, 104);
      } else {
        ctx.strokeStyle = sh.color;
        ctx.lineWidth = 1.8;
        this._drawHexCell(ctx, 0, 0, sh.size);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  renderBossShield(ctx, boss, time = 0, assetManager = null) {
    if (!boss || !boss.isShieldActive?.()) return;
    const themeKey = BOSS_SHIELD_THEMES[boss.shieldTheme] ? boss.shieldTheme : 'cosmic';
    const theme = BOSS_SHIELD_THEMES[themeKey];
    const rx = (boss.width || 110) * 0.85;
    const ry = (boss.height || 130) * 0.95;
    const shieldImg = assetManager?.get(MODERN_ASSETS_MANIFEST.shields?.[themeKey]);

    ctx.save();
    if (shieldImg) {
      ctx.globalAlpha = 0.82 + 0.14 * Math.sin(time * 7);
      ctx.drawImage(shieldImg, -rx, -ry, rx * 2, ry * 2);
    } else {
      ctx.strokeStyle = theme.primary;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.75 + 0.2 * Math.sin(time * 9);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
