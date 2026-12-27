export function sanitizePlayerName(name, fallback = 'Pemain') {
  const cleaned = String(name ?? '')
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return cleaned || fallback;
}

export function validateBackupData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, error: 'Format file bukan objek JSON yang valid.' };
  }
  if (data.app !== 'ular-tangga-nusantara') {
    return { valid: false, error: 'File cadangan bukan milik Ular Tangga Nusantara.' };
  }
  if (typeof data.schemaVersion !== 'number' || data.schemaVersion < 1) {
    return { valid: false, error: 'Versi skema data tidak dikenali.' };
  }
  if (!data.payload || typeof data.payload !== 'object') {
    return { valid: false, error: 'Isi data cadangan kosong atau rusak.' };
  }
  return { valid: true };
}

export function validateMultiplayerMessage(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return false;
  if (typeof msg.type !== 'string' || msg.type.length > 40) return false;
  if (typeof msg.actionId !== 'string' || msg.actionId.length > 64) return false;
  return true;
}
