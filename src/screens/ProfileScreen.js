import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/AuthContext';
import {
  block,
  follow,
  getBlockStatus,
  getFollowersSet,
  getFollowingSet,
  getProfile,
  getProfiles,
  startChat,
  unblock,
  unfollow,
} from '../lib/api';
import { commonInterests, intersect, isMutual } from '../algorithms/social';
import { formatDistance } from '../algorithms/geo';
import { dialog } from '../components/Dialog';
import { ShieldArt } from '../components/BrandMark';
import { Avatar, Button, Card, EmptyState, IconButton, Pill, Txt, WaterGlassHeader } from '../components/ui';
import { colors, dockShadow, radius } from '../theme';

function Stat({ value, label }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Txt variant="h2" tabular>
        {value}
      </Txt>
      <Txt variant="caption" color={colors.muted} style={{ marginTop: 2 }}>
        {label}
      </Txt>
    </View>
  );
}

export default function ProfileScreen({ route, navigation }) {
  const { userId: otherId, distance, precise } = route.params;
  const { userId: me, profile: myProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState(undefined);
  const [myFollowing, setMyFollowing] = useState(new Set());
  const [myFollowers, setMyFollowers] = useState(new Set());
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [mutualPeople, setMutualPeople] = useState([]);
  const [blockStatus, setBlockStatus] = useState('none');
  const [busy, setBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);

  const load = useCallback(async () => {
    const [status, prof, following, followers, theirFollowing, theirFollowers] = await Promise.all([
      getBlockStatus(otherId),
      getProfile(otherId),
      getFollowingSet(me),
      getFollowersSet(me),
      getFollowingSet(otherId),
      getFollowersSet(otherId),
    ]);
    setBlockStatus(status);
    setP(prof);
    setMyFollowing(following);
    setMyFollowers(followers);
    setCounts({ followers: theirFollowers.size, following: theirFollowing.size });
    const common = intersect(following, theirFollowing).filter((id) => id !== me && id !== otherId);
    setMutualPeople(await getProfiles(common));
  }, [me, otherId]);

  useEffect(() => {
    load().catch((e) => dialog.error(e.message));
  }, [load]);

  if (p === undefined) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}>
        <IconButton
          name="chevron-back"
          onPress={() => navigation.goBack()}
          style={{ position: 'absolute', top: insets.top + 12, left: 20, zIndex: 2 }}
        />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (p === null) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', paddingHorizontal: 20 }}>
        <IconButton
          name="chevron-back"
          onPress={() => navigation.goBack()}
          style={{ position: 'absolute', top: insets.top + 12, left: 20, zIndex: 2 }}
        />
        <EmptyState
          icon="eye-off-outline"
          tone="pink"
          title="Profile not available"
          text="This person may have blocked you or deleted their account."
        />
      </View>
    );
  }

  const iFollow = myFollowing.has(otherId);
  const followsMe = myFollowers.has(otherId);
  const mutual = isMutual(myFollowing, myFollowers, otherId);
  const common = commonInterests(myProfile?.interests, p.interests);
  const commonLower = common.map((c) => c.toLowerCase());

  const toggleFollow = async () => {
    setBusy(true);
    try {
      if (iFollow) {
        await unfollow(me, otherId);
        dialog.toast(`Unfollowed @${p.username}`, 'info');
      } else {
        await follow(me, otherId);
        dialog.toast(followsMe ? `You and @${p.username} now follow each other` : `Following @${p.username}`);
      }
      await load();
    } catch (e) {
      dialog.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const openChat = async () => {
    setChatBusy(true);
    try {
      const conversationId = await startChat(otherId);
      navigation.navigate('Chat', { conversationId, other: p });
    } catch (e) {
      dialog.error(e.message, "Can't open chat");
    } finally {
      setChatBusy(false);
    }
  };

  const doBlock = async () => {
    const ok = await dialog.confirm({
      title: `Block @${p.username}?`,
      message: "They won't be able to find you, see your profile, follow you or message you. You can unblock later.",
      confirmText: 'Block',
      destructive: true,
    });
    if (!ok) return;
    try {
      await block(me, otherId);
      dialog.toast(`@${p.username} is blocked`, 'info');
      await load();
    } catch (e) {
      dialog.error(e.message);
    }
  };

  const doUnblock = async () => {
    setBusy(true);
    try {
      await unblock(me, otherId);
      await load();
      dialog.toast(`@${p.username} is unblocked`);
    } catch (e) {
      dialog.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const isBlocked = blockStatus === 'i_blocked';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: isBlocked ? 40 : 112 }}>
        <WaterGlassHeader variant="sky" style={{ height: insets.top + 172, justifyContent: 'flex-start' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <IconButton name="chevron-back" onPress={() => navigation.goBack()} />
            {!isBlocked && <IconButton name="ban" iconSize={18} onPress={doBlock} />}
          </View>
        </WaterGlassHeader>

        <View style={{ paddingHorizontal: 20, marginTop: -64 }}>
          {/* Overlapping Water-Glass Profile Card */}
          <Card style={{ alignItems: 'center', paddingTop: 0, paddingBottom: 20 }}>
            <View style={{ marginTop: -48 }}>
              <Avatar uri={p.avatar_url} name={p.username} size={96} ring grayscale={isBlocked} />
            </View>
            <Txt variant="h1" align="center" style={{ marginTop: 12 }}>
              {p.full_name || '@' + p.username}
            </Txt>
            {p.full_name ? (
              <Txt variant="small" color={colors.muted} style={{ marginTop: 2 }}>
                @{p.username}
              </Txt>
            ) : null}

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 }}>
              {isBlocked ? (
                <Pill text="Blocked" tone="danger" icon="ban" />
              ) : (
                <>
                  {distance != null && (
                    <Pill
                      text={formatDistance(distance, precise)}
                      tone={precise ? 'sage' : 'sky'}
                      icon="navigate"
                    />
                  )}
                  {mutual ? (
                    <Pill text="Mutual" tone="sunny" icon="people" />
                  ) : followsMe ? (
                    <Pill text="Follows you" tone="sage" />
                  ) : null}
                </>
              )}
            </View>

            {!isBlocked && (
              <View
                style={{
                  flexDirection: 'row',
                  alignSelf: 'stretch',
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(26,10,10,0.08)',
                  marginTop: 14,
                  paddingTop: 14,
                }}
              >
                <Stat value={counts.followers} label="Followers" />
                <View style={{ width: 1, backgroundColor: 'rgba(26,10,10,0.08)' }} />
                <Stat value={counts.following} label="Following" />
                <View style={{ width: 1, backgroundColor: 'rgba(26,10,10,0.08)' }} />
                <Stat value={common.length} label="Shared" />
              </View>
            )}
          </Card>

          {isBlocked ? (
            <Card style={{ alignItems: 'center', padding: 24 }}>
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  backgroundColor: colors.dangerSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <ShieldArt size={64} danger />
              </View>
              <Txt variant="h2" align="center">
                You blocked @{p.username}
              </Txt>
              <Txt variant="small" color={colors.muted} align="center" style={{ marginTop: 6, marginBottom: 20 }}>
                They cannot see you nearby, view your profile, or send you messages.
              </Txt>
              <Button
                title="Unblock"
                icon="lock-open"
                variant="secondary"
                onPress={doUnblock}
                loading={busy}
                style={{ alignSelf: 'stretch' }}
              />
            </Card>
          ) : (
            <>
              {!!p.bio && (
                <Card>
                  <Txt variant="tiny" color={colors.muted} style={{ letterSpacing: 0.8, marginBottom: 6 }}>
                    ABOUT
                  </Txt>
                  <Txt variant="body" color={colors.ink}>
                    {p.bio}
                  </Txt>
                </Card>
              )}

              <Card>
                <Txt variant="tiny" color={colors.muted} style={{ letterSpacing: 0.8, marginBottom: 10 }}>
                  INTERESTS
                </Txt>
                {(p.interests || []).length === 0 ? (
                  <Txt variant="small" color={colors.muted}>
                    No interests added yet
                  </Txt>
                ) : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {p.interests.map((i) => {
                      const shared = commonLower.includes(i.toLowerCase());
                      return (
                        <Pill
                          key={i}
                          text={i}
                          tone={shared ? 'sunny' : 'gray'}
                          icon={shared ? 'star' : undefined}
                          style={{ height: 30, paddingHorizontal: 12 }}
                        />
                      );
                    })}
                  </View>
                )}
                {common.length > 0 && (
                  <Txt variant="caption" color={colors.sunnyInk} weight={600} style={{ marginTop: 4 }}>
                    ★ marks interests you share
                  </Txt>
                )}
              </Card>

              <Card>
                <Txt variant="tiny" color={colors.muted} style={{ letterSpacing: 0.8, marginBottom: 10 }}>
                  MUTUAL CONNECTIONS
                </Txt>
                {mutualPeople.length === 0 ? (
                  <Txt variant="small" color={colors.muted}>
                    No one you both follow yet
                  </Txt>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', marginRight: 10 }}>
                      {mutualPeople.slice(0, 4).map((m, i) => (
                        <View key={m.id} style={{ marginLeft: i ? -10 : 0 }}>
                          <Avatar uri={m.avatar_url} name={m.username} size={36} ring />
                        </View>
                      ))}
                    </View>
                    <Txt variant="small" color={colors.ink} style={{ flex: 1 }}>
                      You both follow{' '}
                      <Txt variant="small" weight={700}>
                        {mutualPeople.slice(0, 2).map((m) => '@' + m.username).join(', ')}
                      </Txt>
                      {mutualPeople.length > 2 ? ` and ${mutualPeople.length - 2} more` : ''}
                    </Txt>
                  </View>
                )}
              </Card>
            </>
          )}
        </View>
      </ScrollView>

      {/* Sticky Floating Water-Glass Action Dock (Outline Message left, Ocean Teal Follow right) */}
      {!isBlocked && (
        <View
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: insets.bottom + 18,
            flexDirection: 'row',
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            borderRadius: radius.header,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.98)',
            padding: 8,
            gap: 10,
            ...dockShadow,
          }}
        >
          <Button
            title="Message"
            icon="chatbubble-outline"
            variant="secondary"
            size="md"
            onPress={openChat}
            loading={chatBusy}
            style={{ flex: 1 }}
          />
          <Button
            title={iFollow ? 'Following' : followsMe ? 'Follow back' : 'Follow'}
            icon={iFollow ? 'checkmark' : 'person-add'}
            variant={iFollow ? 'secondary' : 'primary'}
            size="md"
            onPress={toggleFollow}
            loading={busy}
            style={{ flex: 1 }}
          />
        </View>
      )}
    </View>
  );
}
