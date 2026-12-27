import { cellToGrid, cellToPercent } from '../utils/helpers.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== null) el.textContent = text;
  return el;
}

export class BoardRenderer {
  constructor(container, characters = [], themes = []) {
    this.container = container;
    this.charactersMap = new Map(characters.map(c => [c.id, c]));
    this.themesMap = new Map(themes.map(t => [t.id, t]));
    this.svg = null;
    this.tokensLayer = null;
    this.highlightLayer = null;
    this.tokenEls = new Map();
    this.coordCache = new Map();
    this.currentBoard = null;
  }

  getCachedPercent(cellNum, size) {
    const key = `${size}:${cellNum}`;
    let pt = this.coordCache.get(key);
    if (!pt) {
      pt = cellToPercent(cellNum, size);
      this.coordCache.set(key, pt);
    }
    return pt;
  }

  getTheme(themeId) {
    return this.themesMap.get(themeId) || this.themesMap.get('nusantara') || {
      palette: {
        boardBorder: '#B45309',
        cellLight: '#FFF7E6',
        cellDark: '#FDE4B2',
        cellText: '#5C2D0C',
        snakePrimary: '#0D9488',
        snakeStripe: '#FDE047',
        ladderRail: '#7C2D12',
        ladderRung: '#B45309',
        accent: '#F59E0B'
      }
    };
  }

  renderBoard(state) {
    const { board, config } = state;
    this.currentBoard = board;
    const theme = this.getTheme(config.themeId);
    const p = theme.palette;
    const size = board.size;
    const step = 100 / size;

    this.container.innerHTML = '';
    const svg = svgEl('svg', {
      viewBox: '0 0 100 100',
      class: 'board-svg',
      role: 'img',
      'aria-label': `Papan Ular Tangga ${size} kali ${size}`
    });

    // Defs for drop shadow
    const defs = svgEl('defs');
    const filter = svgEl('filter', { id: 'softShadow', x: '-20%', y: '-20%', width: '140%', height: '140%' });
    filter.appendChild(svgEl('feDropShadow', { dx: '0.35', dy: '0.5', stdDeviation: '0.45', 'flood-opacity': '0.32' }));
    defs.appendChild(filter);
    svg.appendChild(defs);

    // 1. Cells Layer
    const cellsLayer = svgEl('g', { class: 'board-cells' });
    const powerSet = new Set(board.powerUpCells || []);

    for (let num = 1; num <= board.totalCells; num++) {
      const { row, col } = cellToGrid(num, size);
      const x = col * step;
      const y = row * step;
      const isAlt = (row + col) % 2 === 1;
      const fill = num === board.totalCells
        ? p.accent
        : num === 1
          ? '#BBF7D0'
          : isAlt ? p.cellDark : p.cellLight;

      cellsLayer.appendChild(svgEl('rect', {
        x: x.toFixed(3),
        y: y.toFixed(3),
        width: step.toFixed(3),
        height: step.toFixed(3),
        fill,
        stroke: p.boardBorder,
        'stroke-width': '0.22',
        rx: '0.4'
      }));

      // Cell number in top-left corner so snakes/ladders/tokens don't hide it
      const fontSize = size >= 12 ? 2.1 : size >= 10 ? 2.5 : size >= 8 ? 3.1 : 3.8;
      cellsLayer.appendChild(svgEl('text', {
        x: (x + 0.65).toFixed(3),
        y: (y + fontSize + 0.45).toFixed(3),
        'font-size': fontSize.toFixed(2),
        'font-weight': '800',
        fill: num === board.totalCells ? '#FFFFFF' : p.cellText,
        opacity: '0.9'
      }, String(num)));

      if (num === 1) {
        cellsLayer.appendChild(svgEl('text', {
          x: (x + step - 0.7).toFixed(3),
          y: (y + step - 0.8).toFixed(3),
          'font-size': (fontSize * 0.95).toFixed(2),
          'text-anchor': 'end'
        }, '🚩'));
      } else if (num === board.totalCells) {
        cellsLayer.appendChild(svgEl('text', {
          x: (x + step - 0.7).toFixed(3),
          y: (y + step - 0.8).toFixed(3),
          'font-size': (fontSize * 1.1).toFixed(2),
          'text-anchor': 'end'
        }, '🏆'));
      } else if (powerSet.has(num)) {
        cellsLayer.appendChild(svgEl('text', {
          x: (x + step * 0.5).toFixed(3),
          y: (y + step * 0.74).toFixed(3),
          'font-size': (fontSize * 1.15).toFixed(2),
          'text-anchor': 'middle',
          class: 'powerup-cell-icon'
        }, '✨'));
      }
    }
    svg.appendChild(cellsLayer);

    // 2. Highlight Layer
    this.highlightLayer = svgEl('g', { class: 'board-highlights' });
    svg.appendChild(this.highlightLayer);

    // 3. Ladders Layer
    const laddersLayer = svgEl('g', { class: 'board-ladders', filter: 'url(#softShadow)' });
    for (const ladder of board.ladders) {
      this.drawLadder(laddersLayer, ladder, size, p);
    }
    svg.appendChild(laddersLayer);

    // 4. Snakes Layer
    const snakesLayer = svgEl('g', { class: 'board-snakes', filter: 'url(#softShadow)' });
    board.snakes.forEach((snake, idx) => {
      this.drawSnake(snakesLayer, snake, size, p, idx);
    });
    svg.appendChild(snakesLayer);

    // 5. Tokens Layer
    this.tokensLayer = svgEl('g', { class: 'board-tokens' });
    svg.appendChild(this.tokensLayer);

    this.svg = svg;
    this.container.appendChild(svg);
    this.updateTokens(state);
  }

  drawLadder(layer, ladder, size, palette) {
    const start = cellToPercent(ladder.from, size);
    const end = cellToPercent(ladder.to, size);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * (size >= 12 ? 1.05 : 1.35);
    const ny = (dx / len) * (size >= 12 ? 1.05 : 1.35);

    const g = svgEl('g', { class: 'ladder-group' });
    // Rails
    g.appendChild(svgEl('line', {
      x1: (start.x + nx).toFixed(2), y1: (start.y + ny).toFixed(2),
      x2: (end.x + nx).toFixed(2), y2: (end.y + ny).toFixed(2),
      stroke: palette.ladderRail, 'stroke-width': '0.95', 'stroke-linecap': 'round'
    }));
    g.appendChild(svgEl('line', {
      x1: (start.x - nx).toFixed(2), y1: (start.y - ny).toFixed(2),
      x2: (end.x - nx).toFixed(2), y2: (end.y - ny).toFixed(2),
      stroke: palette.ladderRail, 'stroke-width': '0.95', 'stroke-linecap': 'round'
    }));

    // Rungs
    const rungs = Math.max(3, Math.floor(len / 3.8));
    for (let i = 1; i < rungs; i++) {
      const t = i / rungs;
      const rx = start.x + dx * t;
      const ry = start.y + dy * t;
      g.appendChild(svgEl('line', {
        x1: (rx + nx).toFixed(2), y1: (ry + ny).toFixed(2),
        x2: (rx - nx).toFixed(2), y2: (ry - ny).toFixed(2),
        stroke: palette.ladderRung, 'stroke-width': '0.72', 'stroke-linecap': 'round'
      }));
    }
    layer.appendChild(g);
  }

  drawSnake(layer, snake, size, palette, idx) {
    const head = cellToPercent(snake.from, size);
    const tail = cellToPercent(snake.to, size);
    const dx = tail.x - head.x;
    const dy = tail.y - head.y;
    const len = Math.hypot(dx, dy) || 1;
    const perpX = (-dy / len) * (idx % 2 === 0 ? 5.5 : -5.5);
    const perpY = (dx / len) * (idx % 2 === 0 ? 5.5 : -5.5);

    const c1x = head.x + dx * 0.33 + perpX;
    const c1y = head.y + dy * 0.33 + perpY;
    const c2x = head.x + dx * 0.66 - perpX;
    const c2y = head.y + dy * 0.66 - perpY;

    const d = `M ${head.x.toFixed(2)} ${head.y.toFixed(2)} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${tail.x.toFixed(2)} ${tail.y.toFixed(2)}`;
    const bodyWidth = size >= 12 ? 1.8 : 2.2;

    const g = svgEl('g', { class: 'snake-group' });
    // Outer body
    g.appendChild(svgEl('path', {
      d, fill: 'none', stroke: palette.snakePrimary,
      'stroke-width': bodyWidth.toFixed(2), 'stroke-linecap': 'round', opacity: '0.92'
    }));
    // Inner pattern stripe
    g.appendChild(svgEl('path', {
      d, fill: 'none', stroke: palette.snakeStripe,
      'stroke-width': (bodyWidth * 0.38).toFixed(2), 'stroke-dasharray': '1.6 2.2', 'stroke-linecap': 'round'
    }));
    // Head
    const headR = size >= 12 ? 1.55 : 1.9;
    g.appendChild(svgEl('circle', { cx: head.x.toFixed(2), cy: head.y.toFixed(2), r: headR.toFixed(2), fill: palette.snakePrimary }));
    // Eyes
    g.appendChild(svgEl('circle', { cx: (head.x - 0.6).toFixed(2), cy: (head.y - 0.45).toFixed(2), r: '0.42', fill: '#FFFFFF' }));
    g.appendChild(svgEl('circle', { cx: (head.x + 0.6).toFixed(2), cy: (head.y - 0.45).toFixed(2), r: '0.42', fill: '#FFFFFF' }));
    g.appendChild(svgEl('circle', { cx: (head.x - 0.6).toFixed(2), cy: (head.y - 0.45).toFixed(2), r: '0.2', fill: '#111827' }));
    g.appendChild(svgEl('circle', { cx: (head.x + 0.6).toFixed(2), cy: (head.y - 0.45).toFixed(2), r: '0.2', fill: '#111827' }));
    layer.appendChild(g);
  }

  highlightCell(cellNum, className = 'cell-highlight-active') {
    if (!this.highlightLayer || !this.currentBoard || cellNum < 1) return;
    const size = this.currentBoard.size;
    const step = 100 / size;
    const { row, col } = cellToGrid(cellNum, size);
    this.highlightLayer.appendChild(svgEl('rect', {
      x: (col * step + 0.25).toFixed(3),
      y: (row * step + 0.25).toFixed(3),
      width: (step - 0.5).toFixed(3),
      height: (step - 0.5).toFixed(3),
      fill: 'none',
      stroke: className === 'cell-highlight-target' ? '#F59E0B' : '#2563EB',
      'stroke-width': '0.75',
      rx: '0.8',
      class: className
    }));
  }

  clearHighlights() {
    if (this.highlightLayer) this.highlightLayer.innerHTML = '';
  }

  getSnakeCurvePoint(snake, t, idx = 0) {
    const size = this.currentBoard.size;
    const head = cellToPercent(snake.from, size);
    const tail = cellToPercent(snake.to, size);
    const dx = tail.x - head.x;
    const dy = tail.y - head.y;
    const len = Math.hypot(dx, dy) || 1;
    const perpX = (-dy / len) * (idx % 2 === 0 ? 5.5 : -5.5);
    const perpY = (dx / len) * (idx % 2 === 0 ? 5.5 : -5.5);
    const c1x = head.x + dx * 0.33 + perpX;
    const c1y = head.y + dy * 0.33 + perpY;
    const c2x = head.x + dx * 0.66 - perpX;
    const c2y = head.y + dy * 0.66 - perpY;
    const u = 1 - t;
    return {
      x: u * u * u * head.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * tail.x,
      y: u * u * u * head.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * tail.y
    };
  }

  getLadderPathPoint(ladder, t) {
    const size = this.currentBoard.size;
    const start = cellToPercent(ladder.from, size);
    const end = cellToPercent(ladder.to, size);
    return {
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t
    };
  }

  updateTokens(state, overridePositions = null, customCoords = null) {
    if (!this.tokensLayer || !this.currentBoard) return;
    this.tokensLayer.innerHTML = '';
    this.clearHighlights();

    const size = this.currentBoard.size;
    const step = 100 / size;
    const activePlayer = state.players[state.currentPlayerIndex];

    // Group players by position to offset overlapping tokens
    const groups = new Map();
    const customPlayers = [];
    for (const pl of state.players) {
      if (customCoords && customCoords.has(pl.id)) {
        customPlayers.push({ pl, coord: customCoords.get(pl.id) });
        continue;
      }
      const pos = overridePositions && overridePositions.has(pl.id) ? overridePositions.get(pl.id) : pl.position;
      if (pos <= 0) continue;
      if (!groups.has(pos)) groups.set(pos, []);
      groups.get(pos).push(pl);
    }

    if (activePlayer && activePlayer.position > 0) {
      this.highlightCell(activePlayer.position, 'cell-highlight-active');
    }

    const offsets = [
      [0, 0],
      [-0.22, -0.18], [0.22, 0.18],
      [-0.22, 0.18], [0.22, -0.18],
      [0, -0.24]
    ];

    for (const [pos, playersHere] of groups.entries()) {
      const center = this.getCachedPercent(pos, size);
      playersHere.forEach((pl, idx) => {
        const off = playersHere.length === 1 ? [0, 0] : offsets[(idx % (offsets.length - 1)) + 1];
        const cx = center.x + off[0] * step;
        const cy = center.y + off[1] * step;
        const isCurrent = activePlayer && activePlayer.id === pl.id;
        const r = (size >= 12 ? 2.4 : size >= 10 ? 2.9 : 3.6) * (playersHere.length > 1 ? 0.84 : 1);
        const charObj = this.charactersMap.get(pl.characterId);
        const emoji = charObj?.emoji || '🐯';

        const g = svgEl('g', {
          class: `player-token ${isCurrent ? 'player-token--active' : ''}`,
          transform: `translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`
        });

        g.appendChild(svgEl('circle', {
          cx: '0', cy: '0', r: r.toFixed(2),
          fill: pl.color,
          stroke: isCurrent ? '#FDE047' : '#FFFFFF',
          'stroke-width': isCurrent ? '0.7' : '0.45'
        }));

        if (pl.hasShield) {
          g.appendChild(svgEl('circle', {
            cx: '0', cy: '0', r: (r + 0.75).toFixed(2),
            fill: 'none', stroke: '#38BDF8', 'stroke-width': '0.45', 'stroke-dasharray': '1.2 0.8'
          }));
        }

        g.appendChild(svgEl('text', {
          x: '0', y: (r * 0.38).toFixed(2),
          'font-size': (r * 1.15).toFixed(2),
          'text-anchor': 'middle'
        }, emoji));

        this.tokensLayer.appendChild(g);
      });
    }

    // Render custom-coordinate animated tokens (snake slide / ladder climb)
    for (const { pl, coord } of customPlayers) {
      const r = size >= 12 ? 2.5 : size >= 10 ? 3.1 : 3.8;
      const charObj = this.charactersMap.get(pl.characterId);
      const emoji = charObj?.emoji || '🐯';
      const g = svgEl('g', {
        class: 'player-token player-token--active',
        transform: `translate(${coord.x.toFixed(2)}, ${coord.y.toFixed(2)})`
      });
      g.appendChild(svgEl('circle', { cx: '0', cy: '0', r: r.toFixed(2), fill: pl.color, stroke: '#FDE047', 'stroke-width': '0.75' }));
      g.appendChild(svgEl('text', { x: '0', y: (r * 0.38).toFixed(2), 'font-size': (r * 1.15).toFixed(2), 'text-anchor': 'middle' }, emoji));
      this.tokensLayer.appendChild(g);
    }
  }
}
