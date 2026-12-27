import { achievementManager } from '../services/achievement-manager.js';
import { loadStatistics } from '../storage/statistics.js';
import { formatDateID } from '../utils/helpers.js';

export async function renderAchievementsScreen(root, ctx) {
  const [unlockedMap, stats] = await Promise.all([
    achievementManager.getUnlockedMap(),
    loadStatistics()
  ]);

  const unlockedCharsCount = achievementManager.getUnlockedCharacterIds(unlockedMap).length;
  const enriched = {
    ...stats,
    themesPlayedCount: Array.isArray(stats.themesPlayed) ? stats.themesPlayed.length : 0,
    charactersUnlockedCount: unlockedCharsCount
  };

  const total = ctx.data.achievements.length;
  const doneCount = Object.keys(unlockedMap).length;

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <button class="btn btn--ghost" id="btn-back">← Kembali</button>
        <h1 class="topbar__title">Pencapaian (${doneCount}/${total})</h1>
        <span></span>
      </header>

      <div class="grid-cards">
        ${ctx.data.achievements.map(a => {
          const rec = unlockedMap[a.id];
          const curr = Math.min(a.target, Number(enriched[a.metric] || 0));
          const pct = Math.round((curr / a.target) * 100);
          return `
            <div class="card" style="opacity:${rec ? '1' : '0.82'};">
              <div style="font-size:1.9rem;margin-bottom:6px;">${a.icon}</div>
              <h3 style="margin-bottom:4px;">${a.name}</h3>
              <p style="font-size:0.84rem;color:#475569;margin-bottom:8px;">${a.description}</p>
              ${a.reward ? `<div style="font-size:0.78rem;color:#B45309;font-weight:700;margin-bottom:6px;">🎁 Hadiah: ${a.reward}</div>` : ''}
              <div style="height:8px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin-bottom:6px;">
                <div style="height:100%;width:${rec ? 100 : pct}%;background:${rec ? '#16A34A' : '#F59E0B'};"></div>
              </div>
              <div style="font-size:0.78rem;color:#475569;">
                ${rec ? `✓ Terbuka (${formatDateID(rec.unlockedAt)})` : `Progres: ${curr}/${a.target}`}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;

  root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
}
