// Floating Water-Glass Bottom Navigation Dock (4 equal columns, Ocean Teal active tile).
import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, dockShadow, radius } from '../theme';
import { Txt } from './ui';

const ICONS = {
  Nearby: ['compass', 'compass-outline', 'Nearby'],
  Chats: ['chatbubble', 'chatbubble-outline', 'Chats'],
  Confession: ['megaphone', 'megaphone-outline', 'Confession'],
  Analysis: ['bar-chart', 'bar-chart-outline', 'Analysis'],
  Me: ['person', 'person-outline', 'Profile'],
};

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{
        backgroundColor: colors.bg,
        paddingBottom: insets.bottom + 14,
        paddingTop: 8,
        paddingHorizontal: 16,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          borderRadius: radius.header,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.98)',
          padding: 6,
          ...dockShadow,
        }}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const locked = route.name === 'Confession';
          const [on, off, label] = ICONS[route.name] || ['ellipse', 'ellipse-outline', route.name];
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={{
                flex: 1,
                paddingVertical: 7,
                paddingHorizontal: 2,
                borderRadius: 18,
                backgroundColor: focused ? 'rgba(16, 102, 131, 0.14)' : 'transparent',
                borderWidth: 1,
                borderColor: focused ? 'rgba(16, 102, 131, 0.22)' : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: locked && !focused ? 0.6 : 1,
              }}
            >
              <View style={{ position: 'relative' }}>
                <Ionicons name={focused ? on : off} size={21} color={focused ? colors.primary : colors.muted} />
                {locked && (
                  <View
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -7,
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: colors.dangerSoft,
                      borderWidth: 1,
                      borderColor: colors.white,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="lock-closed" size={8} color={colors.danger} />
                  </View>
                )}
              </View>
              <Txt
                variant="tiny"
                weight={focused ? 700 : 500}
                color={focused ? colors.ink : colors.muted}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ marginTop: 2, includeFontPadding: false }}
              >
                {label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
