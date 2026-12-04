// Login, signup with 6-digit email verification, and forgot/reset password.
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { markRecovery } from '../lib/recovery';
import { dialog } from '../components/Dialog';
import { BrandMark } from '../components/BrandMark';
import { Button, GlassIconBadge, IconButton, Input, Txt, WaterGlassHeader } from '../components/ui';
import { useKeyboardScroll } from '../components/useKeyboardScroll';
import { colors, fontFor, glass, radius, shadow } from '../theme';

const TITLES = {
  login: ['Welcome back', 'Log in to see who is around you.'],
  signup: ['Create account', 'Start invisible. You decide when to share your radius.'],
  verify: ['Verify your email', 'We sent a 6-digit code to'],
  forgot: ['Forgot password', "We'll email you a 6-digit reset code."],
  reset: ['Enter reset code', 'We emailed a reset code to'],
};

function OtpBoxes({ value, onChange, onFocus }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const setDigit = (idx, text) => {
    const clean = text.replace(/\D/g, '');
    if (clean.length > 1) {
      // Handle full code paste
      onChange(clean.slice(0, 6));
      const target = Math.min(5, clean.length - 1);
      refs.current[target]?.focus();
      return;
    }
    const next = digits.slice();
    next[idx] = clean;
    onChange(next.join(''));
    if (clean && idx < 5) refs.current[idx + 1]?.focus();
  };

  const onKeyPress = (idx, e) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[idx] && idx > 0) {
      const next = digits.slice();
      next[idx - 1] = '';
      onChange(next.join(''));
      refs.current[idx - 1]?.focus();
    }
  };

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 }}>
      {digits.map((d, i) => {
        const filled = !!d;
        return (
          <View
            key={i}
            style={{
              width: 48,
              height: 56,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceSolid,
              borderWidth: filled ? 2 : 1,
              borderColor: filled ? colors.ink : colors.line,
              alignItems: 'center',
              justifyContent: 'center',
              ...shadow,
              shadowOpacity: 0.04,
            }}
          >
            {!filled && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 7,
                  height: 7,
                  borderRadius: 3.5,
                  backgroundColor: colors.faint,
                }}
              />
            )}
            <TextInput
              ref={(el) => (refs.current[i] = el)}
              value={d}
              onFocus={onFocus}
              onChangeText={(t) => setDigit(i, t)}
              onKeyPress={(e) => onKeyPress(i, e)}
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
              textAlignVertical="center"
              style={[
                {
                  width: '100%',
                  height: '100%',
                  padding: 0,
                  includeFontPadding: false,
                  fontSize: 22,
                  color: colors.ink,
                  fontVariant: ['tabular-nums'],
                },
                fontFor(700),
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

function fmtCooldown(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [, tick] = useState(0);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);
  const { keyboardOpen, onInputFocus } = useKeyboardScroll(scrollRef, 40);

  const cleanEmail = () => email.trim().toLowerCase();

  // 60 s wait before another email can be sent (Supabase minimum interval per user)
  const secondsLeft = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
  const startCooldown = () => setCooldownUntil(Date.now() + 60000);
  useEffect(() => {
    if (!secondsLeft) return;
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      dialog.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const login = () =>
    run(async () => {
      if (!email || !password) throw new Error('Enter your email and password.');
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail(), password });
      if (error) {
        if (/not confirmed/i.test(error.message)) {
          await supabase.auth.resend({ type: 'signup', email: cleanEmail() });
          startCooldown();
          setCode('');
          setStep('verify');
          dialog.info('Confirm your email', 'We sent a new code to your inbox.');
          return;
        }
        if (/invalid login/i.test(error.message)) throw new Error('Email or password is wrong.');
        throw error;
      }
    });

  const signup = () =>
    run(async () => {
      const u = username.trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,30}$/.test(u)) {
        throw new Error('Username needs 3 to 30 characters: letters, numbers, _ or .');
      }
      if (!email) throw new Error('Enter your email.');
      if (password.length < 6) throw new Error('Password needs at least 6 characters.');
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail(),
        password,
        options: { data: { username: u } },
      });
      if (error) throw error;
      if (!data.session) {
        startCooldown();
        setCode('');
        setStep('verify');
      }
    });

  const verify = () =>
    run(async () => {
      const token = code.trim();
      if (token.length < 6) throw new Error('Enter the 6-digit code from the email.');
      const { error } = await supabase.auth.verifyOtp({ email: cleanEmail(), token, type: 'email' });
      if (error) throw new Error('That code is wrong or expired. Send a new one and try again.');
    });

  const resend = () =>
    run(async () => {
      if (secondsLeft) return;
      const { error } = await supabase.auth.resend({ type: 'signup', email: cleanEmail() });
      if (error) throw error;
      startCooldown();
      dialog.toast('New code sent. Check spam too.');
    });

  const sendReset = () =>
    run(async () => {
      if (!email) throw new Error('Enter your email.');
      if (secondsLeft) return;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail());
      if (error) throw error;
      startCooldown();
      setCode('');
      setStep('reset');
      dialog.toast('Reset code sent');
    });

  // Step 1 of reset: verify the code only. App.js then shows NewPasswordScreen.
  const verifyReset = () =>
    run(async () => {
      const token = code.trim();
      if (token.length < 6) throw new Error('Enter the 6-digit code from the email.');
      await markRecovery(true); // must be saved BEFORE the code logs us in
      const { error } = await supabase.auth.verifyOtp({ email: cleanEmail(), token, type: 'recovery' });
      if (error) {
        await markRecovery(false);
        throw new Error('That code is wrong or expired. Send a new one and try again.');
      }
    });

  const LinkBtn = ({ text, bold, onPress, disabled }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={{ alignSelf: 'center', marginTop: 18, opacity: disabled ? 0.5 : 1 }}
    >
      <Txt variant="small" color={colors.muted}>
        {text}{' '}
        {bold ? (
          <Txt variant="small" weight={700} color={colors.ink}>
            {bold}
          </Txt>
        ) : null}
      </Txt>
    </Pressable>
  );

  const [title, sub] = TITLES[step];
  const eye = (
    <Pressable onPress={() => setShowPw((x) => !x)} hitSlop={10}>
      <Txt variant="caption" color={colors.ink} weight={600}>
        {showPw ? 'Hide' : 'Show'}
      </Txt>
    </Pressable>
  );

  // ---------------- LOGIN STEP (Sky Water-Glass Header + Overlapping Frosted Sheet) ----------------
  if (step === 'login') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <WaterGlassHeader
              variant="sky"
              style={{
                paddingBottom: keyboardOpen ? 30 : 42,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Txt variant="display" color={colors.ink}>
                    OnlyFriends
                  </Txt>
                  {!keyboardOpen && (
                    <Txt variant="body" color={colors.ink} style={{ marginTop: 4, opacity: 0.82 }}>
                      Find people nearby, privately.
                    </Txt>
                  )}
                </View>
                {!keyboardOpen && <BrandMark size={102} onSky />}
              </View>
            </WaterGlassHeader>

            <View
              style={{
                flex: 1,
                marginTop: -20,
                borderTopLeftRadius: radius.header,
                borderTopRightRadius: radius.header,
                paddingHorizontal: 20,
                paddingTop: 28,
                paddingBottom: Math.max(insets.bottom, 20) + 12,
                justifyContent: 'space-between',
                ...glass.card,
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                borderBottomWidth: 0,
              }}
            >
              <View>
                <Txt variant="h1">{title}</Txt>
                <Txt variant="small" color={colors.muted} style={{ marginTop: 4, marginBottom: 22 }}>
                  {sub}
                </Txt>

                <Input
                  onFocus={onInputFocus}
                  label="Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Input
                  onFocus={onInputFocus}
                  label="Password"
                  icon="lock-closed-outline"
                  placeholder="Password"
                  secureTextEntry={!showPw}
                  value={password}
                  onChangeText={setPassword}
                  right={eye}
                />

                <Pressable onPress={() => setStep('forgot')} style={{ alignSelf: 'flex-end', marginBottom: 20 }} hitSlop={8}>
                  <Txt variant="small" weight={600} color={colors.ink}>
                    Forgot password?
                  </Txt>
                </Pressable>

                <Button title="Log in" iconRight="arrow-forward" onPress={login} loading={busy} />
              </View>

              <LinkBtn text="New here?" bold="Create an account" onPress={() => setStep('signup')} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  // ---------------- SECONDARY AUTH STEPS (Sign up, Verify, Forgot, Reset) ----------------
  const isCodeStep = step === 'verify' || step === 'reset';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: insets.top + 14,
            paddingHorizontal: 20,
            paddingBottom: Math.max(insets.bottom, 20) + 12,
            justifyContent: 'space-between',
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <IconButton
              name="chevron-back"
              onPress={() => setStep(step === 'verify' ? 'signup' : step === 'reset' ? 'forgot' : 'login')}
              style={{ marginBottom: 22 }}
            />

            {isCodeStep ? (
              <View style={{ alignItems: 'center', marginBottom: 26 }}>
                <GlassIconBadge
                  icon={step === 'verify' ? 'mail' : 'key'}
                  tone="sky"
                  size={72}
                  iconSize={32}
                  style={{ borderRadius: 24, marginBottom: 16 }}
                />
                <Txt variant="display" align="center">
                  {title}
                </Txt>
                <Txt variant="body" color={colors.muted} align="center" style={{ marginTop: 6 }}>
                  {sub}{' '}
                  <Txt variant="bodyStrong" color={colors.ink}>
                    {cleanEmail()}
                  </Txt>
                </Txt>
              </View>
            ) : (
              <View style={{ marginBottom: 24 }}>
                <Txt variant="display">{title}</Txt>
                <Txt variant="body" color={colors.muted} style={{ marginTop: 6 }}>
                  {sub}
                </Txt>
              </View>
            )}

            {step === 'signup' && (
              <>
                <Input
                  onFocus={onInputFocus}
                  label="Username"
                  icon="at"
                  placeholder="your_handle"
                  autoCapitalize="none"
                  value={username}
                  onChangeText={setUsername}
                />
                <Input
                  onFocus={onInputFocus}
                  label="Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Input
                  onFocus={onInputFocus}
                  label="Password"
                  icon="lock-closed-outline"
                  placeholder="Min 6 characters"
                  secureTextEntry={!showPw}
                  value={password}
                  onChangeText={setPassword}
                  right={eye}
                />
                <Button title="Create account" iconRight="arrow-forward" onPress={signup} loading={busy} style={{ marginTop: 8 }} />
              </>
            )}

            {step === 'verify' && (
              <>
                <OtpBoxes value={code} onChange={setCode} onFocus={onInputFocus} />
                <Button title="Verify" onPress={verify} loading={busy} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
                  <Pressable onPress={resend} disabled={!!secondsLeft} hitSlop={8}>
                    <Txt variant="small" color={secondsLeft ? colors.muted : colors.primary} weight={600} tabular>
                      {secondsLeft ? `Resend code in ${fmtCooldown(secondsLeft)}` : 'Send a new code'}
                    </Txt>
                  </Pressable>
                  <Pressable onPress={() => setStep('signup')} hitSlop={8}>
                    <Txt variant="small" weight={600} color={colors.ink}>
                      Change email
                    </Txt>
                  </Pressable>
                </View>
                <Txt variant="caption" color={colors.muted} align="center" style={{ marginTop: 16 }}>
                  The code works for 1 hour. Check your spam folder too.
                </Txt>
              </>
            )}

            {step === 'forgot' && (
              <>
                <Input
                  onFocus={onInputFocus}
                  label="Email"
                  icon="mail-outline"
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Button
                  title={secondsLeft ? `Wait ${secondsLeft}s to send again` : 'Send reset code'}
                  onPress={sendReset}
                  loading={busy}
                  disabled={!!secondsLeft}
                  style={{ marginTop: 8 }}
                />
              </>
            )}

            {step === 'reset' && (
              <>
                <OtpBoxes value={code} onChange={setCode} onFocus={onInputFocus} />
                <Button title="Verify code" iconRight="arrow-forward" onPress={verifyReset} loading={busy} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
                  <Pressable onPress={sendReset} disabled={!!secondsLeft} hitSlop={8}>
                    <Txt variant="small" color={secondsLeft ? colors.muted : colors.primary} weight={600} tabular>
                      {secondsLeft ? `Resend in ${fmtCooldown(secondsLeft)}` : 'Send it again'}
                    </Txt>
                  </Pressable>
                  <Pressable onPress={() => setStep('forgot')} hitSlop={8}>
                    <Txt variant="small" weight={600} color={colors.ink}>
                      Change email
                    </Txt>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          {step === 'signup' && <LinkBtn text="Already have an account?" bold="Log in" onPress={() => setStep('login')} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
