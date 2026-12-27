import { Router } from './router.js';
import { db } from './storage/database.js';
import { achievementManager } from './services/achievement-manager.js';
import { notificationManager } from './services/notification-manager.js';
import { pwaManager } from './services/pwa-manager.js';
import { renderSplashScreen } from './screens/splash-screen.js';
import { renderHomeScreen } from './screens/home-screen.js';
import { renderSetupScreen } from './screens/setup-screen.js';
import { renderLobbyScreen } from './screens/lobby-screen.js';
import { renderGameScreen } from './screens/game-screen.js';
import { renderResultScreen } from './screens/result-screen.js';
import { renderTournamentScreen } from './screens/tournament-screen.js';
import { renderCollectionsScreen } from './screens/collections-screen.js';
import { renderStatisticsScreen } from './screens/statistics-screen.js';
import { renderAchievementsScreen } from './screens/achievements-screen.js';
import { renderSettingsScreen } from './screens/settings-screen.js';
import { renderTutorialScreen } from './screens/tutorial-screen.js';
import { renderExitScreen } from './screens/exit-screen.js';
import { renderProfileScreen } from './screens/profile-screen.js';
import { renderDailyChallengeScreen } from './screens/daily-challenge-screen.js';
import { renderBoardEditorScreen } from './screens/board-editor-screen.js';
import { renderLeaderboardScreen } from './screens/leaderboard-screen.js';
import { updateManager } from './services/update-manager.js';

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Gagal memuat ${path}`);
  return res.json();
}

async function bootstrap() {
  const rootEl = document.getElementById('app');
  const toastEl = document.getElementById('toast-container');
  notificationManager.init(toastEl);
  pwaManager.init();

  const splash = renderSplashScreen(rootEl);

  try {
    splash.setProgress(15, 'Membuka penyimpanan lokal...');
    await db.open().catch(() => null);

    splash.setProgress(40, 'Memuat karakter & tema...');
    const [characters, themes] = await Promise.all([
      fetchJson('./data/characters.json'),
      fetchJson('./data/themes.json')
    ]);

    splash.setProgress(75, 'Memuat papan, dadu, aksesori & pencapaian...');
    const [powerups, achievements, diceSkins, accessories] = await Promise.all([
      fetchJson('./data/powerups.json'),
      fetchJson('./data/achievements.json'),
      fetchJson('./data/dice-skins.json'),
      fetchJson('./data/accessories.json')
    ]);

    achievementManager.init({ achievements, characters, themes });
    splash.setProgress(100, 'Siap dimainkan!');

    // Non-blocking background update check (throttled to 6h)
    updateManager.checkForUpdates({ manual: false }).catch(() => {});

    const ctx = {
      data: { characters, themes, powerups, achievements, diceSkins, accessories },
      activeState: null,
      activeTournament: null,
      setupPresetMode: 'bot',
      collectionTab: 'characters',
      router: null
    };

    const router = new Router(rootEl, {
      home: (el) => renderHomeScreen(el, ctx),
      setup: (el) => renderSetupScreen(el, ctx),
      lobby: (el) => renderLobbyScreen(el, ctx),
      game: (el) => renderGameScreen(el, ctx),
      result: (el) => renderResultScreen(el, ctx),
      tournament: (el) => renderTournamentScreen(el, ctx),
      collections: (el) => renderCollectionsScreen(el, ctx),
      statistics: (el) => renderStatisticsScreen(el, ctx),
      achievements: (el) => renderAchievementsScreen(el, ctx),
      settings: (el) => renderSettingsScreen(el, ctx),
      tutorial: (el) => renderTutorialScreen(el, ctx),
      exit: (el) => renderExitScreen(el, ctx),
      profile: (el) => renderProfileScreen(el, ctx),
      daily: (el) => renderDailyChallengeScreen(el, ctx),
      editor: (el) => renderBoardEditorScreen(el, ctx),
      leaderboard: (el) => renderLeaderboardScreen(el, ctx)
    });

    ctx.router = router;
    router.init();
    const initialRoute = router.getHashRoute();
    router.navigate(initialRoute === 'game' ? 'home' : initialRoute, { fromHash: true });
  } catch (err) {
    rootEl.innerHTML = `
      <section class="splash">
        <h1>Gagal Memuat Aplikasi</h1>
        <p>${err.message}</p>
        <button class="btn btn--primary" onclick="location.reload()">Muat Ulang</button>
      </section>
    `;
  }
}

bootstrap();
