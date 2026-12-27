import { loadStatistics, loadGameHistory } from '../storage/statistics.js';
import { formatDuration, formatDateID, escapeText } from '../utils/helpers.js';

export async function renderStatisticsScreen(root, ctx) {
  const [stats, history] = await Promise.all([loadStatistics(), loadGameHistory()]);
  let filter = 'all';

  const winRate = stats.gamesCompleted > 0
    ? Math.round((stats.wins / stats.gamesCompleted) * 100)
    : 0;

  const favChar = Object.entries(stats.characterUsage || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  const favTheme = Object.entries(stats.themeUsage || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

  function render() {
    const filtered = history.filter(h => {
      if (filter === 'all') return true;
      if (filter === 'bot') return h.mode === 'bot';
      if (filter === 'multiplayer') return h.mode === 'local' || h.mode === 'mixed' || h.mode === 'webrtc';
      if (filter === 'powerup') return h.powerUpMode;
      if (filter === 'tournament') return h.mode === 'tournament';
      return String(h.boardSize) === filter;
    });

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Statistik & Rekor</h1>
          <span></span>
        </header>

        <div class="card">
          <h2 style="margin-bottom:12px;">Ringkasan Karier</h2>
          <div class="grid-cards">
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Permainan Selesai</strong><div style="font-size:1.3rem;font-weight:900;">${stats.gamesCompleted}</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Menang / Kalah</strong><div style="font-size:1.2rem;font-weight:900;">${stats.wins} / ${stats.losses} (${winRate}%)</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Turnamen Menang</strong><div style="font-size:1.3rem;font-weight:900;">${stats.tournamentsWon} / ${stats.tournamentsPlayed}</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Lemparan Dadu</strong><div style="font-size:1.3rem;font-weight:900;">${stats.diceRolls} (6: ${stats.sixesRolled})</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Tangga / Ular</strong><div style="font-size:1.2rem;font-weight:900;">🪜 ${stats.laddersClimbed} / 🐍 ${stats.snakesHit}</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Power Up Dipakai</strong><div style="font-size:1.3rem;font-weight:900;">✨ ${stats.powerupsUsed}</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Karakter Favorit</strong><div style="font-weight:800;text-transform:capitalize;">${escapeText(favChar)}</div></div>
            <div style="background:#F8FAFC;padding:12px;border-radius:12px;"><strong>Tema Favorit</strong><div style="font-weight:800;text-transform:capitalize;">${escapeText(favTheme)}</div></div>
          </div>
        </div>

        <div class="card">
          <h2 style="margin-bottom:10px;">Statistik Lemparan Interaktif</h2>
          ${(() => {
            const di = stats.diceInteraction || { totalRolls: 0, interactiveRolls: 0, quickRolls: 0, powerSum: 0, maxPower: 0, holdDurationSumMs: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } };
            const avgPower = di.totalRolls > 0 ? Math.round(di.powerSum / di.totalRolls) : 0;
            const avgHold = di.interactiveRolls > 0 ? Math.round(di.holdDurationSumMs / di.interactiveRolls) : 0;
            const maxFreq = Math.max(1, ...[1, 2, 3, 4, 5, 6].map(n => di.distribution?.[n] || 0));
            return `
              <div class="grid-cards" style="margin-bottom:14px;">
                <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Total Lemparan</strong><div>${di.totalRolls} (Interaktif: ${di.interactiveRolls}, Cepat: ${di.quickRolls})</div></div>
                <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Rata-rata Power</strong><div>${avgPower}% (Tertinggi: ${di.maxPower}%)</div></div>
                <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Rata-rata Tahan</strong><div>${avgHold} ms</div></div>
              </div>
              <div style="font-size:0.86rem;font-weight:800;margin-bottom:6px;">Distribusi Hasil Dadu 1–6</div>
              <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;align-items:end;height:96px;padding-top:8px;">
                ${[1, 2, 3, 4, 5, 6].map(n => {
                  const cnt = di.distribution?.[n] || 0;
                  const hPct = Math.max(8, Math.round((cnt / maxFreq) * 100));
                  return `
                    <div style="display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;gap:4px;">
                      <span style="font-size:0.75rem;font-weight:700;">${cnt}</span>
                      <div style="width:100%;max-width:36px;height:${hPct}%;background:#F59E0B;border-radius:6px 6px 0 0;"></div>
                      <strong style="font-size:0.82rem;">🎲${n}</strong>
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          })()}
        </div>

        <div class="card">
          <h2 style="margin-bottom:10px;">Rekor per Ukuran Papan</h2>
          <div class="grid-cards">
            ${[36, 64, 100, 144].map(sz => {
              const r = stats.recordsByBoard?.[String(sz)] || {};
              return `
                <div style="background:#FFFBEB;padding:12px;border-radius:12px;border:1.5px solid #FDE68A;">
                  <strong>Papan ${sz} Kotak</strong>
                  <div style="font-size:0.86rem;margin-top:4px;">Tercepat: ${r.fastestMs ? formatDuration(r.fastestMs) : '-'}</div>
                  <div style="font-size:0.86rem;">Lemparan tersedikit: ${r.fewestRolls || '-'}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <h2>Riwayat Permainan (${filtered.length})</h2>
            <select id="hist-filter" style="min-height:40px;padding:6px 10px;border-radius:10px;">
              <option value="all" ${filter === 'all' ? 'selected' : ''}>Semua Permainan</option>
              <option value="bot" ${filter === 'bot' ? 'selected' : ''}>Lawan Komputer</option>
              <option value="multiplayer" ${filter === 'multiplayer' ? 'selected' : ''}>Multiplayer</option>
              <option value="powerup" ${filter === 'powerup' ? 'selected' : ''}>Mode Power Up</option>
              <option value="tournament" ${filter === 'tournament' ? 'selected' : ''}>Turnamen</option>
              <option value="36" ${filter === '36' ? 'selected' : ''}>Papan 36</option>
              <option value="64" ${filter === '64' ? 'selected' : ''}>Papan 64</option>
              <option value="100" ${filter === '100' ? 'selected' : ''}>Papan 100</option>
              <option value="144" ${filter === '144' ? 'selected' : ''}>Papan 144</option>
            </select>
          </div>
          ${filtered.length === 0 ? '<p style="color:#64748B;">Belum ada riwayat permainan untuk filter ini.</p>' : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${filtered.slice(0, 30).map(h => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;background:#F8FAFC;border-radius:10px;">
                  <div>
                    <strong>${h.humanWon ? '🏆' : '🎮'} Juara: ${escapeText(h.winnerName)}</strong>
                    <div style="font-size:0.82rem;color:#64748B;">Papan ${h.boardSize} • ${h.playerCount} pemain • ${formatDuration(h.elapsedMs)}</div>
                  </div>
                  <span style="font-size:0.8rem;color:#64748B;">${formatDateID(h.finishedAt)}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#hist-filter').addEventListener('change', (e) => {
      filter = e.target.value;
      render();
    });
  }

  render();
}
