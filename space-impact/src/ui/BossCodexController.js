import { globalDialog } from '../systems/DialogSystem.js';

export class BossCodexController {
  constructor({ codexSystem, assetManager = null } = {}) {
    this.codex = codexSystem;
    this.assetManager = assetManager;
    this.activeBoss = null;
    this.activePhaseIdx = 0;
    this.activeAttackPreview = null; // { attack, timer, stage }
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
      card.className = 'codex-card';
      const statusBadge = boss.progress.defeated
        ? `<span class="codex-badge codex-badge-defeated">✓ Dikalahkan (${boss.progress.wins}×)</span>`
        : `<span class="codex-badge codex-badge-pending">Belum Dikalahkan</span>`;
      const imgHtml = boss.spritePath
        ? `<img src="${boss.spritePath}" alt="${boss.name}" loading="lazy" />`
        : `<span style="font-family:monospace;color:#86efac;font-size:0.75rem;">[CLASSIC LCD]</span>`;

      card.innerHTML = `
        <div class="codex-card-thumb">${imgHtml}</div>
        <div class="codex-card-title">${boss.name}</div>
        <div class="codex-card-meta">${boss.mode === 'classic' ? 'Classic' : 'Modern'} Lv ${String(boss.levelNumber).padStart(2, '0')} • ${boss.location}</div>
        <div class="codex-card-meta">${boss.threatTier} • ${boss.phaseCount} Fase</div>
        <div>${statusBadge}</div>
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
      const artHtml = boss.spritePath
        ? `<img src="${boss.spritePath}" alt="${boss.name}" />`
        : `<div style="padding:24px 8px;font-family:monospace;color:#86efac;">CLASSIC PIXEL ART</div>`;
      const recordText = boss.progress.defeated
        ? `Menang ${boss.progress.wins}× • Kesulitan tertinggi: ${boss.progress.highestDifficulty || '-'}`
        : 'Belum pernah dikalahkan';

      body.innerHTML = `
        <div class="codex-detail-grid">
          <div class="codex-detail-art">${artHtml}</div>
          <div>
            <h4 style="margin:0 0 4px;">${boss.name}</h4>
            <div class="codex-card-meta" style="margin-bottom:6px;">${boss.title} • ${boss.location} • ${boss.threatTier}</div>
            <p style="margin:0 0 8px;font-size:0.84rem;color:#cbd5e1;">${boss.description}</p>
            <div class="codex-card-meta"><strong>HP:</strong> Mudah ${boss.hpByDifficulty.easy} • Normal ${boss.hpByDifficulty.normal} • Sulit ${boss.hpByDifficulty.hard}</div>
            <div class="codex-card-meta"><strong>Tips:</strong> ${boss.tips}</div>
            <div class="codex-card-meta"><strong>Reward:</strong> ${boss.rewardText}</div>
            <div class="codex-card-meta"><strong>Rekor:</strong> ${recordText}</div>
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
    ctx.fillStyle = '#050b18';
    ctx.fillRect(0, 0, w, h);

    // Environment art
    const envImg = boss.environmentPath ? this.assetManager?.get(boss.environmentPath) : null;
    if (envImg) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(envImg, 24, 16, 150, 150);
      ctx.globalAlpha = 1;
    }

    // Phase aura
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

    // Boss gameplay sprite
    const spriteImg = boss.spritePath ? this.assetManager?.get(boss.spritePath) : null;
    if (spriteImg) {
      const targetH = 148;
      const aspect = spriteImg.naturalWidth && spriteImg.naturalHeight ? spriteImg.naturalWidth / spriteImg.naturalHeight : 0.85;
      const targetW = targetH * aspect;
      ctx.drawImage(spriteImg, bx - targetW / 2, by - targetH / 2, targetW, targetH);
    } else {
      ctx.fillStyle = '#86efac';
      ctx.font = '700 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(boss.name, bx, by);
    }

    // Attack VFX preview (no damage, no progress impact)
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
