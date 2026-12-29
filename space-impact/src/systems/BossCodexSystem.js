import { CLASSIC_LEVELS } from '../levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../levels/modern/modern.levels.js';
import { MODERN_ASSETS_MANIFEST } from '../config/assets.config.js';
import { BOSS_ATTACK_REGISTRY, getVfxPathForAttack } from '../config/boss-attacks.config.js';
import { DIFFICULTY_CONFIG } from '../config/difficulty.config.js';
import { ENVIRONMENT_THEME_MAP } from '../renderers/ModernRenderer.js';

export const THREAT_TIERS = Object.freeze({
  PLANETARY: 'Ancaman Planet',
  GALACTIC: 'Ancaman Galaksi',
  COSMIC: 'Ancaman Kosmik',
  UNIVERSAL: 'Ancaman Universal',
  MULTIVERSE: 'Ancaman Multiverse',
  OMNIVERSAL: 'Ancaman Omniversal',
});

function inferThreatTier(mode, levelIndex) {
  if (mode === 'classic') {
    if (levelIndex <= 3) return THREAT_TIERS.PLANETARY;
    if (levelIndex <= 6) return THREAT_TIERS.GALACTIC;
    return THREAT_TIERS.COSMIC;
  }
  if (levelIndex <= 3) return THREAT_TIERS.PLANETARY;
  if (levelIndex <= 6) return THREAT_TIERS.GALACTIC;
  if (levelIndex <= 9) return THREAT_TIERS.COSMIC;
  if (levelIndex <= 12) return THREAT_TIERS.UNIVERSAL;
  if (levelIndex <= 15) return THREAT_TIERS.MULTIVERSE;
  return THREAT_TIERS.OMNIVERSAL;
}

export function buildBossCodexCatalog() {
  const list = [];

  CLASSIC_LEVELS.forEach((lvl, idx) => {
    const num = idx + 1;
    const boss = lvl.boss;
    const baseHp = boss.maxHp || 300;
    list.push({
      id: `classic_${String(num).padStart(2, '0')}`,
      mode: 'classic',
      edition: 'classic',
      levelNumber: num,
      levelName: lvl.name || `Level ${String(num).padStart(2, '0')}`,
      location: lvl.subtitle || `Sector ${String(num).padStart(2, '0')}`,
      name: boss.name,
      title: 'Classic Sector Boss',
      description: lvl.description || 'Boss klasik berpola serangan retro LCD.',
      threatTier: inferThreatTier('classic', num),
      phases: boss.phases || [
        { name: 'Fase 1', threshold: 1 },
        { name: 'Fase 2', threshold: 0.5 },
      ],
      phaseCount: (boss.phases && boss.phases.length) || 2,
      hpByDifficulty: {
        easy: Math.round(baseHp * (DIFFICULTY_CONFIG.easy?.bossHpMultiplier ?? 0.85)),
        normal: Math.round(baseHp * (DIFFICULTY_CONFIG.normal?.bossHpMultiplier ?? 1.0)),
        hard: Math.round(baseHp * (DIFFICULTY_CONFIG.hard?.bossHpMultiplier ?? 1.25)),
      },
      bossStyle: boss.bossStyle || `classic_boss_${num}`,
      spritePath: null,
      portraitPath: null,
      environmentPath: null,
      attacks: [],
      tips: 'Amati pola tembakan berulang dan manfaatkan celah vertikal pada layar LCD.',
      rewardText: `${boss.score || 1000} Skor + Progres Classic Campaign`,
    });
  });

  MODERN_LEVELS.forEach((lvl, idx) => {
    const num = idx + 1;
    const boss = lvl.boss;
    const id = `modern_${String(num).padStart(2, '0')}`;
    const isExpanded = num > 15;
    const manifestEntry = MODERN_ASSETS_MANIFEST.bosses[boss.bossStyle] || null;
    const spritePath = manifestEntry?.sprite || boss.spritePath || null;
    const portraitPath = manifestEntry?.portrait || boss.portraitPath || spritePath;
    const envTheme = ENVIRONMENT_THEME_MAP[lvl.theme] || ENVIRONMENT_THEME_MAP.jotunheim;
    const environmentPath = MODERN_ASSETS_MANIFEST.environments?.[envTheme.world] || null;
    const rawAttacks = BOSS_ATTACK_REGISTRY[id] || [];
    const attacks = rawAttacks.map((atk) => ({
      attackId: atk.attackId,
      name: atk.name,
      attackType: atk.attackType,
      phaseRequirement: atk.phaseRequirement,
      telegraphDuration: atk.telegraphDuration,
      activeDuration: atk.activeDuration,
      damage: atk.damage,
      hazardHeight: atk.hazardHeight,
      vfxPath: getVfxPathForAttack(atk),
      secondaryVfxPath: atk.secondaryVfxId ? getVfxPathForAttack({ vfxId: atk.secondaryVfxId }) : null,
      spec: atk,
      tip:
        atk.attackType === 'energy_laser' || atk.attackType === 'lightning_beam'
          ? 'Keluar dari zona garis merah segera saat fase peringatan sebelum beam aktif.'
          : atk.attackType === 'gravity_singularity' || atk.attackType === 'portal_attack'
            ? 'Menjauh dari pusat tarikan energi dan simpan manuver untuk jalur aman.'
            : 'Bergerak menyamping di celah proyektil dan gunakan Shield/Skill saat padat.',
    }));
    const baseHp = boss.maxHp || 600;

    list.push({
      id,
      mode: 'modern',
      edition: isExpanded ? 'expanded' : 'original',
      levelNumber: num,
      levelName: lvl.name || `Level ${String(num).padStart(2, '0')}`,
      location: lvl.location || lvl.subtitle || 'Multiverse',
      name: boss.name,
      title: manifestEntry?.title || lvl.chapterTitle || 'Cosmic Boss',
      description: lvl.description || 'Ancaman kosmik tingkat tinggi pada Modern Campaign.',
      threatTier: inferThreatTier('modern', num),
      phases: boss.phases || [
        { name: 'Fase 1', threshold: 1 },
        { name: 'Fase 2', threshold: 0.65 },
        { name: 'Fase 3', threshold: 0.35 },
      ],
      phaseCount: (boss.phases && boss.phases.length) || 3,
      hpByDifficulty: {
        easy: Math.round(baseHp * (DIFFICULTY_CONFIG.easy?.bossHpMultiplier ?? 0.85)),
        normal: Math.round(baseHp * (DIFFICULTY_CONFIG.normal?.bossHpMultiplier ?? 1.0)),
        hard: Math.round(baseHp * (DIFFICULTY_CONFIG.hard?.bossHpMultiplier ?? 1.25)),
      },
      bossStyle: boss.bossStyle || null,
      spritePath,
      portraitPath,
      environmentPath,
      theme: lvl.theme || 'jotunheim',
      attacks,
      tips: 'Perhatikan ancang-ancang (telegraph) warna merah dan manfaatkan jeda recovery untuk menyerang balik.',
      rewardText: `${boss.score || 3000} Skor • Credits & Progres Unlock Unit`,
    });
  });

  return list;
}

export class BossCodexSystem {
  constructor({ storage = null, assetManager = null } = {}) {
    this.storage = storage;
    this.assetManager = assetManager;
    this.catalog = buildBossCodexCatalog();
  }

  _getProgressMap() {
    if (!this.storage?.data) return {};
    if (!this.storage.data.bossCodex || typeof this.storage.data.bossCodex !== 'object') {
      this.storage.data.bossCodex = {};
    }
    return this.storage.data.bossCodex;
  }

  getBossProgress(bossId) {
    const map = this._getProgressMap();
    const rec = map[bossId];
    return {
      encountered: Boolean(rec?.encountered),
      defeated: Boolean(rec?.defeated),
      wins: Number(rec?.wins) || 0,
      bestTimeSec: Number.isFinite(rec?.bestTimeSec) ? rec.bestTimeSec : null,
      highestDifficulty: rec?.highestDifficulty || null,
      victoryModes: Array.isArray(rec?.victoryModes) ? rec.victoryModes : [],
    };
  }

  recordEncounter(bossId) {
    if (!bossId || !this.storage?.data) return;
    const map = this._getProgressMap();
    const cur = map[bossId] || { encountered: false, defeated: false, wins: 0, bestTimeSec: null, highestDifficulty: null, victoryModes: [] };
    cur.encountered = true;
    map[bossId] = cur;
    if (typeof this.storage.save === 'function') this.storage.save();
  }

  recordVictory(bossId, { difficulty = 'normal', mode = 'campaign', durationSec = null } = {}) {
    if (!bossId || !this.storage?.data) return;
    const map = this._getProgressMap();
    const cur = map[bossId] || { encountered: true, defeated: false, wins: 0, bestTimeSec: null, highestDifficulty: null, victoryModes: [] };
    cur.encountered = true;
    cur.defeated = true;
    cur.wins = (cur.wins || 0) + 1;
    if (Number.isFinite(durationSec) && durationSec > 0) {
      cur.bestTimeSec = cur.bestTimeSec === null ? Math.round(durationSec) : Math.min(cur.bestTimeSec, Math.round(durationSec));
    }
    const rank = { easy: 1, normal: 2, hard: 3 };
    if (!cur.highestDifficulty || (rank[difficulty] || 0) > (rank[cur.highestDifficulty] || 0)) {
      cur.highestDifficulty = difficulty;
    }
    if (!cur.victoryModes.includes(mode)) {
      cur.victoryModes.push(mode);
    }
    map[bossId] = cur;
    if (typeof this.storage.save === 'function') this.storage.save();
  }

  getAllBosses() {
    return this.catalog.map((boss) => ({
      ...boss,
      progress: this.getBossProgress(boss.id),
    }));
  }

  getBossById(bossId) {
    const found = this.catalog.find((b) => b.id === bossId);
    if (!found) return null;
    return { ...found, progress: this.getBossProgress(found.id) };
  }

  filterBosses({ filter = 'all', threatTier = 'all', query = '' } = {}) {
    const q = String(query || '').trim().toLowerCase();
    return this.getAllBosses().filter((b) => {
      if (filter === 'classic' && b.mode !== 'classic') return false;
      if (filter === 'modern' && b.mode !== 'modern') return false;
      if (filter === 'original' && b.edition !== 'original') return false;
      if (filter === 'expanded' && b.edition !== 'expanded') return false;
      if (filter === 'defeated' && !b.progress.defeated) return false;
      if (filter === 'undefeated' && b.progress.defeated) return false;
      if (threatTier !== 'all' && b.threatTier !== threatTier) return false;
      if (q) {
        const hay = `${b.name} ${b.location} ${b.levelName} ${b.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  verifyBossAssets(boss) {
    if (!boss) return { ok: false, status: 'MISSING' };
    if (boss.mode === 'classic') {
      return { ok: true, status: 'COMPLETE', spriteStatus: 'procedural', portraitStatus: 'procedural', vfxMissing: 0, envStatus: 'procedural' };
    }
    const am = this.assetManager;
    const spriteStatus = boss.spritePath ? (am ? am.getAssetStatus(boss.spritePath) : 'unloaded') : 'missing';
    const portraitStatus = boss.portraitPath ? (am ? am.getAssetStatus(boss.portraitPath) : 'unloaded') : 'missing';
    const envStatus = boss.environmentPath ? (am ? am.getAssetStatus(boss.environmentPath) : 'unloaded') : 'missing';
    let vfxMissing = 0;
    for (const atk of boss.attacks || []) {
      if (atk.vfxPath && am && am.getAssetStatus(atk.vfxPath) !== 'loaded') {
        vfxMissing += 1;
      }
    }
    const ok = spriteStatus === 'loaded' && portraitStatus === 'loaded' && vfxMissing === 0;
    return { ok, status: ok ? 'LOADED' : 'MISSING', spriteStatus, portraitStatus, envStatus, vfxMissing };
  }

  verifyAllAssets() {
    const results = this.catalog.map((boss) => ({
      id: boss.id,
      name: boss.name,
      mode: boss.mode,
      ...this.verifyBossAssets(boss),
    }));
    const total = results.length;
    const okCount = results.filter((r) => r.ok).length;
    return { total, okCount, issueCount: total - okCount, results };
  }
}
