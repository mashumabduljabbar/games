import { recordCompletedGame, recordTournamentWin } from '../storage/statistics.js';
import { clearActiveGame, saveActiveTournament, saveActiveGame } from '../storage/save-manager.js';
import { achievementManager } from '../services/achievement-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { audioManager } from '../services/audio-manager.js';
import { launchConfetti } from '../rendering/animation-manager.js';
import { recordTournamentRound } from '../core/tournament.js';
import { createGameState } from '../core/game-state.js';
import { formatDuration, escapeText } from '../utils/helpers.js';

export async function renderResultScreen(root, ctx) {
  const state = ctx.activeState;
  if (!state) {
    ctx.router.navigate('home');
    return;
  }

  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));
  const rankedPlayers = state.rankings
    .map(id => state.players.find(p => p.id === id))
    .filter(Boolean);

  // Record statistics & evaluate achievements once
  const { stats, isNewRecord } = await recordCompletedGame(state);
  await clearActiveGame();

  let tournamentFinished = false;
  if (ctx.activeTournament && state.tournamentId === ctx.activeTournament.id && !state._tournamentRecorded) {
    state._tournamentRecorded = true;
    recordTournamentRound(ctx.activeTournament, state.rankings);
    await saveActiveTournament(ctx.activeTournament);
    if (ctx.activeTournament.completed) {
      tournamentFinished = true;
      const champ = ctx.activeTournament.standings[0];
      await recordTournamentWin(champ && !champ.isBot);
    }
  }

  const newAchievements = await achievementManager.evaluate(stats);
  if (newAchievements.length > 0) {
    audioManager.playSfx('achievement');
    for (const a of newAchievements) {
      notificationManager.show(`🏅 Pencapaian Terbuka: ${a.name}!`, 'success', 3600);
    }
  }
  if (isNewRecord) {
    notificationManager.show('🌟 Rekor Baru Tercatat!', 'success', 3000);
  }

  const p1 = rankedPlayers[0];
  const p2 = rankedPlayers[1];
  const p3 = rankedPlayers[2];

  const totalRolls = state.players.reduce((s, p) => s + p.stats.diceRolls, 0);
  const totalLadders = state.players.reduce((s, p) => s + p.stats.laddersClimbed, 0);
  const totalSnakes = state.players.reduce((s, p) => s + p.stats.snakesHit, 0);
  const totalSixes = state.players.reduce((s, p) => s + p.stats.sixesRolled, 0);
  const totalPowerUps = state.players.reduce((s, p) => s + p.stats.powerupsUsed, 0);

  root.innerHTML = `
    <section class="screen">
      <div class="card" style="text-align:center;">
        <h1 style="font-size:clamp(1.4rem,4vw,2rem);margin-bottom:6px;">🎉 Selamat! ${escapeText(p1?.name || 'Pemenang')} Menang!</h1>
        ${isNewRecord ? '<span class="badge badge--warn" style="margin-bottom:8px;">🌟 Rekor Baru!</span>' : ''}

        <div class="podium">
          ${p2 ? `
            <div class="podium-slot">
              <div style="font-size:1.8rem;">${charMap.get(p2.characterId)?.emoji || '🐼'}</div>
              <strong style="font-size:0.85rem;">${escapeText(p2.name)}</strong>
              <div class="podium-bar podium-bar--2">2</div>
            </div>` : ''}
          ${p1 ? `
            <div class="podium-slot">
              <div style="font-size:2.3rem;">👑 ${charMap.get(p1.characterId)?.emoji || '🐯'}</div>
              <strong style="font-size:0.95rem;">${escapeText(p1.name)}</strong>
              <div class="podium-bar podium-bar--1">1</div>
            </div>` : ''}
          ${p3 ? `
            <div class="podium-slot">
              <div style="font-size:1.6rem;">${charMap.get(p3.characterId)?.emoji || '🐰'}</div>
              <strong style="font-size:0.85rem;">${escapeText(p3.name)}</strong>
              <div class="podium-bar podium-bar--3">3</div>
            </div>` : ''}
        </div>

        <div class="grid-cards" style="text-align:left;margin-bottom:16px;">
          <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Durasi</strong><div>${formatDuration(state.elapsedMs)}</div></div>
          <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Total Giliran</strong><div>${state.turnCount}</div></div>
          <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Lemparan Dadu</strong><div>${totalRolls} (Angka 6: ${totalSixes})</div></div>
          <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Tangga / Ular</strong><div>🪜 ${totalLadders} / 🐍 ${totalSnakes}</div></div>
          <div style="background:#F8FAFC;padding:10px;border-radius:12px;"><strong>Power Up</strong><div>✨ ${totalPowerUps}</div></div>
        </div>

        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          ${ctx.activeTournament && !ctx.activeTournament.completed ? `
            <button class="btn btn--success btn--lg" id="btn-next-round">🏆 Ronde Berikutnya (${ctx.activeTournament.currentRound}/${ctx.activeTournament.totalRounds})</button>
          ` : `
            <button class="btn btn--primary btn--lg" id="btn-play-again">🎲 Main Lagi</button>
          `}
          ${tournamentFinished ? `<button class="btn btn--success" id="btn-view-trn">🏆 Lihat Juara Turnamen</button>` : ''}
          <button class="btn btn--secondary" id="btn-stats">📊 Lihat Statistik</button>
          <button class="btn btn--secondary" id="btn-home">🏠 Menu Utama</button>
        </div>
      </div>
    </section>
  `;

  launchConfetti(root);

  root.querySelector('#btn-play-again')?.addEventListener('click', async () => {
    const nextState = createGameState({
      config: state.config,
      playersConfig: state.players.map(p => ({
        id: p.id, name: p.name, isBot: p.isBot, characterId: p.characterId, color: p.color
      }))
    });
    ctx.activeState = nextState;
    await saveActiveGame(nextState);
    ctx.router.navigate('game');
  });

  root.querySelector('#btn-next-round')?.addEventListener('click', async () => {
    const trn = ctx.activeTournament;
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

  root.querySelector('#btn-view-trn')?.addEventListener('click', () => ctx.router.navigate('tournament'));
  root.querySelector('#btn-stats')?.addEventListener('click', () => ctx.router.navigate('statistics'));
  root.querySelector('#btn-home')?.addEventListener('click', () => ctx.router.navigate('home'));
}
