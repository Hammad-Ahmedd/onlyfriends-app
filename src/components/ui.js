// Reusable Water-Glass UI building blocks.
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fontFor, glass, pastelFor, primaryShadow, radius, shadow } from '../theme';
import { BrandIconBadge } from './BrandMark';

// ---------------- Typography ----------------
const VARIANTS = {
  display: { size: 32, weight: 700, lh: 38, ls: -0.4 },
  h1: { size: 24, weight: 700, lh: 30, ls: -0.25 },
  h2: { size: 18, weight: 600, lh: 24, ls: -0.1 },
  title: { size: 16, weight: 600, lh: 22 },
  body: { size: 15, weight: 400, lh: 22 },
  bodyStrong: { size: 15, weight: 600, lh: 22 },
  small: { size: 14, weight: 500, lh: 20 },
  caption: { size: 12, weight: 500, lh: 16, ls: 0.1 },
  tiny: { size: 11, weight: 600, lh: 14, ls: 0.1 },
};

export function Txt({ variant = 'body', color = colors.ink, weight, align, tabular, style, children, ...rest }) {
  const v = VARIANTS[variant] || VARIANTS.body;
  return (
    <Text
      {...rest}
      style={[
        {
          fontSize: v.size,
          lineHeight: v.lh,
          letterSpacing: v.ls || 0,
          color,
          textAlign: align,
          ...(tabular ? { fontVariant: ['tabular-nums'] } : null),
        },
        fontFor(weight || v.weight),
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ---------------- Water-Glass Header ----------------
export function WaterGlassHeader({ variant = 'sky', children, style }) {
  const insets = useSafeAreaInsets();
  const isOxblood = variant === 'oxblood';
  const gradientColors = isOxblood
    ? ['#68131E', '#5A0E18']
    : ['#9BD9F5', '#8ACFF0', '#CBEAF9'];

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        {
          paddingTop: insets.top + 14,
          paddingHorizontal: 20,
          paddingBottom: 28,
          borderBottomLeftRadius: radius.header,
          borderBottomRightRadius: radius.header,
          borderBottomWidth: 1,
          borderColor: isOxblood ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.85)',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}

// ---------------- Buttons ----------------
const BTN = {
  primary: { fg: colors.white, gradient: [colors.primaryLight, colors.primary], border: 'rgba(255,255,255,0.32)', sh: primaryShadow },
  secondary: { bg: 'rgba(255,255,255,0.86)', fg: colors.ink, border: 'rgba(26,10,10,0.14)' },
  soft: { bg: colors.chip, fg: colors.ink },
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: 'rgba(179,38,30,0.18)' },
  dangerSolid: { bg: colors.danger, fg: colors.white },
  light: { bg: colors.white, fg: colors.ink, border: colors.glassBorder },
};

export function Button({ title, onPress, variant = 'primary', icon, iconRight, disabled, loading, size = 'lg', style }) {
  const c = BTN[variant] || BTN.primary;
  const h = size === 'sm' ? 40 : size === 'md' ? 48 : 56;
  const padX = size === 'sm' ? 14 : size === 'md' ? 16 : 22;

  const content = loading ? (
    <ActivityIndicator color={c.fg} />
  ) : (
    <>
      {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={c.fg} style={{ marginRight: 7 }} />}
      <Txt
        variant={size === 'sm' ? 'small' : 'title'}
        color={c.fg}
        weight={700}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={{ includeFontPadding: false }}
      >
        {title}
      </Txt>
      {iconRight && <Ionicons name={iconRight} size={18} color={c.fg} style={{ marginLeft: 7 }} />}
    </>
  );

  if (c.gradient) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        style={({ pressed }) => [
          {
            borderRadius: radius.pill,
            opacity: disabled ? 0.45 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
          c.sh,
          style,
        ]}
      >
        <LinearGradient
          colors={c.gradient}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{
            width: '100%',
            height: h,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            paddingHorizontal: padX,
          }}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: h,
          borderRadius: radius.pill,
          backgroundColor: c.bg,
          borderWidth: c.border ? 1 : 0,
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          paddingHorizontal: padX,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

export function IconButton({ name, onPress, variant = 'light', size = 44, iconSize = 20, style, badge }) {
  const map = {
    light: { bg: 'rgba(255,255,255,0.88)', fg: colors.ink, border: 'rgba(255,255,255,0.95)', sh: true },
    soft: { bg: colors.bg, fg: colors.ink, border: colors.line },
    dark: { bg: colors.primary, fg: colors.white, sh: true },
    glass: { bg: 'rgba(255,255,255,0.78)', fg: colors.ink, border: 'rgba(255,255,255,0.9)', sh: true },
  };
  const c = map[variant] || map.light;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.bg,
          borderWidth: c.border ? 1 : 0,
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
        c.sh && shadow,
        style,
      ]}
    >
      <Ionicons name={name} size={iconSize} color={c.fg} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: 8,
            right: 9,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: colors.sage,
            borderWidth: 2,
            borderColor: colors.white,
          }}
        />
      ) : null}
    </Pressable>
  );
}

// ---------------- Chips ----------------
export function Chip({ label, active, onPress, icon, dark, tone = 'primary', style }) {
  let bg = colors.surface;
  let fg = colors.ink;
  let borderColor = colors.glassBorder;

  if (dark) {
    bg = active ? colors.primary : 'rgba(255,255,255,0.14)';
    fg = colors.white;
    borderColor = active ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.22)';
  } else if (active) {
    if (tone === 'ink') {
      bg = colors.ink;
      fg = colors.white;
      borderColor = colors.ink;
    } else if (tone === 'sunny') {
      bg = colors.sunny;
      fg = colors.ink;
      borderColor = 'rgba(255,255,255,0.8)';
    } else {
      bg = colors.primary;
      fg = colors.white;
      borderColor = 'rgba(255,255,255,0.35)';
    }
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          height: 38,
          paddingHorizontal: 15,
          borderRadius: radius.pill,
          backgroundColor: bg,
          marginRight: 8,
          borderWidth: 1,
          borderColor,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        !dark && !active && shadow,
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={15} color={fg} style={{ marginRight: 6 }} />}
      <Txt variant="caption" color={fg} weight={active ? 700 : 600} tabular>
        {label}
      </Txt>
    </Pressable>
  );
}

export function ChipScroll({ options, value, onChange, dark, tone = 'primary', style }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ flexGrow: 0 }, style]}
      contentContainerStyle={{ paddingRight: 12, paddingVertical: 2 }}
    >
      {options.map((o) => (
        <Chip
          key={String(o.value)}
          label={o.label}
          icon={o.icon}
          dark={dark}
          tone={tone}
          active={o.value === value}
          onPress={() => onChange(o.value)}
        />
      ))}
    </ScrollView>
  );
}

// Two-option frosted segmented switch
export function Segmented({ options, value, onChange, style }) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          borderRadius: radius.pill,
          padding: 4,
          ...glass.card,
        },
        style,
      ]}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[
              {
                flex: 1,
                height: 40,
                borderRadius: radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              },
              active && { backgroundColor: colors.white, ...shadow, shadowOpacity: 0.08 },
            ]}
          >
            {o.icon && (
              <Ionicons name={o.icon} size={16} color={active ? colors.ink : colors.muted} style={{ marginRight: 6 }} />
            )}
            <Txt variant="small" weight={active ? 700 : 600} color={active ? colors.ink : colors.muted}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------- Toggle (200ms ease-out, no bounce) ----------------
export function Toggle({ value, onChange, onDark }) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [value, anim]);

  const bg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [onDark ? 'rgba(255,255,255,0.22)' : colors.line, colors.sage],
  });
  const x = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 25] });

  return (
    <Pressable onPress={() => onChange(!value)} hitSlop={8}>
      <Animated.View
        style={{
          width: 54,
          height: 32,
          borderRadius: 16,
          backgroundColor: bg,
          justifyContent: 'center',
          borderWidth: onDark && !value ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.30)',
        }}
      >
        <Animated.View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: colors.white,
            transform: [{ translateX: x }],
            ...shadow,
            shadowOpacity: 0.16,
          }}
        />
      </Animated.View>
    </Pressable>
  );
}

// ---------------- Avatar ----------------
export function Avatar({ uri, name, size = 48, ring, grayscale }) {
  const p = pastelFor(name || '');
  const inner = uri ? (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2, opacity: grayscale ? 0.5 : 1 }}
    />
  ) : (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: p.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[{ color: p.ink, fontSize: size * 0.4 }, fontFor(700)]}>
        {(name || '?').charAt(0).toUpperCase()}
      </Text>
    </View>
  );
  if (!ring) return inner;
  return (
    <View
      style={{
        padding: 3,
        borderRadius: size,
        backgroundColor: ring === true ? colors.white : ring,
        ...shadow,
      }}
    >
      {inner}
    </View>
  );
}

// ---------------- Glass Icon Badge (16px rounded square) ----------------
export function GlassIconBadge({ icon, tone = 'sky', size = 44, iconSize = 20, style }) {
  const map = {
    sky: [colors.skyGlass, colors.ink],
    sage: [colors.sageGlass, colors.sage],
    primary: [colors.primaryTint, colors.primary],
    sunny: ['rgba(255, 210, 90, 0.36)', colors.ink],
    oxblood: ['rgba(255, 255, 255, 0.14)', colors.white],
    danger: [colors.dangerSoft, colors.danger],
  };
  const [bg, fg] = map[tone] || map.sky;
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: 16,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: tone === 'oxblood' ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.88)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={iconSize} color={fg} />
    </View>
  );
}

// ---------------- Surfaces ----------------
export function Card({ children, style, tone, variant, flat, onPress }) {
  const variantStyle =
    variant === 'oxblood'
      ? glass.oxblood
      : variant === 'sage'
      ? glass.sage
      : variant === 'sky'
      ? glass.sky
      : tone
      ? { backgroundColor: tone, borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' }
      : glass.card;

  const base = [
    {
      borderRadius: radius.lg,
      padding: 16,
      marginBottom: 12,
    },
    variantStyle,
    flat && { shadowOpacity: 0, elevation: 0 },
    style,
  ];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [...base, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

export function Pill({ text, tone = 'sage', icon, style }) {
  const map = {
    sage: [colors.sageTint, colors.ink],
    mint: [colors.sageTint, colors.ink],
    sky: [colors.skyGlass, colors.ink],
    sunny: ['rgba(255,210,90,0.55)', colors.ink],
    lemon: ['rgba(255,210,90,0.55)', colors.ink],
    primary: [colors.primaryTint, colors.primary],
    lilac: [colors.primaryTint, colors.primary],
    oxblood: [colors.oxblood, colors.white],
    pink: [colors.oxbloodTint, colors.oxblood],
    gray: [colors.surface, colors.ink],
    dark: [colors.ink, colors.white],
    danger: [colors.dangerSoft, colors.danger],
  };
  const [bg, fg] = map[tone] || map.sage;
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: bg,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: tone === 'oxblood' || tone === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.85)',
          paddingHorizontal: 10,
          height: 26,
          marginRight: 6,
          marginBottom: 6,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={12} color={fg} style={{ marginRight: 4 }} />}
      <Txt variant="tiny" color={fg} tabular>
        {text}
      </Txt>
    </View>
  );
}

export function SectionHeader({ title, action, onAction, rightText, style }) {
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 10 },
        style,
      ]}
    >
      <Txt variant="h2">{title}</Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="small" color={colors.primary} weight={600}>
            {action}
          </Txt>
        </Pressable>
      ) : rightText ? (
        <Txt variant="caption" color={colors.muted} weight={600} tabular>
          {rightText}
        </Txt>
      ) : null}
    </View>
  );
}

export function Input({ icon, label, style, inputStyle, right, ...props }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? (
        <Txt variant="caption" color={colors.ink} weight={600} style={{ marginBottom: 6, marginLeft: 2 }}>
          {label}
        </Txt>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: props.multiline ? 'flex-start' : 'center',
          borderRadius: radius.md,
          paddingHorizontal: 14,
          minHeight: 54,
          ...glass.input,
        }}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={19}
            color={colors.muted}
            style={{ marginRight: 10, marginTop: props.multiline ? 16 : 0 }}
          />
        )}
        <TextInput
          placeholderTextColor={colors.faint}
          {...props}
          style={[
            { flex: 1, color: colors.ink, fontSize: 15, paddingVertical: 14 },
            fontFor(500),
            inputStyle,
          ]}
        />
        {right}
      </View>
    </View>
  );
}

export function EmptyState({ icon = 'people-outline', illustration, title, text, tone = 'sky', children, card = true }) {
  const circleBg = {
    sky: colors.skyTint,
    sage: colors.sageTint,
    mint: colors.sageTint,
    pink: colors.dangerSoft,
    lemon: colors.sunnyTint,
    lilac: colors.primaryTint,
  }[tone] || colors.skyTint;
  const ink = {
    sky: colors.primary,
    sage: colors.sage,
    mint: colors.sage,
    pink: colors.danger,
    lemon: colors.sunnyInk,
    lilac: colors.primary,
  }[tone] || colors.primary;

  const inner = (
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 }}>
      <View
        style={{
          width: illustration ? 128 : 84,
          height: illustration ? 128 : 84,
          borderRadius: illustration ? 64 : 28,
          backgroundColor: circleBg,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.9)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        {illustration || <Ionicons name={icon} size={36} color={ink} />}
      </View>
      <Txt variant="h2" align="center">
        {title}
      </Txt>
      {text ? (
        <Txt variant="small" color={colors.muted} align="center" style={{ marginTop: 6, maxWidth: 270 }}>
          {text}
        </Txt>
      ) : null}
      {children}
    </View>
  );

  if (card) return <Card style={{ marginTop: 4 }}>{inner}</Card>;
  return inner;
}

// Clean screen title header (uses real safe area insets, zero fake status bar)
export function ScreenHeader({ title, subtitle, right, onBack, style }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {
          paddingTop: insets.top + 14,
          paddingHorizontal: 20,
          paddingBottom: 14,
          flexDirection: 'row',
          alignItems: 'center',
        },
        style,
      ]}
    >
      {onBack && <IconButton name="chevron-back" onPress={onBack} style={{ marginRight: 12 }} />}
      <View style={{ flex: 1 }}>
        <Txt variant="display">{title}</Txt>
        {subtitle ? (
          <Txt variant="body" color={colors.muted} style={{ marginTop: 2 }}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Divider({ style }) {
  return <View style={[{ height: 1, backgroundColor: colors.line, marginVertical: 12 }, style]} />;
}

// Branded Water-Glass splash/loader screen
export function Loader() {
  return (
    <LinearGradient
      colors={['#BFE6FA', '#EEF6FC', '#F3F6FA']}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}
    >
      <View
        style={{
          width: 132,
          height: 132,
          borderRadius: 66,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 22,
          ...glass.card,
        }}
      >
        <BrandIconBadge size={92} />
      </View>
      <Txt variant="display" style={{ marginBottom: 4 }}>
        OnlyFriends
      </Txt>
      <Txt variant="body" color={colors.muted}>
        Find people nearby, privately.
      </Txt>
      <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
    </LinearGradient>
  );
}
