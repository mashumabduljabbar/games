import { generateId } from '../utils/helpers.js';
import { generateBoard } from './board-generator.js';
import { createPlayer } from './player.js';
import { shuffleArray } from '../utils/random.js';
import { GAME_STATES } from './state-machine.js';

export function createGameState({ config, playersConfig, seed = null, tournamentId = null, customBoard = null }) {
  const board = generateBoard({
    totalCells: config.boardSize || 100,
    boardType: config.boardType || 'fixed',
    density: config.boardDensity || 'normal',
    seed,
    powerUpMode: Boolean(config.powerUpMode),
    customBoard
  });

  let players = playersConfig.map((pc, idx) =>
    createPlayer({
      id: pc.id || `p_${idx + 1}`,
      name: pc.name || (pc.isBot ? `Komputer ${idx + 1}` : `Pemain ${idx + 1}`),
      isBot: Boolean(pc.isBot),
      characterId: pc.characterId || 'harimau',
      color: pc.color || '#EF4444',
      peerId: pc.peerId || null,
      teamId: pc.teamId || null,
      teamName: pc.teamName || null
    })
  );

  if (config.shuffleOrder) {
    players = shuffleArray(players);
  }

  return {
    gameId: generateId('game'),
    transactionId: 1,
    tournamentId,
    status: GAME_STATES.PLAYER_TURN,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    elapsedMs: 0,
    turnCount: 1,
    currentPlayerIndex: 0,
    consecutiveSixes: 0,
    lastDice: null,
    lastDicePair: null,
    extraTurnPending: false,
    rankings: [],
    statsRecorded: false,
    config: { ...config },
    board,
    players,
    history: [
      {
        id: generateId('log'),
        time: Date.now(),
        text: `Permainan dimulai! Papan ${board.size}×${board.size} (${board.totalCells} kotak).`
      }
    ]
  };
}
