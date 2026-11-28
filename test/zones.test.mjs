import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, cellAt, cellWorld, GOAL_W } from '../src/zones.js';

test('grids by number of answers', () => {
  assert.deepEqual([2, 3, 4, 5, 6].map((n) => { const l = layout(n); return [l.cols, l.rows, l.cells.length]; }), [[2, 1, 2], [3, 1, 3], [2, 2, 4], [3, 2, 5], [3, 2, 6]]);
  assert.equal(layout(1).n, 2); assert.equal(layout(9).n, 6);
});
test('answer order is left to right, top row first', () => {
  const l = layout(4);
  assert.deepEqual(l.cells.map((c) => [c.col, c.row]), [[0, 0], [1, 0], [0, 1], [1, 1]]);
  assert.ok(l.cells[0].v > l.cells[2].v);
});
test('cellAt finds the nearest real cell when a spot is empty', () => {
  const l = layout(5); assert.equal(cellAt(l, 2, 1), 4); assert.equal(cellAt(l, 0, 0), 0); assert.equal(cellAt(layout(2), 1, 1), 1);
});
test('cell centres sit inside the goal', () => {
  for (let n = 2; n <= 6; n++) { const l = layout(n); for (const c of l.cells) { const w = cellWorld(l, c.i); assert.ok(Math.abs(w.x) < GOAL_W / 2 && w.y > 0); } }
});
