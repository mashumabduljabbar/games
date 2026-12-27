/**
 * Bot AI for Power Up decision making.
 * In Classic mode, dice rolls are strictly fair and identical for human and bot.
 */
export function decideBotPowerUp(state, botPlayer) {
  if (!state.config.powerUpMode || !botPlayer.powerUps.length) return null;
  const difficulty = state.config.botDifficulty || 'sedang';

  // Mudah: 30% chance to use a random before_roll powerup
  if (difficulty === 'mudah') {
    if (Math.random() > 0.35) return null;
    const usable = botPlayer.powerUps.filter(id => id !== 'lempar_ulang');
    if (!usable.length) return null;
    return { powerUpId: usable[0], targetId: pickLeadingOpponent(state, botPlayer)?.id || null };
  }

  const leader = pickLeadingOpponent(state, botPlayer);

  // Sedang & Sulit: smart priority
  if (botPlayer.powerUps.includes('perisai') && !botPlayer.hasShield) {
    return { powerUpId: 'perisai', targetId: null };
  }
  if (botPlayer.powerUps.includes('tukar_posisi') && leader && leader.position > botPlayer.position + 8) {
    return { powerUpId: 'tukar_posisi', targetId: leader.id };
  }
  if (botPlayer.powerUps.includes('bekukan') && leader && leader.position > state.board.totalCells * 0.5) {
    return { powerUpId: 'bekukan', targetId: leader.id };
  }
  if (botPlayer.powerUps.includes('teleportasi') && botPlayer.position < state.board.totalCells - 12) {
    return { powerUpId: 'teleportasi', targetId: null };
  }
  if (botPlayer.powerUps.includes('dadu_ganda') && botPlayer.position < state.board.totalCells - 14) {
    return { powerUpId: 'dadu_ganda', targetId: null };
  }
  if (botPlayer.powerUps.includes('langkah_tambah') && botPlayer.position < state.board.totalCells - 10) {
    return { powerUpId: 'langkah_tambah', targetId: null };
  }

  return null;
}

function pickLeadingOpponent(state, botPlayer) {
  const opponents = state.players
    .filter(p => p.id !== botPlayer.id && !p.finished)
    .sort((a, b) => b.position - a.position);
  return opponents[0] || null;
}
