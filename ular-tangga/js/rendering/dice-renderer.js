const PIP_LAYOUTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

export function renderDiceFace(container, value = 1, { rolling = false, charging = false, highlightSix = false, power = 50 } = {}) {
  if (!container) return;
  const val = Math.max(1, Math.min(6, Number(value) || 1));
  const pips = PIP_LAYOUTS[val] || PIP_LAYOUTS[1];

  const classes = ['dice-cube'];
  if (rolling) classes.push('dice-cube--rolling');
  if (charging) classes.push('dice-cube--charging');
  if (highlightSix && val === 6) classes.push('dice-cube--six');
  if (rolling && power > 75) classes.push('dice-cube--high-power');

  container.className = classes.join(' ');
  container.setAttribute('aria-label', `Dadu menunjukkan angka ${val}`);
  container.innerHTML = '';

  for (let i = 0; i < 9; i++) {
    const dot = document.createElement('span');
    dot.className = pips.includes(i) ? 'dice-pip dice-pip--on' : 'dice-pip';
    container.appendChild(dot);
  }
}
