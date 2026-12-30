const SW_VERSION = '1.14.0';
const ASSET_MANIFEST_VERSION = '1.14.0';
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
  './src/config/achievements.config.js',
  './src/config/assets.config.js',
  './src/config/boss-attacks.config.js',
  './src/config/boss-phases.config.js',
  './src/config/boss-rush.config.js',
  './src/config/bosses.config.js',
  './src/config/character-combat.config.js',
  './src/config/combat.config.js',
  './src/config/cosmetics.config.js',
  './src/config/difficulty.config.js',
  './src/config/enemies.config.js',
  './src/config/game.config.js',
  './src/config/missions.config.js',
  './src/config/progression.config.js',
  './src/config/ships.config.js',
  './src/config/upgrade.config.js',
  './src/config/weapons.config.js',
  './src/core/EntityManager.js',
  './src/core/EventBus.js',
  './src/core/GameEngine.js',
  './src/core/GameLoop.js',
  './src/core/GameState.js',
  './src/entities/Boss.js',
  './src/entities/Enemy.js',
  './src/entities/Player.js',
  './src/entities/PowerUp.js',
  './src/entities/Projectile.js',
  './src/levels/classic/classic.levels.js',
  './src/levels/modern/chapter1.levels.js',
  './src/levels/modern/chapter2.levels.js',
  './src/levels/modern/chapter3.levels.js',
  './src/levels/modern/chapter4.levels.js',
  './src/levels/modern/chapter5.levels.js',
  './src/levels/modern/chapter6.levels.js',
  './src/levels/modern/modern.levels.js',
  './src/main.js',
  './src/renderers/BaseRenderer.js',
  './src/renderers/CanvasTextHelper.js',
  './src/renderers/ClassicRenderer.js',
  './src/renderers/ModernRenderer.js',
  './src/styles/main.css',
  './src/systems/AchievementSystem.js',
  './src/systems/AdvancedBossAttackSystem.js',
  './src/systems/AdvancedCombatSystem.js',
  './src/systems/AssetManager.js',
  './src/systems/AssetPreloader.js',
  './src/systems/AudioSystem.js',
  './src/systems/BossCodexSystem.js',
  './src/systems/BossCinematicSystem.js',
  './src/systems/BossRushSystem.js',
  './src/systems/CalendarSystem.js',
  './src/systems/CharacterAnimator.js',
  './src/systems/CharacterAbilityVfxSystem.js',
  './src/systems/CharacterCombatSystem.js',
  './src/systems/CollisionSystem.js',
  './src/systems/CombatSystem.js',
  './src/systems/CosmeticSystem.js',
  './src/systems/DialogSystem.js',
  './src/systems/HangarSystem.js',
  './src/systems/HapticSystem.js',
  './src/systems/InputSystem.js',
  './src/systems/LevelSystem.js',
  './src/systems/MissionSystem.js',
  './src/systems/OrientationSystem.js',
  './src/systems/ProgressionSystem.js',
  './src/systems/PwaInstallSystem.js',
  './src/systems/ResourceSystem.js',
  './src/systems/ScoreSystem.js',
  './src/systems/ShieldVfxSystem.js',
  './src/systems/StorageSystem.js',
  './src/systems/TouchGestureGuard.js',
  './src/systems/UnitUpgradeSystem.js',
  './src/systems/UpdateSystem.js',
  './src/ui/BossCodexController.js',
  './src/ui/MenuController.js',
  './assets/expansion/bosses/chronos-prime.svg',
  './assets/expansion/bosses/chronos-prime/portrait.png',
  './assets/expansion/bosses/chronos-prime/sprite.png',
  './assets/expansion/bosses/eternal-origin.svg',
  './assets/expansion/bosses/eternal-origin/portrait.png',
  './assets/expansion/bosses/eternal-origin/sprite.png',
  './assets/expansion/bosses/nexus-sentinel.svg',
  './assets/expansion/bosses/nexus-sentinel/portrait.png',
  './assets/expansion/bosses/nexus-sentinel/sprite.png',
  './assets/expansion/bosses/omega-architect.svg',
  './assets/expansion/bosses/omega-architect/portrait.png',
  './assets/expansion/bosses/omega-architect/sprite.png',
  './assets/expansion/bosses/void-sovereign.svg',
  './assets/expansion/bosses/void-sovereign/portrait.png',
  './assets/expansion/bosses/void-sovereign/sprite.png',
  './assets/expansion/enemies/eternity_elite.svg',
  './assets/expansion/enemies/eternity_heavy.svg',
  './assets/expansion/enemies/eternity_scout.svg',
  './assets/expansion/enemies/eternity_special.svg',
  './assets/expansion/enemies/eternity_striker.svg',
  './assets/expansion/enemies/machine_elite.svg',
  './assets/expansion/enemies/machine_heavy.svg',
  './assets/expansion/enemies/machine_scout.svg',
  './assets/expansion/enemies/machine_special.svg',
  './assets/expansion/enemies/machine_striker.svg',
  './assets/expansion/enemies/nexus_elite.svg',
  './assets/expansion/enemies/nexus_heavy.svg',
  './assets/expansion/enemies/nexus_scout.svg',
  './assets/expansion/enemies/nexus_special.svg',
  './assets/expansion/enemies/nexus_striker.svg',
  './assets/expansion/enemies/origin_elite.svg',
  './assets/expansion/enemies/origin_heavy.svg',
  './assets/expansion/enemies/origin_scout.svg',
  './assets/expansion/enemies/origin_special.svg',
  './assets/expansion/enemies/origin_striker.svg',
  './assets/expansion/enemies/void_elite.svg',
  './assets/expansion/enemies/void_heavy.svg',
  './assets/expansion/enemies/void_scout.svg',
  './assets/expansion/enemies/void_special.svg',
  './assets/expansion/enemies/void_striker.svg',
  './assets/expansion/units/eternal-ascendant.svg',
  './assets/expansion/units/eternity-interceptor.svg',
  './assets/expansion/units/nexus-phantom.svg',
  './assets/expansion/units/omega-dreadnought.svg',
  './assets/expansion/units/void-guardian.svg',
  './assets/icons/icon-128.png',
  './assets/icons/icon-144.png',
  './assets/icons/icon-152.png',
  './assets/icons/icon-16.png',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-32.png',
  './assets/icons/icon-384.png',
  './assets/icons/icon-48.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-72.png',
  './assets/icons/icon-96.png',
  './assets/missions/career.svg',
  './assets/missions/challenge.svg',
  './assets/missions/completed.svg',
  './assets/missions/credits.svg',
  './assets/missions/crystal.svg',
  './assets/missions/daily.svg',
  './assets/missions/login.svg',
  './assets/missions/weekly.svg',
  './assets/modern/abilities/doom-shield.svg',
  './assets/modern/abilities/doom-skill.svg',
  './assets/modern/abilities/doom-ult.svg',
  './assets/modern/abilities/ironman-shield.svg',
  './assets/modern/abilities/ironman-skill.svg',
  './assets/modern/abilities/ironman-ult.svg',
  './assets/modern/abilities/kang-shield.svg',
  './assets/modern/abilities/kang-skill.svg',
  './assets/modern/abilities/kang-ult.svg',
  './assets/modern/abilities/marvel-shield.svg',
  './assets/modern/abilities/marvel-skill.svg',
  './assets/modern/abilities/marvel-ult.svg',
  './assets/modern/abilities/sentry-shield.svg',
  './assets/modern/abilities/sentry-skill.svg',
  './assets/modern/abilities/sentry-ult.svg',
  './assets/modern/abilities/stanlee-shield.svg',
  './assets/modern/abilities/stanlee-skill.svg',
  './assets/modern/abilities/stanlee-ult.svg',
  './assets/modern/abilities/thor-shield.svg',
  './assets/modern/abilities/thor-skill.svg',
  './assets/modern/abilities/thor-ult.svg',
  './assets/modern/bosses/arishem/portrait.png',
  './assets/modern/bosses/arishem/sprite.png',
  './assets/modern/bosses/doom/portrait.png',
  './assets/modern/bosses/doom/sprite.png',
  './assets/modern/bosses/dormammu/portrait.png',
  './assets/modern/bosses/dormammu/sprite.png',
  './assets/modern/bosses/ego/portrait.png',
  './assets/modern/bosses/ego/sprite.png',
  './assets/modern/bosses/galactus/portrait.png',
  './assets/modern/bosses/galactus/sprite.png',
  './assets/modern/bosses/gorr/portrait.png',
  './assets/modern/bosses/gorr/sprite.png',
  './assets/modern/bosses/grandmaster/portrait.png',
  './assets/modern/bosses/grandmaster/sprite.png',
  './assets/modern/bosses/hela/portrait.png',
  './assets/modern/bosses/hela/sprite.png',
  './assets/modern/bosses/high-evolutionary/portrait.png',
  './assets/modern/bosses/high-evolutionary/sprite.png',
  './assets/modern/bosses/kang/portrait.png',
  './assets/modern/bosses/kang/sprite.png',
  './assets/modern/bosses/laufey/portrait.png',
  './assets/modern/bosses/laufey/sprite.png',
  './assets/modern/bosses/ronan/portrait.png',
  './assets/modern/bosses/ronan/sprite.png',
  './assets/modern/bosses/surtur/portrait.png',
  './assets/modern/bosses/surtur/sprite.png',
  './assets/modern/bosses/thanos/portrait.png',
  './assets/modern/bosses/thanos/sprite.png',
  './assets/modern/bosses/ultron/portrait.png',
  './assets/modern/bosses/ultron/sprite.png',
  './assets/modern/characters/captain-marvel/sprite.png',
  './assets/modern/characters/eternal-ascendant/sprite.png',
  './assets/modern/characters/god-emperor-doom/sprite.png',
  './assets/modern/characters/iron-man-mark-85/sprite.png',
  './assets/modern/characters/kang-conqueror/sprite.png',
  './assets/modern/characters/thor/sprite.png',
  './assets/modern/characters/void-guardian/sprite.png',
  './assets/modern/enemies/asgard/heavy.png',
  './assets/modern/enemies/asgard/scout.png',
  './assets/modern/enemies/asgard/striker.png',
  './assets/modern/enemies/battleworld/heavy.png',
  './assets/modern/enemies/battleworld/scout.png',
  './assets/modern/enemies/battleworld/striker.png',
  './assets/modern/enemies/celestial_realm/heavy.png',
  './assets/modern/enemies/celestial_realm/scout.png',
  './assets/modern/enemies/celestial_realm/striker.png',
  './assets/modern/enemies/counter_earth/heavy.png',
  './assets/modern/enemies/counter_earth/scout.png',
  './assets/modern/enemies/counter_earth/striker.png',
  './assets/modern/enemies/dark_dimension/heavy.png',
  './assets/modern/enemies/dark_dimension/scout.png',
  './assets/modern/enemies/dark_dimension/striker.png',
  './assets/modern/enemies/ego/heavy.png',
  './assets/modern/enemies/ego/scout.png',
  './assets/modern/enemies/ego/striker.png',
  './assets/modern/enemies/jotunheim/heavy.png',
  './assets/modern/enemies/jotunheim/scout.png',
  './assets/modern/enemies/jotunheim/striker.png',
  './assets/modern/enemies/knowhere/heavy.png',
  './assets/modern/enemies/knowhere/scout.png',
  './assets/modern/enemies/knowhere/striker.png',
  './assets/modern/enemies/muspelheim/heavy.png',
  './assets/modern/enemies/muspelheim/scout.png',
  './assets/modern/enemies/muspelheim/striker.png',
  './assets/modern/enemies/sakaar/heavy.png',
  './assets/modern/enemies/sakaar/scout.png',
  './assets/modern/enemies/sakaar/striker.png',
  './assets/modern/enemies/shadow_realm/heavy.png',
  './assets/modern/enemies/shadow_realm/scout.png',
  './assets/modern/enemies/shadow_realm/striker.png',
  './assets/modern/enemies/shattered_universe/heavy.png',
  './assets/modern/enemies/shattered_universe/scout.png',
  './assets/modern/enemies/shattered_universe/striker.png',
  './assets/modern/enemies/titan/heavy.png',
  './assets/modern/enemies/titan/scout.png',
  './assets/modern/enemies/titan/striker.png',
  './assets/modern/enemies/tva/heavy.png',
  './assets/modern/enemies/tva/scout.png',
  './assets/modern/enemies/tva/striker.png',
  './assets/modern/enemies/xandar/heavy.png',
  './assets/modern/enemies/xandar/scout.png',
  './assets/modern/enemies/xandar/striker.png',
  './assets/modern/environments/asteroid-outpost.png',
  './assets/modern/environments/celestial-island.png',
  './assets/modern/environments/celestial-ring.png',
  './assets/modern/environments/dark-dimension-world.png',
  './assets/modern/environments/engineered-world.png',
  './assets/modern/environments/eternity-rift.png',
  './assets/modern/environments/frozen-world.png',
  './assets/modern/environments/living-world.png',
  './assets/modern/environments/machine-world.png',
  './assets/modern/environments/nebula-blue.png',
  './assets/modern/environments/nebula-teal.png',
  './assets/modern/environments/nebula-violet.png',
  './assets/modern/environments/nebula-warm.png',
  './assets/modern/environments/nexus-crystal-world.png',
  './assets/modern/environments/orbital-city-world.png',
  './assets/modern/environments/origin-world.png',
  './assets/modern/environments/patchwork-world.png',
  './assets/modern/environments/ruined-world.png',
  './assets/modern/environments/scrapyard-world.png',
  './assets/modern/environments/shadow-moon.png',
  './assets/modern/environments/shattered-world.png',
  './assets/modern/environments/temporal-station.png',
  './assets/modern/environments/void-singularity.png',
  './assets/modern/environments/volcanic-world.png',
  './assets/modern/powerups/double-shot.png',
  './assets/modern/powerups/extra-life.png',
  './assets/modern/powerups/health.png',
  './assets/modern/powerups/homing-missile.png',
  './assets/modern/powerups/laser-beam.png',
  './assets/modern/powerups/mega-bomb.png',
  './assets/modern/powerups/plasma-cannon.png',
  './assets/modern/powerups/rapid-fire.png',
  './assets/modern/powerups/score-multiplier.png',
  './assets/modern/powerups/shield.png',
  './assets/modern/powerups/speed-boost.png',
  './assets/modern/powerups/triple-shot.png',
  './assets/modern/ships/asgard_valkyrie.png',
  './assets/modern/ships/celestial_ark.png',
  './assets/modern/ships/eternity-interceptor.png',
  './assets/modern/ships/knowhere_mining_pod.png',
  './assets/modern/ships/milano_vanguard.png',
  './assets/modern/ships/multiverse_aegis.png',
  './assets/modern/ships/muspel_phoenix.png',
  './assets/modern/ships/nexus-phantom.png',
  './assets/modern/ships/nova_corps_starblaster.png',
  './assets/modern/ships/omega-dreadnought.png',
  './assets/modern/ships/sakaar_gladiator.png',
  './assets/modern/ships/starfighter.png',
  './assets/modern/ships/titan_dreadnought.png',
  './assets/modern/ships/tva_chronocraft.png',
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
  './assets/modern/vfx/temporal_rift.png',
  './assets/modern/vfx/cinematics/defeat_armor_shards.png',
  './assets/modern/vfx/cinematics/defeat_cosmic_burst.png',
  './assets/modern/vfx/cinematics/defeat_disintegration.png',
  './assets/modern/vfx/cinematics/dimensional_fracture.png',
  './assets/modern/vfx/cinematics/portal_cosmic.png',
  './assets/modern/vfx/cinematics/portal_frost.png',
  './assets/modern/vfx/cinematics/portal_inferno.png',
  './assets/modern/vfx/cinematics/portal_prismatic.png',
  './assets/modern/vfx/cinematics/portal_shadow.png',
  './assets/modern/vfx/cinematics/portal_temporal.png',
  './assets/modern/vfx/cinematics/transformation_lightning.png',
  './assets/modern/vfx/cinematics/transformation_shockwave.png',
  './assets/ranks/admiral.svg',
  './assets/ranks/cadet.svg',
  './assets/ranks/captain.svg',
  './assets/ranks/colonel.svg',
  './assets/ranks/commander.svg',
  './assets/ranks/commodore.svg',
  './assets/ranks/fleet-captain.svg',
  './assets/ranks/galactic-admiral.svg',
  './assets/ranks/junior-pilot.svg',
  './assets/ranks/lieutenant.svg',
  './assets/ranks/major.svg',
  './assets/ranks/multiverse-legend.svg',
  './assets/ranks/rookie-pilot.svg',
  './assets/ranks/senior-pilot.svg',
  './assets/ranks/supreme-commander.svg',
  './assets/ui/mobile/icon-bomb.png',
  './assets/ui/mobile/icon-fire.png',
];

let lastFailedAssets = [];
let lastVerifiedAt = null;
let isRecovering = false;

async function broadcastProgress(payload) {
  try {
    const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
    for (const client of clients) {
      client.postMessage({ type: 'CACHE_RECOVERY_PROGRESS', data: payload });
    }
  } catch {
    // non-fatal
  }
}

async function fetchWithRetry(asset, { maxRetries = 3, baseDelayMs = 350, timeoutMs = 15000 } = {}) {
  let lastReason = 'NETWORK_ERROR';
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const req = new Request(asset, { cache: 'no-cache' });
      const res = await fetch(req, controller ? { signal: controller.signal } : undefined);
      if (timer) clearTimeout(timer);
      if (res && res.ok) {
        return { ok: true, response: res, reason: null };
      }
      lastReason = `HTTP ${res ? res.status : 'ERROR'}`;
      // Do not retry permanent 404s
      if (res && res.status === 404) {
        return { ok: false, response: null, reason: lastReason };
      }
    } catch (err) {
      if (timer) clearTimeout(timer);
      if (err?.name === 'AbortError') {
        lastReason = 'TIMEOUT';
      } else {
        lastReason = err?.message || 'NETWORK_ERROR';
      }
    }
    if (attempt < maxRetries) {
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  return { ok: false, response: null, reason: lastReason };
}

async function findMissingAssets(cache) {
  const keys = await cache.keys();
  const cachedPathSet = new Set();
  for (const req of keys) {
    try {
      cachedPathSet.add(new URL(req.url).pathname);
    } catch {
      // ignore
    }
  }
  const missing = [];
  let cachedCount = 0;
  for (const asset of PRECACHE_ASSETS) {
    try {
      const resolved = new URL(asset, self.registration.scope).pathname;
      if (cachedPathSet.has(resolved)) {
        cachedCount += 1;
      } else {
        missing.push(asset);
      }
    } catch {
      missing.push(asset);
    }
  }
  return { missing, cachedCount, totalAssets: PRECACHE_ASSETS.length };
}

async function recoverMissingAssets(cache, { batchSize = 8, maxRetries = 2 } = {}) {
  if (isRecovering) {
    return getDiagnosticsPayload();
  }
  isRecovering = true;
  try {
    const initial = await findMissingAssets(cache);
    const totalAssets = initial.totalAssets;
    let cachedCount = initial.cachedCount;
    const failed = [];
    let quotaExceeded = false;

    if (initial.missing.length === 0) {
      lastFailedAssets = [];
      lastVerifiedAt = new Date().toISOString();
      const diag = await getDiagnosticsPayload();
      await broadcastProgress({ ...diag, phase: 'complete' });
      return diag;
    }

    await broadcastProgress({
      phase: 'downloading',
      cachedCount,
      totalAssets,
      missingCount: initial.missing.length,
      percent: Math.round((cachedCount / Math.max(1, totalAssets)) * 100),
      failedAssets: [],
    });

    for (let i = 0; i < initial.missing.length; i += batchSize) {
      if (quotaExceeded) break;
      const batch = initial.missing.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (asset) => {
          const result = await fetchWithRetry(asset, { maxRetries });
          if (result.ok && result.response) {
            try {
              await cache.put(asset, result.response.clone());
              cachedCount += 1;
            } catch (putErr) {
              const reason = putErr?.name === 'QuotaExceededError' ? 'QUOTA_EXCEEDED' : (putErr?.message || 'CACHE_PUT_ERROR');
              if (putErr?.name === 'QuotaExceededError') quotaExceeded = true;
              failed.push({ path: asset, reason });
            }
          } else {
            failed.push({ path: asset, reason: result.reason || 'FETCH_FAILED' });
          }
        })
      );

      await broadcastProgress({
        phase: quotaExceeded ? 'quota_exceeded' : 'downloading',
        cachedCount,
        totalAssets,
        missingCount: Math.max(0, totalAssets - cachedCount),
        percent: Math.round((cachedCount / Math.max(1, totalAssets)) * 100),
        failedAssets: failed.slice(0, 50),
      });
    }

    lastFailedAssets = failed;
    lastVerifiedAt = new Date().toISOString();

    await broadcastProgress({
      phase: 'validating',
      cachedCount,
      totalAssets,
      missingCount: Math.max(0, totalAssets - cachedCount),
      percent: Math.round((cachedCount / Math.max(1, totalAssets)) * 100),
      failedAssets: failed.slice(0, 50),
    });

    const diag = await getDiagnosticsPayload();
    await broadcastProgress({
      ...diag,
      phase: quotaExceeded ? 'quota_exceeded' : (diag.missingCount === 0 ? 'complete' : 'incomplete'),
    });
    return diag;
  } finally {
    isRecovering = false;
  }
}

async function precacheBatched(cache, _assets, batchSize = 8) {
  return recoverMissingAssets(cache, { batchSize, maxRetries: 2 });
}

async function getDiagnosticsPayload() {
  const cache = await caches.open(CACHE_NAME);
  const { missing, cachedCount, totalAssets } = await findMissingAssets(cache);
  lastVerifiedAt = new Date().toISOString();

  // Merge known failure reasons with any currently missing assets
  const reasonMap = new Map(lastFailedAssets.map((f) => [f.path, f.reason]));
  const failedAssets = missing.map((p) => ({
    path: p,
    reason: reasonMap.get(p) || 'NOT_IN_CACHE',
  }));

  return {
    swVersion: SW_VERSION,
    assetManifestVersion: ASSET_MANIFEST_VERSION,
    cacheName: CACHE_NAME,
    scope: self.registration?.scope || './',
    totalAssets,
    cachedCount,
    missingCount: missing.length,
    percent: Math.round((cachedCount / Math.max(1, totalAssets)) * 100),
    failedAssets,
    lastVerifiedAt,
    isRecovering,
  };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // 1. Cache critical assets first with retry
      for (const asset of CRITICAL_ASSETS) {
        const existing = await cache.match(asset);
        if (!existing) {
          const res = await fetchWithRetry(asset, { maxRetries: 2 });
          if (res.ok && res.response) {
            await cache.put(asset, res.response.clone());
          }
        }
      }
      // 2. Resiliently recover remaining assets in batches with backoff
      await recoverMissingAssets(cache, { batchSize: 10, maxRetries: 2 });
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
  if (type === 'RECOVER_MISSING_ASSETS' && event.ports?.[0]) {
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const diag = await recoverMissingAssets(cache, { batchSize: 8, maxRetries: 3 });
      event.ports[0].postMessage({ ok: true, data: diag });
    })().catch((err) => {
      event.ports[0].postMessage({ ok: false, error: err?.message || 'RECOVER_ERROR' });
    });
    return;
  }
  if (type === 'REPAIR_CACHE' && event.ports?.[0]) {
    (async () => {
      // Safe cache repair: validate/recover in active cache without wiping working entries first;
      // only clean up stale space-impact-cache-* versions after active cache is verified.
      const cache = await caches.open(CACHE_NAME);
      const diag = await recoverMissingAssets(cache, { batchSize: 8, maxRetries: 3 });
      if (diag.missingCount === 0) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        );
      }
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
