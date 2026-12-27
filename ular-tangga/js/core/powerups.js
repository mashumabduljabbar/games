import { fairRandomInt } from '../utils/random.js';
import { APP_CONFIG } from '../config.js';

export const POWERUP_DEFS = [
  { id: 'perisai', name: 'Perisai Ular', category: 'Pertahanan', icon: '🛡️', timing: 'before_roll', needsTarget: false, description: 'Melindungi dari satu kejadian terkena ular.' },
  { id: 'lempar_ulang', name: 'Lempar Ulang', category: 'Strategi', icon: '🔄', timing: 'after_roll', needsTarget: false, description: 'Membuang hasil dadu pertama dan melempar ulang.' },
  { id: 'langkah_tambah', name: 'Langkah Tambahan', category: 'Mobilitas', icon: '⚡', timing: 'before_roll', needsTarget: false, description: 'Menambah +2 langkah pada lemparan dadu giliran ini.' },
  { id: 'dadu_ganda', name: 'Dadu Ganda', category: 'Mobilitas', icon: '🎲', timing: 'before_roll', needsTarget: false, description: 'Melempar dua dadu sekaligus pada giliran ini.' },
  { id: 'teleportasi', name: 'Lompat Maju', category: 'Mobilitas', icon: '🌀', timing: 'before_roll', needsTarget: false, description: 'Berpindah maju 3–6 kotak secara aman.' },
  { id: 'tukar_posisi', name: 'Tukar Posisi', category: 'Serangan', icon: '🔀', timing: 'before_roll', needsTarget: true, description: 'Menukar posisi dengan satu lawan aktif.' },
  { id: 'bekukan', name: 'Bekukan Lawan', category: 'Serangan', icon: '❄️', timing: 'before_roll', needsTarget: true, description: 'Membuat satu lawan melewatkan 1 giliran.' },
  { id: 'rem_darurat', name: 'Rem Darurat', category: 'Pertahanan', icon: '🛑', timing: 'before_roll', needsTarget: false, description: 'Membatalkan efek ular berikutnya secara otomatis.' },
  { id: 'penahan_mundur', name: 'Penahan Mundur', category: 'Pertahanan', icon: '⚓', timing: 'before_roll', needsTarget: false, description: 'Menahan satu efek tukar posisi atau serangan mundur.' },
  { id: 'magnet_tangga', name: 'Magnet Tangga', category: 'Mobilitas', icon: '🧲', timing: 'before_roll', needsTarget: false, description: 'Berpindah ke pangkal tangga terdekat di depan (maks. 5 kotak).' },
  { id: 'pilihan_dadu', name: 'Pilihan Dadu', category: 'Strategi', icon: '🎯', timing: 'before_roll', needsTarget: false, description: 'Melempar dua dadu independen dan memilih hasil terbaik.' },
  { id: 'pembersih_efek', name: 'Pembersih Efek', category: 'Utilitas', icon: '🧼', timing: 'before_roll', needsTarget: false, description: 'Menghapus status negatif (seperti beku).' }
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

  // In Team Mode, friendly fire is disabled: attack power-ups only target opposing team
  const activeOpponents = state.players.filter(p =>
    p.id !== player.id &&
    !p.finished &&
    (!player.teamId || p.teamId !== player.teamId)
  );

  let target = null;
  if (def.needsTarget) {
    target = activeOpponents.find(p => p.id === targetPlayerId) || activeOpponents[0] || null;
    if (!target) return { ok: false, reason: 'Tidak ada target lawan yang aktif.' };
  }

  let message = `${player.name} menggunakan ${def.name}!`;

  switch (powerUpId) {
    case 'perisai':
    case 'rem_darurat':
      if (player.hasShield) return { ok: false, reason: 'Perlindungan ular sudah aktif.' };
      player.hasShield = true;
      break;
    case 'penahan_mundur':
      player.hasAnchor = true;
      message = `${player.name} mengaktifkan Penahan Mundur!`;
      break;
    case 'langkah_tambah':
      player.bonusSteps += 2;
      message = `${player.name} mengaktifkan Langkah Tambahan (+2)!`;
      break;
    case 'dadu_ganda':
      player.doubleDiceActive = true;
      message = `${player.name} mengaktifkan Dadu Ganda!`;
      break;
    case 'pilihan_dadu':
      player.choiceDiceActive = true;
      message = `${player.name} mengaktifkan Pilihan Dadu!`;
      break;
    case 'teleportasi': {
      const jump = fairRandomInt(3, 6);
      const maxSafe = state.board.totalCells - 1;
      const dest = Math.min(maxSafe, player.position + jump);
      player.position = dest;
      message = `${player.name} melompat maju ke kotak ${dest}!`;
      break;
    }
    case 'magnet_tangga': {
      const ladder = state.board.ladders
        .filter(l => l.from > player.position && l.from <= player.position + 5)
        .sort((a, b) => a.from - b.from)[0];
      if (!ladder) return { ok: false, reason: 'Tidak ada tangga dalam jarak 5 kotak di depan.' };
      player.position = ladder.to;
      player.stats.laddersClimbed += 1;
      message = `${player.name} menggunakan Magnet Tangga dan langsung naik ke kotak ${ladder.to}!`;
      break;
    }
    case 'tukar_posisi': {
      if (target.hasAnchor) {
        target.hasAnchor = false;
        message = `Tukar Posisi diblokir oleh Penahan Mundur milik ${target.name}!`;
      } else {
        const temp = player.position;
        player.position = target.position;
        target.position = temp;
        message = `${player.name} menukar posisi dengan ${target.name}!`;
      }
      break;
    }
    case 'bekukan':
      target.frozenTurns = Math.min(1, (target.frozenTurns || 0) + 1);
      message = `${target.name} dibekukan untuk 1 giliran!`;
      break;
    case 'pembersih_efek':
      player.frozenTurns = 0;
      message = `${player.name} membersihkan seluruh efek negatif!`;
      break;
    case 'lempar_ulang':
      message = `${player.name} menggunakan Lempar Ulang!`;
      break;
    default:
      return { ok: false, reason: 'Efek tidak didukung.' };
  }

  player.powerUps.splice(idx, 1);
  player.stats.powerupsUsed += 1;
  return { ok: true, def, target, message };
}
