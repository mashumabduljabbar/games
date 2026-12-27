import { db } from './database.js';
import { generateId } from '../utils/helpers.js';

const STATS_ID = 'global_stats';

export function createEmptyStats() {
  return {
    id: STATS_ID,
    gamesCompleted: 0,
    wins: 0,
    losses: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
    tournamentsPlayed: 0,
    tournamentsWon: 0,
    diceRolls: 0,
    sixesRolled: 0,
    laddersClimbed: 0,
    snakesHit: 0,
    powerupsUsed: 0,
    shieldsBlocked: 0,
    marathonCompleted: 0,
    fastWins: 0,
    multiplayerCompleted: 0,
    sixHumanCompleted: 0,
    comebackWins: 0,
    themesPlayed: [],
    characterUsage: {},
    themeUsage: {},
    recordsByBoard: {
      36: { fastestMs: null, fewestRolls: null },
      64: { fastestMs: null, fewestRolls: null },
      100: { fastestMs: null, fewestRolls: null },
      144: { fastestMs: null, fewestRolls: null }
    },
    recordedGameIds: []
  };
}

export async function loadStatistics() {
  const rec = await db.get('statistics', STATS_ID);
  return rec ? { ...createEmptyStats(), ...rec } : createEmptyStats();
}

export async function recordCompletedGame(state) {
  const stats = await loadStatistics();
  if (stats.recordedGameIds.includes(state.gameId)) {
    return { stats, isNewRecord: false };
  }

  const winnerId = state.rankings[0];
  const winner = state.players.find(p => p.id === winnerId);
  const humanPlayers = state.players.filter(p => !p.isBot);
  const primaryHuman = humanPlayers[0] || state.players[0];
  const humanWon = winner && !winner.isBot;

  stats.gamesCompleted += 1;
  stats.recordedGameIds.push(state.gameId);
  if (stats.recordedGameIds.length > 200) stats.recordedGameIds.shift();

  if (humanWon) {
    stats.wins += 1;
    stats.currentWinStreak += 1;
    stats.bestWinStreak = Math.max(stats.bestWinStreak, stats.currentWinStreak);
    if (state.elapsedMs > 0 && state.elapsedMs < 180000) {
      stats.fastWins += 1;
    }
    if (winner.stats.snakesHit >= 5) {
      stats.comebackWins += 1;
    }
  } else {
    stats.losses += 1;
    stats.currentWinStreak = 0;
  }

  // Aggregate human stats (or primary player)
  for (const p of humanPlayers) {
    stats.diceRolls += p.stats.diceRolls;
    stats.sixesRolled += p.stats.sixesRolled;
    stats.laddersClimbed += p.stats.laddersClimbed;
    stats.snakesHit += p.stats.snakesHit;
    stats.powerupsUsed += p.stats.powerupsUsed;
    stats.shieldsBlocked += p.stats.shieldsBlocked;
    stats.characterUsage[p.characterId] = (stats.characterUsage[p.characterId] || 0) + 1;
  }

  const themeId = state.config.themeId || 'nusantara';
  if (!stats.themesPlayed.includes(themeId)) {
    stats.themesPlayed.push(themeId);
  }
  stats.themeUsage[themeId] = (stats.themeUsage[themeId] || 0) + 1;

  if (state.board.totalCells === 144) stats.marathonCompleted += 1;
  if (humanPlayers.length >= 2) stats.multiplayerCompleted += 1;
  if (humanPlayers.length === 6) stats.sixHumanCompleted += 1;

  let isNewRecord = false;
  const boardKey = String(state.board.totalCells);
  if (humanWon && stats.recordsByBoard[boardKey]) {
    const rec = stats.recordsByBoard[boardKey];
    if (state.elapsedMs > 0 && (!rec.fastestMs || state.elapsedMs < rec.fastestMs)) {
      rec.fastestMs = state.elapsedMs;
      isNewRecord = true;
    }
    if (!rec.fewestRolls || winner.stats.diceRolls < rec.fewestRolls) {
      rec.fewestRolls = winner.stats.diceRolls;
      isNewRecord = true;
    }
  }

  await db.put('statistics', stats);

  await db.put('history', {
    id: generateId('hist'),
    gameId: state.gameId,
    finishedAt: Date.now(),
    mode: state.config.mode,
    boardSize: state.board.totalCells,
    themeId,
    powerUpMode: Boolean(state.config.powerUpMode),
    elapsedMs: state.elapsedMs,
    turnCount: state.turnCount,
    winnerName: winner?.name || '-',
    winnerCharacter: winner?.characterId || 'harimau',
    humanWon,
    playerCount: state.players.length,
    primaryPlayerName: primaryHuman?.name || 'Pemain 1'
  });

  return { stats, isNewRecord };
}

export async function recordTournamentWin(humanWon) {
  const stats = await loadStatistics();
  stats.tournamentsPlayed += 1;
  if (humanWon) stats.tournamentsWon += 1;
  await db.put('statistics', stats);
  return stats;
}

export async function loadGameHistory() {
  const all = await db.getAll('history');
  return all.sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
}

export async function clearGameHistory() {
  await db.clearStore('history');
}

export async function resetStatistics() {
  await db.put('statistics', createEmptyStats());
}
