// Three nearby-search algorithms on planar points {id, x, y} (meters).
// Each answers: "Top-K closest points within radius r of query q".
// stats counts distance calculations and candidates examined.
import { MaxHeap, offer, drain } from './heap';

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ---------------------------------------------------------------
// A. Brute force: O(n) distance calculations per query. Ground truth.
// ---------------------------------------------------------------
export function bruteForce(points, qx, qy, r, k, stats) {
  const heap = new MaxHeap();
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const d = dist(qx, qy, p.x, p.y);
    stats.distCalcs++;
    stats.candidates++;
    if (d <= r) offer(heap, k, { id: p.id, d });
  }
  return drain(heap);
}

// ---------------------------------------------------------------
// B. Spatial hashing grid: key = (floor(x/s), floor(y/s)) in a hash table.
// Build O(n). Query scans only cells overlapping the circle:
// O(c + m log K) where c = cells scanned, m = points in those cells.
// ---------------------------------------------------------------
export class SpatialHashGrid {
  constructor(cellSize) {
    this.s = cellSize;
    this.cells = new Map();
  }
  static key(cx, cy) {
    return cx * 1048576 + cy; // unique while |cy| < 524288
  }
  build(points) {
    this.cells.clear();
    for (const p of points) {
      const k = SpatialHashGrid.key(Math.floor(p.x / this.s), Math.floor(p.y / this.s));
      let b = this.cells.get(k);
      if (!b) this.cells.set(k, (b = []));
      b.push(p);
    }
    return this;
  }
  query(qx, qy, r, k, stats) {
    const s = this.s;
    const heap = new MaxHeap();
    const x0 = Math.floor((qx - r) / s), x1 = Math.floor((qx + r) / s);
    const y0 = Math.floor((qy - r) / s), y1 = Math.floor((qy + r) / s);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        stats.cellsScanned = (stats.cellsScanned || 0) + 1;
        const b = this.cells.get(SpatialHashGrid.key(cx, cy));
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const p = b[i];
          stats.candidates++;
          const d = dist(qx, qy, p.x, p.y);
          stats.distCalcs++;
          if (d <= r) offer(heap, k, { id: p.id, d });
        }
      }
    }
    return drain(heap);
  }
  estMemoryBytes(n) {
    return n * 8 + this.cells.size * 64;
  }
}

// ---------------------------------------------------------------
// C. KD-tree (2-d): build O(n log n) with quickselect median split.
// Query: average O(log n + K), worst case O(sqrt n) for 2-d range search.
// ---------------------------------------------------------------
function quickselect(arr, lo, hi, kth, axis) {
  while (hi > lo) {
    const pivot = arr[(lo + hi) >> 1][axis];
    let i = lo, j = hi;
    while (i <= j) {
      while (arr[i][axis] < pivot) i++;
      while (arr[j][axis] > pivot) j--;
      if (i <= j) {
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        i++; j--;
      }
    }
    if (kth <= j) hi = j;
    else if (kth >= i) lo = i;
    else return;
  }
}

export class KDTree {
  build(points) {
    const arr = points.slice();
    const self = this;
    function rec(lo, hi, depth) {
      if (lo > hi) return null;
      const axis = depth % 2 === 0 ? 'x' : 'y';
      const mid = (lo + hi) >> 1;
      quickselect(arr, lo, hi, mid, axis);
      return {
        p: arr[mid],
        axis,
        left: rec(lo, mid - 1, depth + 1),
        right: rec(mid + 1, hi, depth + 1),
      };
    }
    this.root = rec(0, arr.length - 1, 0);
    self.n = arr.length;
    return this;
  }
  query(qx, qy, r, k, stats) {
    const heap = new MaxHeap();
    const q = { x: qx, y: qy };
    function search(node) {
      if (!node) return;
      const p = node.p;
      stats.candidates++;
      const d = dist(qx, qy, p.x, p.y);
      stats.distCalcs++;
      if (d <= r) offer(heap, k, { id: p.id, d });
      const diff = q[node.axis] - p[node.axis];
      const near = diff < 0 ? node.left : node.right;
      const far = diff < 0 ? node.right : node.left;
      search(near);
      const bound = heap.size < k ? r : Math.min(r, heap.peek().d);
      if (Math.abs(diff) <= bound) search(far);
    }
    search(this.root);
    return drain(heap);
  }
  estMemoryBytes(n) {
    return n * 40;
  }
}
