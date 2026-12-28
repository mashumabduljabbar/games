import { BaseRenderer } from './BaseRenderer.js';
import { GAME_STATES } from '../core/GameState.js';

export const LCD_THEMES = Object.freeze({
  green: {
    id: 'green',
    label: 'LCD Hijau',
    bg: '#9bbc0f',
    ghost: '#8bac0f',
    ink: '#0f380f',
    inkSoft: '#306230',
  },
  bw: {
    id: 'bw',
    label: 'Hitam Putih',
    bg: '#e5e7eb',
    ghost: '#d1d5db',
    ink: '#111827',
    inkSoft: '#4b5563',
  },
  blue: {
    id: 'blue',
    label: 'LCD Biru',
    bg: '#7dd3fc',
    ghost: '#60bdf0',
    ink: '#0c243b',
    inkSoft: '#1e4e79',
  },
});

// Original retro monochrome pixel-art bitmaps (inspired by classic handheld LCD shooters)
const SPRITES = Object.freeze({
  player: [
    '001100000000',
    '011111000000',
    '111111111000',
    '110111111111',
    '111111111000',
    '011111000000',
    '001100000000',
  ],
  scout: [
    '00111100',
    '01100110',
    '11111111',
    '10111101',
    '01000010',
  ],
  striker: [
    '000111100',
    '011111110',
    '110111011',
    '111111111',
    '011000110',
    '001000100',
  ],
  heavy: [
    '0011111100',
    '0111111110',
    '1101111011',
    '1111001111',
    '1111111111',
    '0110110110',
    '0010000100',
  ],
  boss_01: [
    '000111111000',
    '011111111110',
    '110111111111',
    '111100111111',
    '110111111111',
    '011111111110',
    '000111111000',
  ],
  boss_02: [
    '111000111100',
    '011111111110',
    '001100111111',
    '000111111111',
    '001100111111',
    '011111111110',
    '111000111100',
  ],
  boss_03: [
    '000111110000',
    '001111111000',
    '011011101100',
    '111111111110',
    '101011101010',
    '100101010010',
    '010010100100',
  ],
  boss_04: [
    '001111111100',
    '011001100110',
    '111111111111',
    '100110011001',
    '111111111111',
    '011001100110',
    '001111111100',
  ],
  boss_05: [
    '000011111110',
    '001111011111',
    '111111111100',
    '011111110000',
    '111111111100',
    '001111011111',
    '000011111110',
  ],
  boss_06: [
    '000011110000',
    '001110011100',
    '011011110110',
    '110110011011',
    '011011110110',
    '001110011100',
    '000011110000',
  ],
  boss_07: [
    '001111111110',
    '111101110111',
    '111111111111',
    '011001100110',
    '111111111111',
    '111101110111',
    '001111111110',
  ],
  boss_08: [
    '000111111100',
    '011101110110',
    '110111111011',
    '111100001111',
    '110111111011',
    '011101110110',
    '000111111100',
  ],
  boss: [
    '00001111111000',
    '00111111111100',
    '01101111110110',
    '11111000011111',
    '11011111111011',
    '11111100111111',
    '11011111111011',
    '11111000011111',
    '01101111110110',
    '00111111111100',
    '00001111111000',
  ],
  heart: [
    '01010',
    '11111',
    '11111',
    '01110',
    '00100',
  ],
  explosion: [
    [
      '00100',
      '01010',
      '10101',
      '01010',
      '00100',
    ],
    [
      '10001',
      '01010',
      '00000',
      '01010',
      '10001',
    ],
  ],
});

export class ClassicRenderer extends BaseRenderer {
  constructor(canvas, config, { theme = 'green', lcdGrid = true } = {}) {
    super(canvas, config);
    this.pixelSize = 4;
    this.theme = LCD_THEMES[theme] || LCD_THEMES.green;
    this.lcdGrid = lcdGrid;
    this.explosions = [];
  }

  setTheme(themeId) {
    this.theme = LCD_THEMES[themeId] || LCD_THEMES.green;
  }

  setLcdGrid(enabled) {
    this.lcdGrid = Boolean(enabled);
  }

  spawnExplosion(x, y, scale = 1) {
    this.explosions.push({
      x,
      y,
      scale,
      timer: 0.28,
      maxTimer: 0.28,
    });
  }

  _snap(value) {
    return Math.round(value / this.pixelSize) * this.pixelSize;
  }

  _drawBitmap(ctx, bitmap, centerX, centerY, pxSize, color) {
    const rows = bitmap.length;
    const cols = bitmap[0].length;
    const startX = this._snap(centerX - (cols * pxSize) / 2);
    const startY = this._snap(centerY - (rows * pxSize) / 2);

    ctx.fillStyle = color;
    for (let r = 0; r < rows; r += 1) {
      const row = bitmap[r];
      for (let c = 0; c < cols; c += 1) {
        if (row[c] === '1') {
          ctx.fillRect(startX + c * pxSize, startY + r * pxSize, pxSize, pxSize);
        }
      }
    }
  }

  updateBackground(dt) {
    super.updateBackground(dt);
    for (let i = this.explosions.length - 1; i >= 0; i -= 1) {
      this.explosions[i].timer -= dt;
      if (this.explosions[i].timer <= 0) {
        this.explosions.splice(i, 1);
      }
    }
  }

  render(entityManager, gameState, systems = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const { scoreSystem, combatSystem, levelSystem } = systems;
    const t = this.theme;

    ctx.imageSmoothingEnabled = false;

    // LCD background
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    // Subtle LCD dot-matrix scanlines (optional toggle)
    if (this.lcdGrid) {
      ctx.fillStyle = t.ghost;
      for (let y = 0; y < this.logicalHeight; y += 8) {
        ctx.fillRect(0, y, this.logicalWidth, 1);
      }
    }

    // Retro level-specific background elements
    const bgType = levelSystem?.currentLevel?.bgType || 'starfield';
    this._drawClassicBackground(ctx, bgType);

    // LCD inner border
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 52, this.logicalWidth - 16, this.logicalHeight - 60);

    // Power-ups
    for (let i = 0; i < entityManager.powerUps.length; i += 1) {
      this._drawClassicPowerUp(ctx, entityManager.powerUps[i]);
    }

    // Projectiles
    for (let i = 0; i < entityManager.projectiles.length; i += 1) {
      this._drawClassicProjectile(ctx, entityManager.projectiles[i]);
    }

    // Enemies
    for (let i = 0; i < entityManager.enemies.length; i += 1) {
      this._drawClassicEnemy(ctx, entityManager.enemies[i]);
    }

    // Boss
    if (entityManager.boss && entityManager.boss.active) {
      this._drawClassicBoss(ctx, entityManager.boss);
    }

    // Player
    if (entityManager.player && entityManager.player.active) {
      this._drawClassicPlayer(ctx, entityManager.player);
    }

    // Pixel explosions
    for (let i = 0; i < this.explosions.length; i += 1) {
      const exp = this.explosions[i];
      const frame = exp.timer > exp.maxTimer * 0.5 ? 0 : 1;
      this._drawBitmap(
        ctx,
        SPRITES.explosion[frame],
        exp.x,
        exp.y,
        this.pixelSize * exp.scale,
        t.ink
      );
    }

    // Mega Bomb invert flash
    if (combatSystem && combatSystem.megaBombFlashTimer > 0) {
      ctx.fillStyle = t.ink;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
      ctx.globalAlpha = 1;
    }

    // Nokia-style top HUD
    if (entityManager.player) {
      this._drawClassicHud(
        ctx,
        entityManager.player,
        entityManager.boss,
        scoreSystem,
        levelSystem,
        gameState,
        systems.bestScore || 0,
        systems.bossPhaseNotice || null
      );
    }

    // State overlays
    if (gameState.is(GAME_STATES.IDLE)) {
      this._drawClassicOverlay(ctx, 'SPACE IMPACT: REBORN', 'MODE KLASIK — TEKAN MULAI');
    } else if (gameState.is(GAME_STATES.PAUSED)) {
      this._drawClassicOverlay(ctx, 'JEDA', 'TEKAN P / ESC UNTUK LANJUTKAN');
    } else if (gameState.is(GAME_STATES.GAME_OVER)) {
      const score = scoreSystem ? scoreSystem.score : 0;
      this._drawClassicOverlay(ctx, 'PERMAINAN BERAKHIR', `SKOR: ${score}  •  HANCUR: ${gameState.hits}`);
    } else if (gameState.is(GAME_STATES.VICTORY)) {
      const score = scoreSystem ? scoreSystem.score : 0;
      this._drawClassicOverlay(
        ctx,
        'CAMPAIGN KLASIK SELESAI!',
        `GALAKSI SELAMAT! SKOR AKHIR: ${score}`
      );
    } else if (levelSystem && levelSystem.isIntroActive() && levelSystem.currentLevel) {
      this._drawClassicOverlay(
        ctx,
        levelSystem.currentLevel.name.toUpperCase(),
        levelSystem.currentLevel.subtitle.toUpperCase()
      );
    } else if (levelSystem && levelSystem.isWarningActive()) {
      const bossCfg = levelSystem.getActiveBossConfig();
      const count = Math.max(1, Math.ceil(levelSystem.warningTimer));
      this._drawClassicOverlay(
        ctx,
        `WARNING! BOSS MENDEKAT (${count})`,
        `${(bossCfg?.name || 'BOSS').toUpperCase()}`
      );
    } else if (levelSystem && levelSystem.isClearActive() && levelSystem.currentLevel) {
      this._drawClassicOverlay(
        ctx,
        'MISI SELESAI',
        `${levelSystem.currentLevel.name.toUpperCase()} TUNTAS — MENUJU LEVEL BERIKUTNYA`
      );
    }
  }

  _drawClassicBackground(ctx, bgType) {
    const t = this.theme;
    ctx.fillStyle = t.inkSoft;
    for (let i = 0; i < this.stars.length; i += 1) {
      const star = this.stars[i];
      if (bgType === 'starfield' && i % 2 !== 0) continue;
      const sx = this._snap(star.x);
      const sy = this._snap(star.y);
      if (bgType === 'asteroid_belt' && i % 5 === 0) {
        ctx.fillRect(sx, sy, this.pixelSize * 2, this.pixelSize * 2);
      } else if (bgType === 'comet_rain' && i % 4 === 0) {
        ctx.fillRect(sx, sy, this.pixelSize * 4, this.pixelSize);
      } else {
        ctx.fillRect(sx, sy, this.pixelSize, this.pixelSize);
      }
    }

    if (bgType === 'canyon_top_bottom' || bgType === 'fortress_wall') {
      ctx.fillStyle = t.ghost;
      for (let x = 16; x < this.logicalWidth - 16; x += 48) {
        const h = bgType === 'fortress_wall' ? 20 : 12 + ((x * 7) % 16);
        ctx.fillRect(x, 56, 36, h);
        ctx.fillRect(x, this.logicalHeight - 12 - h, 36, h);
      }
    } else if (bgType === 'station_grid') {
      ctx.fillStyle = t.ghost;
      for (let x = 64; x < this.logicalWidth; x += 96) {
        ctx.fillRect(x, 56, 2, this.logicalHeight - 68);
      }
    }
  }

  _drawClassicPlayer(ctx, player) {
    if (player.invulnerableTimer > 0 && Math.floor(player.invulnerableTimer * 14) % 2 === 0) {
      return;
    }

    if (player.shieldTimer > 0) {
      ctx.strokeStyle = this.theme.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(
        this._snap(player.x - player.width / 2 - 6),
        this._snap(player.y - player.height / 2 - 6),
        this._snap(player.width + 12),
        this._snap(player.height + 12)
      );
    }

    this._drawBitmap(ctx, SPRITES.player, player.x, player.y, this.pixelSize, this.theme.ink);
  }

  _drawClassicEnemy(ctx, enemy) {
    const sprite = SPRITES[enemy.type] || SPRITES.scout;
    this._drawBitmap(ctx, sprite, enemy.x, enemy.y, this.pixelSize, this.theme.ink);
  }

  _drawClassicBoss(ctx, boss) {
    const sprite = SPRITES[boss.spriteId] || SPRITES.boss;
    this._drawBitmap(ctx, sprite, boss.x, boss.y, this.pixelSize * 2, this.theme.ink);
  }

  _drawClassicPowerUp(ctx, item) {
    const x = this._snap(item.x - item.width / 2);
    const y = this._snap(item.y - item.height / 2);
    ctx.strokeStyle = this.theme.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, this._snap(item.width), this._snap(item.height));

    ctx.fillStyle = this.theme.ink;
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.definition.short || 'P', this._snap(item.x), this._snap(item.y) + 1);
  }

  _drawClassicProjectile(ctx, proj) {
    ctx.fillStyle = this.theme.ink;
    ctx.fillRect(
      this._snap(proj.x - proj.width / 2),
      this._snap(proj.y - proj.height / 2),
      Math.max(this.pixelSize, this._snap(proj.width)),
      Math.max(this.pixelSize, this._snap(proj.height))
    );
  }

  _drawClassicHud(
    ctx,
    player,
    boss,
    scoreSystem,
    levelSystem = null,
    gameState = null,
    bestScore = 0,
    bossPhaseNotice = null
  ) {
    const t = this.theme;
    ctx.save();
    ctx.fillStyle = t.ink;
    ctx.font = '700 15px monospace';
    ctx.textBaseline = 'middle';

    // Lives as pixel hearts
    for (let i = 0; i < player.lives; i += 1) {
      this._drawBitmap(ctx, SPRITES.heart, 22 + i * 22, 28, 3, t.ink);
    }

    // HP blocks
    const blocks = 8;
    const filled = Math.ceil((player.hp / player.maxHp) * blocks);
    for (let i = 0; i < blocks; i += 1) {
      ctx.fillStyle = i < filled ? t.ink : t.ghost;
      ctx.fillRect(140 + i * 10, 20, 8, 16);
    }

    // Bombs
    ctx.fillStyle = t.ink;
    ctx.textAlign = 'left';
    ctx.fillText(`B:${player.bombs}`, 228, 29);

    // Center info: Boss HP bar (with Name, %, Phase) OR Travel Progress Bar OR Survival/BossRush
    const secs = Math.floor(gameState ? gameState.elapsedTime : 0);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');

    if (boss && boss.active) {
      const info = boss.getPhaseInfo();
      const bossBlocks = 14;
      const bossFilled = Math.ceil((info.hpPercent / 100) * bossBlocks);
      const prefix =
        levelSystem && levelSystem.gameType === 'bossRush'
          ? `[${levelSystem.bossIndex + 1}/8] `
          : '';
      ctx.textAlign = 'center';
      ctx.font = '700 13px monospace';
      ctx.fillText(
        `${prefix}${boss.name.toUpperCase()} | HP ${info.hpPercent}% | FASE ${info.current}/${info.total}`,
        this.logicalWidth / 2,
        16
      );
      for (let i = 0; i < bossBlocks; i += 1) {
        ctx.fillStyle = i < bossFilled ? t.ink : t.ghost;
        ctx.fillRect(this.logicalWidth / 2 - 70 + i * 10, 28, 8, 12);
      }
      if (bossPhaseNotice) {
        ctx.fillStyle = t.ink;
        ctx.font = '700 14px monospace';
        ctx.fillText(bossPhaseNotice.text, this.logicalWidth / 2, 74);
      }
    } else if (levelSystem && levelSystem.active && levelSystem.gameType === 'campaign') {
      const prog = levelSystem.getTravelProgress();
      const pct = Math.round(prog * 100);
      const status = pct >= 80 ? 'BOSS MENDEKAT!' : `${levelSystem.currentLevel?.name || 'LV'} ${mm}:${ss}`;
      ctx.textAlign = 'center';
      ctx.font = '700 13px monospace';
      ctx.fillText(`${status} (${pct}%)`, this.logicalWidth / 2, 16);
      const segs = 14;
      const filledSegs = Math.round(prog * segs);
      for (let i = 0; i < segs; i += 1) {
        ctx.fillStyle = i < filledSegs ? t.ink : t.ghost;
        ctx.fillRect(this.logicalWidth / 2 - 70 + i * 10, 28, 8, 12);
      }
    } else if (levelSystem && levelSystem.gameType === 'survival') {
      ctx.textAlign = 'center';
      const nextBossWave = Math.ceil(levelSystem.wave / 3) * 3;
      ctx.fillText(
        `GLB:${levelSystem.wave} (BOSS:${nextBossWave}) ${mm}:${ss} HI:${bestScore}`,
        this.logicalWidth / 2,
        29
      );
    } else if (levelSystem && levelSystem.gameType === 'bossRush') {
      ctx.textAlign = 'center';
      ctx.fillText(`BOSS ${levelSystem.bossIndex + 1}/8  ${mm}:${ss}`, this.logicalWidth / 2, 29);
    }

    // Score & Combo on right
    const score = String(scoreSystem ? scoreSystem.score : 0).padStart(6, '0');
    const combo = scoreSystem && scoreSystem.combo > 1 ? ` x${scoreSystem.combo}` : '';
    ctx.fillStyle = t.ink;
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${score}${combo}`, this.logicalWidth - 16, 29);

    ctx.restore();
  }

  _drawClassicOverlay(ctx, title, subtitle) {
    const t = this.theme;
    ctx.save();
    ctx.fillStyle = t.bg;
    ctx.fillRect(160, 190, 640, 150);
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(160, 190, 640, 150);

    ctx.fillStyle = t.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px monospace';
    ctx.fillText(title, this.logicalWidth / 2, 244);

    ctx.font = '700 16px monospace';
    ctx.fillText(subtitle, this.logicalWidth / 2, 292);
    ctx.restore();
  }
}
