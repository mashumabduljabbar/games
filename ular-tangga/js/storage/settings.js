import { APP_CONFIG, STORAGE_KEYS } from '../config.js';

const DEFAULT_SETTINGS = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.35,
  sfxVolume: 0.7,
  hapticEnabled: true,
  rollMethod: 'interactive', // 'interactive' | 'quick'
  turnPopupMode: 'normal', // 'normal' | 'cepat' | 'nonaktif'
  eventPopupEnabled: true,
  tutorialSeen: false,
  animationSpeed: 'normal',
  reducedMotion: false,
  visualQuality: 'tinggi',
  defaultBoardSize: 100,
  defaultThemeId: 'nusantara',
  defaultFinishRule: 'bounce',
  botSpeed: 'normal',
  confirmExit: true
};

function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadSettings() {
  const ls = safeStorage();
  if (!ls) return { ...DEFAULT_SETTINGS };
  try {
    const raw = ls.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partial) {
  const next = { ...loadSettings(), ...partial };
  const ls = safeStorage();
  if (ls) {
    ls.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
  }
  return next;
}

export function loadLastSetup() {
  const ls = safeStorage();
  if (!ls) return { ...APP_CONFIG.DEFAULT_SETUP };
  try {
    const raw = ls.getItem(STORAGE_KEYS.LAST_SETUP);
    if (!raw) return { ...APP_CONFIG.DEFAULT_SETUP };
    return { ...APP_CONFIG.DEFAULT_SETUP, ...JSON.parse(raw) };
  } catch {
    return { ...APP_CONFIG.DEFAULT_SETUP };
  }
}

export function saveLastSetup(setup) {
  const ls = safeStorage();
  if (ls) {
    ls.setItem(STORAGE_KEYS.LAST_SETUP, JSON.stringify(setup));
  }
}

export function clearOwnLocalStorage() {
  const ls = safeStorage();
  if (!ls) return;
  const toRemove = [];
  for (let i = 0; i < ls.length; i++) {
    const key = ls.key(i);
    if (key && key.startsWith(APP_CONFIG.STORAGE_PREFIX)) {
      toRemove.push(key);
    }
  }
  toRemove.forEach(k => ls.removeItem(k));
}
