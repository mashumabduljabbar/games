/**
 * Preset Quick Chat Bahasa Indonesia (v1.3.0).
 * No free-text HTML input; preset IDs only + rate limiter (1/sec, 5/10sec).
 */
export const QUICK_CHAT_PRESETS = Object.freeze([
  // Sapaan
  { id: 'halo', category: 'Sapaan', text: 'Halo semuanya!' },
  { id: 'selamat_datang', category: 'Sapaan', text: 'Selamat datang!' },
  { id: 'ayo_main', category: 'Sapaan', text: 'Ayo bermain!' },
  { id: 'semoga_beruntung', category: 'Sapaan', text: 'Semoga beruntung!' },
  // Reaksi
  { id: 'mantap', category: 'Reaksi', text: 'Mantap!' },
  { id: 'wah_hebat', category: 'Reaksi', text: 'Wah, hebat!' },
  { id: 'aduh_ular', category: 'Reaksi', text: 'Aduh, kena ular!' },
  { id: 'asyik_tangga', category: 'Reaksi', text: 'Asyik, naik tangga!' },
  { id: 'hampir', category: 'Reaksi', text: 'Hampir saja!' },
  { id: 'luar_biasa', category: 'Reaksi', text: 'Luar biasa!' },
  // Permainan
  { id: 'giliran_kamu', category: 'Permainan', text: 'Giliran kamu!' },
  { id: 'ayo_lempar', category: 'Permainan', text: 'Ayo lempar dadu!' },
  { id: 'tunggu', category: 'Permainan', text: 'Tunggu sebentar.' },
  { id: 'aku_siap', category: 'Permainan', text: 'Aku siap!' },
  { id: 'lanjutkan', category: 'Permainan', text: 'Lanjutkan!' },
  { id: 'strategi_bagus', category: 'Permainan', text: 'Strategi bagus!' },
  // Penutup
  { id: 'selamat', category: 'Penutup', text: 'Selamat!' },
  { id: 'seru', category: 'Penutup', text: 'Permainan yang seru!' },
  { id: 'terima_kasih', category: 'Penutup', text: 'Terima kasih!' },
  { id: 'main_lagi', category: 'Penutup', text: 'Main lagi, yuk!' }
]);

export function getQuickChatById(id) {
  return QUICK_CHAT_PRESETS.find(p => p.id === id) || null;
}

export class QuickChatRateLimiter {
  constructor() {
    this.timestamps = [];
    this.muted = false;
  }

  canSend(now = Date.now()) {
    if (this.muted) return { ok: false, reason: 'Quick Chat sedang dibisukan.' };
    this.timestamps = this.timestamps.filter(t => now - t < 10000);
    if (this.timestamps.length >= 5) {
      return { ok: false, reason: 'Terlalu banyak pesan. Tunggu beberapa detik.' };
    }
    const last = this.timestamps[this.timestamps.length - 1];
    if (last && now - last < 1000) {
      return { ok: false, reason: 'Tunggu 1 detik sebelum mengirim lagi.' };
    }
    this.timestamps.push(now);
    return { ok: true };
  }
}
