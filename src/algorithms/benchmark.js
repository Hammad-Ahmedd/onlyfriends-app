// Algorithm Analysis: compare Brute Force, Spatial Hash Grid and KD-Tree
// on synthetic users across dataset sizes and search conditions.
import { bruteForce, SpatialHashGrid, KDTree } from './searchers';

// Seeded random generator so every run is reproducible.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const AREA = 20000; // 20 km x 20 km city

export function generateUsers(n, distribution = 'uniform', seed = 42) {
  const rand = mulberry32(seed);
  const pts = new Array(n);
  if (distribution === 'clustered') {
    const hubs = Array.from({ length: 25 }, () => ({ x: rand() * AREA, y: rand() * AREA }));
    for (let i = 0; i < n; i++) {
      const h = hubs[Math.floor(rand() * hubs.length)];
      // Box-Muller normal, sigma = 600 m around a hub
      const u = Math.max(1e-9, rand()), v = rand();
      const g = Math.sqrt(-2 * Math.log(u));
      const x = Math.min(AREA, Math.max(0, h.x + 600 * g * Math.cos(2 * Math.PI * v)));
      const y = Math.min(AREA, Math.max(0, h.y + 600 * g * Math.sin(2 * Math.PI * v)));
      pts[i] = { id: i, x, y };
    }
  } else {
    for (let i = 0; i < n; i++) pts[i] = { id: i, x: rand() * AREA, y: rand() * AREA };
  }
  return pts;
}

const now = () =>
  typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

const sameResult = (a, b) =>
  a.length === b.length && a.every((x, i) => Math.abs(x.d - b[i].d) < 1e-6);

const tick = () => new Promise((res) => setTimeout(res, 0));

export async function runBenchmark(
  { sizes, radius, k, queries = 100, distribution = 'uniform' },
  onProgress = () => {}
) {
  const rows = [];
  let step = 0;
  const totalSteps = sizes.length * 3;

  for (const n of sizes) {
    const pts = generateUsers(n, distribution, 42);
    const rand = mulberry32(7);
    // Queries start from real user positions, like a user searching around themselves.
    const qs = Array.from({ length: queries }, () => pts[Math.floor(rand() * n)]);

    // Brute force (also ground truth)
    const bStats = { distCalcs: 0, candidates: 0 };
    let t0 = now();
    const truth = qs.map((q) => bruteForce(pts, q.x, q.y, radius, k, bStats));
    const bTime = now() - t0;
    rows.push(row(n, 'Brute Force', 0, bTime, bStats, queries, 100, n * 0));
    onProgress(++step / totalSteps);
    await tick();

    // Spatial hash grid (cell size = radius)
    t0 = now();
    const grid = new SpatialHashGrid(radius).build(pts);
    const gBuild = now() - t0;
    const gStats = { distCalcs: 0, candidates: 0, cellsScanned: 0 };
    t0 = now();
    const gRes = qs.map((q) => grid.query(q.x, q.y, radius, k, gStats));
    const gTime = now() - t0;
    const gOk = gRes.filter((r, i) => sameResult(r, truth[i])).length;
    rows.push(row(n, 'Spatial Hash', gBuild, gTime, gStats, queries, (gOk / queries) * 100, grid.estMemoryBytes(n)));
    onProgress(++step / totalSteps);
    await tick();

    // KD-tree
    t0 = now();
    const tree = new KDTree().build(pts);
    const kBuild = now() - t0;
    const kStats = { distCalcs: 0, candidates: 0 };
    t0 = now();
    const kRes = qs.map((q) => tree.query(q.x, q.y, radius, k, kStats));
    const kTime = now() - t0;
    const kOk = kRes.filter((r, i) => sameResult(r, truth[i])).length;
    rows.push(row(n, 'KD-Tree', kBuild, kTime, kStats, queries, (kOk / queries) * 100, tree.estMemoryBytes(n)));
    onProgress(++step / totalSteps);
    await tick();
  }
  return rows;
}

function row(n, algo, buildMs, totalQueryMs, stats, queries, correctPct, memBytes) {
  return {
    n,
    algo,
    buildMs,
    avgQueryMs: totalQueryMs / queries,
    avgDistCalcs: stats.distCalcs / queries,
    avgCandidates: stats.candidates / queries,
    avgCells: stats.cellsScanned ? stats.cellsScanned / queries : null,
    correctPct,
    memKB: memBytes / 1024,
  };
}
