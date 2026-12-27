export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}m ${sec.toString().padStart(2, '0')}d`;
}

export function formatDateID(ts) {
  if (!ts) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 16);
  }
}

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function escapeText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Convert 1-based cell number to 0-based (row, col) from top-left for zig-zag board.
 * Cell 1 is at bottom-left: row = size - 1, col = 0.
 */
export function cellToGrid(cellNumber, size) {
  const idx = cellNumber - 1;
  const rowFromBottom = Math.floor(idx / size);
  const colInRow = idx % size;
  const col = rowFromBottom % 2 === 0 ? colInRow : size - 1 - colInRow;
  const row = size - 1 - rowFromBottom;
  return { row, col };
}

/**
 * Convert 1-based cell number to relative center coordinates (0..100) for SVG viewBox 0 0 100 100.
 */
export function cellToPercent(cellNumber, size) {
  const { row, col } = cellToGrid(cellNumber, size);
  const step = 100 / size;
  return {
    x: (col + 0.5) * step,
    y: (row + 0.5) * step
  };
}
