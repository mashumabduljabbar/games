import { GAME_STATES } from '../core/GameState.js';

export class BaseRenderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.config = config;
    this.logicalWidth = config.logicalWidth;
    this.logicalHeight = config.logicalHeight;
    this.stars = this._createStars(config.background);
  }

  _createStars(bgConfig) {
    const stars = [];
    for (let i = 0; i < bgConfig.starCount; i += 1) {
      stars.push({
        x: Math.random() * this.logicalWidth,
        y: Math.random() * this.logicalHeight,
        speed:
          bgConfig.minStarSpeed +
          Math.random() * (bgConfig.maxStarSpeed - bgConfig.minStarSpeed),
        size: Math.random() < 0.25 ? 2.2 : 1.3,
        alpha: 0.35 + Math.random() * 0.65,
      });
    }
    return stars;
  }

  resize() {
    if (!this.canvas || !this.ctx) return;

    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(1, rect.width);
    const cssHeight = Math.max(1, rect.height);
    const dpr = Math.min(
      globalThis.window ? globalThis.window.devicePixelRatio || 1 : 1,
      this.config.maxDevicePixelRatio
    );

    const targetWidth = Math.round(cssWidth * dpr);
    const targetHeight = Math.round(cssHeight * dpr);

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }

    // Uniform scaling preserving exact logical aspect ratio (no stretching/compression)
    const scale = Math.min(targetWidth / this.logicalWidth, targetHeight / this.logicalHeight);
    const renderWidth = this.logicalWidth * scale;
    const renderHeight = this.logicalHeight * scale;
    const offsetX = Math.floor((targetWidth - renderWidth) / 2);
    const offsetY = Math.floor((targetHeight - renderHeight) / 2);

    this.renderScale = scale;
    this.renderOffsetX = offsetX;
    this.renderOffsetY = offsetY;
    this.viewLeft = scale > 0 ? -offsetX / scale : 0;
    this.viewTop = scale > 0 ? -offsetY / scale : 0;
    this.viewWidth = scale > 0 ? targetWidth / scale : this.logicalWidth;
    this.viewHeight = scale > 0 ? targetHeight / scale : this.logicalHeight;

    // Clear full backing buffer (letterbox/pillarbox bars) before setting uniform transform
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.fillStyle = '#050811';
    this.ctx.fillRect(0, 0, targetWidth, targetHeight);
    this.ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  updateBackground(dt) {
    for (let i = 0; i < this.stars.length; i += 1) {
      const star = this.stars[i];
      star.x -= star.speed * dt;
      if (star.x < -4) {
        star.x = this.logicalWidth + 4;
        star.y = Math.random() * this.logicalHeight;
      }
    }
  }

  render(entityManager, gameState, systems = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const { scoreSystem, combatSystem } = systems;

    // Background space
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    // Scrolling starfield
    for (let i = 0; i < this.stars.length; i += 1) {
      const star = this.stars[i];
      ctx.fillStyle = `rgba(186, 220, 255, ${star.alpha.toFixed(2)})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Subtle boundary grid line
    ctx.strokeStyle = 'rgba(72, 118, 178, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, this.logicalWidth - 16, this.logicalHeight - 16);

    // Power-ups
    for (let i = 0; i < entityManager.powerUps.length; i += 1) {
      this._drawPowerUp(ctx, entityManager.powerUps[i]);
    }

    // Projectiles
    for (let i = 0; i < entityManager.projectiles.length; i += 1) {
      this._drawProjectile(ctx, entityManager.projectiles[i]);
    }

    // Enemies
    for (let i = 0; i < entityManager.enemies.length; i += 1) {
      this._drawEnemy(ctx, entityManager.enemies[i]);
    }

    // Boss
    if (entityManager.boss && entityManager.boss.active) {
      this._drawBoss(ctx, entityManager.boss);
    }

    // Player
    if (entityManager.player && entityManager.player.active) {
      this._drawPlayer(ctx, entityManager.player);
    }

    // Mega Bomb flash effect
    if (combatSystem && combatSystem.megaBombFlashTimer > 0) {
      const alpha = Math.min(0.65, combatSystem.megaBombFlashTimer * 1.8);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    // Combat HUD (when playing or paused)
    if (!gameState.is(GAME_STATES.IDLE) && entityManager.player) {
      this._drawHud(ctx, entityManager.player, entityManager.boss, scoreSystem);
    }

    // State overlay text
    if (gameState.is(GAME_STATES.IDLE)) {
      this._drawOverlay(ctx, 'SPACE IMPACT: REBORN', 'Tekan "Mulai" untuk menguji Combat System v0.2.0');
    } else if (gameState.is(GAME_STATES.PAUSED)) {
      this._drawOverlay(ctx, 'JEDA', 'Tekan P, Escape, atau tombol Lanjutkan');
    } else if (gameState.is(GAME_STATES.GAME_OVER)) {
      const scoreText = scoreSystem ? `Skor: ${scoreSystem.score} | ` : '';
      this._drawOverlay(
        ctx,
        'PERMAINAN BERAKHIR',
        `${scoreText}Musuh Dihancurkan: ${gameState.hits} — Tekan "Ulangi"`
      );
    }
  }

  _drawPlayer(ctx, player) {
    // Blink during invulnerability frames
    if (player.invulnerableTimer > 0 && Math.floor(player.invulnerableTimer * 16) % 2 === 0) {
      return;
    }

    const { x, y, width, height } = player;
    const hw = width / 2;
    const hh = height / 2;

    ctx.save();
    ctx.translate(x, y);

    // Shield aura
    if (player.shieldTimer > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, hw + 10, hh + 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Engine thruster glow
    ctx.fillStyle = player.speedBoostTimer > 0 ? '#60a5fa' : '#ff8c38';
    ctx.beginPath();
    ctx.moveTo(-hw, -5);
    ctx.lineTo(-hw - (player.speedBoostTimer > 0 ? 18 : 12), 0);
    ctx.lineTo(-hw, 5);
    ctx.closePath();
    ctx.fill();

    // Original placeholder hull
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(hw, 0);
    ctx.lineTo(hw - 14, -hh * 0.65);
    ctx.lineTo(-hw + 6, -hh);
    ctx.lineTo(-hw, -hh * 0.45);
    ctx.lineTo(-hw, hh * 0.45);
    ctx.lineTo(-hw + 6, hh);
    ctx.lineTo(hw - 14, hh * 0.65);
    ctx.closePath();
    ctx.fill();

    // Cockpit visor
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(4, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawEnemy(ctx, enemy) {
    const { x, y, width, height } = enemy;
    const hw = width / 2;
    const hh = height / 2;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = enemy.color || '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.lineTo(-hw + 12, -hh);
    ctx.lineTo(hw, -hh * 0.55);
    ctx.lineTo(hw - 6, 0);
    ctx.lineTo(hw, hh * 0.55);
    ctx.lineTo(-hw + 12, hh);
    ctx.closePath();
    ctx.fill();

    // Core eye
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-6, -4, 8, 8);

    // Small HP bar for multi-HP enemies
    if (enemy.maxHp > 10 && enemy.hp < enemy.maxHp) {
      const barW = width;
      const ratio = enemy.hp / enemy.maxHp;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(-barW / 2, -hh - 8, barW, 4);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-barW / 2, -hh - 8, barW * ratio, 4);
    }

    ctx.restore();
  }

  _drawBoss(ctx, boss) {
    const { x, y, width, height } = boss;
    const hw = width / 2;
    const hh = height / 2;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = boss.color || '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.lineTo(-hw + 24, -hh);
    ctx.lineTo(hw, -hh * 0.75);
    ctx.lineTo(hw - 12, 0);
    ctx.lineTo(hw, hh * 0.75);
    ctx.lineTo(-hw + 24, hh);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Boss core
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-10, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPowerUp(ctx, item) {
    const { x, y, width, height, definition } = item;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = definition.color || '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, 6);
    ctx.fill();

    ctx.fillStyle = '#070b14';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(definition.short || '?', 0, 1);
    ctx.restore();
  }

  _drawProjectile(ctx, proj) {
    ctx.fillStyle = proj.color || '#34d399';
    ctx.fillRect(
      proj.x - proj.width / 2,
      proj.y - proj.height / 2,
      proj.width,
      proj.height
    );
  }

  _drawHud(ctx, player, boss, scoreSystem) {
    ctx.save();

    // Top-left: Lives & HP bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(14, 14, 240, 52);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Nyawa: ${player.lives}  |  Bom: ${player.bombs}`, 22, 32);

    // HP Bar
    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 42, 160, 12);
    ctx.fillStyle = hpRatio > 0.35 ? '#4ade80' : '#f43f5e';
    ctx.fillRect(22, 42, 160 * hpRatio, 12);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(player.hp)}/${player.maxHp}`, 188, 52);

    // Top-right: Score, Combo, Weapon
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(this.logicalWidth - 254, 14, 240, 52);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 14px system-ui, sans-serif';
    const score = scoreSystem ? scoreSystem.score : 0;
    const combo = scoreSystem ? scoreSystem.combo : 0;
    ctx.fillText(`Skor: ${score}`, this.logicalWidth - 24, 33);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 12px system-ui, sans-serif';
    const comboLabel = combo > 1 ? ` • Combo x${combo}` : '';
    ctx.fillText(`${player.getWeapon().label}${comboLabel}`, this.logicalWidth - 24, 53);

    // Boss HP bar at top-center
    if (boss && boss.active) {
      const barW = 320;
      const barX = (this.logicalWidth - barW) / 2;
      const ratio = Math.max(0, boss.hp / boss.maxHp);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(barX - 8, 14, barW + 16, 36);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fda4af';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(`BOSS: ${boss.name}`, this.logicalWidth / 2, 27);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, 34, barW, 10);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(barX, 34, barW * ratio, 10);
    }

    ctx.restore();
  }

  _drawOverlay(ctx, title, subtitle) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 20, 0.72)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 38px system-ui, -apple-system, sans-serif';
    ctx.fillText(title, this.logicalWidth / 2, this.logicalHeight / 2 - 18);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, this.logicalWidth / 2, this.logicalHeight / 2 + 24);
    ctx.restore();
  }
}
