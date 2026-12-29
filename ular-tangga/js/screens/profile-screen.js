import {
  loadProfiles, getActiveProfile, setActiveProfile,
  addProfile, updateProfile, deleteProfile, requiredXpForLevel
} from '../storage/profiles.js';
import {
  loadCustomAvatar, saveCustomAvatar, deleteCustomAvatar, processAvatarFile
} from '../storage/custom-avatar.js';
import { notificationManager } from '../services/notification-manager.js';
import { escapeText } from '../utils/helpers.js';

export async function renderProfileScreen(root, ctx) {
  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));

  async function render() {
    const profiles = loadProfiles();
    const active = getActiveProfile();
    const customPhoto = await loadCustomAvatar(active.id);
    const reqXp = requiredXpForLevel(active.level);
    const xpPct = Math.min(100, Math.round((active.xp / reqXp) * 100));

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Profil Pemain</h1>
          <span></span>
        </header>

        <div class="card">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <div style="width:72px;height:72px;border-radius:50%;overflow:hidden;border:3px solid #F59E0B;background:${charMap.get(active.characterId)?.color || '#F97316'};display:flex;align-items:center;justify-content:center;font-size:2.3rem;">
              ${customPhoto ? `<img src="${customPhoto}" alt="Foto Karakter Saya" style="width:100%;height:100%;object-fit:cover;" />` : (charMap.get(active.characterId)?.emoji || '🐯')}
            </div>
            <div style="flex:1;min-width:180px;">
              <h2>${escapeText(active.name)}</h2>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin:6px 0;">
                <span class="badge badge--ok">Level ${active.level}</span>
                <span class="badge badge--warn">🪙 ${active.coins} Koin</span>
              </div>
              <div style="font-size:0.82rem;color:#475569;">XP: ${active.xp} / ${reqXp}</div>
              <div style="height:10px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin-top:4px;">
                <div style="height:100%;width:${xpPct}%;background:#16A34A;"></div>
              </div>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
            <input type="text" id="inp-rename" value="${escapeText(active.name)}" maxlength="20" style="min-height:42px;padding:8px 12px;border-radius:10px;border:2px solid #CBD5E1;flex:1;min-width:160px;" />
            <button class="btn btn--primary" id="btn-save-name">Simpan Nama</button>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid #E2E8F0;">
            <strong style="display:block;margin-bottom:8px;">📸 Karakter Saya (Kamera & Galeri — Tersimpan Lokal)</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label class="btn btn--primary" style="cursor:pointer;">
                📷 Ambil Foto
                <input type="file" id="inp-cam" accept="image/*" capture="user" style="display:none;" />
              </label>
              <label class="btn btn--secondary" style="cursor:pointer;">
                🖼️ Pilih dari Galeri
                <input type="file" id="inp-gal" accept="image/jpeg,image/png,image/webp" style="display:none;" />
              </label>
              ${customPhoto ? '<button class="btn btn--danger" id="btn-del-photo">Hapus Foto</button>' : ''}
            </div>
          </div>
        </div>

        <div class="card">
          <h2 style="margin-bottom:10px;">Daftar Profil Lokal (${profiles.length})</h2>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${profiles.map(p => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;background:${p.id === active.id ? '#FEF3C7' : '#F8FAFC'};border-radius:12px;">
                <div>
                  <strong>${charMap.get(p.characterId)?.emoji || '🐯'} ${escapeText(p.name)}</strong>
                  <div style="font-size:0.8rem;color:#64748B;">Level ${p.level} • 🪙 ${p.coins} Koin</div>
                </div>
                <div style="display:flex;gap:6px;">
                  ${p.id === active.id ? '<span class="badge badge--ok">Aktif</span>' : `<button class="btn btn--secondary btn-pick" data-id="${p.id}">Pilih</button>`}
                  ${profiles.length > 1 ? `<button class="btn btn--danger btn-del" data-id="${p.id}">Hapus</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="inp-new-prof" placeholder="Nama profil baru..." maxlength="20" style="min-height:42px;padding:8px 12px;border-radius:10px;border:2px solid #CBD5E1;flex:1;min-width:160px;" />
            <button class="btn btn--success" id="btn-add-prof">+ Buat Profil</button>
          </div>
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#btn-save-name').addEventListener('click', () => {
      const name = root.querySelector('#inp-rename').value.trim();
      if (!name) return;
      updateProfile(active.id, { name });
      notificationManager.show('Nama profil diperbarui!', 'success');
      render();
    });

    const handlePhoto = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await processAvatarFile(file);
        await saveCustomAvatar(active.id, dataUrl);
        notificationManager.show('Foto Karakter Saya berhasil disimpan lokal!', 'success');
        render();
      } catch (err) {
        notificationManager.show(err.message || 'Gagal memproses foto. Gunakan format JPEG atau PNG.', 'danger');
      }
      e.target.value = '';
    };
    root.querySelector('#inp-cam').addEventListener('change', handlePhoto);
    root.querySelector('#inp-gal').addEventListener('change', handlePhoto);
    root.querySelector('#btn-del-photo')?.addEventListener('click', async () => {
      await deleteCustomAvatar(active.id);
      notificationManager.show('Foto dihapus, kembali ke karakter bawaan.', 'info');
      render();
    });
    root.querySelector('#btn-add-prof').addEventListener('click', () => {
      const name = root.querySelector('#inp-new-prof').value.trim();
      if (!name) return;
      addProfile(name);
      notificationManager.show(`Profil "${name}" berhasil dibuat!`, 'success');
      render();
    });
    root.querySelectorAll('.btn-pick').forEach(b => {
      b.addEventListener('click', () => {
        setActiveProfile(b.dataset.id);
        notificationManager.show('Profil aktif diganti.', 'info');
        render();
      });
    });
    root.querySelectorAll('.btn-del').forEach(b => {
      b.addEventListener('click', () => {
        deleteProfile(b.dataset.id);
        notificationManager.show('Profil dihapus.', 'warn');
        render();
      });
    });
  }

  render();
}
