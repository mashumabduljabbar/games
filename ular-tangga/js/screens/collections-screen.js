import { achievementManager } from '../services/achievement-manager.js';

export async function renderCollectionsScreen(root, ctx) {
  const unlockedMap = await achievementManager.getUnlockedMap();
  const unlockedChars = new Set(achievementManager.getUnlockedCharacterIds(unlockedMap));
  const unlockedThemes = new Set(achievementManager.getUnlockedThemeIds(unlockedMap));
  let tab = ctx.collectionTab || 'characters';

  function render() {
    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">${tab === 'characters' ? 'Koleksi Karakter' : 'Koleksi Tema'}</h1>
          <div style="display:flex;gap:6px;">
            <button class="btn ${tab === 'characters' ? 'btn--primary' : 'btn--ghost'}" id="tab-chars">Karakter</button>
            <button class="btn ${tab === 'themes' ? 'btn--primary' : 'btn--ghost'}" id="tab-themes">Tema</button>
          </div>
        </header>

        <div class="grid-cards">
          ${tab === 'characters' ? ctx.data.characters.map(c => {
            const ok = unlockedChars.has(c.id);
            return `
              <div class="card" style="text-align:center;opacity:${ok ? '1' : '0.68'};">
                <div style="width:64px;height:64px;margin:0 auto 10px;border-radius:50%;background:${c.color};display:flex;align-items:center;justify-content:center;font-size:2rem;">
                  ${c.emoji}
                </div>
                <h3 style="margin-bottom:4px;">${c.name}</h3>
                <p style="font-size:0.82rem;color:#475569;margin-bottom:8px;">${c.tagline}</p>
                <span class="badge ${ok ? 'badge--ok' : 'badge--warn'}">${ok ? '✓ Terbuka' : '🔒 ' + c.unlockHint}</span>
              </div>
            `;
          }).join('') : ctx.data.themes.map(t => {
            const ok = unlockedThemes.has(t.id);
            return `
              <div class="card" style="opacity:${ok ? '1' : '0.72'};">
                <div style="height:68px;border-radius:12px;margin-bottom:10px;background:linear-gradient(135deg,${t.palette.bg},${t.palette.bgSecondary});display:flex;align-items:center;justify-content:center;gap:10px;font-size:1.5rem;border:3px solid ${t.palette.boardBorder};">
                  ${t.decor.join(' ')}
                </div>
                <h3 style="margin-bottom:4px;">${t.name}</h3>
                <p style="font-size:0.82rem;color:#475569;margin-bottom:8px;">${t.description}</p>
                <span class="badge ${ok ? 'badge--ok' : 'badge--warn'}">${ok ? '✓ Terbuka' : '🔒 ' + t.unlockHint}</span>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#tab-chars').addEventListener('click', () => { tab = 'characters'; render(); });
    root.querySelector('#tab-themes').addEventListener('click', () => { tab = 'themes'; render(); });
  }

  render();
}
