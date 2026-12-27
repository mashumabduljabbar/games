import { APP_CONFIG } from '../config.js';
import { generateId } from '../utils/helpers.js';
import { sanitizePlayerName } from '../utils/validators.js';

const PROFILES_KEY = `${APP_CONFIG.STORAGE_PREFIX}profiles_v120`;
const ACTIVE_PROFILE_KEY = `${APP_CONFIG.STORAGE_PREFIX}active_profile_id`;

export function requiredXpForLevel(level) {
  return 100 + Math.max(0, level - 1) * 25;
}

export function createDefaultProfile(name = 'Pemain Utama') {
  return {
    id: generateId('prof'),
    name: sanitizePlayerName(name, 'Pemain Utama'),
    characterId: 'harimau',
    themeId: 'nusantara',
    diceSkinId: 'klasik',
    accessories: [],
    createdAt: Date.now(),
    level: 1,
    xp: 0,
    coins: 50,
    unlockedCharacters: ['harimau', 'panda', 'kelinci', 'dino', 'rubah', 'robot', 'beruang', 'kucing'],
    unlockedThemes: ['nusantara', 'hutan', 'angkasa', 'laut'],
    unlockedDice: ['klasik', 'kayu', 'zamrud'],
    unlockedAccessories: ['topi_petualang', 'kacamata_hitam', 'syal_merah'],
    claimedRewardIds: [],
    stats: {
      gamesCompleted: 0,
      wins: 0,
      teamGamesCompleted: 0,
      teamWins: 0,
      tournamentsWon: 0,
      dailyChallengesCompleted: 0
    }
  };
}

function safeLS() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

export function loadProfiles() {
  const ls = safeLS();
  if (!ls) return [createDefaultProfile()];
  try {
    const raw = ls.getItem(PROFILES_KEY);
    if (!raw) {
      const def = createDefaultProfile();
      ls.setItem(PROFILES_KEY, JSON.stringify([def]));
      ls.setItem(ACTIVE_PROFILE_KEY, def.id);
      return [def];
    }
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.length > 0 ? list : [createDefaultProfile()];
  } catch {
    return [createDefaultProfile()];
  }
}

export function saveProfiles(list) {
  const ls = safeLS();
  if (ls) ls.setItem(PROFILES_KEY, JSON.stringify(list));
}

export function getActiveProfile() {
  const list = loadProfiles();
  const ls = safeLS();
  const activeId = ls?.getItem(ACTIVE_PROFILE_KEY);
  return list.find(p => p.id === activeId) || list[0];
}

export function setActiveProfile(profileId) {
  const ls = safeLS();
  if (ls) ls.setItem(ACTIVE_PROFILE_KEY, profileId);
}

export function addProfile(name, characterId = 'harimau') {
  const list = loadProfiles();
  const prof = createDefaultProfile(name);
  prof.characterId = characterId;
  list.push(prof);
  saveProfiles(list);
  setActiveProfile(prof.id);
  return prof;
}

export function updateProfile(profileId, patch) {
  const list = loadProfiles();
  const idx = list.findIndex(p => p.id === profileId);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveProfiles(list);
  return list[idx];
}

export function deleteProfile(profileId) {
  let list = loadProfiles();
  if (list.length <= 1) return false;
  list = list.filter(p => p.id !== profileId);
  saveProfiles(list);
  setActiveProfile(list[0].id);
  return true;
}

/**
 * Atomic reward grant with transaction ID deduplication.
 */
export function grantProfileReward(profileId, { rewardId, xp = 0, coins = 0 }) {
  const list = loadProfiles();
  const idx = list.findIndex(p => p.id === profileId);
  if (idx === -1) return { ok: false, reason: 'Profil tidak ditemukan.' };
  const prof = list[idx];
  if (rewardId && prof.claimedRewardIds.includes(rewardId)) {
    return { ok: false, duplicate: true };
  }
  if (rewardId) {
    prof.claimedRewardIds.push(rewardId);
    if (prof.claimedRewardIds.length > 400) prof.claimedRewardIds.shift();
  }

  prof.coins = (prof.coins || 0) + Math.max(0, coins);
  prof.xp = (prof.xp || 0) + Math.max(0, xp);

  let leveledUp = false;
  while (prof.xp >= requiredXpForLevel(prof.level)) {
    prof.xp -= requiredXpForLevel(prof.level);
    prof.level += 1;
    prof.coins += 25; // Level-up bonus coins
    leveledUp = true;
  }

  list[idx] = prof;
  saveProfiles(list);
  return { ok: true, profile: prof, leveledUp };
}

export function unlockItemWithCoins(profileId, collectionKey, itemId, cost) {
  const list = loadProfiles();
  const idx = list.findIndex(p => p.id === profileId);
  if (idx === -1) return { ok: false, reason: 'Profil tidak ditemukan.' };
  const prof = list[idx];
  const arr = prof[collectionKey] || [];
  if (arr.includes(itemId)) return { ok: true, alreadyUnlocked: true, profile: prof };
  if ((prof.coins || 0) < cost) {
    return { ok: false, reason: `Koin tidak cukup (butuh ${cost} Koin).` };
  }
  prof.coins -= cost;
  arr.push(itemId);
  prof[collectionKey] = arr;
  list[idx] = prof;
  saveProfiles(list);
  return { ok: true, profile: prof };
}
