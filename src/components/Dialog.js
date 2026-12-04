// Water-Glass confirmation modals and dark-ink glass toasts.
// Use anywhere: dialog.error(msg), dialog.success(title, msg), await dialog.confirm({...}), dialog.toast(msg)
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, dockShadow, glass, radius } from '../theme';
import { Button, GlassIconBadge, Txt } from './ui';

let host = null;

const TYPES = {
  info: { icon: 'information', tone: 'sky', toastFg: colors.sky },
  success: { icon: 'checkmark-circle', tone: 'sage', toastFg: colors.sky },
  error: { icon: 'close-circle', tone: 'danger', toastFg: '#F2B8B5' },
  warning: { icon: 'warning', tone: 'primary', toastFg: colors.sunny },
  confirm: { icon: 'help-circle', tone: 'sky', toastFg: colors.sky },
  danger: { icon: 'shield', tone: 'sage', toastFg: '#F2B8B5' },
};

export const dialog = {
  alert(title, message, type = 'info', okText = 'OK') {
    return new Promise((resolve) => {
      if (!host) return resolve(true);
      host.open({ title, message, type, buttons: [{ text: okText, variant: 'primary', value: true }], resolve });
    });
  },
  error(message, title = 'Something went wrong') {
    if (/fetch failed|network request failed|unknownhost|unable to resolve host|timed? ?out|failed to connect/i.test(String(message))) {
      return dialog.alert(
        'No internet connection',
        "We couldn't reach the server. Check your Wi-Fi or mobile data and try again.",
        'warning',
        'Try again'
      );
    }
    return dialog.alert(title, message, 'error', 'Got it');
  },
  success(title, message) {
    return dialog.alert(title, message, 'success', 'Great');
  },
  info(title, message) {
    return dialog.alert(title, message, 'info');
  },
  confirm({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', destructive = false, type }) {
    return new Promise((resolve) => {
      if (!host) return resolve(false);
      host.open({
        title,
        message,
        type: type || (destructive ? 'danger' : 'confirm'),
        buttons: [
          { text: cancelText, variant: 'secondary', value: false },
          { text: confirmText, variant: destructive ? 'dangerSolid' : 'primary', value: true },
        ],
        resolve,
      });
    });
  },
  toast(message, type = 'success') {
    if (host) host.toast(message, type);
  },
};

export function DialogHost() {
  const insets = useSafeAreaInsets();
  const [state, setState] = useState(null);
  const [toastState, setToastState] = useState(null);
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.95)).current;
  const toastY = useRef(new Animated.Value(-100)).current;
  const toastTimer = useRef(null);

  useEffect(() => {
    host = {
      open: (s) => setState(s),
      toast: (message, type) => {
        clearTimeout(toastTimer.current);
        setToastState({ message, type });
        Animated.timing(toastY, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
        toastTimer.current = setTimeout(() => {
          Animated.timing(toastY, {
            toValue: -100,
            duration: 200,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }).start(() => setToastState(null));
        }, 2200);
      },
    };
    return () => {
      host = null;
    };
  }, [toastY]);

  useEffect(() => {
    if (state) {
      fade.setValue(0);
      scale.setValue(0.95);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
  }, [state, fade, scale]);

  const close = (value) => {
    const s = state;
    Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
      setState(null);
      s?.resolve?.(value);
    });
  };

  const t = state ? TYPES[state.type] || TYPES.info : null;
  const tt = toastState ? TYPES[toastState.type] || TYPES.success : null;

  return (
    <>
      <Modal visible={!!state} transparent animationType="none" statusBarTranslucent onRequestClose={() => close(false)}>
        <Animated.View
          style={{
            flex: 1,
            backgroundColor: 'rgba(26, 10, 10, 0.36)',
            opacity: fade,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onPress={() => close(false)} />
          {state && (
            <Animated.View
              style={{
                width: '100%',
                maxWidth: 360,
                borderRadius: radius.lg,
                padding: 24,
                alignItems: 'center',
                transform: [{ scale }],
                ...glass.card,
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                ...dockShadow,
              }}
            >
              <GlassIconBadge icon={t.icon} tone={t.tone} size={56} iconSize={26} style={{ marginBottom: 16 }} />
              <Txt variant="h2" align="center">
                {state.title}
              </Txt>
              {state.message ? (
                <Txt variant="small" color={colors.muted} align="center" style={{ marginTop: 8 }}>
                  {state.message}
                </Txt>
              ) : null}
              <View style={{ flexDirection: 'row', marginTop: 22, alignSelf: 'stretch' }}>
                {state.buttons.map((b, i) => (
                  <Button
                    key={b.text}
                    title={b.text}
                    size="md"
                    variant={b.variant}
                    onPress={() => close(b.value)}
                    style={[{ flex: 1 }, i > 0 && { marginLeft: 10 }]}
                  />
                ))}
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </Modal>

      {toastState && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: insets.top + 10,
            left: 20,
            right: 20,
            alignItems: 'center',
            transform: [{ translateY: toastY }],
            zIndex: 999,
            elevation: 20,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(26, 10, 10, 0.92)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.22)',
              borderRadius: radius.pill,
              paddingVertical: 12,
              paddingHorizontal: 18,
              maxWidth: '100%',
              ...dockShadow,
            }}
          >
            <Ionicons name={tt.icon} size={18} color={tt.toastFg} style={{ marginRight: 8 }} />
            <Txt variant="small" weight={600} color={colors.white} numberOfLines={2}>
              {toastState.message}
            </Txt>
          </View>
        </Animated.View>
      )}
    </>
  );
}
