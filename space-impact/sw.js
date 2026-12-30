const SW_VERSION = '1.12.3';
const ASSET_MANIFEST_VERSION = '1.12.3';
const CACHE_PREFIX = 'space-impact-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v${SW_VERSION}`;

const CRITICAL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/main.js',
  './src/styles/main.css',
  './src/config/game.config.js',
  './src/systems/UpdateSystem.js',
  './assets/ui/mobile/icon-fire.png',
  './assets/ui/mobile/icon-bomb.png',
];

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './version.json',
  './assets/ui/mobile/icon-fire.png',
  './assets/ui/mobile/icon-bomb.png',
  './src/config/progression.config.js',
  './src/systems/ProgressionSystem.js',
  './src/config/upgrade.config.js',
  './src/systems/ResourceSystem.js',
  './src/systems/UnitUpgradeSystem.js',
  './src/config/missions.config.js',
  './src/systems/CalendarSystem.js',
  './src/systems/MissionSystem.js',
  './src/config/combat.config.js',
  './src/systems/AdvancedCombatSystem.js',
  './src/systems/UpdateSystem.js',
  './src/config/cosmetics.config.js',
  './src/systems/CosmeticSystem.js',
  './src/levels/modern/chapter6.levels.js',
  './src/renderers/CanvasTextHelper.js',
  './src/config/boss-attacks.config.js',
  './src/config/boss-phases.config.js',
  './src/systems/AdvancedBossAttackSystem.js',
  './assets/modern/vfx/combat_drone.png',
  './assets/modern/vfx/cosmic_beam.png',
  './assets/modern/vfx/cosmic_orb.png',
  './assets/modern/vfx/crystal_shard.png',
  './assets/modern/vfx/dimensional_portal.png',
  './assets/modern/vfx/energy_mine.png',
  './assets/modern/vfx/energy_shockwave.png',
  './assets/modern/vfx/energy_spear.png',
  './assets/modern/vfx/energy_tentacle.png',
  './assets/modern/vfx/fireball.png',
  './assets/modern/vfx/flaming_meteor.png',
  './assets/modern/vfx/flying_sword.png',
  './assets/modern/vfx/gravity_singularity.png',
  './assets/modern/vfx/ice_crystal.png',
  './assets/modern/vfx/lightning_bolt.png',
  './assets/modern/vfx/mechanical_missile.png',
  './assets/modern/vfx/shadow_blade.png',
  './assets/modern/vfx/temporal_rift.png',
  './assets/modern/vfx/shields/shield_activation.png',
  './assets/modern/vfx/shields/shield_break.png',
  './assets/modern/vfx/shields/shield_cosmic.png',
  './assets/modern/vfx/shields/shield_energy_surface.png',
  './assets/modern/vfx/shields/shield_fire.png',
  './assets/modern/vfx/shields/shield_hex_pattern.png',
  './assets/modern/vfx/shields/shield_ice.png',
  './assets/modern/vfx/shields/shield_impact.png',
  './assets/modern/vfx/shields/shield_mechanical.png',
  './assets/modern/vfx/shields/shield_reality.png',
  './assets/modern/vfx/shields/shield_regeneration.png',
  './assets/modern/vfx/shields/shield_temporal.png',
  './assets/modern/environments/frozen-world.png',
  './assets/modern/environments/scrapyard-world.png',
  './assets/modern/environments/engineered-world.png',
  './assets/modern/environments/orbital-city-world.png',
  './assets/modern/environments/celestial-island.png',
  './assets/modern/environments/volcanic-world.png',
  './assets/modern/environments/living-world.png',
  './assets/modern/environments/shadow-moon.png',
  './assets/modern/environments/asteroid-outpost.png',
  './assets/modern/environments/celestial-ring.png',
  './assets/modern/environments/ruined-world.png',
  './assets/modern/environments/dark-dimension-world.png',
  './assets/modern/environments/shattered-world.png',
  './assets/modern/environments/temporal-station.png',
  './assets/modern/environments/patchwork-world.png',
  './assets/modern/environments/nexus-crystal-world.png',
  './assets/modern/environments/machine-world.png',
  './assets/modern/environments/eternity-rift.png',
  './assets/modern/environments/void-singularity.png',
  './assets/modern/environments/origin-world.png',
  './assets/modern/environments/nebula-blue.png',
  './assets/modern/environments/nebula-teal.png',
  './assets/modern/environments/nebula-violet.png',
  './assets/modern/environments/nebula-warm.png',
  './assets/modern/characters/void-guardian/sprite.png',
  './assets/modern/characters/eternal-ascendant/sprite.png',
  './assets/modern/ships/nexus-phantom.png',
  './assets/modern/ships/omega-dreadnought.png',
  './assets/modern/ships/eternity-interceptor.png',
  './assets/expansion/units/nexus-phantom.svg',
  './assets/expansion/units/omega-dreadnought.svg',
  './assets/expansion/units/eternity-interceptor.svg',
  './assets/expansion/units/void-guardian.svg',
  './assets/expansion/units/eternal-ascendant.svg',
  './assets/expansion/bosses/nexus-sentinel.svg',
  './assets/expansion/bosses/omega-architect.svg',
  './assets/expansion/bosses/chronos-prime.svg',
  './assets/expansion/bosses/void-sovereign.svg',
  './assets/expansion/bosses/eternal-origin.svg',
  './assets/missions/daily.svg',
  './assets/missions/weekly.svg',
  './assets/missions/career.svg',
  './assets/missions/challenge.svg',
  './assets/missions/login.svg',
  './assets/missions/credits.svg',
  './assets/missions/crystal.svg',
  './assets/missions/completed.svg',
  './assets/ranks/cadet.svg',
  './assets/ranks/rookie-pilot.svg',
  './assets/ranks/junior-pilot.svg',
  './assets/ranks/senior-pilot.svg',
  './assets/ranks/lieutenant.svg',
  './assets/ranks/captain.svg',
  './assets/ranks/major.svg',
  './assets/ranks/commander.svg',
  './assets/ranks/colonel.svg',
  './assets/ranks/fleet-captain.svg',
  './assets/ranks/commodore.svg',
  './assets/ranks/admiral.svg',
  './assets/ranks/galactic-admiral.svg',
  './assets/ranks/supreme-commander.svg',
  './assets/ranks/multiverse-legend.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/modern/ships/starfighter.png',
  './assets/modern/bosses/laufey/sprite.png',
  './assets/modern/bosses/laufey/portrait.png',
  './assets/modern/bosses/grandmaster/sprite.png',
  './assets/modern/bosses/grandmaster/portrait.png',
  './assets/modern/bosses/high-evolutionary/sprite.png',
  './assets/modern/bosses/high-evolutionary/portrait.png',
  './assets/modern/bosses/ronan/sprite.png',
  './assets/modern/bosses/ronan/portrait.png',
  './assets/modern/bosses/hela/sprite.png',
  './assets/modern/bosses/hela/portrait.png',
  './assets/modern/bosses/surtur/sprite.png',
  './assets/modern/bosses/surtur/portrait.png',
  './assets/modern/bosses/ego/sprite.png',
  './assets/modern/bosses/ego/portrait.png',
  './assets/modern/bosses/gorr/sprite.png',
  './assets/modern/bosses/gorr/portrait.png',
  './assets/modern/bosses/galactus/sprite.png',
  './assets/modern/bosses/galactus/portrait.png',
  './assets/modern/bosses/arishem/sprite.png',
  './assets/modern/bosses/arishem/portrait.png',
  './assets/modern/bosses/thanos/sprite.png',
  './assets/modern/bosses/thanos/portrait.png',
  './assets/modern/bosses/dormammu/sprite.png',
  './assets/modern/bosses/dormammu/portrait.png',
  './assets/modern/bosses/ultron/sprite.png',
  './assets/modern/bosses/ultron/portrait.png',
  './assets/modern/bosses/kang/sprite.png',
  './assets/modern/bosses/kang/portrait.png',
  './assets/modern/bosses/doom/sprite.png',
  './assets/modern/bosses/doom/portrait.png',
  './assets/expansion/bosses/nexus-sentinel/sprite.png',
  './assets/expansion/bosses/nexus-sentinel/portrait.png',
  './assets/expansion/bosses/omega-architect/sprite.png',
  './assets/expansion/bosses/omega-architect/portrait.png',
  './assets/expansion/bosses/chronos-prime/sprite.png',
  './assets/expansion/bosses/chronos-prime/portrait.png',
  './assets/expansion/bosses/void-sovereign/sprite.png',
  './assets/expansion/bosses/void-sovereign/portrait.png',
  './assets/expansion/bosses/eternal-origin/sprite.png',
  './assets/expansion/bosses/eternal-origin/portrait.png',
  './assets/modern/powerups/shield.png',
  './assets/modern/powerups/health.png',
  './assets/modern/powerups/extra-life.png',
  './assets/modern/powerups/mega-bomb.png',
  './assets/modern/powerups/double-shot.png',
  './assets/modern/powerups/triple-shot.png',
  './assets/modern/powerups/plasma-cannon.png',
  './assets/modern/powerups/homing-missile.png',
  './assets/modern/powerups/laser-beam.png',
  './assets/modern/powerups/rapid-fire.png',
  './assets/modern/powerups/speed-boost.png',
  './assets/modern/powerups/score-multiplier.png',
  './src/main.js',
  './src/styles/main.css',
  './src/config/game.config.js',
  './src/config/weapons.config.js',
  './src/config/enemies.config.js',
  './src/config/bosses.config.js',
  './src/config/difficulty.config.js',
  './src/config/assets.config.js',
  './src/config/achievements.config.js',
  './src/core/EventBus.js',
  './src/core/GameState.js',
  './src/core/GameLoop.js',
  './src/core/EntityManager.js',
  './src/core/GameEngine.js',
  './src/entities/Player.js',
  './src/entities/Enemy.js',
  './src/entities/Projectile.js',
  './src/entities/PowerUp.js',
  './src/entities/Boss.js',
  './src/systems/InputSystem.js',
  './src/systems/OrientationSystem.js',
  './src/systems/PwaInstallSystem.js',
  './src/systems/TouchGestureGuard.js',
  './src/systems/CollisionSystem.js',
  './src/systems/ScoreSystem.js',
  './src/systems/CombatSystem.js',
  './src/systems/StorageSystem.js',
  './src/systems/AudioSystem.js',
  './src/systems/HapticSystem.js',
  './src/systems/AssetManager.js',
  './src/systems/AssetPreloader.js',
  './src/systems/DialogSystem.js',
  './src/systems/BossCodexSystem.js',
  './src/systems/ShieldVfxSystem.js',
  './src/ui/BossCodexController.js',
  './src/systems/AchievementSystem.js',
  './src/systems/CharacterAnimator.js',
  './src/systems/LevelSystem.js',
  './src/levels/classic/classic.levels.js',
  './src/levels/modern/chapter1.levels.js',
  './src/levels/modern/chapter2.levels.js',
  './src/levels/modern/chapter3.levels.js',
  './src/levels/modern/chapter4.levels.js',
  './src/levels/modern/chapter5.levels.js',
  './src/levels/modern/modern.levels.js',
  './src/renderers/BaseRenderer.js',
  './src/renderers/ClassicRenderer.js',
  './src/renderers/ModernRenderer.js',
  './src/ui/MenuController.js',
];

async function precacheBatched(cache, assets, batchSize = 12) {
  let cachedCount = 0;
  let failedCount = 0;
  for (let i = 0; i < assets.length; i += batchSize) {
    const batch = assets.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (asset) => {
        try {
          const req = new Request(asset, { cache: 'no-cache' });
          const res = await fetch(req);
          if (res && res.ok) {
            await cache.put(asset, res.clone());
            cachedCount += 1;
          } else {
            failedCount += 1;
          }
        } catch {
          failedCount += 1;
        }
      })
    );
  }
  return { cachedCount, failedCount, totalAssets: assets.length };
}

async function getDiagnosticsPayload() {
  const cache = await caches.open(CACHE_NAME);
  const keys = await cache.keys();
  const cachedUrls = new Set(keys.map((r) => new URL(r.url).pathname));
  let cachedCount = 0;
  for (const asset of PRECACHE_ASSETS) {
    try {
      const resolved = new URL(asset, self.registration.scope).pathname;
      if (cachedUrls.has(resolved)) cachedCount += 1;
    } catch {
      // ignore invalid URL
    }
  }
  const totalAssets = PRECACHE_ASSETS.length;
  return {
    swVersion: SW_VERSION,
    assetManifestVersion: ASSET_MANIFEST_VERSION,
    cacheName: CACHE_NAME,
    scope: self.registration?.scope || './',
    totalAssets,
    cachedCount,
    missingCount: Math.max(0, totalAssets - cachedCount),
  };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Critical assets must succeed; remaining assets are cached resiliently in batches
      await precacheBatched(cache, CRITICAL_ASSETS, 6);
      const remaining = PRECACHE_ASSETS.filter((a) => !CRITICAL_ASSETS.includes(a));
      await precacheBatched(cache, remaining, 12);
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const type = event.data?.type;
  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (type === 'GET_DIAGNOSTICS' && event.ports?.[0]) {
    getDiagnosticsPayload()
      .then((payload) => event.ports[0].postMessage({ ok: true, data: payload }))
      .catch((err) => event.ports[0].postMessage({ ok: false, error: err?.message || 'DIAG_ERROR' }));
    return;
  }
  if (type === 'REPAIR_CACHE' && event.ports?.[0]) {
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX))
          .map((k) => caches.delete(k))
      );
      const cache = await caches.open(CACHE_NAME);
      await precacheBatched(cache, CRITICAL_ASSETS, 6);
      const remaining = PRECACHE_ASSETS.filter((a) => !CRITICAL_ASSETS.includes(a));
      await precacheBatched(cache, remaining, 12);
      const diag = await getDiagnosticsPayload();
      event.ports[0].postMessage({ ok: true, data: diag });
    })().catch((err) => {
      event.ports[0].postMessage({ ok: false, error: err?.message || 'REPAIR_ERROR' });
    });
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache external origins
  if (url.origin !== self.location.origin) return;

  // Always fetch version.json and sw.js fresh from network (never stale cache-first)
  if (url.pathname.endsWith('/version.json') || url.pathname.endsWith('/sw.js')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
