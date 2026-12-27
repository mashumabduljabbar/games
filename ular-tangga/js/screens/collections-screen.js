import { achievementManager } from '../services/achievement-manager.js';
import { getActiveProfile, updateProfile, unlockItemWithCoins } from '../storage/profiles.js';
import { notificationManager } from '../services/notification-manager.js';
import { audioManager } from '../services/audio-manager.js';

export async function renderCollectionsScreen(root, ctx) {
  const unlockedMap = await achievementManager.getUnlockedMap();
  const achChars = new Set(achievementManager.getUnlockedCharacterIds(unlockedMap));
  const achThemes = new Set(achievementManager.getUnlockedThemeIds(unlockedMap));
  let tab = ctx.collectionTab || 'characters';

  function render() {
    const profile = getActiveProfile();
    const unlockedChars = new Set([...achChars, ...(profile.unlockedCharacters || [])]);
    const unlockedThemes = new Set([...achThemes, ...(profile.unlockedThemes || [])]);
    const unlockedDice = new Set(profile.unlockedDice || ['klasik', 'kayu', 'zamrud']);
    const unlockedAcc = new Set(profile.unlockedAccessories || ['topi_petualang', 'kacamata_hitam', 'syal_merah']);

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Hadiah & Koleksi</h1>
          <span class="badge badge--warn">🪙 ${profile.coins} Koin</span>
        </header>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn ${tab === 'characters' ? 'btn--primary' : 'btn--ghost'}" data-tab="characters">🐯 Karakter (${unlockedChars.size}/${ctx.data.characters.length})</button>
          <button class="btn ${tab === 'themes' ? 'btn--primary' : 'btn--ghost'}" data-tab="themes">🎨 Tema (${unlockedThemes.size}/${ctx.data.themes.length})</button>
          <button class="btn ${tab === 'dice' ? 'btn--primary' : 'btn--ghost'}" data-tab="dice">🎲 Dadu (${unlockedDice.size}/${ctx.data.diceSkins.length})</button>
          <button class="btn ${tab === 'accessories' ? 'btn--primary' : 'btn--ghost'}" data-tab="accessories">🎩 Aksesori (${unlockedAcc.size}/${ctx.data.accessories.length})</button>
        </div>

        <div class="grid-cards">
          ${tab === 'characters' ? ctx.data.characters.map(c => {
            const ok = unlockedChars.has(c.id);
            const equipped = profile.characterId === c.id;
            return `
              <div class="card" style="text-align:center;opacity:${ok ? '1' : '0.78'};">
                <span class="badge" style="background:#E2E8F0;color:#334155;margin-bottom:6px;">${c.rarity || 'Umum'}</span>
                <div style="width:60px;height:60px;margin:0 auto 8px;border-radius:50%;background:${c.color};display:flex;align-items:center;justify-content:center;font-size:1.9rem;">
                  ${c.emoji}
                </div>
                <h3 style="margin-bottom:4px;">${c.name}</h3>
                <p style="font-size:0.78rem;color:#475569;margin-bottom:8px;">${c.tagline}</p>
                ${ok
                  ? (equipped ? '<span class="badge badge--ok">✓ Digunakan</span>' : `<button class="btn btn--secondary btn-equip-char" data-id="${c.id}">Gunakan</button>`)
                  : (c.coinCost ? `<button class="btn btn--primary btn-buy" data-key="unlockedCharacters" data-id="${c.id}" data-cost="${c.coinCost}">🪙 Buka (${c.coinCost})</button>` : `<span class="badge badge--warn">🔒 ${c.unlockHint}</span>`)}
              </div>
            `;
          }).join('') : tab === 'themes' ? ctx.data.themes.map(t => {
            const ok = unlockedThemes.has(t.id);
            const equipped = profile.themeId === t.id;
            return `
              <div class="card" style="opacity:${ok ? '1' : '0.78'};">
                <div style="height:64px;border-radius:12px;margin-bottom:8px;background:linear-gradient(135deg,${t.palette.bg},${t.palette.bgSecondary});display:flex;align-items:center;justify-content:center;gap:8px;font-size:1.4rem;border:3px solid ${t.palette.boardBorder};">
                  ${t.decor.join(' ')}
                </div>
                <h3 style="margin-bottom:4px;">${t.name}</h3>
                <p style="font-size:0.78rem;color:#475569;margin-bottom:8px;">${t.description}</p>
                ${ok
                  ? (equipped ? '<span class="badge badge--ok">✓ Favorit</span>' : `<button class="btn btn--secondary btn-equip-theme" data-id="${t.id}">Pilih Tema</button>`)
                  : (t.coinCost ? `<button class="btn btn--primary btn-buy" data-key="unlockedThemes" data-id="${t.id}" data-cost="${t.coinCost}">🪙 Buka (${t.coinCost})</button>` : `<span class="badge badge--warn">🔒 ${t.unlockHint}</span>`)}
              </div>
            `;
          }).join('') : tab === 'dice' ? ctx.data.diceSkins.map(d => {
            const ok = unlockedDice.has(d.id);
            const equipped = profile.diceSkinId === d.id;
            return `
              <div class="card" style="text-align:center;opacity:${ok ? '1' : '0.78'};">
                <span class="badge" style="background:#E2E8F0;color:#334155;margin-bottom:8px;">${d.rarity}</span>
                <div style="width:54px;height:54px;margin:0 auto 10px;border-radius:12px;background:${d.bg};border:3px solid ${d.border};display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:${d.pip};font-weight:900;">⚅</div>
                <h3 style="margin-bottom:8px;">${d.name}</h3>
                ${ok
                  ? (equipped ? '<span class="badge badge--ok">✓ Digunakan</span>' : `<button class="btn btn--secondary btn-equip-dice" data-id="${d.id}">Gunakan</button>`)
                  : `<button class="btn btn--primary btn-buy" data-key="unlockedDice" data-id="${d.id}" data-cost="${d.coinCost}">🪙 Buka (${d.coinCost})</button>`}
              </div>
            `;
          }).join('') : ctx.data.accessories.map(a => {
            const ok = unlockedAcc.has(a.id);
            const equipped = (profile.accessories || []).includes(a.id);
            return `
              <div class="card" style="text-align:center;opacity:${ok ? '1' : '0.78'};">
                <span class="badge" style="background:#E2E8F0;color:#334155;margin-bottom:6px;">${a.category}</span>
                <div style="font-size:2.1rem;margin:6px 0;">${a.icon}</div>
                <h3 style="margin-bottom:8px;">${a.name}</h3>
                ${ok
                  ? `<button class="btn ${equipped ? 'btn--success' : 'btn--secondary'} btn-toggle-acc" data-id="${a.id}">${equipped ? '✓ Dipakai' : 'Pasang'}</button>`
                  : `<button class="btn btn--primary btn-buy" data-key="unlockedAccessories" data-id="${a.id}" data-cost="${a.coinCost}">🪙 Buka (${a.coinCost})</button>`}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));

    root.querySelectorAll('.btn-buy').forEach(b => {
      b.addEventListener('click', () => {
        const res = unlockItemWithCoins(profile.id, b.dataset.key, b.dataset.id, Number(b.dataset.cost));
        if (res.ok) {
          audioManager.playSfx('achievement');
          notificationManager.show('Item baru berhasil dibuka!', 'success');
          render();
        } else {
          notificationManager.show(res.reason, 'warn');
        }
      });
    });

    root.querySelectorAll('.btn-equip-char').forEach(b => b.addEventListener('click', () => {
      updateProfile(profile.id, { characterId: b.dataset.id });
      notificationManager.show('Karakter favorit diperbarui!', 'success');
      render();
    }));
    root.querySelectorAll('.btn-equip-theme').forEach(b => b.addEventListener('click', () => {
      updateProfile(profile.id, { themeId: b.dataset.id });
      notificationManager.show('Tema favorit diperbarui!', 'success');
      render();
    }));
    root.querySelectorAll('.btn-equip-dice').forEach(b => b.addEventListener('click', () => {
      updateProfile(profile.id, { diceSkinId: b.dataset.id });
      notificationManager.show('Desain dadu diperbarui!', 'success');
      render();
    }));
    root.querySelectorAll('.btn-toggle-acc').forEach(b => b.addEventListener('click', () => {
      const curr = new Set(profile.accessories || []);
      if (curr.has(b.dataset.id)) curr.delete(b.dataset.id);
      else curr.add(b.dataset.id);
      updateProfile(profile.id, { accessories: [...curr] });
      render();
    }));
  }

  render();
}
