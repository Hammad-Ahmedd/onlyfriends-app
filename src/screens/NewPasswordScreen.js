// Step 2 of password reset: shown after the reset code is verified.
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { markRecovery } from '../lib/recovery';
import { dialog } from '../components/Dialog';
import { Button, Card, GlassIconBadge, Input, Txt } from '../components/ui';
import { useKeyboardScroll } from '../components/useKeyboardScroll';
import { colors } from '../theme';

export default function NewPasswordScreen({ onDone }) {
  const insets = useSafeAreaInsets();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);
  const { onInputFocus } = useKeyboardScroll(scrollRef, 60);

  const save = async () => {
    if (pw.length < 6) return dialog.error('Your new password needs at least 6 characters.', 'Password too short');
    if (pw !== pw2) return dialog.error('The two passwords are different. Type the same password twice.', "Passwords don't match");
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      await markRecovery(false);
      onDone?.();
      dialog.toast('Password changed. Welcome back!');
    } catch (e) {
      dialog.error(e.message, "Couldn't change password");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    const ok = await dialog.confirm({
      title: 'Cancel password reset?',
      message: 'Your password will stay the same and you will be logged out.',
      confirmText: 'Cancel reset',
      cancelText: 'Keep going',
      destructive: true,
    });
    if (!ok) return;
    await markRecovery(false);
    onDone?.();
    await supabase.auth.signOut();
  };

  const eye = (
    <Pressable onPress={() => setShow((x) => !x)} hitSlop={10}>
      <Txt variant="caption" color={colors.ink} weight={600}>
        {show ? 'Hide' : 'Show'}
      </Txt>
    </Pressable>
  );

  const strong = pw.length >= 8 && /\d/.test(pw);
  const match = pw2.length > 0 && pw === pw2;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: Math.max(insets.bottom, 20) + 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <GlassIconBadge icon="shield-checkmark" tone="sage" size={52} iconSize={24} />
          <Pressable onPress={cancel} hitSlop={8}>
            <Txt variant="small" weight={600} color={colors.ink}>
              Cancel reset
            </Txt>
          </Pressable>
        </View>

        <Txt variant="display">Set new password</Txt>
        <Txt variant="body" color={colors.muted} style={{ marginTop: 6, marginBottom: 24 }}>
          Code verified. Choose a strong password to protect your account.
        </Txt>

        <Input
          onFocus={onInputFocus}
          label="New password"
          icon="lock-closed-outline"
          placeholder="New password"
          secureTextEntry={!show}
          value={pw}
          onChangeText={setPw}
          right={eye}
        />
        <Input
          onFocus={onInputFocus}
          label="Confirm password"
          icon="lock-closed-outline"
          placeholder="Type it again"
          secureTextEntry={!show}
          value={pw2}
          onChangeText={setPw2}
        />

        <Card style={{ marginTop: 4, marginBottom: 20 }}>
          {[
            [pw.length >= 6, 'At least 6 characters'],
            [strong, 'Stronger: 8+ characters with a number'],
            [match, 'Both passwords match'],
          ].map(([ok, label]) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 4 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: ok ? colors.sageTint : colors.chip,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                }}
              >
                <Ionicons name={ok ? 'checkmark' : 'ellipse-outline'} size={13} color={ok ? colors.sage : colors.muted} />
              </View>
              <Txt variant="small" color={ok ? colors.ink : colors.muted}>
                {label}
              </Txt>
            </View>
          ))}
        </Card>

        <Button title="Save new password" icon="checkmark" onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
