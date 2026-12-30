import { BaseRenderer } from './BaseRenderer.js';
import { fitFontSize, wrapText, computeBossWarningLayout } from './CanvasTextHelper.js';
import { getVfxPathForAttack } from '../config/boss-attacks.config.js';
import { getBossPhaseConfig } from '../config/boss-phases.config.js';
import { ShieldVfxSystem } from '../systems/ShieldVfxSystem.js';
import { CharacterAbilityVfxSystem } from '../systems/CharacterAbilityVfxSystem.js';
import { BossCinematicSystem } from '../systems/BossCinematicSystem.js';
import { GAME_STATES } from '../core/GameState.js';
import { MODERN_ASSETS_MANIFEST } from '../config/assets.config.js';

const QUALITY_LIMITS = Object.freeze({
  low: { maxParticles: 36, glow: false, layers: 3 },
  medium: { maxParticles: 85, glow: true, layers: 6 },
  high: { maxParticles: 150, glow: true, layers: 6 },
});

export const ENVIRONMENT_THEME_MAP = Object.freeze({
  jotunheim: { world: 'frozen-world', nebula: 'nebula-blue' },
  sakaar: { world: 'scrapyard-world', nebula: 'nebula-warm' },
  counter_earth: { world: 'engineered-world', nebula: 'nebula-teal' },
  xandar: { world: 'orbital-city-world', nebula: 'nebula-blue' },
  asgard: { world: 'celestial-island', nebula: 'nebula-teal' },
  muspelheim: { world: 'volcanic-world', nebula: 'nebula-warm' },
  ego: { world: 'living-world', nebula: 'nebula-teal' },
  shadow_realm: { world: 'shadow-moon', nebula: 'nebula-violet' },
  knowhere: { world: 'asteroid-outpost', nebula: 'nebula-warm' },
  celestial_realm: { world: 'celestial-ring', nebula: 'nebula-blue' },
  titan: { world: 'ruined-world', nebula: 'nebula-warm' },
  dark_dimension: { world: 'dark-dimension-world', nebula: 'nebula-violet' },
  shattered_universe: { world: 'shattered-world', nebula: 'nebula-blue' },
  tva: { world: 'temporal-station', nebula: 'nebula-teal' },
  battleworld: { world: 'patchwork-world', nebula: 'nebula-warm' },
  fractured_nexus: { world: 'nexus-crystal-world', nebula: 'nebula-violet' },
  machine_dominion: { world: 'machine-world', nebula: 'nebula-warm' },
  eternity_rift: { world: 'eternity-rift', nebula: 'nebula-blue' },
  endless_void: { world: 'void-singularity', nebula: 'nebula-violet' },
  origin_cosmic: { world: 'origin-world', nebula: 'nebula-teal' },
});

export class ModernRenderer extends BaseRenderer {
  constructor(canvas, config, { quality = 'medium', screenShake = true, assetManager = null } = {}) {
    super(canvas, config);
    this.quality = QUALITY_LIMITS[quality] ? quality : 'medium';
    this.screenShakeEnabled = Boolean(screenShake);
    this.assetManager = assetManager;
    this.shieldVfx = new ShieldVfxSystem();
    this.abilityVfx = new CharacterAbilityVfxSystem(this.assetManager);
    this.bossCinematic = new BossCinematicSystem();
    this.time = 0;
    this.particles = [];
    this.shockwaves = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.scrollOffset = 0;
    this.muzzleFlashTimer = 0;
    this.lastPlayerY = config.player.startY;
    this.playerTilt = 0;
  }

  setQuality(quality) {
    if (quality === 'auto') {
      const cores = globalThis.navigator?.hardwareConcurrency || 4;
      const isNarrow = (globalThis.window?.innerWidth || 960) < 768;
      this.quality = cores <= 4 || isNarrow ? 'medium' : 'high';
    } else {
      this.quality = QUALITY_LIMITS[quality] ? quality : 'medium';
    }
    const limit = QUALITY_LIMITS[this.quality].maxParticles;
    if (this.particles.length > limit) {
      this.particles.length = limit;
    }
  }

  setScreenShake(enabled) {
    this.screenShakeEnabled = Boolean(enabled);
    if (!this.screenShakeEnabled) {
      this.shakeTimer = 0;
    }
  }

  triggerShake(intensity = 6, duration = 0.2) {
    if (!this.screenShakeEnabled) return;
    if (this.quality === 'low') intensity *= 0.4;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerMuzzleFlash() {
    this.muzzleFlashTimer = 0.06;
  }

  spawnExplosion(x, y, color = '#f97316', count = 14) {
    const limit = QUALITY_LIMITS[this.quality].maxParticles;
    const toSpawn = this.quality === 'low' ? Math.ceil(count * 0.4) : count;

    for (let i = 0; i < toSpawn && this.particles.length < limit; i += 1) {
      const angle = (Math.PI * 2 * i) / toSpawn + Math.random() * 0.4;
      const speed = 60 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }

    if (this.quality !== 'low') {
      this.shockwaves.push({ x, y, radius: 6, maxRadius: 48, color, life: 0.28, maxLife: 0.28 });
    }
  }

  updateBackground(dt) {
    super.updateBackground(dt);
    this.time = (this.time || 0) + dt;
    this.shieldVfx?.update(dt);
    this.abilityVfx?.update(dt);
    this.bossCinematic?.update(dt);
    this.scrollOffset += dt * 70;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.radius = sw.maxRadius * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
  }

  render(entityManager, gameState, systems = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const { scoreSystem, combatSystem, levelSystem } = systems;
    const level = levelSystem?.currentLevel;
    const palette = level?.palette || {
      spaceTop: '#050b18',
      spaceBottom: '#0f1c36',
      nebulaA: 'rgba(56, 189, 248, 0.16)',
      nebulaB: 'rgba(249, 115, 22, 0.14)',
      planet: '#38bdf8',
      planetRim: '#e0f2fe',
      structure: '#1e293b',
      particle: '#cbd5e1',
      accent: '#38bdf8',
    };

    ctx.imageSmoothingEnabled = true;
    ctx.save();
    try {
      // Clip rendering vertically to arena bounds while allowing seamless horizontal widescreen space overscan
      const clipLeft = Math.min(0, Number.isFinite(this.viewLeft) ? this.viewLeft : 0);
      const clipWidth = Math.max(this.logicalWidth, Number.isFinite(this.viewWidth) ? this.viewWidth : this.logicalWidth);
      if (typeof ctx.rect === 'function' && typeof ctx.clip === 'function') {
        ctx.beginPath();
        ctx.rect(clipLeft, 0, clipWidth, this.logicalHeight);
        ctx.clip();
      }

    if (this.shakeTimer > 0 && this.screenShakeEnabled) {
      const dx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    // 6-layer cosmic parallax background
    this._drawParallaxBackground(ctx, palette, level?.theme || 'jotunheim');

    // Environmental hazard indicator tint
    if (levelSystem?.hazardActiveTimer > 0) {
      ctx.fillStyle =
        level?.hazardType === 'frost_wave'
          ? 'rgba(125, 211, 252, 0.14)'
          : 'rgba(168, 85, 247, 0.14)';
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    // Power-ups (using Modern PNG icons)
    for (let i = 0; i < entityManager.powerUps.length; i += 1) {
      this._drawModernPowerUp(ctx, entityManager.powerUps[i]);
    }

    // Projectiles with modern glow
    for (let i = 0; i < entityManager.projectiles.length; i += 1) {
      this._drawModernProjectile(ctx, entityManager.projectiles[i]);
    }

    // Enemies (using themed Modern enemy PNG sprites)
    const activeTheme = level?.theme || 'jotunheim';
    for (let i = 0; i < entityManager.enemies.length; i += 1) {
      this._drawModernEnemy(ctx, entityManager.enemies[i], palette, activeTheme);
    }

    // Advanced Boss Rush Special Attack (Telegraph / Lightning Beam / Hazard)
    if (systems.advancedBossAttack) {
      this._drawAdvancedBossAttack(ctx, systems.advancedBossAttack, entityManager.boss);
    }

    // Boss
    if (entityManager.boss && entityManager.boss.active) {
      this._drawModernBoss(ctx, entityManager.boss);
    }

    // Original Milano/Benatar-inspired Modern Spaceship
    if (entityManager.player && entityManager.player.active) {
      const dy = entityManager.player.y - this.lastPlayerY;
      this.playerTilt = Math.max(-0.22, Math.min(0.22, dy * 0.035));
      this.lastPlayerY = entityManager.player.y;
      this._drawModernPlayer(ctx, entityManager.player);
    }

    // Shockwaves & Particles
    for (let i = 0; i < this.shockwaves.length; i += 1) {
      const sw = this.shockwaves[i];
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // World-space shield impacts, sparks & break shards
    if (this.shieldVfx) {
      this.shieldVfx.renderWorldEffects(ctx, this.assetManager);
    }
    if (this.abilityVfx && (systems.characterEffects?.length || systems.characterCombat?.skillActiveRemaining > 0)) {
      this.abilityVfx.render(ctx, {
        effects: systems.characterEffects || [],
        player: entityManager.player,
        characterCombat: systems.characterCombat || null,
        reducedEffects: this.quality === 'low',
      });
    }
    if (this.bossCinematic?.isPlaying()) {
      this.bossCinematic.render(ctx, this.assetManager, { reducedEffects: this.quality === 'low' });
    }

    // Mega Bomb shockwave flash
    if (combatSystem && combatSystem.megaBombFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.6, combatSystem.megaBombFlashTimer * 1.6).toFixed(2)})`;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    if (systems.levelSystem?.gameType === 'bossRush') {
      this._drawBossRushVariantBadge(ctx, systems.levelSystem, systems.bossRushVariant);
    }
    } finally {
      ctx.restore();
    }

    // Modern HUD + Active Power-Up HUD + Pickup Notification
    if (!gameState.is(GAME_STATES.IDLE) && entityManager.player) {
      this._drawModernHud(
        ctx,
        entityManager.player,
        entityManager.boss,
        scoreSystem,
        levelSystem,
        systems.bestScore || 0,
        systems.bossPhaseNotice || null,
        systems.pickupNotice || null
      );
    }

    // Cinematic overlays
    if (gameState.is(GAME_STATES.IDLE)) {
      this._drawOverlay(ctx, 'SPACE IMPACT: REBORN', 'MODE MODERN — GALACTIC & COSMIC CAMPAIGN');
    } else if (gameState.is(GAME_STATES.PAUSED)) {
      this._drawOverlay(ctx, 'JEDA', 'Tekan P, Escape, atau Lanjutkan');
    } else if (gameState.is(GAME_STATES.VICTORY)) {
      const score = scoreSystem ? scoreSystem.score : 0;
      this._drawOverlay(
        ctx,
        'MODERN CAMPAIGN SELESAI!',
        `Multiverse Terselamatkan! Skor Akhir: ${score}`
      );
    } else if (levelSystem && levelSystem.isEndingActive()) {
      this._drawCinematicEnding(ctx);
    } else if (levelSystem && levelSystem.isWarpActive()) {
      this._drawWarpJump(ctx, levelSystem);
    } else if (levelSystem && levelSystem.isIntroActive() && level) {
      this._drawCinematicIntro(ctx, level);
    } else if (levelSystem && levelSystem.isWarningActive() && level) {
      const count = Math.max(1, Math.ceil(levelSystem.warningTimer));
      this._drawBossWarning(ctx, level.boss, count);
    } else if (levelSystem && levelSystem.isClearActive() && level) {
      const sectorName = level.location || level.name || 'Sektor';
      this._drawOverlay(ctx, 'MISI SELESAI', `${sectorName} diamankan — Menuju sektor berikutnya`);
    }
  }

  _drawParallaxBackground(ctx, palette, theme) {
    const q = QUALITY_LIMITS[this.quality];
    const vLeft = Math.min(0, Number.isFinite(this.viewLeft) ? this.viewLeft : 0);
    const vWidth = Math.max(this.logicalWidth, Number.isFinite(this.viewWidth) ? this.viewWidth : this.logicalWidth);
    const vRight = vLeft + vWidth;

    // Layer 1: Deep space gradient (spans full widescreen viewport without black side bars)
    const grad = ctx.createLinearGradient(0, 0, 0, this.logicalHeight);
    grad.addColorStop(0, palette.spaceTop);
    grad.addColorStop(1, palette.spaceBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(vLeft, 0, vWidth, this.logicalHeight);

    // Layer 2: Distant stars
    for (let i = 0; i < this.stars.length; i += 1) {
      const s = this.stars[i];
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha.toFixed(2)})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    const envMap = ENVIRONMENT_THEME_MAP[theme] || ENVIRONMENT_THEME_MAP.jotunheim;
    const nebulaPath = MODERN_ASSETS_MANIFEST.environments?.[envMap.nebula];
    const worldPath = MODERN_ASSETS_MANIFEST.environments?.[envMap.world];
    const nebulaImg = nebulaPath ? this.assetManager?.get(nebulaPath) : null;
    const worldImg = worldPath ? this.assetManager?.get(worldPath) : null;

    // Layer 3: Nebula clouds (PNG sprite with soft alpha, no flat geometric ovals)
    if (q.layers >= 3 && nebulaImg) {
      const nx = (this.scrollOffset * 0.1) % (this.logicalWidth + 420);
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(nebulaImg, this.logicalWidth + 40 - nx, 32, 460, 260);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(nebulaImg, (this.logicalWidth * 1.35 - nx * 0.7) % (this.logicalWidth + 420) - 180, 250, 420, 240);
      ctx.restore();
    }

    if (q.layers < 6) return;

    // Layer 4: Cosmic Planet / World Structure (single proportional PNG per theme)
    const px = this.logicalWidth - ((this.scrollOffset * 0.06) % (this.logicalWidth + 320)) + 120;
    if (worldImg) {
      ctx.save();
      ctx.globalAlpha = 0.62;
      const wSize = 230;
      const aspect = worldImg.naturalWidth && worldImg.naturalHeight
        ? worldImg.naturalWidth / worldImg.naturalHeight
        : 1;
      const drawW = Math.round(wSize * Math.max(0.75, Math.min(1.5, aspect)));
      ctx.drawImage(worldImg, px - drawW / 2, 165 - wSize / 2, drawW, wSize);
      ctx.restore();
    }

    // Layer 5: Environmental structures (parallax mid-foreground across full widescreen span)
    ctx.fillStyle = palette.structure;
    ctx.globalAlpha = 0.55;
    const step = 120;
    const offset = (this.scrollOffset * 0.55) % step;
    const startX = Math.floor(vLeft / step) * step - step;
    for (let x = startX; x < vRight + step; x += step) {
      const sx = x - offset;
      if (theme === 'jotunheim') {
        // Ice crystal peaks
        ctx.beginPath();
        ctx.moveTo(sx, this.logicalHeight);
        ctx.lineTo(sx + 55, this.logicalHeight - 62);
        ctx.lineTo(sx + 110, this.logicalHeight);
        ctx.closePath();
        ctx.fill();
      } else if (theme === 'sakaar') {
        // Junkyard towers & arena silhouette
        ctx.fillRect(sx + 10, this.logicalHeight - 54, 34, 54);
        ctx.fillRect(sx + 56, this.logicalHeight - 36, 42, 36);
      } else {
        // Counter-Earth bio-lab domes
        ctx.beginPath();
        ctx.arc(sx + 60, this.logicalHeight, 44, Math.PI, 0);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Layer 6: Foreground atmospheric particles
    ctx.fillStyle = palette.particle;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 18; i += 1) {
      const fx = (this.logicalWidth - ((this.scrollOffset * 2.2 + i * 73) % (this.logicalWidth + 40)));
      const fy = ((i * 97 + this.scrollOffset * 0.4) % this.logicalHeight);
      ctx.fillRect(fx, fy, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }

  _drawModernPlayer(ctx, player) {
    if (player.invulnerableTimer > 0 && Math.floor(player.invulnerableTimer * 16) % 2 === 0) {
      return;
    }

    const { x, y, width, height } = player;
    const hw = width / 2;
    const hh = height / 2;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.playerTilt);

    const t = Number.isFinite(this.time) ? this.time : 0;
    const isCharacter = player.shipConfig?.type === 'character';

    if (!isCharacter) {
      // Dual plasma thrusters (ships only)
      const flameLen = player.speedBoostTimer > 0 ? 22 : 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-hw + 2, -9);
      ctx.lineTo(-hw - flameLen, -6);
      ctx.lineTo(-hw + 2, -3);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-hw + 2, 3);
      ctx.lineTo(-hw - flameLen, 6);
      ctx.lineTo(-hw + 2, 9);
      ctx.closePath();
      ctx.fill();
    } else {
      // Humanoid floating hover & energy aura (no ship engine exhaust)
      const hoverY = Math.sin(t * 6) * 2.5;
      ctx.translate(0, hoverY);
      const auraColor = player.shipConfig?.auraColor || '#38bdf8';
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 10);
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(-6, 0, player.width * 0.52, player.height * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      if (player.shipConfig?.capeColor) {
        const flutter = Math.sin(t * 14) * 4;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = player.shipConfig.capeColor;
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(-player.width * 0.65, -2 + flutter);
        ctx.lineTo(-player.width * 0.55, 12 + flutter);
        ctx.lineTo(-2, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    const shipSpritePath = player.shipConfig?.spritePath || MODERN_ASSETS_MANIFEST.starfighter;
    const starfighterImg =
      this.assetManager?.get(shipSpritePath) ||
      this.assetManager?.get(MODERN_ASSETS_MANIFEST.starfighter);
    if (starfighterImg) {
      // Draw Nano Banana retro-futuristic starfighter sprite aligned to player hitbox
      const drawW = width + 24;
      const drawH = height + 14;
      ctx.drawImage(starfighterImg, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      // Fallback aerodynamic hull when running headless / before image loads
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.lineTo(-hw + 2, -hh - 6);
      ctx.lineTo(-hw + 12, -4);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.lineTo(-hw + 2, hh + 6);
      ctx.lineTo(-hw + 12, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(hw + 4, 0);
      ctx.lineTo(hw - 12, -9);
      ctx.lineTo(-hw + 4, -10);
      ctx.lineTo(-hw, 0);
      ctx.lineTo(-hw + 4, 10);
      ctx.lineTo(hw - 12, 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-hw + 8, -3, width - 20, 6);

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.ellipse(6, 0, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Muzzle flash
    if (this.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(hw + 7, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Energy shield dome (v1.12.3 PNG-backed futuristic unit-proportional shield)
    if (player.shieldTimer > 0 && this.shieldVfx) {
      this.shieldVfx.renderPlayerShield(ctx, player, t, this.quality, this.assetManager);
    }
    if (player._shieldJustExpired && this.shieldVfx) {
      player._shieldJustExpired = false;
      const { rx, ry } = this.shieldVfx.getUnitShieldRadii(player);
      this.shieldVfx.triggerBreak(player.x, player.y, rx, ry, '#22d3ee', this.quality);
    }

    ctx.restore();
  }

  _drawModernEnemy(ctx, enemy, palette, theme = 'jotunheim') {
    const { x, y, width, height } = enemy;
    const hw = width / 2;
    const hh = height / 2;
    const bob = Math.sin((enemy.age || 0) * 5) * 2.5;

    ctx.save();
    ctx.translate(x, y + bob);

    const enemyGroup = MODERN_ASSETS_MANIFEST.enemies?.[theme] || MODERN_ASSETS_MANIFEST.enemies?.jotunheim;
    const spritePath = enemyGroup?.[enemy.type] || enemyGroup?.scout;
    const enemyImg = spritePath ? this.assetManager?.get(spritePath) : null;

    if (enemyImg) {
      const drawW = width + 14;
      const drawH = height + 12;
      ctx.drawImage(enemyImg, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.fillStyle = enemy.type === 'heavy' ? '#7c3aed' : enemy.type === 'striker' ? palette.accent : '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(-hw + 12, -hh);
      ctx.lineTo(hw, -hh * 0.6);
      ctx.lineTo(hw - 6, 0);
      ctx.lineTo(hw, hh * 0.6);
      ctx.lineTo(-hw + 12, hh);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _drawModernBoss(ctx, boss) {
    const { x, y, width, height } = boss;
    const hw = width / 2;
    const hh = height / 2;
    const anim = boss.animator ? boss.animator.getTransform(boss.currentPhaseIndex || 0) : {
      offsetX: 0, offsetY: 0, scale: 1, rotation: 0, damageFlash: false, phasePulse: false, auraIntensity: 0.35,
    };

    ctx.save();
    ctx.translate(x + anim.offsetX, y + anim.offsetY);
    ctx.rotate(anim.rotation);
    ctx.scale(anim.scale, anim.scale);

    // Data-driven phase visual transformation from BOSS_PHASE_REGISTRY (no hardcoded per-boss colors)
    const phaseCfg = getBossPhaseConfig(boss.id, boss.currentPhaseIndex || 0);
    const vp = phaseCfg?.visualProfile;
    const auraColor = vp?.auraColor || '#38bdf8';
    const auraIntensity = vp?.auraIntensity ?? anim.auraIntensity;
    const t = Number.isFinite(this.time) ? this.time : 0;

    if (QUALITY_LIMITS[this.quality].glow) {
      ctx.save();
      ctx.strokeStyle = auraColor;
      const pulseBoost = vp?.enragePulse ? 0.2 * Math.sin(t * 10) : 0;
      ctx.globalAlpha = Math.max(0.15, Math.min(0.95, (anim.phasePulse ? 0.9 : auraIntensity) + pulseBoost));
      ctx.lineWidth = vp?.enragePulse ? 4.5 : anim.phasePulse ? 5 : 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw + 28, hh + 34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Phase transition shockwave ring
      if (boss.phaseTransitionTimer > 0) {
        const ringR = hw + 38 + (1 - Math.min(1, boss.phaseTransitionTimer)) * 55;
        ctx.strokeStyle = vp?.crackColor || '#fef08a';
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const assetEntry = MODERN_ASSETS_MANIFEST.bosses[boss.bossStyle];
    const bossImg = assetEntry ? this.assetManager?.get(assetEntry.sprite) : null;

    if (bossImg) {
      // Imposing 42-48% arena height (~240px) while keeping fair inner hitbox
      const targetH = 240;
      const aspect = bossImg.naturalWidth && bossImg.naturalHeight
        ? bossImg.naturalWidth / bossImg.naturalHeight
        : 0.85;
      const targetW = targetH * aspect;
      if (Number.isFinite(targetW) && Number.isFinite(targetH) && targetW > 0 && targetH > 0) {
        ctx.drawImage(bossImg, -targetW / 2, -targetH / 2, targetW, targetH);
      }

      // Glowing armor cracks / energy arcs on evolved phases (Phase 2+)
      if (vp && vp.crackIntensity > 0 && QUALITY_LIMITS[this.quality].glow) {
        ctx.save();
        ctx.strokeStyle = vp.crackColor || auraColor;
        ctx.globalAlpha = Math.min(0.85, vp.crackIntensity * (0.7 + 0.3 * Math.sin(t * 9)));
        ctx.lineWidth = vp.enragePulse ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-targetW * 0.18, -targetH * 0.14);
        ctx.lineTo(-targetW * 0.04, 0);
        ctx.lineTo(-targetW * 0.14, targetH * 0.16);
        ctx.moveTo(targetW * 0.15, -targetH * 0.18);
        ctx.lineTo(targetW * 0.05, -targetH * 0.02);
        ctx.lineTo(targetW * 0.16, targetH * 0.12);
        ctx.stroke();
        ctx.restore();
      }

      if (anim.damageFlash) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 0, targetW * 0.42, targetH * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dev-only Visual Debug Mode (disabled in production unless ?debug=1 or __SPACE_IMPACT_DEBUG__ = true)
    const isDebug = Boolean(
      globalThis.__SPACE_IMPACT_DEBUG__ ||
      (globalThis.location && String(globalThis.location.search || '').includes('debug=1'))
    );
    if (isDebug) {
      ctx.strokeStyle = bossImg ? '#22c55e' : '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-hw, -hh, width, height);
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${bossImg ? 'LOADED' : 'FALLBACK'}: ${assetEntry?.sprite || 'unknown'}`,
        0,
        -hh - 8
      );
    }

    // Thematic Boss Shield (ONLY rendered when boss.isShieldActive() is explicitly true)
    if (boss.isShieldActive?.() && this.shieldVfx) {
      this.shieldVfx.renderBossShield(ctx, boss, t, this.assetManager);
    }

    ctx.restore();
  }

  _drawModernProjectile(ctx, proj) {
    ctx.save();
    if (QUALITY_LIMITS[this.quality].glow) {
      ctx.shadowColor = proj.color || '#38bdf8';
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = proj.color || '#38bdf8';
    ctx.fillRect(
      proj.x - proj.width / 2,
      proj.y - proj.height / 2,
      proj.width,
      proj.height
    );
    ctx.restore();
  }

  _drawModernPowerUp(ctx, item) {
    const iconPath = MODERN_ASSETS_MANIFEST.powerups[item.definition.id];
    const iconImg = iconPath ? this.assetManager?.get(iconPath) : null;
    if (iconImg) {
      const sz = 32;
      ctx.drawImage(iconImg, item.x - sz / 2, item.y - sz / 2, sz, sz);
    } else {
      this._drawPowerUp(ctx, item);
    }
  }

  _drawCinematicEnding(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 17, 0.92)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('SPACE IMPACT: REBORN — THE MULTIVERSE WAR', this.logicalWidth / 2, 165);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Battleworld telah runtuh. Sang penguasa multiverse telah dikalahkan.', this.logicalWidth / 2, 230);
    ctx.fillText('Di antara retakan ruang dan waktu, sebuah harapan baru muncul.', this.logicalWidth / 2, 264);
    ctx.fillText('Timeline multiverse kembali stabil. Perjalanan antariksa terus berlanjut.', this.logicalWidth / 2, 298);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillText('Tekan Spasi untuk melewati Cinematic Ending', this.logicalWidth / 2, 370);
    ctx.restore();
  }

  _drawWarpJump(ctx, levelSystem) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 10, 26, 0.82)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const y = (i * 23 + this.scrollOffset * 0.5) % this.logicalHeight;
      const x = ((i * 137 + this.scrollOffset * 14) % (this.logicalWidth + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 90, y);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText('WARP JUMP...', this.logicalWidth / 2, this.logicalHeight / 2 - 10);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillText('Menuju sektor berikutnya — Tekan Spasi untuk melewati', this.logicalWidth / 2, this.logicalHeight / 2 + 26);
    ctx.restore();
  }

  _drawModernHud(
    ctx,
    player,
    boss,
    scoreSystem,
    levelSystem,
    bestScore,
    bossPhaseNotice = null,
    pickupNotice = null
  ) {
    ctx.save();
    const vLeft = Math.max(-140, Math.min(0, Number.isFinite(this.viewLeft) ? this.viewLeft : 0));
    const vRight = Math.min(
      this.logicalWidth + 140,
      Math.max(this.logicalWidth, (Number.isFinite(this.viewLeft) ? this.viewLeft : 0) + (Number.isFinite(this.viewWidth) ? this.viewWidth : this.logicalWidth))
    );

    // Top-left panel (anchored to visible safe left edge)
    const leftX = Math.round(vLeft + 14);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.76)';
    ctx.fillRect(leftX, 12, 250, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Nyawa: ${player.lives}  |  Bom: ${player.bombs}`, leftX + 8, 30);

    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(leftX + 8, 40, 160, 12);
    ctx.fillStyle = hpRatio > 0.35 ? '#34d399' : '#f43f5e';
    ctx.fillRect(leftX + 8, 40, 160 * hpRatio, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(player.hp)}/${player.maxHp}`, leftX + 174, 50);

    // Top-right panel (placed cleanly below compact top-right toolbar even on 360px-tall phones)
    const rightPanelY = 76;
    const rightEdge = Math.round(vRight - 14);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.76)';
    ctx.fillRect(rightEdge - 246, rightPanelY, 246, 50);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px system-ui, sans-serif';
    const score = scoreSystem ? scoreSystem.score : 0;
    ctx.fillText(`Skor: ${score}  (HI: ${bestScore})`, rightEdge - 8, rightPanelY + 18);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 11px system-ui, sans-serif';
    const lvLabel = levelSystem?.currentLevel ? `${levelSystem.currentLevel.location} • ` : '';
    ctx.fillText(`${lvLabel}${player.getWeapon().label}`, rightEdge - 8, rightPanelY + 38);

    // Center: Boss HP Bar (Name, HP %, Phase, Enrage & Threshold Markers) OR Travel Progress Bar
    const barW = 340;
    const barX = (this.logicalWidth - barW) / 2;
    if (boss && boss.active) {
      const info = boss.getPhaseInfo();
      ctx.fillStyle = 'rgba(7, 11, 20, 0.86)';
      ctx.fillRect(barX - 8, 12, barW + 16, 48);
      ctx.textAlign = 'center';
      ctx.fillStyle = info.isEnrage ? '#facc15' : '#fb923c';
      ctx.font = '700 12px system-ui, sans-serif';
      const phaseTag = info.phaseName ? ` • ${info.phaseName}` : '';
      const enrageTag = info.isEnrage ? ' 🔥' : '';
      ctx.fillText(
        `${boss.name} • HP ${info.hpPercent}% • FASE ${info.current}/${info.total}${phaseTag}${enrageTag}`,
        this.logicalWidth / 2,
        26,
        barW + 8
      );
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, 36, barW, 12);
      ctx.fillStyle = info.isEnrage ? '#f59e0b' : '#f43f5e';
      ctx.fillRect(barX, 36, barW * (info.hpPercent / 100), 12);
      if (Array.isArray(info.thresholds)) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
        for (const th of info.thresholds) {
          if (th > 0 && th < 1) {
            ctx.fillRect(Math.round(barX + barW * th), 36, 2, 12);
          }
        }
      }

      if (bossPhaseNotice) {
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.fillText(bossPhaseNotice.text, this.logicalWidth / 2, 78);
      }
    } else if (levelSystem && levelSystem.isEscapeActive()) {
      const prog = levelSystem.getEscapeProgress();
      const pct = Math.round(prog * 100);
      const left = Math.ceil(levelSystem.escapeTimer);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
      ctx.fillRect(barX - 8, 12, barW + 16, 44);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillText(`PELARIAN BATTLEWORLD • PORTAL ${pct}% (${left} dtk)`, this.logicalWidth / 2, 26);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, 35, barW, 10);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(barX, 35, barW * prog, 10);
    } else if (levelSystem && levelSystem.active && levelSystem.gameType === 'campaign') {
      const prog = levelSystem.getTravelProgress();
      const pct = Math.round(prog * 100);
      const secs = Math.floor(levelSystem.elapsedTravelTime);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      const statusText =
        pct >= 80 ? 'BOSS MENDEKAT!' : `${levelSystem.currentLevel?.name || 'Level'} • ${mm}:${ss}`;

      ctx.fillStyle = 'rgba(7, 11, 20, 0.78)';
      ctx.fillRect(barX - 8, 12, barW + 16, 44);
      ctx.textAlign = 'center';
      ctx.fillStyle = pct >= 80 ? '#fbbf24' : '#e2e8f0';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(`${statusText}  (${pct}%)`, this.logicalWidth / 2, 26);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, 35, barW, 10);
      ctx.fillStyle = pct >= 80 ? '#f59e0b' : '#38bdf8';
      ctx.fillRect(barX, 35, barW * prog, 10);
    }

    // Active Timed Power-Ups & Shield Duration Indicator (top-left below HP panel — NEVER covered by D-Pad/Fire!)
    const activeBuffs = [];
    if (player.shieldTimer > 0) {
      activeBuffs.push({
        label: '🛡️ SHIELD',
        sec: player.shieldTimer,
        maxSec: Math.max(player.shieldMaxDuration || 12, player.shieldTimer),
        color: '#22d3ee',
      });
    }
    if (player.rapidFireTimer > 0) activeBuffs.push({ label: 'RAPID', sec: player.rapidFireTimer, maxSec: 12, color: '#fbbf24' });
    if (player.speedBoostTimer > 0) activeBuffs.push({ label: 'SPEED', sec: player.speedBoostTimer, maxSec: 12, color: '#60a5fa' });
    if (scoreSystem && scoreSystem.multiplierTimer > 0) {
      activeBuffs.push({ label: 'SKOR 2X', sec: scoreSystem.multiplierTimer, maxSec: 15, color: '#c084fc' });
    }
    let bx = Math.round(vLeft + 14);
    const by = 74;
    for (let i = 0; i < activeBuffs.length; i += 1) {
      const b = activeBuffs[i];
      const warn = b.sec <= 3;
      const ratio = Math.max(0, Math.min(1, b.sec / Math.max(1, b.maxSec)));
      ctx.fillStyle = warn ? 'rgba(180, 83, 9, 0.88)' : 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(bx, by, 108, 28);
      ctx.strokeStyle = warn ? '#fbbf24' : b.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 108, 28);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${b.label} ${Math.ceil(b.sec)}s`, bx + 54, by + 14);
      // Duration progress bar
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fillRect(bx + 6, by + 20, 96, 4);
      ctx.fillStyle = warn ? '#facc15' : b.color;
      ctx.fillRect(bx + 6, by + 20, Math.round(96 * ratio), 4);
      bx += 114;
    }

    // Pickup Notification toast (non-blocking)
    if (pickupNotice) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(this.logicalWidth / 2 - 150, 66, 300, 38);
      ctx.strokeStyle = pickupNotice.color || '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.logicalWidth / 2 - 150, 66, 300, 38);
      ctx.textAlign = 'center';
      ctx.fillStyle = pickupNotice.color || '#38bdf8';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(`${pickupNotice.title} — ${pickupNotice.detail}`, this.logicalWidth / 2, 89);
    }
    ctx.restore();
  }

  _drawCinematicIntro(ctx, level) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 17, 0.76)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = level.palette.accent;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`${level.chapter} — ${level.chapterTitle}`, this.logicalWidth / 2, 210);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 40px system-ui, sans-serif';
    const titleName = (level.name || 'MISI').toUpperCase();
    const locName = (level.location || level.subtitle || 'MULTIVERSE').toUpperCase();
    ctx.fillText(`${titleName} — ${locName}`, this.logicalWidth / 2, 258);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText(level.description, this.logicalWidth / 2, 298);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText('Tekan Spasi / Ketuk untuk melewati intro', this.logicalWidth / 2, 336);
    ctx.restore();
  }

  _drawBossWarning(ctx, bossCfg, countdown = 3) {
    const assetEntry = bossCfg ? MODERN_ASSETS_MANIFEST.bosses[bossCfg.bossStyle] : null;
    const portraitImg = assetEntry ? this.assetManager?.get(assetEntry.portrait) : null;
    const displayName = assetEntry?.displayName || bossCfg?.name || 'BOSS';
    const title = assetEntry?.title || 'ANCAMAN KOSMIK TERDETEKSI';
    const layout = computeBossWarningLayout({
      logicalWidth: this.logicalWidth,
      logicalHeight: this.logicalHeight,
      hasPortrait: Boolean(portraitImg),
    });

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(layout.box.x, layout.box.y, layout.box.w, layout.box.h);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(layout.box.x, layout.box.y, layout.box.w, layout.box.h);

    if (portraitImg && layout.portrait) {
      ctx.drawImage(portraitImg, layout.portrait.x, layout.portrait.y, layout.portrait.w, layout.portrait.h);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(layout.portrait.x, layout.portrait.y, layout.portrait.w, layout.portrait.h);
    }

    const { centerX, w: maxW, y: topY } = layout.textBox;
    ctx.textAlign = 'center';

    // Two-line warning header guaranteed to stay inside textBox
    ctx.fillStyle = '#ef4444';
    fitFontSize(ctx, 'PERINGATAN!', { maxWidth: maxW, maxFontSize: 24, minFontSize: 14 });
    ctx.fillText('PERINGATAN!', centerX, topY + 22, maxW);

    fitFontSize(ctx, 'MUSUH RAKSASA TERDETEKSI', { maxWidth: maxW, maxFontSize: 17, minFontSize: 11 });
    ctx.fillText('MUSUH RAKSASA TERDETEKSI', centerX, topY + 46, maxW);

    // Boss Name (dynamic font sizing)
    ctx.fillStyle = '#f8fafc';
    fitFontSize(ctx, displayName, { maxWidth: maxW, maxFontSize: 28, minFontSize: 16 });
    ctx.fillText(displayName, centerX, topY + 86, maxW);

    // Boss Title / Subtitle (wrapped up to 2 lines)
    ctx.fillStyle = '#38bdf8';
    fitFontSize(ctx, title, { maxWidth: maxW, maxFontSize: 15, minFontSize: 11, weight: '700' });
    const titleLines = wrapText(ctx, title, maxW, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, centerX, topY + 114 + idx * 18, maxW);
    });

    // Countdown
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText(`${countdown}`, centerX, topY + 188, maxW);
    ctx.restore();
  }

  _drawBossRushVariantBadge(ctx, levelSystem, variantId) {
    const isAdv = Boolean(levelSystem?.advancedBossRush);
    const isExp = Boolean(levelSystem?.expandedBossRush);
    const label = isAdv
      ? `⚡ ADVANCED BOSS RUSH (${isExp ? '20 BOSS' : '15 BOSS'})`
      : `STANDARD BOSS RUSH (${isExp ? '20 BOSS' : '15 BOSS'})`;
    ctx.save();
    ctx.font = '800 12px system-ui, sans-serif';
    const w = Math.min(280, Math.max(180, ctx.measureText(label).width + 22));
    const x = Math.round((this.logicalWidth - w) / 2);
    const y = 76;
    ctx.fillStyle = isAdv ? 'rgba(127, 29, 29, 0.85)' : 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = isAdv ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, w, 22);
    ctx.strokeRect(x, y, w, 22);
    ctx.fillStyle = isAdv ? '#fef08a' : '#bae6fd';
    ctx.textAlign = 'center';
    ctx.fillText(label, this.logicalWidth / 2, y + 15, w - 10);
    ctx.restore();
  }

  _drawAdvancedBossAttack(ctx, atk, boss) {
    if (!atk || !atk.spec) return;
    const { stage, hazardTop, hazardBottom, lockedY, spec } = atk;
    const bandH = Math.max(24, hazardBottom - hazardTop);
    const t = Number.isFinite(this.time) ? this.time : 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 14);

    ctx.save();
    // Clip all boss VFX strictly inside arena bounds
    ctx.beginPath();
    ctx.rect(0, 0, this.logicalWidth, this.logicalHeight);
    ctx.clip();

    if (stage === 'preparation') {
      if (boss && boss.active) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3 + pulse * 3;
        ctx.beginPath();
        ctx.arc(boss.x, boss.y, 44 + pulse * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ MENGISI ENERGI: ${spec.name}`, this.logicalWidth / 2, 114, 460);
    } else if (stage === 'warning') {
      // Subtle translucent telegraph zone so player ship & arena remain clearly visible
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.09 + pulse * 0.07).toFixed(2)})`;
      ctx.fillRect(0, hazardTop, this.logicalWidth, bandH);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(2, hazardTop, this.logicalWidth - 4, bandH);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fef2f2';
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚠️ HINDARI! ${spec.name}`, this.logicalWidth / 2, lockedY + 5, 520);
    } else if (stage === 'attack' || stage === 'recovery') {
      const fadeAlpha = stage === 'recovery' ? Math.max(0.05, Math.min(0.6, (atk.timer || 0) / Math.max(0.1, spec.recoveryDuration || 0.9))) : 1.0;
      const vfxPath = getVfxPathForAttack(spec);
      const vfxImg = this.assetManager?.get(vfxPath);
      const secPath = spec.secondaryVfxId ? getVfxPathForAttack({ vfxId: spec.secondaryVfxId }) : null;
      const secImg = secPath ? this.assetManager?.get(secPath) : null;
      const isBeam =
        spec.attackType === 'lightning_beam' ||
        spec.attackType === 'energy_laser' ||
        spec.attackType === 'rotating_beam';
      const isZone =
        spec.attackType === 'gravity_singularity' ||
        spec.attackType === 'portal_attack' ||
        spec.attackType === 'shockwave' ||
        spec.attackType === 'temporal_projectile';

      if (vfxImg) {
        if (isBeam) {
          // Tile beam texture proportionally along length axis (no extreme distortion) + origin flare
          const beamEnd = boss && boss.active ? Math.max(220, boss.x - 36) : this.logicalWidth;
          const tileW = Math.max(160, Math.round(bandH * 2.4));
          const scroll = (t * 480) % tileW;
          ctx.globalAlpha = (0.86 + pulse * 0.14) * fadeAlpha;
          for (let x = beamEnd - tileW + scroll; x > -tileW; x -= tileW * 0.78) {
            ctx.drawImage(vfxImg, x, hazardTop, tileW, bandH);
          }
          // Overlay secondary themed VFX sprites (e.g. ice crystals on Glacial Beam, fireballs on Twilight Beam)
          if (secImg) {
            const sSize = Math.min(64, bandH * 0.7);
            const sScroll = (t * 540) % 160;
            for (let x = beamEnd - sScroll; x > -sSize; x -= 160) {
              ctx.drawImage(secImg, x - sSize / 2, lockedY - sSize / 2 + Math.sin(t * 8 + x) * 14, sSize, sSize);
            }
          }
        } else if (isZone) {
          const size = Math.min(126, bandH * 1.2) * (0.92 + pulse * 0.12);
          ctx.globalAlpha = 0.9 * fadeAlpha;
          for (let i = 0; i < 3; i++) {
            const cx = 180 + i * 240;
            ctx.save();
            ctx.translate(cx, lockedY);
            ctx.rotate(t * (i % 2 === 0 ? 1.8 : -1.8));
            ctx.drawImage(vfxImg, -size / 2, -size / 2, size, size);
            ctx.restore();
          }
        } else {
          // Proportional flying barrage (swords, ice spears, meteors, fireballs, tentacles, drones, mines)
          const aspect = vfxImg.naturalWidth && vfxImg.naturalHeight ? vfxImg.naturalWidth / vfxImg.naturalHeight : 1.2;
          const h = Math.min(76, bandH * 0.82);
          const w = Math.round(h * Math.max(0.7, Math.min(2.2, aspect)));
          const scroll = (t * 440) % 175;
          ctx.globalAlpha = 0.96 * fadeAlpha;
          for (let x = this.logicalWidth - scroll; x > -w; x -= 175) {
            const py = lockedY + Math.sin(t * 6 + x * 0.025) * (bandH * 0.18);
            ctx.drawImage(vfxImg, x - w / 2, py - h / 2, w, h);
          }
        }
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.globalAlpha = 0.25 * fadeAlpha;
        ctx.fillRect(0, hazardTop, this.logicalWidth, bandH);
      }
    }
    ctx.restore();
  }
}
