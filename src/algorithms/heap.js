// Binary max-heap ordered by item.d (distance).
// Used for Top-K: keep the K closest seen so far; the root is the farthest of them.
export class MaxHeap {
  constructor() {
    this.a = [];
  }
  get size() {
    return this.a.length;
  }
  peek() {
    return this.a[0];
  }
  push(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].d >= a[i].d) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      this._down(0);
    }
    return top;
  }
  replaceTop(item) {
    this.a[0] = item;
    this._down(0);
  }
  _down(i) {
    const a = this.a;
    const n = a.length;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < n && a[l].d > a[m].d) m = l;
      if (r < n && a[r].d > a[m].d) m = r;
      if (m === i) return;
      [a[m], a[i]] = [a[i], a[m]];
      i = m;
    }
  }
}

// Offer one candidate to a bounded Top-K heap. O(log K)
export function offer(heap, k, item) {
  if (heap.size < k) heap.push(item);
  else if (item.d < heap.peek().d) heap.replaceTop(item);
}

// Return heap contents sorted closest first. O(K log K)
export function drain(heap) {
  return heap.a.slice().sort((x, y) => x.d - y.d);
}
