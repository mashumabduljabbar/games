(function (global) {
  'use strict';

  const DB_NAME = 'CosmicFlipperDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';

  const KEYS = {
    settings: 'cf_settings_v1',
    scores: 'cf_highscores_v1',
    achievements: 'cf_achievements_v1',
    save: 'cf_resumable_v1',
    stats: 'cf_stats_v1',
    lastPlayer: 'cf_last_player_v1'
  };

  const memoryStore = {};
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    if (!('indexedDB' in global)) return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = global.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function idbGet(key) {
    return openDB().then((db) => {
      if (!db) return undefined;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(undefined);
        } catch (e) {
          resolve(undefined);
        }
      });
    });
  }

  function idbSet(key, val) {
    return openDB().then((db) => {
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(val, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    });
  }

  function idbDelete(key) {
    return openDB().then((db) => {
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    });
  }

  function lsGet(key) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : undefined;
    } catch (e) {
      return memoryStore[key];
    }
  }

  function lsSet(key, val) {
    memoryStore[key] = val;
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function lsRemove(key) {
    delete memoryStore[key];
    try {
      global.localStorage.removeItem(key);
    } catch (e) {}
  }

  function normalizeScoreRecord(r) {
    if (!r || typeof r !== 'object') return null;
    const score = Math.max(0, Math.floor(Number(r.score) || 0));
    if (score <= 0) return null;
    const date = Number(r.date) || Date.now();
    const sessionId = String(r.sessionId || ('legacy_' + date + '_' + score));
    return {
      sessionId,
      name: String(r.name || 'PILOT').trim().slice(0, 14).toUpperCase() || 'PILOT',
      score,
      date,
      difficulty: ['easy', 'normal', 'hard'].includes(r.difficulty) ? r.difficulty : 'normal',
      rank: String(r.rank || 'Kadet Antariksa'),
      missions: Math.max(0, Math.floor(Number(r.missions) || 0)),
      duration: Math.max(0, Math.floor(Number(r.duration) || 0))
    };
  }

  function mergeScores(listA, listB) {
    const map = new Map();
    const all = [].concat(Array.isArray(listA) ? listA : [], Array.isArray(listB) ? listB : []);
    for (let i = 0; i < all.length; i++) {
      const rec = normalizeScoreRecord(all[i]);
      if (!rec) continue;
      const existing = map.get(rec.sessionId);
      if (!existing || rec.score >= existing.score) {
        map.set(rec.sessionId, rec);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.score - a.score || a.date - b.date)
      .slice(0, 10);
  }

  class PersistentStorage {
    constructor() {
      this.ready = false;
      this.cache = {
        settings: {},
        scores: [],
        achievements: {},
        save: null,
        stats: { gamesPlayed: 0, personalBest: 0, totalMissions: 0, totalJackpots: 0 },
        lastPlayer: 'KOMANDAN'
      };
    }

    async init() {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        try { await navigator.storage.persist(); } catch (e) {}
      }

      const [idbSettings, idbScores, idbAch, idbSave, idbStats, idbPlayer] = await Promise.all([
        idbGet(KEYS.settings),
        idbGet(KEYS.scores),
        idbGet(KEYS.achievements),
        idbGet(KEYS.save),
        idbGet(KEYS.stats),
        idbGet(KEYS.lastPlayer)
      ]);

      const lsSettings = lsGet(KEYS.settings);
      const lsScores = lsGet(KEYS.scores);
      const lsAch = lsGet(KEYS.achievements);
      const lsSave = lsGet(KEYS.save);
      const lsStats = lsGet(KEYS.stats);
      const lsPlayer = lsGet(KEYS.lastPlayer);

      // Non-destructive merge: never overwrite existing records with defaults
      this.cache.settings = Object.assign({}, lsSettings || {}, idbSettings || {});
      this.cache.scores = mergeScores(lsScores, idbScores);
      this.cache.achievements = Object.assign({}, lsAch || {}, idbAch || {});
      this.cache.save = idbSave || lsSave || null;
      this.cache.stats = Object.assign(
        { gamesPlayed: 0, personalBest: 0, totalMissions: 0, totalJackpots: 0 },
        lsStats || {},
        idbStats || {}
      );
      if (this.cache.scores.length > 0) {
        this.cache.stats.personalBest = Math.max(this.cache.stats.personalBest, this.cache.scores[0].score);
      }
      this.cache.lastPlayer = String(idbPlayer || lsPlayer || 'KOMANDAN').trim().slice(0, 14).toUpperCase() || 'KOMANDAN';

      // Mirror merged state to both IDB and localStorage
      await Promise.all([
        this.set('settings', this.cache.settings),
        this.set('scores', this.cache.scores),
        this.set('achievements', this.cache.achievements),
        this.set('stats', this.cache.stats),
        this.set('lastPlayer', this.cache.lastPlayer)
      ]);
      if (this.cache.save) await this.set('save', this.cache.save);

      this.ready = true;
      return this.cache;
    }

    get(name) {
      return this.cache[name];
    }

    async set(name, value) {
      this.cache[name] = value;
      const key = KEYS[name];
      if (!key) return;
      lsSet(key, value);
      await idbSet(key, value);
    }

    async remove(name) {
      this.cache[name] = null;
      const key = KEYS[name];
      if (!key) return;
      lsRemove(key);
      await idbDelete(key);
    }

    isQualifyingScore(score) {
      const s = Math.floor(Number(score) || 0);
      if (s <= 0) return false;
      const scores = this.cache.scores;
      if (scores.length < 10) return true;
      return s > scores[scores.length - 1].score;
    }

    async upsertHighScore(record) {
      const clean = normalizeScoreRecord(record);
      if (!clean) return this.cache.scores;
      const merged = mergeScores(this.cache.scores, [clean]);
      await this.set('scores', merged);
      if (clean.name && clean.name !== 'PILOT') {
        await this.set('lastPlayer', clean.name);
      }
      if (clean.score > (this.cache.stats.personalBest || 0)) {
        this.cache.stats.personalBest = clean.score;
        await this.set('stats', this.cache.stats);
      }
      return merged;
    }

    exportBackup() {
      return JSON.stringify({
        app: 'CosmicFlipper',
        version: 1,
        exportedAt: Date.now(),
        data: {
          settings: this.cache.settings,
          scores: this.cache.scores,
          achievements: this.cache.achievements,
          stats: this.cache.stats,
          lastPlayer: this.cache.lastPlayer
        }
      }, null, 2);
    }

    async importBackup(jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || parsed.app !== 'CosmicFlipper' || !parsed.data || typeof parsed.data !== 'object') {
        throw new Error('Format cadangan tidak valid.');
      }
      const d = parsed.data;
      if (Array.isArray(d.scores)) {
        await this.set('scores', mergeScores(this.cache.scores, d.scores));
      }
      if (d.achievements && typeof d.achievements === 'object') {
        await this.set('achievements', Object.assign({}, this.cache.achievements, d.achievements));
      }
      if (d.stats && typeof d.stats === 'object') {
        const mergedStats = {
          gamesPlayed: Math.max(this.cache.stats.gamesPlayed || 0, Number(d.stats.gamesPlayed) || 0),
          personalBest: Math.max(this.cache.stats.personalBest || 0, Number(d.stats.personalBest) || 0),
          totalMissions: Math.max(this.cache.stats.totalMissions || 0, Number(d.stats.totalMissions) || 0),
          totalJackpots: Math.max(this.cache.stats.totalJackpots || 0, Number(d.stats.totalJackpots) || 0)
        };
        await this.set('stats', mergedStats);
      }
      if (d.settings && typeof d.settings === 'object') {
        await this.set('settings', Object.assign({}, this.cache.settings, d.settings));
      }
      if (typeof d.lastPlayer === 'string' && d.lastPlayer.trim()) {
        await this.set('lastPlayer', d.lastPlayer.trim().slice(0, 14).toUpperCase());
      }
      return this.cache;
    }

    async resetAllData() {
      await Promise.all([
        this.set('scores', []),
        this.set('achievements', {}),
        this.set('stats', { gamesPlayed: 0, personalBest: 0, totalMissions: 0, totalJackpots: 0 }),
        this.remove('save')
      ]);
    }
  }

  global.CosmicStorage = new PersistentStorage();
})(window);
