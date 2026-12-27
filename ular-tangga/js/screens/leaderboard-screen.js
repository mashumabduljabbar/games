import { loadProfiles } from '../storage/profiles.js';
import { loadStatistics } from '../storage/statistics.js';
import { formatDuration, escapeText } from '../utils/helpers.js';

export async function renderLeaderboardScreen(root, ctx) {
  const [profiles, stats] = await Promise.all([
    Promise.resolve(loadProfiles()),
    loadStatistics()
  ]);
  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));

  const sortedByLevel = [...profiles].sort((a, b) => (b.level - a.level) || (b.xp - a.xp));

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <button class="btn btn--ghost" id="btn-back">← Kembali</button>
        <h1 class="topbar__title">Papan Peringkat Lokal</h1>
        <span class="badge">Perangkat Ini</span>
      </header>

      <div class="card">
        <p style="font-size:0.86rem;color:#64748B;margin-bottom:12px;">
          Peringkat profil lokal pada perangkat ini (bukan papan peringkat global online).
        </p>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;text-align:left;">
            <thead>
              <tr style="border-bottom:2px solid #E2E8F0;">
                <th style="padding:8px;">#</th>
                <th style="padding:8px;">Profil</th>
                <th style="padding:8px;">Level</th>
                <th style="padding:8px;">Koin</th>
                <th style="padding:8px;">Menang</th>
              </tr>
            </thead>
            <tbody>
              ${sortedByLevel.map((p, idx) => `
                <tr style="border-bottom:1px solid #F1F5F9;">
                  <td style="padding:8px;font-weight:900;">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</td>
                  <td style="padding:8px;">${charMap.get(p.characterId)?.emoji || '🐯'} ${escapeText(p.name)}</td>
                  <td style="padding:8px;font-weight:800;">Lv. ${p.level}</td>
                  <td style="padding:8px;">🪙 ${p.coins}</td>
                  <td style="padding:8px;">${p.stats?.wins || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2 style="margin-bottom:10px;">Rekor Terbaik per Ukuran Papan</h2>
        <div class="grid-cards">
          ${[36, 64, 100, 144].map(sz => {
            const r = stats.recordsByBoard?.[String(sz)] || {};
            return `
              <div style="background:#FFFBEB;padding:12px;border-radius:12px;border:1.5px solid #FDE68A;">
                <strong>Papan ${sz} Kotak</strong>
                <div style="font-size:0.84rem;margin-top:4px;">Tercepat: ${r.fastestMs ? formatDuration(r.fastestMs) : '-'}</div>
                <div style="font-size:0.84rem;">Lemparan tersedikit: ${r.fewestRolls || '-'}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;

  root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
}
