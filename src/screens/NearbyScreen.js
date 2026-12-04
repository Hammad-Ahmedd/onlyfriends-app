import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/AuthContext';
import { useLocationSharing } from '../lib/LocationContext';
import { supabase } from '../lib/supabase';
import {
  countVisibleUsers,
  fetchCellsForCrowds,
  getFollowersSet,
  getFollowingSet,
  searchNearby,
} from '../lib/api';
import { cellCenter, CELL_DEG, formatDistance, haversine, shortDistance } from '../algorithms/geo';
import { countByCell, detectCrowds } from '../algorithms/crowd';
import { commonInterests, isMutual } from '../algorithms/social';
import VisibilityCard from '../components/VisibilityCard';
import LeafletMap from '../components/LeafletMap';
import { EmptyRadarArt } from '../components/BrandMark';
import {
  Avatar,
  Button,
  Card,
  ChipScroll,
  EmptyState,
  GlassIconBadge,
  IconButton,
  Pill,
  SectionHeader,
  Segmented,
  Txt,
  WaterGlassHeader,
} from '../components/ui';
import { colors, glass, radius } from '../theme';

const RADII = [100, 250, 500, 1000, 2000, 5000, 10000].map((v) => ({
  label: v < 1000 ? `${v} m` : `${v / 1000} km`,
  value: v,
}));
const KS = [5, 10, 20].map((v) => ({ label: `Top ${v}`, value: v }));
const VIEWS = [
  { label: 'List', value: 'list', icon: 'list' },
  { label: 'Map', value: 'map', icon: 'map' },
];
const CROWD_AREA = 2000;
const FULL_REFRESH_MS = 15000;
const radiusLabel = (r) => (r < 1000 ? `${r} m` : `${r / 1000} km`);

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function NearbyScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { userId, profile } = useAuth();
  const loc = useLocationSharing();
  const [radius_, setRadius] = useState(500);
  const [k, setK] = useState(10);
  const [interest, setInterest] = useState('all');
  const [view, setView] = useState('list');
  const [showCrowds, setShowCrowds] = useState(false);
  const [results, setResults] = useState([]);
  const [stats, setStats] = useState(null);
  const [total, setTotal] = useState(0);
  const [crowds, setCrowds] = useState([]);
  const [social, setSocial] = useState({ following: new Set(), followers: new Set() });
  const [loading, setLoading] = useState(false);
  const [firstLoad, setFirstLoad] = useState(true);
  const mapRef = useRef(null);

  const coordsRef = useRef(null);
  coordsRef.current = loc.coords;
  const paramsRef = useRef({});
  paramsRef.current = { radius: radius_, k, interest, showCrowds, visible: loc.visible };
  const lastSearch = useRef(0);
  const resultsRef = useRef([]);
  resultsRef.current = results;

  const myInterests = profile?.interests || [];
  const interestOptions = useMemo(
    () => [{ label: 'All interests', value: 'all' }, ...myInterests.map((i) => ({ label: i, value: i.toLowerCase() }))],
    [myInterests]
  );

  // Full search: spatial hash cells -> Haversine -> Top-K heap
  const search = useCallback(async () => {
    const c = coordsRef.current;
    if (!c) return;
    const { radius: r, k: kk, interest: it, showCrowds: sc, visible } = paramsRef.current;
    lastSearch.current = Date.now();
    setLoading(true);
    try {
      const lat = c.latitude;
      const lng = c.longitude;
      const filter = it === 'all' ? null : (p) => (p.interests || []).some((x) => x.toLowerCase() === it);
      const [res, n, following, followers] = await Promise.all([
        searchNearby({ lat, lng, radius: r, k: kk, myId: userId, filter }),
        countVisibleUsers(),
        getFollowingSet(userId),
        getFollowersSet(userId),
      ]);
      setResults(res.results);
      setStats(res.stats);
      setTotal(Math.max(0, n - (visible ? 1 : 0)));
      setSocial({ following, followers });
      if (sc) {
        const cells = await fetchCellsForCrowds(lat, lng, CROWD_AREA, userId);
        setCrowds(detectCrowds(countByCell(cells), 2));
      } else {
        setCrowds([]);
      }
    } catch (e) {
      console.warn(e.message);
    } finally {
      setLoading(false);
      setFirstLoad(false);
    }
  }, [userId]);

  const throttledSearch = useCallback(() => {
    if (Date.now() - lastSearch.current > 3000) search();
  }, [search]);

  const hasCoords = !!loc.coords;
  useEffect(() => {
    if (hasCoords) search();
  }, [hasCoords, radius_, k, interest, showCrowds, search]);

  useFocusEffect(
    useCallback(() => {
      search();
      const t = setInterval(search, FULL_REFRESH_MS);
      return () => clearInterval(t);
    }, [search])
  );

  // I moved: recompute distances locally
  useEffect(() => {
    const c = loc.coords;
    if (!c) return;
    setResults((prev) =>
      prev
        .map((r) => ({ ...r, distance: haversine(c.latitude, c.longitude, r.lat, r.lng) }))
        .sort((a, b) => a.distance - b.distance)
    );
  }, [loc.coords]);

  // Someone else moved: realtime update
  useEffect(() => {
    const ch = supabase
      .channel('locations-live-' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, (payload) => {
        const row = payload.new;
        if (!row || !row.user_id || row.user_id === userId) return;
        const c = coordsRef.current;
        if (!c) return;
        const expired = row.visible_until && new Date(row.visible_until) <= new Date();
        const gone = !row.is_visible || expired;
        const d = haversine(c.latitude, c.longitude, row.approx_lat, row.approx_lng);
        const { radius: r } = paramsRef.current;
        const known = resultsRef.current.some((x) => x.profile.id === row.user_id);
        if (known) {
          setResults((prev) => {
            const i = prev.findIndex((x) => x.profile.id === row.user_id);
            if (i === -1) return prev;
            if (gone || d > r) return prev.filter((_, j) => j !== i);
            const next = prev.slice();
            next[i] = { ...prev[i], lat: row.approx_lat, lng: row.approx_lng, mode: row.privacy_mode, distance: d };
            return next.sort((a, b) => a.distance - b.distance);
          });
        } else if (!gone && d <= r) {
          throttledSearch();
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [userId, throttledSearch]);

  // Show a "Try again" button if no position after 12 s
  const [slowGps, setSlowGps] = useState(false);
  const [gpsTry, setGpsTry] = useState(0);
  const hasFix = !!loc.coords;
  useEffect(() => {
    setSlowGps(false);
    if (hasFix) return;
    const t = setTimeout(() => setSlowGps(true), 12000);
    return () => clearTimeout(t);
  }, [hasFix, gpsTry]);
  const retryGps = () => {
    setGpsTry((x) => x + 1);
    loc.retry();
  };

  const openProfile = (r) =>
    navigation.navigate('Profile', { userId: r.profile.id, distance: r.distance, precise: r.mode === 'precise' });

  const recenter = () => mapRef.current?.recenter();

  // ---------------- Waiting for GPS ----------------
  if (!loc.coords) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', paddingHorizontal: 20 }}>
        {loc.permission === 'denied' ? (
          <EmptyState
            icon="location-outline"
            tone="pink"
            title="Location permission is off"
            text="Allow location for OnlyFriends in your phone settings, then come back."
          >
            <Button title="Try again" icon="refresh" size="md" onPress={retryGps} style={{ marginTop: 18, minWidth: 180 }} />
          </EmptyState>
        ) : loc.gpsOff ? (
          <EmptyState
            icon="location-outline"
            tone="lemon"
            title="Your location is turned off"
            text="Turn on Location in your phone's quick settings so we can find people near you."
          >
            <Button title="Turn on location" icon="navigate" size="md" onPress={retryGps} style={{ marginTop: 18, minWidth: 200 }} />
          </EmptyState>
        ) : (
          <EmptyState
            illustration={<EmptyRadarArt size={96} />}
            tone="sky"
            title="Finding your location"
            text={slowGps ? 'This is taking longer than usual. Step near a window or turn Wi-Fi on, then try again.' : 'This takes a few seconds.'}
          >
            {slowGps ? (
              <Button title="Try again" icon="refresh" size="md" onPress={retryGps} style={{ marginTop: 18, minWidth: 180 }} />
            ) : (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
            )}
          </EmptyState>
        )}
      </View>
    );
  }

  // ---------------- MAP VIEW ----------------
  if (view === 'map') {
    const { latitude, longitude } = loc.coords;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <LeafletMap
          ref={mapRef}
          lat={latitude}
          lng={longitude}
          radius={radius_}
          people={results}
          crowds={
            showCrowds
              ? crowds.flatMap((c) =>
                  c.cells.map((cell) => {
                    const ctr = cellCenter(cell.x, cell.y);
                    return { lat: ctr.lat, lng: ctr.lng, r: (CELL_DEG * 111320) / 1.6 };
                  })
                )
              : []
          }
          onSelect={(id) => {
            const r = resultsRef.current.find((x) => x.profile.id === id);
            if (r) openProfile(r);
          }}
        />

        {/* Floating Water-Glass Top Controls */}
        <View style={{ position: 'absolute', top: insets.top + 10, left: 16, right: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', borderRadius: radius.pill, padding: 4, ...glass.card }}>
              <Pressable
                onPress={() => setView('list')}
                style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill }}
              >
                <Txt variant="caption" weight={600} color={colors.muted}>
                  List
                </Txt>
              </Pressable>
              <View style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.white }}>
                <Txt variant="caption" weight={700} color={colors.ink}>
                  Map
                </Txt>
              </View>
            </View>

            <Pressable
              onPress={() => setShowCrowds((x) => !x)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: radius.pill,
                paddingHorizontal: 14,
                height: 38,
                ...(showCrowds ? { backgroundColor: colors.sunny, borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' } : glass.card),
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: showCrowds ? colors.ink : colors.sunny,
                  marginRight: 7,
                }}
              />
              <Txt variant="caption" weight={700} color={colors.ink} tabular>
                {showCrowds ? `${crowds.length} crowd${crowds.length === 1 ? '' : 's'}` : 'Show crowds'}
              </Txt>
            </Pressable>
          </View>

          <ChipScroll options={RADII} value={radius_} onChange={setRadius} />
        </View>

        <IconButton
          name="locate"
          onPress={recenter}
          style={{ position: 'absolute', right: 16, bottom: results.length ? 112 : 84 }}
        />

        {/* Bottom Glass Strip */}
        {results.length > 0 ? (
          <View style={{ position: 'absolute', bottom: 14, left: 0, right: 0 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {results.map((r) => {
                const precise = r.mode === 'precise';
                const interestStr = (r.profile.interests || []).slice(0, 2).join(', ');
                return (
                  <Pressable
                    key={r.profile.id}
                    onPress={() => openProfile(r)}
                    style={{
                      width: 232,
                      borderRadius: radius.lg,
                      padding: 12,
                      marginRight: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      ...glass.card,
                    }}
                  >
                    <Avatar uri={r.profile.avatar_url} name={r.profile.username} size={44} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Txt variant="title" numberOfLines={1}>
                        @{r.profile.username}
                      </Txt>
                      <Txt variant="caption" color={precise ? colors.sage : colors.muted} numberOfLines={1} tabular style={{ marginTop: 2 }}>
                        {shortDistance(r.distance, precise)}
                        {interestStr ? ` · ${interestStr}` : ''}
                      </Txt>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : (
          <View
            style={{
              position: 'absolute',
              bottom: 16,
              left: 16,
              right: 76,
              borderRadius: radius.pill,
              paddingHorizontal: 16,
              paddingVertical: 13,
              ...glass.card,
            }}
          >
            <Txt variant="small" color={colors.ink} tabular>
              Nobody visible within {radiusLabel(radius_)} yet.
            </Txt>
          </View>
        )}
      </View>
    );
  }

  // ---------------- LIST VIEW ----------------
  const nextRadius =
    radius_ < 1000 ? 1000 : radius_ < 2000 ? 2000 : radius_ < 5000 ? 5000 : radius_ < 10000 ? 10000 : null;

  const header = (
    <View>
      {/* Full-bleed Sky Water-Glass Header */}
      <WaterGlassHeader variant="sky" style={{ marginHorizontal: -20, paddingBottom: 42 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Txt variant="small" color={colors.ink} style={{ opacity: 0.78 }}>
              {greeting()}
            </Txt>
            <Txt variant="h1" color={colors.ink} numberOfLines={1} style={{ marginTop: 1 }}>
              {profile?.full_name?.split(' ')[0] || (profile?.username ? `@${profile.username}` : 'Welcome')}
            </Txt>
          </View>
          <Pressable onPress={() => navigation.navigate('Me')}>
            <Avatar uri={profile?.avatar_url} name={profile?.username} size={48} ring />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: radius.pill,
              ...glass.card,
            }}
          >
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: loc.visible ? colors.sage : colors.oxblood,
                marginRight: 7,
              }}
            />
            <Txt variant="caption" weight={700} color={colors.ink} tabular>
              {loc.visible ? `Visible · ${radiusLabel(radius_)}` : 'Hidden'}
            </Txt>
          </View>
        </View>
      </WaterGlassHeader>

      {/* Overlapping Visibility Card */}
      <VisibilityCard style={{ marginTop: -24 }} />

      <Segmented options={VIEWS} value={view} onChange={setView} style={{ marginBottom: 18 }} />

      {/* Distance Chips */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Txt variant="caption" weight={600} color={colors.muted}>
          Distance
        </Txt>
        <Txt variant="caption" weight={700} color={colors.ink} tabular>
          {radiusLabel(radius_)}
        </Txt>
      </View>
      <ChipScroll options={RADII} value={radius_} onChange={setRadius} style={{ marginBottom: 14 }} />

      {/* Show Closest (Top-K) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <Txt variant="caption" weight={600} color={colors.muted}>
          Show closest
        </Txt>
        <View style={{ flexDirection: 'row' }}>
          {KS.map((o) => {
            const active = o.value === k;
            return (
              <Pressable
                key={o.value}
                onPress={() => setK(o.value)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  marginLeft: 6,
                  ...(active ? { backgroundColor: colors.ink } : glass.card),
                }}
              >
                <Txt variant="caption" weight={active ? 700 : 600} color={active ? colors.white : colors.ink} tabular>
                  {o.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Interests Filter Chips */}
      {myInterests.length > 0 && (
        <ChipScroll
          options={interestOptions}
          value={interest}
          onChange={setInterest}
          tone="sunny"
          style={{ marginBottom: 14 }}
        />
      )}

      {/* Quiet 1-line Spatial Hash Telemetry Bar */}
      {stats && (
        <Card
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 11,
            paddingHorizontal: 14,
            borderRadius: radius.md,
          }}
        >
          <Txt variant="caption" color={colors.muted}>
            Spatial hash search
          </Txt>
          <Txt variant="caption" weight={700} color={colors.ink} tabular>
            {stats.cellsScanned} cells · {stats.distCalcs}/{total} checked
          </Txt>
        </Card>
      )}

      {/* Crowd Detection Glass Card */}
      <Card
        onPress={() => setShowCrowds((x) => !x)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: 14,
          marginBottom: 16,
        }}
      >
        <GlassIconBadge icon="people" tone="sunny" size={42} iconSize={20} style={{ marginRight: 12 }} />
        <View style={{ flex: 1, marginRight: 8 }}>
          <Txt variant="title">Crowd detection</Txt>
          <Txt variant="caption" color={colors.muted} numberOfLines={2}>
            {showCrowds
              ? crowds.length
                ? crowds.map((c, i) => `Group ${i + 1}: ${c.total} people`).join('  ·  ')
                : 'No crowds within 2 km right now'
              : 'Find groups using grid cell counts'}
          </Txt>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: radius.pill,
            backgroundColor: showCrowds ? colors.sunny : 'rgba(255,210,90,0.35)',
          }}
        >
          <Txt variant="tiny" color={colors.ink} weight={700}>
            {showCrowds ? 'On' : 'Off'}
          </Txt>
        </View>
      </Card>

      <SectionHeader
        title="People nearby"
        rightText={results.length ? `${results.length} found` : undefined}
        action={!results.length ? 'Map' : undefined}
        onAction={() => setView('map')}
      />
    </View>
  );

  const renderUser = ({ item, index }) => {
    const p = item.profile;
    const common = commonInterests(myInterests, p.interests);
    const mutual = isMutual(social.following, social.followers, p.id);
    const precise = item.mode === 'precise';
    const distBg = precise
      ? colors.sageTint
      : index % 2 === 0
      ? colors.skyGlass
      : colors.primaryTint;
    const interestLine = (p.interests || []).slice(0, 3).join(', ');

    return (
      <Card
        onPress={() => openProfile(item)}
        style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}
      >
        <Avatar uri={p.avatar_url} name={p.username} size={50} />
        <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <Txt variant="title" numberOfLines={1} style={{ marginRight: 6 }}>
              {p.full_name || '@' + p.username}
            </Txt>
            {precise && <Pill text="Live" tone="sage" style={{ height: 21, paddingHorizontal: 8, marginBottom: 0 }} />}
            {mutual && <Pill text="Mutual" tone="sunny" style={{ height: 21, paddingHorizontal: 8, marginBottom: 0 }} />}
            {!mutual && social.followers.has(p.id) && (
              <Pill text="Follows you" tone="sage" style={{ height: 21, paddingHorizontal: 8, marginBottom: 0 }} />
            )}
          </View>
          {interestLine ? (
            <Txt variant="caption" color={colors.muted} numberOfLines={1} style={{ marginTop: 3 }}>
              {interestLine}
            </Txt>
          ) : p.full_name ? (
            <Txt variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
              @{p.username}
            </Txt>
          ) : null}
          {common.length > 0 && (
            <Txt variant="tiny" color={colors.primary} style={{ marginTop: 3 }}>
              {common.length} shared interest{common.length > 1 ? 's' : ''}
            </Txt>
          )}
        </View>
        <View
          style={{
            paddingHorizontal: 11,
            paddingVertical: 6,
            borderRadius: radius.pill,
            backgroundColor: distBg,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.88)',
          }}
        >
          <Txt variant="caption" weight={700} color={colors.ink} tabular>
            {shortDistance(item.distance, precise)}
          </Txt>
        </View>
      </Card>
    );
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
      data={results}
      keyExtractor={(r) => r.profile.id}
      renderItem={renderUser}
      ListHeaderComponent={header}
      ListEmptyComponent={
        firstLoad ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
        ) : (
          <EmptyState
            illustration={<EmptyRadarArt size={96} />}
            tone="sky"
            title="No one around yet"
            text={`Nobody is visible within ${radiusLabel(radius_)}. Try a bigger distance or check back soon.`}
          >
            {nextRadius && (
              <Button
                title={`Try ${radiusLabel(nextRadius)}`}
                size="sm"
                onPress={() => setRadius(nextRadius)}
                style={{ marginTop: 16, minWidth: 130 }}
              />
            )}
          </EmptyState>
        )
      }
      refreshControl={<RefreshControl refreshing={loading && !firstLoad} onRefresh={search} tintColor={colors.primary} />}
    />
  );
}
