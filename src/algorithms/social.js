// Social graph helpers. Follow lists are stored as hash sets.

// Mutual follow: two O(1) set lookups.
export function isMutual(myFollowing, myFollowers, otherId) {
  return myFollowing.has(otherId) && myFollowers.has(otherId);
}

// Set intersection: iterate the smaller set, look up in the larger. O(min(a, b))
export function intersect(a, b) {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  const out = [];
  for (const x of small) if (large.has(x)) out.push(x);
  return out;
}

// Interest matching score: Jaccard similarity |A ∩ B| / |A ∪ B|
export function jaccard(arrA, arrB) {
  const a = new Set((arrA || []).map((s) => s.toLowerCase()));
  const b = new Set((arrB || []).map((s) => s.toLowerCase()));
  if (!a.size && !b.size) return 0;
  const inter = intersect(a, b).length;
  return inter / (a.size + b.size - inter);
}

export function commonInterests(arrA, arrB) {
  const b = new Set((arrB || []).map((s) => s.toLowerCase()));
  return (arrA || []).filter((s) => b.has(s.toLowerCase()));
}
