// Shares the device location and visibility settings across screens.
// The phone watches GPS continuously while the app is open.
// What gets uploaded depends on Privacy Mode:
//   approximate -> ~55 m grid point, region -> ~100 m cell center, precise -> exact point (opt-in).
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { privatize } from '../algorithms/geo';
import { getMyLocationRow, hideMe, saveMyLocation } from './api';

const Ctx = createContext(null);
export const useLocationSharing = () => useContext(Ctx);

const PRECISE_UPLOAD_MS = 3000; // live mode: at most one upload every 3 s
const HEARTBEAT_MS = 30000; // other modes: refresh at least every 30 s

export function LocationProvider({ userId, children }) {
  const [coords, setCoords] = useState(null); // exact device position
  const [permission, setPermission] = useState('unknown');
  const [visible, setVisible] = useState(false);
  const [until, setUntil] = useState(null);
  const [mode, setModeState] = useState('approximate');
  const [gpsOff, setGpsOff] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const settings = useRef({ visible: false, until: null, mode: 'approximate' });
  settings.current = { visible, until, mode };
  const coordsRef = useRef(null);
  const lastUpload = useRef({ at: 0, lat: null, lng: null });

  const upload = useCallback(
    async (c, s) => {
      if (!c) return;
      const p = privatize(c.latitude, c.longitude, s.mode);
      lastUpload.current = { at: Date.now(), lat: p.lat, lng: p.lng };
      await saveMyLocation({
        user_id: userId,
        approx_lat: p.lat,
        approx_lng: p.lng,
        privacy_mode: s.mode,
        is_visible: s.visible,
        visible_until: s.until ? s.until.toISOString() : null,
      });
    },
    [userId]
  );

  // Decide whether a new GPS fix should be uploaded
  const maybeUpload = useCallback(
    (c) => {
      const s = settings.current;
      if (!s.visible) return;
      const last = lastUpload.current;
      const age = Date.now() - last.at;
      if (s.mode === 'precise') {
        if (age >= PRECISE_UPLOAD_MS) upload(c, s).catch(() => {});
        return;
      }
      const p = privatize(c.latitude, c.longitude, s.mode);
      const moved = p.lat !== last.lat || p.lng !== last.lng;
      if (moved || age >= HEARTBEAT_MS) upload(c, s).catch(() => {});
    },
    [upload]
  );

  // Load saved settings, ask permission, then get a position fast and keep watching
  useEffect(() => {
    let sub = null;
    let cancelled = false;
    const apply = (c) => {
      if (cancelled || !c) return;
      coordsRef.current = c;
      setCoords(c);
    };
    const withTimeout = (p, ms) =>
      Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

    (async () => {
      try {
        const row = await getMyLocationRow(userId);
        if (row && !cancelled) {
          const u = row.visible_until ? new Date(row.visible_until) : null;
          const stillOn = row.is_visible && (!u || u > new Date());
          setVisible(stillOn);
          setUntil(stillOn ? u : null);
          setModeState(row.privacy_mode || 'approximate');
        }
      } catch {}

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setPermission(status);
      if (status !== 'granted') return;

      // Is the phone's Location switch on?
      const servicesOn = await Location.hasServicesEnabledAsync().catch(() => true);
      if (cancelled) return;
      setGpsOff(!servicesOn);
      if (!servicesOn) return;

      // 1) Instant: last known position (works indoors)
      try {
        const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
        if (last) apply(last.coords);
      } catch {}

      // 2) Fresh Wi-Fi / network based fix, fast indoors
      withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 15000)
        .then((p) => apply(p.coords))
        .catch(() => {});

      // 3) Keep watching with GPS for live updates
      try {
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 2, timeInterval: 3000 },
          (pos) => {
            apply(pos.coords);
            maybeUpload(pos.coords);
          }
        );
        if (cancelled) sub.remove();
      } catch {}
    })();
    return () => {
      cancelled = true;
      if (sub) sub.remove();
    };
  }, [userId, maybeUpload, attempt]);

  // Ask Android to turn on location, then try again
  const retry = useCallback(async () => {
    if (Platform.OS === 'android') {
      try {
        await Location.enableNetworkProviderAsync();
      } catch {}
    }
    setAttempt((a) => a + 1);
  }, []);

  // Heartbeat: keep the row fresh even when standing still
  useEffect(() => {
    const t = setInterval(() => {
      const c = coordsRef.current;
      if (c && settings.current.visible && Date.now() - lastUpload.current.at >= HEARTBEAT_MS) {
        upload(c, settings.current).catch(() => {});
      }
    }, 10000);
    return () => clearInterval(t);
  }, [upload]);

  // Temporary Visibility: switch off locally when the timer ends (the server already hides it)
  useEffect(() => {
    if (!visible || !until) return;
    const ms = until.getTime() - Date.now();
    const off = () => {
      setVisible(false);
      setUntil(null);
      hideMe(userId).catch(() => {});
    };
    if (ms <= 0) {
      off();
      return;
    }
    const t = setTimeout(off, ms);
    return () => clearTimeout(t);
  }, [visible, until, userId]);

  // minutes: 15 / 30 / 60, or null for "until I turn it off"
  const goVisible = useCallback(
    async (minutes) => {
      let c = coordsRef.current;
      if (!c) {
        try {
          c = (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })).coords;
          coordsRef.current = c;
          setCoords(c);
        } catch {
          c = null;
        }
      }
      if (!c) throw new Error('Location is not available. Allow location access in phone settings.');
      const u = minutes ? new Date(Date.now() + minutes * 60000) : null;
      const s = { visible: true, until: u, mode: settings.current.mode };
      await upload(c, s);
      setVisible(true);
      setUntil(u);
    },
    [upload]
  );

  const goHidden = useCallback(async () => {
    await hideMe(userId);
    setVisible(false);
    setUntil(null);
  }, [userId]);

  const setMode = useCallback(
    async (m) => {
      const prev = settings.current.mode;
      setModeState(m);
      const c = coordsRef.current;
      if (!c) return;
      try {
        await upload(c, { ...settings.current, mode: m });
      } catch (e) {
        setModeState(prev);
        throw new Error('Could not change privacy mode. ' + (e.message || ''));
      }
    },
    [upload]
  );

  return (
    <Ctx.Provider value={{ coords, permission, gpsOff, retry, visible, until, mode, goVisible, goHidden, setMode }}>
      {children}
    </Ctx.Provider>
  );
}
