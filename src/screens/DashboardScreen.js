// Algorithm Analysis Dashboard: KD-Tree vs Spatial Hash vs Brute Force.
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { runBenchmark } from '../algorithms/benchmark';
import { Button, Card, Chip, ChipScroll, Pill, Segmented, Txt, WaterGlassHeader } from '../components/ui';
import { algoColors, colors, radius } from '../theme';

const SIZE_OPTIONS = [1000, 10000, 50000, 100000, 200000];
const fmtN = (n) => (n >= 1000 ? `${n / 1000}K` : String(n));
const ALGOS = ['KD-Tree', 'Spatial Hash', 'Brute Force'];
const fmtVal = (v) => (v < 10 ? v.toFixed(3) : Math.round(v).toLocaleString());

const COMPLEXITY = [
  { algo: 'Brute Force', big: 'O(n)', detail: 'Checks every user. Simple ground truth, slow at scale.' },
  { algo: 'Spatial Hash', big: 'O(c + m log K)', detail: 'Build O(n). Scans only grid cells overlapping the circle.' },
  { algo: 'KD-Tree', big: 'O(log n + K)', detail: 'Build O(n log n). Prunes branches; fast even in crowds.' },
];

function Bars({ title, subtitle, rows, field, unit }) {
  const sizes = [...new Set(rows.map((r) => r.n))];
  const max = Math.max(...rows.map((r) => r[field]), 1e-9);
  const scale = (v) => Math.log10(1 + v) / Math.log10(1 + max);

  return (
    <Card>
      <Txt variant="title">{title}</Txt>
      <Txt variant="caption" color={colors.muted} style={{ marginBottom: 14 }}>
        {subtitle}
      </Txt>
      {sizes.map((n) => (
        <View key={n} style={{ marginBottom: 14 }}>
          <Txt variant="caption" weight={700} color={colors.muted} tabular style={{ marginBottom: 8 }}>
            {fmtN(n)} users
          </Txt>
          {ALGOS.map((a) => {
            const r = rows.find((x) => x.n === n && x.algo === a);
            if (!r) return null;
            const v = r[field];
            return (
              <View key={a} style={{ marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Txt variant="caption" weight={700} color={colors.ink}>
                      {a}
                    </Txt>
                    <View
                      style={{
                        marginLeft: 6,
                        paddingHorizontal: 7,
                        paddingVertical: 1,
                        borderRadius: radius.pill,
                        backgroundColor: r.correctPct === 100 ? colors.sageTint : colors.dangerSoft,
                      }}
                    >
                      <Txt variant="tiny" color={r.correctPct === 100 ? colors.ink : colors.danger} tabular>
                        {r.correctPct.toFixed(0)}% correct
                      </Txt>
                    </View>
                  </View>
                  <Txt variant="caption" weight={700} color={colors.ink} tabular>
                    {fmtVal(v)} {unit}
                  </Txt>
                </View>
                <View style={{ height: 10, backgroundColor: 'rgba(26,10,10,0.08)', borderRadius: 5, overflow: 'hidden' }}>
                  <View
                    style={{
                      width: `${Math.max(4, scale(v) * 100)}%`,
                      height: '100%',
                      borderRadius: 5,
                      backgroundColor: algoColors[a],
                    }}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <Txt variant="tiny" color={colors.faint}>
        Bars use a log scale so fast query times remain visible.
      </Txt>
    </Card>
  );
}

export default function DashboardScreen() {
  const [sizes, setSizes] = useState([1000, 10000, 100000]);
  const [radius_, setRadius] = useState(500);
  const [k, setK] = useState(10);
  const [dist, setDist] = useState('uniform');
  const [rows, setRows] = useState([]);
  const [progress, setProgress] = useState(null);

  const toggleSize = (n) =>
    setSizes((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort((a, b) => a - b)));

  const run = async () => {
    setRows([]);
    setProgress(0);
    const r = await runBenchmark({ sizes, radius: radius_, k, queries: 100, distribution: dist }, setProgress);
    setRows(r);
    setProgress(null);
  };

  // Winner per dataset size
  const winners = [...new Set(rows.map((r) => r.n))].map((n) => {
    const group = rows.filter((r) => r.n === n);
    const best = group.reduce((a, b) => (b.avgQueryMs < a.avgQueryMs ? b : a));
    const brute = group.find((g) => g.algo === 'Brute Force');
    return { n, best, speedup: brute ? brute.avgQueryMs / best.avgQueryMs : 1 };
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <WaterGlassHeader variant="sky" style={{ paddingBottom: 38 }}>
          <Txt variant="display" color={colors.ink}>
            Analysis
          </Txt>
          <Txt variant="body" color={colors.ink} style={{ opacity: 0.8, marginTop: 2 }}>
            Compare nearby-search algorithms
          </Txt>
        </WaterGlassHeader>

        <View style={{ paddingHorizontal: 20, marginTop: -22 }}>
          {/* Frosted Benchmark Control Card */}
          <Card>
            <Txt variant="caption" color={colors.muted} weight={600} style={{ marginBottom: 8 }}>
              Dataset size
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
              {SIZE_OPTIONS.map((n) => (
                <Chip
                  key={n}
                  label={fmtN(n)}
                  tone="ink"
                  active={sizes.includes(n)}
                  onPress={() => toggleSize(n)}
                  style={{ marginBottom: 8, height: 34, paddingHorizontal: 13 }}
                />
              ))}
            </View>

            <Txt variant="caption" color={colors.muted} weight={600} style={{ marginTop: 4, marginBottom: 8 }}>
              Search radius
            </Txt>
            <ChipScroll
              options={[100, 250, 500, 1000].map((v) => ({ label: v < 1000 ? `${v} m` : '1 km', value: v }))}
              value={radius_}
              onChange={setRadius}
              tone="ink"
            />

            <Txt variant="caption" color={colors.muted} weight={600} style={{ marginTop: 14, marginBottom: 8 }}>
              Closest users (K)
            </Txt>
            <ChipScroll
              options={[5, 10, 20].map((v) => ({ label: `K = ${v}`, value: v }))}
              value={k}
              onChange={setK}
              tone="ink"
            />

            <Txt variant="caption" color={colors.muted} weight={600} style={{ marginTop: 14, marginBottom: 8 }}>
              User spread
            </Txt>
            <Segmented
              options={[
                { label: 'Even', value: 'uniform', icon: 'grid-outline' },
                { label: 'In crowds', value: 'clustered', icon: 'people-outline' },
              ]}
              value={dist}
              onChange={setDist}
            />

            <Button
              title={progress != null ? `Running ${Math.round(progress * 100)}%` : 'Run benchmark'}
              icon={progress != null ? undefined : 'play'}
              size="md"
              onPress={run}
              disabled={progress != null || sizes.length === 0}
              style={{ marginTop: 16 }}
            />

            {progress != null && (
              <View style={{ height: 6, backgroundColor: colors.sageTint, borderRadius: 3, marginTop: 12, overflow: 'hidden' }}>
                <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: colors.sage }} />
              </View>
            )}

            <Txt variant="tiny" color={colors.faint} align="center" style={{ marginTop: 10 }}>
              100 searches per algorithm on synthetic users in a 20 × 20 km city
            </Txt>
          </Card>

          {/* Smoked Oxblood Winner Cards */}
          {winners.map((w) => (
            <Card key={w.n} variant="oxblood" style={{ padding: 18 }}>
              <Pill text="Fastest" tone="sky" style={{ alignSelf: 'flex-start', height: 22, paddingHorizontal: 10, marginBottom: 8 }} />
              <Txt variant="h2" color={colors.white} tabular>
                {w.best.algo} wins at {fmtN(w.n)}
              </Txt>
              <Txt variant="small" color="rgba(255,255,255,0.82)" tabular style={{ marginTop: 3 }}>
                {w.speedup > 1.05 ? `${w.speedup.toFixed(0)}× faster than brute force` : 'Same speed as brute force'} ·{' '}
                {w.best.avgQueryMs.toFixed(3)} ms avg
              </Txt>
            </Card>
          ))}

          {rows.length > 0 && (
            <>
              <Bars title="Query time" subtitle="Average time for one search" rows={rows} field="avgQueryMs" unit="ms" />
              <Bars
                title="Distance calculations"
                subtitle="How many users each search checked"
                rows={rows}
                field="avgDistCalcs"
                unit="checks"
              />

              <Card>
                <Txt variant="title" style={{ marginBottom: 10 }}>
                  Full results
                </Txt>
                {[...new Set(rows.map((r) => r.n))].map((n) => (
                  <View key={n} style={{ marginBottom: 12 }}>
                    <Txt variant="caption" weight={700} color={colors.muted} tabular style={{ marginBottom: 6 }}>
                      {fmtN(n)} users
                    </Txt>
                    {rows
                      .filter((r) => r.n === n)
                      .map((r) => (
                        <View
                          key={r.algo}
                          style={{
                            backgroundColor: colors.bg,
                            borderRadius: radius.md,
                            padding: 12,
                            marginBottom: 6,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: algoColors[r.algo],
                                marginRight: 8,
                              }}
                            />
                            <Txt variant="bodyStrong" style={{ flex: 1 }}>
                              {r.algo}
                            </Txt>
                            <Txt variant="tiny" color={r.correctPct === 100 ? colors.sage : colors.danger} tabular>
                              {r.correctPct.toFixed(0)}% correct
                            </Txt>
                          </View>
                          <View style={{ flexDirection: 'row' }}>
                            {[
                              ['Search', `${r.avgQueryMs.toFixed(3)} ms`],
                              ['Build', `${r.buildMs.toFixed(1)} ms`],
                              ['Checks', Math.round(r.avgDistCalcs).toLocaleString()],
                              ['Memory', r.memKB ? `${Math.round(r.memKB).toLocaleString()} KB` : '0'],
                            ].map(([l, v]) => (
                              <View key={l} style={{ flex: 1 }}>
                                <Txt variant="tiny" color={colors.muted}>
                                  {l}
                                </Txt>
                                <Txt variant="caption" weight={700} tabular>
                                  {v}
                                </Txt>
                              </View>
                            ))}
                          </View>
                        </View>
                      ))}
                  </View>
                ))}
              </Card>
            </>
          )}

          {/* Compact Big-O Complexity Summary Row */}
          <Txt variant="h2" style={{ marginTop: 6, marginBottom: 10 }}>
            How they work
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {COMPLEXITY.map((c) => (
              <Card key={c.algo} style={{ flex: 1, padding: 12, alignItems: 'center', marginBottom: 0 }}>
                <Txt variant="tiny" color={colors.muted} align="center">
                  {c.algo}
                </Txt>
                <Txt variant="caption" weight={700} color={colors.ink} align="center" tabular style={{ marginTop: 4 }}>
                  {c.big}
                </Txt>
              </Card>
            ))}
          </View>

          <Card>
            {COMPLEXITY.map((c, idx) => (
              <View
                key={c.algo}
                style={{
                  paddingTop: idx ? 10 : 0,
                  marginTop: idx ? 10 : 0,
                  borderTopWidth: idx ? 1 : 0,
                  borderTopColor: colors.line,
                }}
              >
                <Txt variant="bodyStrong">{c.algo}</Txt>
                <Txt variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                  {c.detail}
                </Txt>
              </View>
            ))}
            <View style={{ paddingTop: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
              <Txt variant="bodyStrong">Top-K with a binary max-heap</Txt>
              <Txt variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
                Maintains the K closest users in O(log K) per candidate without sorting all matches.
              </Txt>
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
