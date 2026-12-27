export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function launchConfetti(container, count = 48) {
  if (!container) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'];
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${(Math.random() * 0.8).toFixed(2)}s`;
    piece.style.animationDuration = `${(1.8 + Math.random() * 1.4).toFixed(2)}s`;
    layer.appendChild(piece);
  }

  container.appendChild(layer);
  setTimeout(() => layer.remove(), 3600);
}
