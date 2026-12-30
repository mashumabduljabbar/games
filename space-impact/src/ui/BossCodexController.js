import { globalDialog } from '../systems/DialogSystem.js';

// 8 distinct Nokia-style 1-bit pixel art matrices (12x10) for Classic Bosses 01-08
const CLASSIC_BOSS_SPRITES = Object.freeze([
  // 1. Dreadnought Mk-I
  [
    '....1111....',
    '..11111111..',
    '.1110110111.',
    '111111111111',
    '101111111101',
    '111111111111',
    '.1110110111.',
    '..11111111..',
    '....1111....',
    '.....11.....',
  ],
  // 2. Twin Claw
  [
    '1111....1111',
    '11011..11011',
    '.1111111111.',
    '..11011011..',
    '..11111111..',
    '..11111111..',
    '..11011011..',
    '.1111111111.',
    '11011..11011',
    '1111....1111',
  ],
  // 3. Iron Jelly
  [
    '...111111...',
    '..11111111..',
    '.1101111011.',
    '.1111111111.',
    '.1111111111.',
    '..11111111..',
    '..10101010..',
    '.10.10.10.1.',
    '10..10.10..1',
    '....10.10...',
  ],
  // 4. Sentry Turret
  [
    '....1111....',
    '...111111...',
    '111110011111',
    '111101101111',
    '..11111111..',
    '..11111111..',
    '111101101111',
    '111110011111',
    '...111111...',
    '....1111....',
  ],
  // 5. Viper Wyrm
  [
    '..1111......',
    '.110111.....',
    '11111111....',
    '.11111111...',
    '...1111111..',
    '....1111111.',
    '...111111111',
    '..1111110111',
    '.1111111111.',
    '..1111111...',
  ],
  // 6. Pulsar Core
  [
    '.....11.....',
    '...111111...',
    '..11000011..',
    '.1101111011.',
    '110110011011',
    '110110011011',
    '.1101111011.',
    '..11000011..',
    '...111111...',
    '.....11.....',
  ],
  // 7. Siege Carrier
  [
    '..11111111..',
    '.1111111111.',
    '110111111011',
    '111110011111',
    '111111111111',
    '111111111111',
    '111110011111',
    '110111111011',
    '.1111111111.',
    '..11111111..',
  ],
  // 8. Omega Hive
  [
    '.1111..1111.',
    '110111111011',
    '111101101111',
    '.1111111111.',
    '110110011011',
    '110110011011',
    '.1111111111.',
    '111101101111',
    '110111111011',
    '.1111..1111.',
  ],
]);

const classicThumbCache = new Map();

export function renderClassicBossThumbnail(levelNumber = 1) {
  const idx = Math.max(0, Math.min(CLASSIC_BOSS_SPRITES.length - 1, (levelNumber || 1) - 1));
  if (classicThumbCache.has(idx)) return classicThumbCache.get(idx);
  if (!globalThis.document) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.imageSmoothingEnabled = false;
  // Classic Nokia LCD backdrop + subtle pixel grid
  ctx.fillStyle = '#9bbc0f';
  ctx.fillRect(0, 0, 160, 180);
  ctx.fillStyle = 'rgba(15, 56, 15, 0.08)';
  for (let y = 0; y < 180; y += 8) ctx.fillRect(0, y, 160, 1);
  for (let x = 0; x < 160; x += 8) ctx.fillRect(x, 0, 1, 180);

  const matrix = CLASSIC_BOSS_SPRITES[idx];
  const rows = matrix.length;
  const cols = matrix[0].length;
  const px = 10;
  const startX = Math.floor((160 - cols * px) / 2);
  const startY = Math.floor((180 - rows * px) / 2);

  ctx.fillStyle = '#0f380f';
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (matrix[r][c] === '1') {
        ctx.fillRect(startX + c * px, startY + r * px, px - 1, px - 1);
      }
    }
  }
  ctx.strokeStyle = '#0f380f';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 152, 172);

  const url = canvas.toDataURL('image/png');
  classicThumbCache.set(idx, url);
  return url;
}

export class BossCodexController {
  constructor({ codexSystem, assetManager = null } = {}) {
    this.codex = codexSystem;
    this.assetManager = assetManager;
    this.activeBoss = null;
    this.activePhaseIdx = 0;
    this.activeAttackPreview = null;
    this._previewRafId = null;
    this._previewTime = 0;
    this._bound = false;
  }

  _isDevMode() {
    return Boolean(
      globalThis.__SPACE_IMPACT_DEBUG__ ||
        (globalThis.location && String(globalThis.location.search || '').includes('debug=1'))
    );
  }

  bind() {
    if (this._bound || !globalThis.document) return;
    this._bound = true;

    const searchEl = document.getElementById('codex-search');
    const filterEl = document.getElementById('codex-filter');
    const threatEl = document.getElementById('codex-threat');
    const backBtn = document.getElementById('btn-codex-back-list');
    const verifyBtn = document.getElementById('btn-codex-verify-assets');

    const rerender = () => this.renderGrid();
    searchEl?.addEventListener('input', rerender);
    filterEl?.addEventListener('change', rerender);
    threatEl?.addEventListener('change', rerender);
    backBtn?.addEventListener('click', () => this.closeDetail());

    if (verifyBtn) {
      verifyBtn.style.display = this._isDevMode() ? 'inline-flex' : 'none';
      verifyBtn.addEventListener('click', async () => {
        const rep = this.codex.verifyAllAssets();
        const msg =
          rep.issueCount === 0
            ? `Seluruh ${rep.total}/${rep.total} boss terverifikasi SIAP (sprite, portrait, dan VFX loaded).`
            : `${rep.okCount}/${rep.total} boss siap, ${rep.issueCount} boss memiliki aset belum termuat.`;
        if (rep.issueCount === 0) {
          await globalDialog.success('Verifikasi Aset Boss', msg);
        } else {
          await globalDialog.warning('Verifikasi Aset Boss', msg);
        }
      });
    }
  }

  open() {
    this.bind();
    this.closeDetail();
    this.renderGrid();
  }

  closeDetail() {
    this.stopPreview();
    this.activeBoss = null;
    this.activeAttackPreview = null;
    document.getElementById('codex-detail')?.classList.add('is-hidden');
    document.getElementById('codex-grid')?.classList.remove('is-hidden');
    document.getElementById('codex-summary')?.classList.remove('is-hidden');
  }

  stopPreview() {
    if (this._previewRafId !== null && globalThis.cancelAnimationFrame) {
      globalThis.cancelAnimationFrame(this._previewRafId);
      this._previewRafId = null;
    }
  }

  _getBossPreviewSrc(boss) {
    if (boss.mode === 'classic') {
      return renderClassicBossThumbnail(boss.levelNumber);
    }
    return boss.spritePath;
  }

  renderGrid() {
    const grid = document.getElementById('codex-grid');
    const summaryEl = document.getElementById('codex-summary');
    if (!grid || !this.codex) return;

    const filter = document.getElementById('codex-filter')?.value || 'all';
    const threatTier = document.getElementById('codex-threat')?.value || 'all';
    const query = document.getElementById('codex-search')?.value || '';
    const bosses = this.codex.filterBosses({ filter, threatTier, query });
    const allBosses = this.codex.getAllBosses();
    const defeatedCount = allBosses.filter((b) => b.progress.defeated).length;

    if (summaryEl) {
      summaryEl.textContent = `Menampilkan ${bosses.length} dari ${allBosses.length} boss • Dikalahkan: ${defeatedCount}/${allBosses.length}`;
    }

    grid.innerHTML = '';
    for (const boss of bosses) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `codex-card codex-card-${boss.mode}`;
      const statusBadge = boss.progress.defeated
        ? `<span class="codex-badge codex-badge-defeated">✓ Dikalahkan (${boss.progress.wins}×)</span>`
        : `<span class="codex-badge codex-badge-pending">Belum Dikalahkan</span>`;
      const previewSrc = this._getBossPreviewSrc(boss);
      const pixelClass = boss.mode === 'classic' ? 'codex-pixel-art' : '';

      card.innerHTML = `
        <div class="codex-card-thumb">
          <img src="${previewSrc || ''}" alt="${boss.name}" class="${pixelClass}" loading="lazy" />
        </div>
        <div class="codex-card-body">
          <div class="codex-card-title" title="${boss.name}">${boss.name}</div>
          <div class="codex-card-meta">${boss.mode === 'classic' ? 'Classic' : 'Modern'} Lv ${String(boss.levelNumber).padStart(2, '0')} • ${boss.location}</div>
          <div class="codex-card-meta">${boss.threatTier} • ${boss.phaseCount} Fase</div>
          <div class="codex-card-footer">${statusBadge}</div>
        </div>
      `;
      card.addEventListener('click', () => this.openDetail(boss.id));
      grid.appendChild(card);
    }
  }

  openDetail(bossId) {
    const boss = this.codex.getBossById(bossId);
    if (!boss) return;
    this.activeBoss = boss;
    this.activePhaseIdx = 0;
    this.activeAttackPreview = null;

    document.getElementById('codex-grid')?.classList.add('is-hidden');
    document.getElementById('codex-summary')?.classList.add('is-hidden');
    document.getElementById('codex-detail')?.classList.remove('is-hidden');

    this._renderDetailContent();
    this._startPreviewLoop();
  }

  _renderDetailContent() {
    const boss = this.activeBoss;
    if (!boss) return;

    const phaseTabs = document.getElementById('codex-phase-tabs');
    if (phaseTabs) {
      phaseTabs.innerHTML = '';
      for (let i = 0; i < boss.phaseCount; i += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn btn-sm ${i === this.activePhaseIdx ? 'btn-primary' : ''}`;
        btn.textContent = `Fase ${i + 1}`;
        btn.addEventListener('click', () => {
          this.activePhaseIdx = i;
          this._renderDetailContent();
        });
        phaseTabs.appendChild(btn);
      }
    }

    const body = document.getElementById('codex-detail-body');
    if (body) {
      const diag = this._isDevMode() ? this.codex.verifyBossAssets(boss) : null;
      const previewSrc = this._getBossPreviewSrc(boss);
      const pixelClass = boss.mode === 'classic' ? 'codex-pixel-art' : '';
      const recordText = boss.progress.defeated
        ? `Menang ${boss.progress.wins}× • Kesulitan tertinggi: ${boss.progress.highestDifficulty || '-'}`
        : 'Belum pernah dikalahkan';

      const activePhase = boss.phases?.[this.activePhaseIdx] || null;
      const phaseInfoHtml = activePhase && activePhase.phaseName
        ? `<div class="codex-card-meta" style="margin-top:4px;color:${activePhase.isEnrage ? '#facc15' : '#7dd3fc'};">
             <strong>Fase ${this.activePhaseIdx + 1}/${boss.phaseCount} — ${activePhase.phaseName}</strong>
             ${typeof activePhase.hpThresholdPercent === 'number' ? ` (≤ ${activePhase.hpThresholdPercent}% HP)` : ''}
             ${activePhase.isEnrage ? ' • 🔥 ENRAGE' : ''}
             ${activePhase.description ? `<div>${activePhase.description}</div>` : ''}
           </div>`
        : '';

      body.innerHTML = `
        <div class="codex-detail-grid">
          <div class="codex-detail-art">
            <img src="${previewSrc || ''}" alt="${boss.name}" class="${pixelClass}" />
          </div>
          <div>
            <h4 style="margin:0 0 4px;">${boss.name}</h4>
            <div class="codex-card-meta" style="margin-bottom:6px;">${boss.title} • ${boss.location} • ${boss.threatTier}</div>
            <p style="margin:0 0 8px;font-size:0.84rem;color:#cbd5e1;">${boss.description}</p>
            <div class="codex-card-meta"><strong>HP:</strong> Mudah ${boss.hpByDifficulty.easy} • Normal ${boss.hpByDifficulty.normal} • Sulit ${boss.hpByDifficulty.hard}</div>
            <div class="codex-card-meta"><strong>Tips:</strong> ${activePhase?.tips || boss.tips}</div>
            <div class="codex-card-meta"><strong>Reward:</strong> ${boss.rewardText}</div>
            <div class="codex-card-meta"><strong>Rekor:</strong> ${recordText}</div>
            ${phaseInfoHtml}
            ${diag ? `<div class="codex-card-meta" style="color:${diag.ok ? '#4ade80' : '#f87171'};margin-top:4px;">[DEV] Status: ${diag.status} (Sprite: ${diag.spriteStatus}, Portrait: ${diag.portraitStatus}, Env: ${diag.envStatus}, VFX Missing: ${diag.vfxMissing})</div>` : ''}
          </div>
        </div>
      `;
    }

    const attacksEl = document.getElementById('codex-attacks-list');
    if (attacksEl) {
      attacksEl.innerHTML = '';
      if (!boss.attacks || boss.attacks.length === 0) {
        attacksEl.innerHTML = '<div class="codex-card-meta">Boss Classic menggunakan pola tembakan retro LCD standar.</div>';
      } else {
        for (const atk of boss.attacks) {
          const row = document.createElement('div');
          row.className = 'codex-attack-row';
          row.innerHTML = `
            <div>
              <strong>${atk.name}</strong> <span class="codex-card-meta">(Fase ${atk.phaseRequirement} • Telegraph ${atk.telegraphDuration}s • DMG ${atk.damage})</span>
              <div class="codex-card-meta">${atk.tip}</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary">▶ Putar Preview</button>
          `;
          row.querySelector('button').addEventListener('click', () => {
            this.activeAttackPreview = { attack: atk, timer: 2.6, stage: 'warning' };
            const lbl = document.getElementById('codex-preview-label');
            if (lbl) lbl.textContent = `Preview: ${atk.name}`;
          });
          attacksEl.appendChild(row);
        }
      }
    }
  }

  _startPreviewLoop() {
    this.stopPreview();
    const canvas = document.getElementById('codex-preview-canvas');
    if (!canvas || !globalThis.requestAnimationFrame) return;
    const ctx = canvas.getContext('2d');
    let last = globalThis.performance ? performance.now() : Date.now();

    const tick = (now) => {
      if (!this.activeBoss) {
        this.stopPreview();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      this._previewTime += dt;
      this._renderPreviewFrame(ctx, canvas.width, canvas.height, dt);
      this._previewRafId = globalThis.requestAnimationFrame(tick);
    };
    this._previewRafId = globalThis.requestAnimationFrame(tick);
  }

  _renderPreviewFrame(ctx, w, h, dt) {
    const boss = this.activeBoss;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = boss.mode === 'classic' ? '#9bbc0f' : '#050b18';
    ctx.fillRect(0, 0, w, h);

    if (boss.mode === 'classic') {
      ctx.imageSmoothingEnabled = false;
      const idx = Math.max(0, Math.min(CLASSIC_BOSS_SPRITES.length - 1, (boss.levelNumber || 1) - 1));
      const matrix = CLASSIC_BOSS_SPRITES[idx];
      const px = 8;
      const bx = w - 130;
      const by = Math.floor(h / 2 - (matrix.length * px) / 2 + Math.sin(this._previewTime * 3) * 8);
      ctx.fillStyle = '#0f380f';
      for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
          if (matrix[r][c] === '1') {
            ctx.fillRect(bx + c * px, by + r * px, px - 1, px - 1);
          }
        }
      }
      ctx.restore();
      return;
    }

    const envImg = boss.environmentPath ? this.assetManager?.get(boss.environmentPath) : null;
    if (envImg) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(envImg, 24, 16, 150, 150);
      ctx.globalAlpha = 1;
    }

    const auraColors = ['#38bdf8', '#f59e0b', '#ef4444', '#a855f7', '#facc15'];
    const aura = auraColors[this.activePhaseIdx % auraColors.length];
    const bx = w - 95;
    const by = h / 2 + Math.sin(this._previewTime * 3) * 8;

    ctx.strokeStyle = aura;
    ctx.lineWidth = 2 + this.activePhaseIdx * 0.8;
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this._previewTime * 6);
    ctx.beginPath();
    ctx.ellipse(bx, by, 60, 74, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const spriteImg = boss.spritePath ? this.assetManager?.get(boss.spritePath) : null;
    if (spriteImg) {
      const targetH = 148;
      const aspect = spriteImg.naturalWidth && spriteImg.naturalHeight ? spriteImg.naturalWidth / spriteImg.naturalHeight : 0.85;
      const targetW = targetH * aspect;
      ctx.drawImage(spriteImg, bx - targetW / 2, by - targetH / 2, targetW, targetH);
    }

    if (this.activeAttackPreview) {
      const p = this.activeAttackPreview;
      p.timer -= dt;
      if (p.timer <= 0) {
        this.activeAttackPreview = null;
        const lbl = document.getElementById('codex-preview-label');
        if (lbl) lbl.textContent = `Fase ${this.activePhaseIdx + 1} • Siaga`;
      } else if (p.timer > 1.8) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
        ctx.fillRect(0, by - 28, bx - 40, 56);
        ctx.strokeStyle = '#f87171';
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(2, by - 28, bx - 44, 56);
        ctx.setLineDash([]);
      } else {
        const vfxImg = p.attack.vfxPath ? this.assetManager?.get(p.attack.vfxPath) : null;
        if (vfxImg) {
          const scroll = (this._previewTime * 340) % 120;
          for (let x = bx - 50 - scroll; x > -60; x -= 110) {
            ctx.drawImage(vfxImg, x - 34, by - 26, 68, 52);
          }
        }
      }
    }
    ctx.restore();
  }
}
