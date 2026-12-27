import { db } from './database.js';
import { STORAGE_KEYS } from '../config.js';
import { GAME_STATES } from '../core/state-machine.js';

const ACTIVE_SAVE_ID = 'active_game';
const ACTIVE_TOURNAMENT_ID = 'active_tournament';

export async function saveActiveGame(state) {
  if (!state) return;
  const record = {
    id: ACTIVE_SAVE_ID,
    updatedAt: Date.now(),
    transactionId: state.transactionId,
    state
  };
  await db.put('saves', record);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.SAVED_GAME, JSON.stringify({
        gameId: state.gameId,
        transactionId: state.transactionId,
        status: state.status,
        updatedAt: record.updatedAt
      }));
    }
  } catch { /* ignore quota */ }
}

export async function loadActiveGame() {
  const rec = await db.get('saves', ACTIVE_SAVE_ID);
  if (!rec || !rec.state) return null;
  if (rec.state.status === GAME_STATES.GAME_OVER) return null;
  return rec.state;
}

export async function clearActiveGame() {
  await db.delete('saves', ACTIVE_SAVE_ID);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SAVED_GAME);
    }
  } catch { /* ignore */ }
}

export async function saveActiveTournament(tournament) {
  if (!tournament) return;
  await db.put('tournaments', { id: ACTIVE_TOURNAMENT_ID, updatedAt: Date.now(), tournament });
}

export async function loadActiveTournament() {
  const rec = await db.get('tournaments', ACTIVE_TOURNAMENT_ID);
  return rec?.tournament || null;
}

export async function clearActiveTournament() {
  await db.delete('tournaments', ACTIVE_TOURNAMENT_ID);
}
