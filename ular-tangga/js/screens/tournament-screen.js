import { loadActiveTournament, clearActiveTournament, saveActiveGame } from '../storage/save-manager.js';
import { createGameState } from '../core/game-state.js';
import { escapeText } from '../utils/helpers.js';

export async function renderTournamentScreen(root, ctx) {
  const trn = ctx.activeTournament || await loadActiveTournament();
  ctx.activeTournament = trn;
  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <button class="btn btn--ghost" id="btn-back">← Kembali</button>
        <h1 class="topbar__title">Mode Turnamen</h1>
        <span></span>
      </header>

      ${!trn ? `
        <div class="card" style="text-align:center;">
          <h2 style="margin-bottom:10px;">🏆 Mulai Turnamen Baru</h2>
          <p style="color:#475569;margin-bottom:18px;">Bertanding dalam 3, 5, 7, atau 10 ronde dengan sistem poin peringkat dan tie-breaker otomatis.</p>
          <button class="btn btn--primary btn--lg" id="btn-new-trn">Buat Turnamen Baru</button>
        </div>
      ` : `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <h2>${trn.completed ? '🏆 Turnamen Selesai!' : `Ronde ${trn.currentRound} dari ${trn.totalRounds}${trn.isTieBreakerRound ? ' (Tie-Breaker)' : ''}`}</h2>
            <button class="btn btn--danger" id="btn-reset-trn">Hapus Turnamen</button>
          </div>

          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;text-align:left;">
              <thead>
                <tr style="border-bottom:2px solid #E2E8F0;">
                  <th style="padding:8px;">#</th>
                  <th style="padding:8px;">Pemain</th>
                  <th style="padding:8px;">Poin</th>
                  <th style="padding:8px;">Juara 1</th>
                </tr>
              </thead>
              <tbody>
                ${trn.standings.map((s, idx) => `
                  <tr style="border-bottom:1px solid #F1F5F9;">
                    <td style="padding:8px;font-weight:800;">${idx === 0 && trn.completed ? '👑 1' : idx + 1}</td>
                    <td style="padding:8px;">${charMap.get(s.characterId)?.emoji || '🐯'} ${escapeText(s.name)}</td>
                    <td style="padding:8px;font-weight:800;">${s.points}</td>
                    <td style="padding:8px;">${s.firstPlaces}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
            ${!trn.completed ? `<button class="btn btn--success btn--lg" id="btn-play-round">▶️ Mainkan Ronde ${trn.currentRound}</button>` : ''}
            <button class="btn btn--primary" id="btn-new-trn">Turnamen Baru</button>
          </div>
        </div>
      `}
    </section>
  `;

  root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
  root.querySelector('#btn-new-trn')?.addEventListener('click', () => {
    ctx.setupPresetMode = 'tournament';
    ctx.router.navigate('setup');
  });
  root.querySelector('#btn-reset-trn')?.addEventListener('click', async () => {
    await clearActiveTournament();
    ctx.activeTournament = null;
    renderTournamentScreen(root, ctx);
  });
  root.querySelector('#btn-play-round')?.addEventListener('click', async () => {
    const nextState = createGameState({
      config: trn.config,
      playersConfig: trn.standings.map(s => ({
        id: s.playerId, name: s.name, isBot: s.isBot, characterId: s.characterId, color: s.color
      })),
      tournamentId: trn.id
    });
    ctx.activeState = nextState;
    await saveActiveGame(nextState);
    ctx.router.navigate('game');
  });
}
