import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/AuthContext';
import { useLocationSharing } from '../lib/LocationContext';
import { getBlockedUsers, getProfiles, hideMe, unblock, updateProfile, uploadAvatar } from '../lib/api';
import { supabase } from '../lib/supabase';
import VisibilityCard from '../components/VisibilityCard';
import { dialog } from '../components/Dialog';
import { ShieldArt } from '../components/BrandMark';
import { Avatar, Button, Card, GlassIconBadge, Input, Pill, Txt, WaterGlassHeader } from '../components/ui';
import { colors, glass, radius } from '../theme';
import { useKeyboardScroll } from '../components/useKeyboardScroll';

const MODES = [
  {
    value: 'approximate',
    icon: 'locate-outline',
    title: 'Approximate',
    text: 'Others see a spot within ~50 m of you.',
    tone: 'sky',
  },
  {
    value: 'region',
    icon: 'grid-outline',
    title: 'Region only',
    text: 'Others only see your ~100 m area. Most private.',
    tone: 'primary',
  },
  {
    value: 'precise',
    icon: 'radio-outline',
    title: 'Exact (live)',
    text: 'Real position and exact distance, updated live.',
    tone: 'sage',
  },
];

export default function MeScreen() {
  const insets = useSafeAreaInsets();
  const { userId, session, profile, reloadProfile } = useAuth();
  const loc = useLocationSharing();
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [blocked, setBlocked] = useState([]);
  const scrollRef = useRef(null);
  const { onInputFocus } = useKeyboardScroll(scrollRef, 140);

  useEffect(() => {
    if (!profile) return;
    setUsername(profile.username || '');
    setFullName(profile.full_name || '');
    setBio(profile.bio || '');
    setInterests((profile.interests || []).join(', '));
  }, [profile]);

  const loadBlocked = useCallback(async () => {
    const ids = await getBlockedUsers(userId);
    const profs = await getProfiles(ids);
    const byId = Object.fromEntries(profs.map((p) => [p.id, p]));
    setBlocked(ids.map((id) => ({ id, username: byId[id]?.username, avatar_url: byId[id]?.avatar_url })));
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadBlocked();
    }, [loadBlocked])
  );

  const interestList = [...new Set(interests.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 15);

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile(userId, {
        username: username.trim().toLowerCase(),
        full_name: fullName.trim() || null,
        bio: bio.trim() || null,
        interests: interestList,
      });
      await reloadProfile();
      dialog.toast('Profile saved');
    } catch (e) {
      dialog.error(e.message, "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(userId, res.assets[0].base64);
      await updateProfile(userId, { avatar_url: url });
      await reloadProfile();
      dialog.toast('Photo updated');
    } catch (e) {
      dialog.error(e.message, 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const changeMode = async (m) => {
    if (m === loc.mode) return;
    if (m === 'precise') {
      const ok = await dialog.confirm({
        title: 'Share exact location?',
        message: 'Exact (live) shares your real position and distance while visible.',
        confirmText: 'Enable live',
        type: 'info',
      });
      if (!ok) return;
    }
    try {
      await loc.setMode(m);
      dialog.toast(`Privacy: ${MODES.find((x) => x.value === m).title}`);
    } catch (e) {
      dialog.error(e.message);
    }
  };

  const doUnblock = async (b) => {
    const ok = await dialog.confirm({
      title: `Unblock ${b.username ? '@' + b.username : 'this user'}?`,
      message: 'They will be able to find you and message you again.',
      confirmText: 'Unblock',
    });
    if (!ok) return;
    try {
      await unblock(userId, b.id);
      await loadBlocked();
      dialog.toast('Unblocked');
    } catch (e) {
      dialog.error(e.message);
    }
  };

  const logout = async () => {
    const ok = await dialog.confirm({
      title: 'Log out of OnlyFriends?',
      message: 'You will become invisible to people nearby until you sign back in.',
      confirmText: 'Log out',
      destructive: true,
    });
    if (!ok) return;
    await hideMe(userId).catch(() => {});
    await supabase.auth.signOut();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Smoked Oxblood Water-Glass Header */}
        <WaterGlassHeader variant="oxblood" style={{ height: insets.top + 168, justifyContent: 'flex-start' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt variant="h1" color={colors.white}>
              Profile
            </Txt>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.sunny }} />
          </View>
        </WaterGlassHeader>

        <View style={{ paddingHorizontal: 20, marginTop: -62 }}>
          {/* Overlapping White Water-Glass Profile Card */}
          <Card style={{ alignItems: 'center', paddingTop: 0, paddingBottom: 20 }}>
            <Pressable onPress={pickPhoto} style={{ marginTop: -48 }}>
              <Avatar uri={profile?.avatar_url} name={profile?.username} size={96} ring />
              <View
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2.5,
                  borderColor: colors.white,
                }}
              >
                <Ionicons name={uploading ? 'hourglass' : 'camera'} size={15} color={colors.white} />
              </View>
            </Pressable>
            <Txt variant="h2" style={{ marginTop: 12 }}>
              {profile?.full_name || '@' + (profile?.username || '')}
            </Txt>
            <Txt variant="small" color={colors.muted} style={{ marginTop: 2 }}>
              {profile?.full_name ? `@${profile.username} · ` : ''}
              {session?.user?.email}
            </Txt>
          </Card>

          <VisibilityCard />

          {/* Privacy Mode */}
          <Txt variant="h2" style={{ marginTop: 4, marginBottom: 10 }}>
            Privacy mode
          </Txt>
          {MODES.map((m) => {
            const active = loc.mode === m.value;
            return (
              <Pressable
                key={m.value}
                onPress={() => changeMode(m.value)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: radius.lg,
                  padding: 14,
                  marginBottom: 10,
                  ...glass.card,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? colors.ink : colors.glassBorder,
                }}
              >
                <GlassIconBadge icon={m.icon} tone={m.tone} size={44} iconSize={20} style={{ marginRight: 12 }} />
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Txt variant="title">{m.title}</Txt>
                  <Txt variant="caption" color={colors.muted} style={{ marginTop: 1 }}>
                    {m.text}
                  </Txt>
                </View>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: 2,
                    borderColor: active ? colors.ink : colors.faint,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {active && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink }} />}
                </View>
              </Pressable>
            );
          })}

          {/* Edit Profile */}
          <Card style={{ marginTop: 8 }}>
            <Txt variant="h2" style={{ marginBottom: 14 }}>
              Edit profile
            </Txt>
            <Input
              onFocus={onInputFocus}
              label="Username"
              icon="at"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
            <Input
              onFocus={onInputFocus}
              label="Full name"
              icon="person-outline"
              placeholder="Optional"
              value={fullName}
              onChangeText={setFullName}
            />
            <Input
              onFocus={onInputFocus}
              label="Bio"
              icon="create-outline"
              placeholder="A line about you"
              value={bio}
              onChangeText={setBio}
              multiline
              maxLength={300}
              inputStyle={{ minHeight: 68, textAlignVertical: 'top' }}
            />
            <Input
              onFocus={onInputFocus}
              label="Interests (comma separated)"
              icon="sparkles-outline"
              placeholder="coffee, design, cycling"
              value={interests}
              onChangeText={setInterests}
              autoCapitalize="none"
            />
            {interestList.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
                {interestList.map((i, idx) => (
                  <Pill key={i} text={i} tone={['sky', 'sage', 'sunny', 'primary'][idx % 4]} />
                ))}
              </View>
            )}
            <Button title="Save changes" icon="checkmark" size="md" onPress={save} loading={saving} />
          </Card>

          {/* Blocked Users */}
          <Card style={{ marginTop: 4 }}>
            <Txt variant="h2" style={{ marginBottom: 12 }}>
              Blocked users
            </Txt>
            {blocked.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 14 }}>
                <View
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 24,
                    backgroundColor: colors.sageTint,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  <ShieldArt size={48} />
                </View>
                <Txt variant="small" color={colors.muted}>
                  You haven't blocked anyone.
                </Txt>
              </View>
            ) : (
              blocked.map((b, i) => (
                <View
                  key={b.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderTopWidth: i ? 1 : 0,
                    borderColor: colors.line,
                  }}
                >
                  <Avatar uri={b.avatar_url} name={b.username || '?'} size={40} />
                  <Txt variant="bodyStrong" style={{ flex: 1, marginLeft: 10 }}>
                    {b.username ? '@' + b.username : 'Blocked user'}
                  </Txt>
                  <Button title="Unblock" size="sm" variant="secondary" onPress={() => doUnblock(b)} />
                </View>
              ))
            )}
          </Card>

          <Button
            title="Log out"
            icon="log-out-outline"
            variant="danger"
            size="md"
            onPress={logout}
            style={{ marginTop: 6 }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
