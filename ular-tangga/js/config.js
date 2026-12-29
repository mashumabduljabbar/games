export const APP_CONFIG = Object.freeze({
  NAME: 'Ular Tangga Nusantara',
  SHORT_NAME: 'Ular Tangga',
  VERSION: '2.1.0',
  BUILD_ID: '20261229-210',
  PROTOCOL_VERSION: 1,
  RELEASE_NAME: 'Local Multiplayer & Gameplay Experience Update',
  RELEASE_DATE: '2026-12-29',
  YEAR: 2026,
  DB_NAME: 'ular-tangga-nusantara-db',
  DB_VERSION: 1,
  STORAGE_PREFIX: 'ular_tangga_nusantara_',
  CACHE_PREFIX: 'ular-tangga-nusantara-',
  MAX_PLAYERS: 6,
  MIN_PLAYERS: 2,
  MAX_POWERUP_INVENTORY: 3,
  BOARD_SIZES: [36, 64, 100, 144],
  TOURNAMENT_ROUNDS: [3, 5, 7, 10],
  ANIMATION_SPEEDS: {
    lambat: { label: 'Lambat', stepMs: 280, diceMs: 900, slideMs: 900, botDelayMs: 900 },
    normal: { label: 'Normal', stepMs: 180, diceMs: 650, slideMs: 650, botDelayMs: 650 },
    cepat: { label: 'Cepat', stepMs: 100, diceMs: 420, slideMs: 420, botDelayMs: 400 },
    sangat_cepat: { label: 'Sangat Cepat', stepMs: 50, diceMs: 240, slideMs: 240, botDelayMs: 220 }
  },
  PLAYER_COLORS: ['#EF4444', '#2563EB', '#16A34A', '#F59E0B', '#9333EA', '#EC4899'],
  DEFAULT_SETUP: {
    mode: 'bot', // 'bot' | 'local' | 'mixed' | 'tournament' | 'webrtc'
    playerCount: 2,
    boardSize: 100,
    boardType: 'fixed', // 'fixed' | 'random'
    themeId: 'nusantara',
    powerUpMode: false,
    botDifficulty: 'sedang', // 'mudah' | 'sedang' | 'sulit'
    animationSpeed: 'normal',
    extraTurnOnSix: true,
    snakeProtectionEnabled: true,
    finishRule: 'bounce', // 'bounce' | 'exact' | 'direct'
    determineAllRanks: true,
    shuffleOrder: false,
    tournamentRounds: 3
  }
});

export const STORAGE_KEYS = Object.freeze({
  SETTINGS: `${APP_CONFIG.STORAGE_PREFIX}settings`,
  LAST_SETUP: `${APP_CONFIG.STORAGE_PREFIX}last_setup`,
  SAVED_GAME: `${APP_CONFIG.STORAGE_PREFIX}saved_game`,
  STATISTICS: `${APP_CONFIG.STORAGE_PREFIX}statistics`,
  ACHIEVEMENTS: `${APP_CONFIG.STORAGE_PREFIX}achievements`,
  PROFILES: `${APP_CONFIG.STORAGE_PREFIX}profiles`,
  UNLOCKED_CHARACTERS: `${APP_CONFIG.STORAGE_PREFIX}unlocked_characters`,
  UNLOCKED_THEMES: `${APP_CONFIG.STORAGE_PREFIX}unlocked_themes`
});
