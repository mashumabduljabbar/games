/**
 * Pure game rules calculations.
 */
export function calculateMovementPath(currentPos, steps, totalCells, finishRule = 'bounce') {
  const path = [];
  let pos = currentPos;

  if (pos + steps <= totalCells) {
    for (let i = 1; i <= steps; i++) {
      pos += 1;
      path.push(pos);
    }
    return { path, finalPos: pos, bounced: false, blocked: false };
  }

  if (finishRule === 'exact') {
    return { path: [], finalPos: currentPos, bounced: false, blocked: true };
  }

  if (finishRule === 'direct') {
    for (let p = currentPos + 1; p <= totalCells; p++) {
      path.push(p);
    }
    return { path, finalPos: totalCells, bounced: false, blocked: false };
  }

  // Default: bounce back
  const toEnd = totalCells - currentPos;
  const overflow = steps - toEnd;
  for (let p = currentPos + 1; p <= totalCells; p++) {
    path.push(p);
  }
  let backPos = totalCells;
  for (let i = 0; i < overflow; i++) {
    backPos = Math.max(1, backPos - 1);
    path.push(backPos);
  }
  return { path, finalPos: backPos, bounced: true, blocked: false };
}

export function findLadderAt(board, pos) {
  return board.ladders.find(l => l.from === pos) || null;
}

export function findSnakeAt(board, pos) {
  return board.snakes.find(s => s.from === pos) || null;
}

export function shouldGrantExtraTurn(diceResult, extraTurnOnSix, playerFinished, consecutiveSixes = 0) {
  if (!extraTurnOnSix || playerFinished) return false;
  // Guard against infinite turn loops: max 3 consecutive extra turns
  if (consecutiveSixes >= 3) return false;
  return diceResult === 6;
}
