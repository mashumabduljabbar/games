import { db } from './database.js';
import { loadSettings, saveSettings, clearOwnLocalStorage } from './settings.js';
import { loadStatistics } from './statistics.js';
import { validateBackupData } from '../utils/validators.js';
import { APP_CONFIG } from '../config.js';

export async function exportAllData() {
  const [statistics, history, achievements, saves, tournaments] = await Promise.all([
    loadStatistics(),
    db.getAll('history'),
    db.getAll('achievements'),
    db.getAll('saves'),
    db.getAll('tournaments')
  ]);

  return {
    app: 'ular-tangga-nusantara',
    version: APP_CONFIG.VERSION,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    payload: {
      settings: loadSettings(),
      statistics,
      history,
      achievements,
      saves,
      tournaments
    }
  };
}

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB safety limit

export async function importAllData(jsonObj) {
  const serializedSize = JSON.stringify(jsonObj || '').length;
  if (serializedSize > MAX_BACKUP_BYTES) {
    return { valid: false, error: 'Ukuran file cadangan melebihi batas aman (2 MB).' };
  }
  const check = validateBackupData(jsonObj);
  if (!check.valid) return check;

  const { settings, statistics, history, achievements, saves, tournaments } = jsonObj.payload;
  if (settings && typeof settings === 'object') saveSettings(settings);
  if (statistics && typeof statistics === 'object') await db.put('statistics', { ...statistics, id: 'global_stats' });

  const restoreList = async (store, list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (item && typeof item === 'object' && item.id) {
        await db.put(store, item);
      }
    }
  };

  await restoreList('history', history);
  await restoreList('achievements', achievements);
  await restoreList('saves', saves);
  await restoreList('tournaments', tournaments);

  return { valid: true };
}

export async function resetAllOwnData() {
  await db.clearAllOwnStores();
  clearOwnLocalStorage();
}
