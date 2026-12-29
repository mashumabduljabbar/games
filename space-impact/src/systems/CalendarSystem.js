/**
 * Local-time Calendar & Period System (offline, zero external API).
 * - Daily periodId: YYYY-MM-DD (local time)
 * - Weekly periodId: YYYY-Www (ISO week starting Monday 00:00 local time)
 * - Seeded deterministic PRNG (mulberry32) keyed by periodId
 * - Safe clock rollback handling (never deletes user progress; detects backward clock jump)
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function getLocalDayPeriodId(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getLocalWeekStart(dateInput = new Date()) {
  const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  const day = d.getDay(); // 0=Sun, 1=Mon..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + diffToMonday);
  return d;
}

export function getLocalWeekPeriodId(dateInput = new Date()) {
  const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  // ISO week number computed in local time
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayNr = (target.getDay() + 6) % 7; // Mon=0..Sun=6
  target.setDate(target.getDate() - dayNr + 3); // Nearest Thursday
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);
  const weekNo = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86400000));
  return `${target.getFullYear()}-W${pad2(weekNo)}`;
}

export function getRemainingDailySeconds(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, Math.floor((nextMidnight.getTime() - d.getTime()) / 1000));
}

export function getRemainingWeeklySeconds(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const monday = getLocalWeekStart(d);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7, 0, 0, 0, 0);
  return Math.max(0, Math.floor((nextMonday.getTime() - d.getTime()) / 1000));
}

export function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const days = Math.floor(s / 86400);
  const hrs = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}h ${hrs}j`;
  if (hrs > 0) return `${hrs}j ${mins}m`;
  return `${mins}m`;
}

export function hashPeriodSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRandom(seedStr) {
  let a = hashPeriodSeed(seedStr) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededPick(pool, count, seedStr) {
  if (!Array.isArray(pool) || pool.length === 0 || count <= 0) return [];
  const rng = createSeededRandom(seedStr);
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function detectClockRollback(nowMs, lastObservedMs) {
  if (!lastObservedMs || typeof lastObservedMs !== 'number') return false;
  // Tolerance of 5 minutes for minor NTP/DST drift
  return nowMs + 5 * 60 * 1000 < lastObservedMs;
}
