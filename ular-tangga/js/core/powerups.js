import { fairRandomInt } from '../utils/random.js';
import { APP_CONFIG } from '../config.js';

export const POWERUP_DEFS = [
  { id: 'perisai', name: 'Perisai Ular', icon: '🛡️', timing: 'before_roll', needsTarget: false, description: 'Melindungi dari satu kejadian terkena ular.' },
  { id: 'lempar_ulang', name: 'Lempar Ulang', icon: '🔄', timing: 'after_roll', needsTarget: false, description: 'Membuang hasil dadu pertama dan melempar ulang.' },
  { id: 'langkah_tambah', name: 'Langkah Tambahan', icon: '⚡', timing: 'before_roll', needsTarget: false, description: 'Menambah +3 langkah pada lemparan dadu giliran ini.' },
  { id: 'dadu_ganda', name: 'Dadu Ganda', icon: '🎲', timing: 'before_roll', needsTarget: false, description: 'Melempar dua dadu sekaligus pada giliran ini.' },
  { id: 'teleportasi', name: 'Teleportasi', icon: '🌀', timing: 'before_roll', needsTarget: false, description: 'Berpindah maju 5–10 kotak secara aman.' },
  { id: 'tukar_posisi', name: 'Tukar Posisi', icon: '🔀', timing: 'before_roll', needsTarget: true, description: 'Menukar posisi dengan pemain aktif lain.' },
  { id: 'bekukan', name: 'Bekukan Lawan', icon: '❄️', timing: 'before_roll', needsTarget: true, description: 'Membuat satu lawan melewatkan 1 giliran.' }
];

export function getPowerUpDef(id) {
  return POWERUP_DEFS.find(p => p.id === id) || null;
}

export function grantRandomPowerUp(player) {
  if (player.powerUps.length >= APP_CONFIG.MAX_POWERUP_INVENTORY) {
    return null;
  }
  const idx = fairRandomInt(0, POWERUP_DEFS.length - 1);
  const picked = POWERUP_DEFS[idx];
  player.powerUps.push(picked.id);
  return picked;
}

export function applyPowerUpEffect(state, player, powerUpId, targetPlayerId = null) {
  const idx = player.powerUps.indexOf(powerUpId);
  if (idx === -1) return { ok: false, reason: 'Power Up tidak dimiliki.' };

  const def = getPowerUpDef(powerUpId);
  if (!def) return { ok: false, reason: 'Power Up tidak dikenal.' };

  const activeOpponents = state.players.filter(p => p.id !== player.id && !p.finished);
  let target = null;
  if (def.needsTarget) {
    target = activeOpponents.find(p => p.id === targetPlayerId) || activeOpponents[0] || null;
    if (!target) return { ok: false, reason: 'Tidak ada target lawan yang aktif.' };
  }

  let message = `${player.name} menggunakan ${def.name}!`;

  switch (powerUpId) {
    case 'perisai':
      if (player.hasShield) return { ok: false, reason: 'Perisai sudah aktif.' };
      player.hasShield = true;
      break;
    case 'langkah_tambah':
      player.bonusSteps += 3;
      message = `${player.name} mengaktifkan Langkah Tambahan (+3)!`;
      break;
    case 'dadu_ganda':
      player.doubleDiceActive = true;
      message = `${player.name} mengaktifkan Dadu Ganda!`;
      break;
    case 'teleportasi': {
      const jump = fairRandomInt(5, 10);
      const maxSafe = state.board.totalCells - 1;
      const dest = Math.min(maxSafe, player.position + jump);
      player.position = dest;
      message = `${player.name} berteleportasi ke kotak ${dest}!`;
      break;
    }
    case 'tukar_posisi': {
      const temp = player.position;
      player.position = target.position;
      target.position = temp;
      message = `${player.name} menukar posisi dengan ${target.name}!`;
      break;
    }
    case 'bekukan':
      target.frozenTurns += 1;
      message = `${target.name} dibekukan untuk 1 giliran!`;
      break;
    case 'lempar_ulang':
      // Handled specially after roll in engine
      message = `${player.name} menggunakan Lempar Ulang!`;
      break;
    default:
      return { ok: false, reason: 'Efek tidak didukung.' };
  }

  player.powerUps.splice(idx, 1);
  player.stats.powerupsUsed += 1;
  return { ok: true, def, target, message };
}
