import test from 'node:test';
import assert from 'node:assert/strict';
import { generateBoard, validateBoardConfig } from '../js/core/board-generator.js';
import { cellToGrid } from '../js/utils/helpers.js';

test('Papan tetap 36, 64, 100, 144 valid', () => {
  for (const totalCells of [36, 64, 100, 144]) {
    const b = generateBoard({ totalCells, boardType: 'fixed', powerUpMode: true });
    assert.equal(b.totalCells, totalCells);
    assert.equal(validateBoardConfig(b), true);
    assert.ok(b.powerUpCells.length >= 4);
  }
});

test('Papan acak ber-seed bersifat deterministik dan valid', () => {
  const b1 = generateBoard({ totalCells: 100, boardType: 'random', seed: 12345 });
  const b2 = generateBoard({ totalCells: 100, boardType: 'random', seed: 12345 });
  assert.deepEqual(b1.ladders, b2.ladders);
  assert.deepEqual(b1.snakes, b2.snakes);
  assert.equal(validateBoardConfig(b1), true);
});

test('Penomoran zig-zag benar pada papan 10x10', () => {
  assert.deepEqual(cellToGrid(1, 10), { row: 9, col: 0 });
  assert.deepEqual(cellToGrid(10, 10), { row: 9, col: 9 });
  assert.deepEqual(cellToGrid(11, 10), { row: 8, col: 9 });
  assert.deepEqual(cellToGrid(20, 10), { row: 8, col: 0 });
  assert.deepEqual(cellToGrid(100, 10), { row: 0, col: 0 });
});
