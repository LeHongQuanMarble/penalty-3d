// The goal is cut into one zone per answer. Pure: no DOM, no 3D.

export const GOAL_W = 7.32; // metres: a real goal (FIFA: 7.32 m by 2.44 m)
export const GOAL_H = 2.44;

/** Grid for n answers (2 to 6): 2 → 2×1, 3 → 3×1, 4 → 2×2, 5 and 6 → 3×2. Cell i holds answer i, reading left to right, top row first. */
export function layout(n) {
  const k = Math.min(6, Math.max(2, n | 0));
  const cols = k === 2 ? 2 : k === 3 ? 3 : k === 4 ? 2 : 3;
  const rows = k <= 3 ? 1 : 2;
  const cells = [];
  for (let i = 0; i < k; i++) {
    const col = i % cols; const row = Math.floor(i / cols);
    cells.push({ i, col, row, u: (col + 0.5) / cols, v: rows === 1 ? 0.5 : row === 0 ? 0.75 : 0.25 });
  }
  return { n: k, cols, rows, cells };
}

/** World position (x, y) of a cell's centre on the goal line. */
export function cellWorld(lay, i) {
  const c = lay.cells[i];
  return { x: (c.u - 0.5) * GOAL_W, y: c.v * GOAL_H, w: GOAL_W / lay.cols, h: GOAL_H / lay.rows };
}

/** The cell index at a column and row, or the nearest real cell when the spot is empty (5 answers leave one empty). */
export function cellAt(lay, col, row) {
  const c = Math.min(lay.cols - 1, Math.max(0, col)); const r = Math.min(lay.rows - 1, Math.max(0, row));
  let best = -1; let bd = 1e9;
  for (const cell of lay.cells) {
    const d = (cell.col - c) ** 2 + (cell.row - r) ** 2 * 1.5;
    if (d < bd) { bd = d; best = cell.i; }
  }
  return best;
}
