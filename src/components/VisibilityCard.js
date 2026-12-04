// Dual-state Water-Glass Visibility Card:
// - Invisible: Smoked Oxblood glass card with duration selector pills.
// - Visible: Luminous White-Sage glass card with Sage toggle + 8px countdown progress bar.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, glass, radius } from '../theme';
import { useLocationSharing } from '../lib/LocationContext';
import { dialog } from './Dialog';
import { GlassIconBadge, Toggle, Txt } from './ui';

const DURATIONS = [
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: 'Until off', value: 0 },
];

const MODE_LABEL = {
  approximate: 'Approximate area',
  region: 'Region only',
  precise: 'Exact live location',
};

function remaining(until) {
  if (!until) return 'until you turn it off';
  const m = Math.max(0, Math.ceil((until.getTime() - Date.now()) / 60000));
  return m >= 60 ? `for ${Math.floor(m / 60)} h ${m % 60} min` : `for ${m} more min`;
}

function progressRatio(until, selectedMins) {
  if (!until) return 1;
  const totalMs = (selectedMins || 60) * 60000;
  const leftMs = Math.max(0, until.getTime() - Date.now());
  return Math.max(0.06, Math.min(1, leftMs / totalMs));
}

export default function VisibilityCard({ style }) {
  const loc = useLocationSharing();
  const [duration, setDuration] = useState(30);
  const [busy, setBusy] = useState(false);
  const [, force] = useState(0);

  useEffect(() => {
    const t = setInterval(() => force((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const toggle = async (on) => {
    if (busy) return;
    setBusy(true);
    try {
      if (on) {
        await loc.goVisible(duration || null);
        dialog.toast("You're visible to people nearby");
      } else {
        await loc.goHidden();
        dialog.toast("You're invisible now", 'info');
      }
    } catch (e) {
      dialog.error(e.message, 'Location problem');
    } finally {
      setBusy(false);
    }
  };

  const isVisible = loc.visible;
  const ratio = progressRatio(loc.until, duration);

  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          padding: 18,
          marginBottom: 16,
        },
        isVisible ? glass.sage : glass.oxblood,
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <GlassIconBadge
          icon={isVisible ? 'eye' : 'eye-off'}
          tone={isVisible ? 'sage' : 'oxblood'}
          size={44}
          iconSize={21}
          style={{ marginRight: 12 }}
        />
        <View style={{ flex: 1, marginRight: 8 }}>
          <Txt variant="title" weight={700} color={isVisible ? colors.ink : colors.white}>
            {isVisible ? "You're visible" : "You're invisible"}
          </Txt>
          <Txt
            variant="caption"
            color={isVisible ? colors.muted : 'rgba(255,255,255,0.78)'}
            tabular
            style={{ marginTop: 2 }}
          >
            {isVisible ? `${MODE_LABEL[loc.mode]}, ${remaining(loc.until)}` : 'Turn on to see people nearby'}
          </Txt>
        </View>
        <Toggle value={isVisible} onChange={toggle} onDark={!isVisible} />
      </View>

      {isVisible ? (
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: 'rgba(94, 154, 91, 0.20)',
            marginTop: 14,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.round(ratio * 100)}%`,
              height: '100%',
              borderRadius: 4,
              backgroundColor: colors.sage,
            }}
          />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', marginTop: 14, gap: 6 }}>
          {DURATIONS.map((d) => {
            const active = duration === d.value;
            return (
              <Pressable
                key={d.value}
                onPress={() => setDuration(d.value)}
                style={{
                  flex: 1,
                  height: 36,
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.primary : 'rgba(255,255,255,0.12)',
                  borderWidth: 1,
                  borderColor: active ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.20)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Txt variant="tiny" weight={active ? 700 : 500} color={colors.white} tabular>
                  {d.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      )}

      {loc.permission === 'denied' && (
        <View
          style={{
            marginTop: 12,
            backgroundColor: isVisible ? colors.dangerSoft : 'rgba(0,0,0,0.28)',
            borderRadius: radius.md,
            padding: 10,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Ionicons
            name="warning"
            size={17}
            color={isVisible ? colors.danger : '#FFD25A'}
            style={{ marginRight: 8 }}
          />
          <Txt variant="caption" color={isVisible ? colors.danger : '#FFE5E7'} style={{ flex: 1 }}>
            Location permission is off. Turn it on in your phone settings.
          </Txt>
        </View>
      )}
    </View>
  );
}
