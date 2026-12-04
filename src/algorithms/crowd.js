// Nearby Crowd Detection using only grid-cell counts (no exact positions).
// 1. Count users per cell: O(n) with a hash map.
// 2. Dense cell = count >= minCount.
// 3. BFS over 8-connected dense cells to merge neighbours into one crowd: O(D) for D dense cells.
import { cellKey } from './geo';

export function countByCell(rows) {
  const counts = new Map();
  for (const r of rows) {
    const key = cellKey(r.cell_x, r.cell_y);
    const c = counts.get(key);
    if (c) c.count++;
    else counts.set(key, { x: r.cell_x, y: r.cell_y, count: 1 });
  }
  return counts;
}

export function detectCrowds(counts, minCount = 2) {
  const dense = new Map();
  for (const [k, c] of counts) if (c.count >= minCount) dense.set(k, c);

  const seen = new Set();
  const crowds = [];
  for (const [startKey, start] of dense) {
    if (seen.has(startKey)) continue;
    const queue = [start];
    seen.add(startKey);
    const cells = [];
    let total = 0;
    while (queue.length) {
      const c = queue.shift();
      cells.push(c);
      total += c.count;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const nk = cellKey(c.x + dx, c.y + dy);
          if (dense.has(nk) && !seen.has(nk)) {
            seen.add(nk);
            queue.push(dense.get(nk));
          }
        }
      }
    }
    crowds.push({ cells, total });
  }
  return crowds.sort((a, b) => b.total - a.total);
}
