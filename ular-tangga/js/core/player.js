import { sanitizePlayerName } from '../utils/validators.js';
import { APP_CONFIG } from '../config.js';

export function createPlayer({
  id,
  name,
  isBot = false,
  characterId = 'harimau',
  color = APP_CONFIG.PLAYER_COLORS[0],
  peerId = null,
  teamId = null,
  teamName = null
}) {
  return {
    id,
    name: sanitizePlayerName(name, isBot ? 'Komputer' : 'Pemain'),
    isBot: Boolean(isBot),
    characterId,
    color,
    peerId,
    teamId,
    teamName,
    position: 0,
    finished: false,
    rank: null,
    frozenTurns: 0,
    hasShield: false,
    hasAnchor: false,
    consecutiveSnakeHits: 0,
    snakeProtectionAvailable: false,
    customAvatarDataUrl: null,
    bonusSteps: 0,
    doubleDiceActive: false,
    choiceDiceActive: false,
    powerUps: [],
    stats: {
      diceRolls: 0,
      sixesRolled: 0,
      laddersClimbed: 0,
      snakesHit: 0,
      snakeProtectionEarned: 0,
      snakeProtectionUsed: 0,
      powerupsUsed: 0,
      shieldsBlocked: 0
    }
  };
}
