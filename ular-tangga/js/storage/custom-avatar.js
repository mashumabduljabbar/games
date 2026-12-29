import { db } from './database.js';

export const MAX_AVATAR_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB
const AVATAR_SIZE = 256;

export function avatarKeyForProfile(profileId) {
  return `custom_avatar_${profileId}`;
}

export async function saveCustomAvatar(profileId, dataUrl, mimeType = 'image/jpeg') {
  const rec = {
    id: avatarKeyForProfile(profileId),
    profileId,
    dataUrl,
    mimeType,
    sizeBytes: dataUrl.length,
    updatedAt: Date.now()
  };
  await db.put('saves', rec);
  return rec;
}

export async function loadCustomAvatar(profileId) {
  const rec = await db.get('saves', avatarKeyForProfile(profileId));
  return rec?.dataUrl || null;
}

export async function deleteCustomAvatar(profileId) {
  await db.delete('saves', avatarKeyForProfile(profileId));
}

/**
 * Validates, center-crops to 1:1 square, resizes to 256x256, and compresses to JPEG DataURL.
 * Strips EXIF metadata automatically via canvas re-encoding.
 */
export async function processAvatarFile(file) {
  if (!file) throw new Error('Tidak ada file yang dipilih.');
  if (file.size > MAX_AVATAR_INPUT_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 10 MB).');
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Format file harus berupa gambar (JPEG, PNG, atau WebP).');
  }

  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.floor((bitmap.width - side) / 2);
  const sy = Math.floor((bitmap.height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  bitmap.close?.();

  return canvas.toDataURL('image/jpeg', 0.82);
}
