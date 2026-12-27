import { createSeededRandom } from '../utils/random.js';
import { APP_CONFIG } from '../config.js';
import { grantProfileReward, getActiveProfile } from '../storage/profiles.js';

const DAILY_KEY = `${APP_CONFIG.STORAGE_PREFIX}daily_challenges`;

const CHALLENGE_POOL = [
  { id: 'win_1', title: 'Raih 1 Kemenangan', desc: 'Menangkan 1 permainan resmi hari ini.', metric: 'wins', target: 1, coins: 35, xp: 25 },
  { id: 'play_2', title: 'Bermain 2 Kali', desc: 'Selesaikan 2 permainan hari ini.', metric: 'games', target: 2, coins: 30, xp: 25 },
  { id: 'ladder_5', title: 'Pendaki Harian', desc: 'Naik tangga sebanyak 5 kali hari ini.', metric: 'ladders', target: 5, coins: 30, xp: 25 },
  { id: 'roll_25', title: 'Pelempar Aktif', desc: 'Lakukan 25 lemparan dadu hari ini.', metric: 'rolls', target: 25, coins: 25, xp: 20 },
  { id: 'six_3', title: 'Keberuntungan Hari Ini', desc: 'Dapatkan angka 6 sebanyak 3 kali.', metric: 'sixes', target: 3, coins: 35, xp: 25 },
  { id: 'powerup_3', title: 'Ahli Power Up', desc: 'Gunakan 3 Power Up hari ini.', metric: 'powerups', target: 3, coins: 40, xp: 30 },
  { id: 'board_36', title: 'Permainan Kilat', desc: 'Selesaikan 1 papan Cepat (36 kotak).', metric: 'board36', target: 1, coins: 30, xp: 25 }
];

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDailyChallengesForDate(dateKey = getLocalDateKey()) {
  const seed = Number(dateKey.replace(/-/g, '')) || 20260101;
  const rng = createSeededRandom(seed);
  const pool = [...CHALLENGE_POOL];
  const picked = [];
  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const item = pool.splice(idx, 1)[0];
    picked.push({
      ...item,
      challengeId: `${dateKey}_${item.id}`,
      dateKey,
      progress: 0,
      completed: false,
      claimed: false
    });
  }
  return picked;
}

export function loadDailyState(dateKey = getLocalDateKey()) {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DAILY_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.dateKey === dateKey && Array.isArray(parsed.challenges)) {
        return parsed;
      }
    }
  } catch { /* ignore */ }
  const fresh = { dateKey, challenges: generateDailyChallengesForDate(dateKey) };
  saveDailyState(fresh);
  return fresh;
}

export function saveDailyState(state) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DAILY_KEY, JSON.stringify(state));
    }
  } catch { /* ignore */ }
}

export function updateDailyProgress(deltas = {}) {
  const state = loadDailyState();
  let newlyCompleted = 0;
  for (const ch of state.challenges) {
    const add = Number(deltas[ch.metric] || 0);
    if (add > 0 && !ch.completed) {
      ch.progress = Math.min(ch.target, ch.progress + add);
      if (ch.progress >= ch.target) {
        ch.completed = true;
        newlyCompleted += 1;
      }
    }
  }
  saveDailyState(state);
  return { state, newlyCompleted };
}

export function claimDailyChallengeReward(challengeId) {
  const state = loadDailyState();
  const ch = state.challenges.find(c => c.challengeId === challengeId);
  if (!ch || !ch.completed || ch.claimed) return { ok: false };
  const profile = getActiveProfile();
  const res = grantProfileReward(profile.id, {
    rewardId: `daily_${challengeId}_${profile.id}`,
    xp: ch.xp,
    coins: ch.coins
  });
  if (!res.ok) return res;
  ch.claimed = true;
  saveDailyState(state);
  return { ok: true, challenge: ch, profile: res.profile, leveledUp: res.leveledUp };
}
