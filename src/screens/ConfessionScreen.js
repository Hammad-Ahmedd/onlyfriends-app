// Placeholder locked screen for upcoming Confession feature.
import React from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, GlassIconBadge, Pill, Txt, WaterGlassHeader } from '../components/ui';
import { colors, radius } from '../theme';

const QA = [
  {
    icon: 'eye-off-outline',
    tone: 'sky',
    q: 'Can anyone know who posted?',
    a: 'Not even the admin. Confessions use a separate random custom ID that is never linked to your username or profile, so your identity can never be exposed.',
  },
  {
    icon: 'shield-checkmark-outline',
    tone: 'sage',
    q: 'What about bad words or abuse?',
    a: 'Most bad words, slurs, and harmful content are automatically blocked by the app to keep Confessions safe and respectful.',
  },
];

export default function ConfessionScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <WaterGlassHeader variant="sky" style={{ paddingBottom: 40 }}>
          <Txt variant="display" color={colors.ink}>
            Confession
          </Txt>
          <Txt variant="body" color={colors.ink} style={{ opacity: 0.8, marginTop: 2 }}>
            Anonymous notes from people nearby
          </Txt>
        </WaterGlassHeader>

        <View style={{ paddingHorizontal: 20, marginTop: -22 }}>
          <Card style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 22 }}>
            <View style={{ position: 'relative', marginBottom: 16 }}>
              <GlassIconBadge
                icon="megaphone"
                tone="sky"
                size={72}
                iconSize={32}
                style={{ borderRadius: 24, opacity: 0.75 }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: colors.dangerSoft,
                  borderWidth: 2,
                  borderColor: colors.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="lock-closed" size={13} color={colors.danger} />
              </View>
            </View>

            <Pill text="Coming soon" tone="primary" icon="sparkles" style={{ marginBottom: 10 }} />

            <Txt variant="h1" align="center">
              Confessions are locked
            </Txt>
            <Txt variant="small" color={colors.muted} align="center" style={{ marginTop: 6, maxWidth: 270 }}>
              Coming soon. Share and read anonymous confessions from people around you, privately.
            </Txt>
          </Card>

          <Txt variant="h2" style={{ marginTop: 6, marginBottom: 10 }}>
            Privacy & safety
          </Txt>

          <Card style={{ padding: 16 }}>
            {QA.map((item, idx) => (
              <View
                key={item.q}
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  paddingTop: idx ? 14 : 0,
                  marginTop: idx ? 14 : 0,
                  borderTopWidth: idx ? 1 : 0,
                  borderTopColor: colors.line,
                }}
              >
                <GlassIconBadge
                  icon={item.icon}
                  tone={item.tone}
                  size={38}
                  iconSize={18}
                  style={{ borderRadius: 14, marginRight: 12, marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" color={colors.ink}>
                    {item.q}
                  </Txt>
                  <Txt variant="caption" color={colors.muted} style={{ marginTop: 4, lineHeight: 18 }}>
                    {item.a}
                  </Txt>
                </View>
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
