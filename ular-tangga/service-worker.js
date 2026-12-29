const APP_NAME = 'ular-tangga-nusantara';
const APP_VERSION = '2.1.0';
const BUILD_ID = '20261229-210';
const CACHE_PREFIX = `${APP_NAME}-`;
const CACHE_NAME = `${CACHE_PREFIX}v${APP_VERSION}-${BUILD_ID}`;

const PRECACHE_URLS = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/logos/logo.svg',
  './css/variables.css',
  './css/base.css',
  './css/components.css',
  './css/game.css',
  './css/responsive.css',
  './data/characters.json',
  './data/themes.json',
  './data/boards.json',
  './data/powerups.json',
  './data/achievements.json',
  './data/dice-skins.json',
  './data/accessories.json',
  './js/app.js',
  './js/config.js',
  './js/router.js',
  './js/utils/random.js',
  './js/utils/helpers.js',
  './js/utils/validators.js',
  './js/utils/icons.js',
  './js/core/state-machine.js',
  './js/core/dice.js',
  './js/core/power-meter.js',
  './js/core/board-generator.js',
  './js/core/game-rules.js',
  './js/core/player.js',
  './js/core/powerups.js',
  './js/core/bot.js',
  './js/core/tournament.js',
  './js/core/daily-challenge.js',
  './js/core/game-state.js',
  './js/core/game-engine.js',
  './js/storage/database.js',
  './js/storage/settings.js',
  './js/storage/save-manager.js',
  './js/storage/statistics.js',
  './js/storage/backup.js',
  './js/storage/profiles.js',
  './js/storage/custom-avatar.js',
  './js/services/audio-manager.js',
  './js/services/achievement-manager.js',
  './js/services/notification-manager.js',
  './js/services/pwa-manager.js',
  './js/services/update-manager.js',
  './js/rendering/board-renderer.js',
  './js/rendering/dice-renderer.js',
  './js/rendering/animation-manager.js',
  './js/multiplayer/protocol.js',
  './js/multiplayer/webrtc-manager.js',
  './js/multiplayer/quick-chat.js',
  './js/multiplayer/session-storage.js',
  './js/multiplayer/network-diagnostics.js',
  './js/multiplayer/session-adapters.js',
  './js/screens/splash-screen.js',
  './js/screens/home-screen.js',
  './js/screens/setup-screen.js',
  './js/screens/lobby-screen.js',
  './js/screens/game-screen.js',
  './js/screens/result-screen.js',
  './js/screens/tournament-screen.js',
  './js/screens/collections-screen.js',
  './js/screens/statistics-screen.js',
  './js/screens/achievements-screen.js',
  './js/screens/settings-screen.js',
  './js/screens/tutorial-screen.js',
  './js/screens/exit-screen.js',
  './js/screens/profile-screen.js',
  './js/screens/daily-challenge-screen.js',
  './js/screens/board-editor-screen.js',
  './js/screens/leaderboard-screen.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // Network-only for version.json so App Update Manager always gets fresh metadata
  if (reqUrl.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./offline.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      });
    })
  );
});
