import { createSeededRandom, randomSeed } from '../utils/random.js';

export const FIXED_BOARDS = {
  36: {
    size: 6,
    totalCells: 36,
    ladders: [
      { from: 3, to: 14 }, { from: 8, to: 20 }, { from: 16, to: 28 }, { from: 22, to: 33 }
    ],
    snakes: [
      { from: 17, to: 5 }, { from: 25, to: 11 }, { from: 31, to: 19 }, { from: 35, to: 24 }
    ]
  },
  64: {
    size: 8,
    totalCells: 64,
    ladders: [
      { from: 4, to: 18 }, { from: 11, to: 27 }, { from: 21, to: 39 },
      { from: 32, to: 48 }, { from: 42, to: 58 }, { from: 50, to: 61 }
    ],
    snakes: [
      { from: 19, to: 6 }, { from: 35, to: 15 }, { from: 46, to: 26 },
      { from: 54, to: 34 }, { from: 60, to: 41 }, { from: 63, to: 44 }
    ]
  },
  100: {
    size: 10,
    totalCells: 100,
    ladders: [
      { from: 4, to: 14 }, { from: 9, to: 31 }, { from: 20, to: 38 }, { from: 28, to: 84 },
      { from: 40, to: 59 }, { from: 51, to: 67 }, { from: 63, to: 81 }, { from: 71, to: 91 }
    ],
    snakes: [
      { from: 17, to: 7 }, { from: 54, to: 34 }, { from: 62, to: 19 }, { from: 64, to: 60 },
      { from: 87, to: 24 }, { from: 93, to: 73 }, { from: 95, to: 75 }, { from: 99, to: 78 }
    ]
  },
  144: {
    size: 12,
    totalCells: 144,
    ladders: [
      { from: 5, to: 21 }, { from: 14, to: 38 }, { from: 26, to: 52 }, { from: 39, to: 67 },
      { from: 55, to: 85 }, { from: 72, to: 104 }, { from: 88, to: 116 }, { from: 102, to: 128 },
      { from: 114, to: 136 }, { from: 122, to: 140 }
    ],
    snakes: [
      { from: 29, to: 10 }, { from: 47, to: 23 }, { from: 63, to: 35 }, { from: 79, to: 51 },
      { from: 96, to: 66 }, { from: 110, to: 82 }, { from: 125, to: 94 }, { from: 134, to: 106 },
      { from: 141, to: 112 }, { from: 143, to: 118 }
    ]
  }
};

export function validateBoardConfig(board) {
  const { totalCells, ladders, snakes } = board;
  const used = new Set();
  for (const l of ladders) {
    if (l.from <= 1 || l.from >= totalCells || l.to <= l.from || l.to >= totalCells) return false;
    if (used.has(l.from) || used.has(l.to)) return false;
    used.add(l.from);
    used.add(l.to);
  }
  for (const s of snakes) {
    if (s.from <= 1 || s.from >= totalCells || s.to <= 0 || s.to >= s.from) return false;
    if (used.has(s.from) || used.has(s.to)) return false;
    used.add(s.from);
    used.add(s.to);
  }
  // Ensure there is never a wall of 6 consecutive snake heads blocking progress
  const snakeHeads = new Set(snakes.map(s => s.from));
  let streak = 0;
  for (let c = 1; c < totalCells; c++) {
    if (snakeHeads.has(c)) {
      streak++;
      if (streak >= 6) return false;
    } else {
      streak = 0;
    }
  }
  return true;
}

export function generatePowerUpCells(totalCells, ladders, snakes, rng) {
  const occupied = new Set([1, totalCells]);
  ladders.forEach(l => { occupied.add(l.from); occupied.add(l.to); });
  snakes.forEach(s => { occupied.add(s.from); occupied.add(s.to); });
  const count = Math.max(4, Math.floor(totalCells / 12));
  const cells = [];
  let attempts = 0;
  while (cells.length < count && attempts < 500) {
    attempts++;
    const c = Math.floor(rng() * (totalCells - 3)) + 2;
    if (!occupied.has(c)) {
      occupied.add(c);
      cells.push(c);
    }
  }
  return cells.sort((a, b) => a - b);
}

export function generateBoard({ totalCells = 100, boardType = 'fixed', density = 'normal', seed = null, powerUpMode = false, customBoard = null } = {}) {
  const validSize = [36, 64, 100, 144].includes(totalCells) ? totalCells : 100;
  const size = Math.sqrt(validSize);
  const usedSeed = seed ?? randomSeed();
  const rng = createSeededRandom(usedSeed);

  if (boardType === 'custom' && customBoard && validateBoardConfig(customBoard)) {
    const powerUpCells = powerUpMode ? generatePowerUpCells(customBoard.totalCells, customBoard.ladders, customBoard.snakes, rng) : [];
    return {
      size: Math.sqrt(customBoard.totalCells),
      totalCells: customBoard.totalCells,
      boardType: 'custom',
      seed: usedSeed,
      ladders: customBoard.ladders.map(l => ({ ...l })),
      snakes: customBoard.snakes.map(s => ({ ...s })),
      powerUpCells
    };
  }

  if (boardType === 'fixed') {
    const base = FIXED_BOARDS[validSize];
    const powerUpCells = powerUpMode ? generatePowerUpCells(validSize, base.ladders, base.snakes, rng) : [];
    return {
      size,
      totalCells: validSize,
      boardType: 'fixed',
      seed: usedSeed,
      ladders: base.ladders.map(l => ({ ...l })),
      snakes: base.snakes.map(s => ({ ...s })),
      powerUpCells
    };
  }

  const baseCount = validSize === 36 ? 4 : validSize === 64 ? 6 : validSize === 100 ? 8 : 10;
  const densityScale = density === 'santai' ? 0.65 : density === 'menantang' ? 1.25 : density === 'ekstrem' ? 1.5 : 1.0;
  const pairCount = Math.max(2, Math.round(baseCount * densityScale));
  const minSpan = size;
  const maxSpan = Math.floor(validSize * 0.45);

  for (let retry = 0; retry < 20; retry++) {
    const used = new Set([1, validSize]);
    const ladders = [];
    const snakes = [];
    let tries = 0;

    while (ladders.length < pairCount && tries < 600) {
      tries++;
      const from = Math.floor(rng() * (validSize - minSpan - 3)) + 2;
      const span = Math.floor(rng() * (maxSpan - minSpan + 1)) + minSpan;
      const to = Math.min(validSize - 2, from + span);
      if (to > from && !used.has(from) && !used.has(to)) {
        used.add(from);
        used.add(to);
        ladders.push({ from, to });
      }
    }

    tries = 0;
    while (snakes.length < pairCount && tries < 600) {
      tries++;
      const from = Math.floor(rng() * (validSize - minSpan - 3)) + minSpan + 2;
      const span = Math.floor(rng() * (maxSpan - minSpan + 1)) + minSpan;
      const to = Math.max(2, from - span);
      if (from < validSize && to < from && !used.has(from) && !used.has(to)) {
        used.add(from);
        used.add(to);
        snakes.push({ from, to });
      }
    }

    const candidate = { size, totalCells: validSize, boardType: 'random', seed: usedSeed, ladders, snakes };
    if (validateBoardConfig(candidate)) {
      candidate.powerUpCells = powerUpMode ? generatePowerUpCells(validSize, ladders, snakes, rng) : [];
      return candidate;
    }
  }

  // Safe fallback to fixed board if random attempts fail
  return generateBoard({ totalCells: validSize, boardType: 'fixed', seed: usedSeed, powerUpMode });
}
