import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../lib/AuthContext';
import { getBlockStatus, getMessages, sendMessage, unblock } from '../lib/api';
import { supabase } from '../lib/supabase';
import { dialog } from '../components/Dialog';
import { EmptyChatArt } from '../components/BrandMark';
import { Avatar, Button, EmptyState, IconButton, Txt } from '../components/ui';
import { colors, dockShadow, fontFor, glass, primaryShadow, radius, shadow } from '../theme';

const timeOf = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayOf = (ts) => {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function ChatScreen({ route, navigation }) {
  const { conversationId, other } = route.params;
  const { userId } = useAuth();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [blockStatus, setBlockStatus] = useState('none');
  const listRef = useRef(null);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated });
      setTimeout(() => listRef.current?.scrollToEnd({ animated }), 80);
    });
  }, []);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
      scrollToBottom(true);
    });
    const b = Keyboard.addListener(hideEvt, () => setKeyboardOpen(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, [scrollToBottom]);

  useEffect(() => {
    if (messages.length > 0) scrollToBottom(true);
  }, [messages.length, scrollToBottom]);

  const refreshBlock = useCallback(() => {
    getBlockStatus(other.id).then(setBlockStatus);
  }, [other.id]);

  useEffect(() => {
    refreshBlock();
    const t = setInterval(refreshBlock, 10000);
    return () => clearInterval(t);
  }, [refreshBlock]);

  const addUnique = (m) => setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));

  useEffect(() => {
    getMessages(conversationId)
      .then(setMessages)
      .catch((e) => dialog.error(e.message));
    const ch = supabase
      .channel('chat-' + conversationId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (payload) => addUnique(payload.new)
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [conversationId]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setText('');
    setSending(true);
    try {
      addUnique(await sendMessage(conversationId, userId, body));
    } catch (e) {
      setText(body);
      refreshBlock();
      dialog.error(e.message, 'Message not sent');
    } finally {
      setSending(false);
    }
  };

  const doUnblock = async () => {
    try {
      await unblock(userId, other.id);
      refreshBlock();
      dialog.toast(`@${other.username} is unblocked`);
    } catch (e) {
      dialog.error(e.message);
    }
  };

  const name = other.unavailable ? 'Unavailable user' : other.full_name || '@' + other.username;
  const canSend = text.trim().length > 0 && !sending;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Frosted Water-Glass Top Bar */}
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingBottom: 14,
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomLeftRadius: radius.lg,
          borderBottomRightRadius: radius.lg,
          zIndex: 2,
          ...glass.card,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
        }}
      >
        <IconButton name="chevron-back" variant="light" size={40} onPress={() => navigation.goBack()} />
        <Pressable
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginLeft: 12 }}
          onPress={() => !other.unavailable && navigation.navigate('Profile', { userId: other.id })}
        >
          <Avatar uri={other.avatar_url} name={other.unavailable ? '?' : other.username} size={42} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Txt variant="title" numberOfLines={1}>
              {name}
            </Txt>
            <Txt variant="caption" color={colors.muted}>
              {other.unavailable ? 'Not available' : 'Tap to view profile'}
            </Txt>
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 18, paddingBottom: 24, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollToBottom(false)}
          onLayout={() => scrollToBottom(false)}
          ListEmptyComponent={
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <EmptyState
                illustration={<EmptyChatArt size={88} />}
                tone="sky"
                title="Say hello"
                text={`Start your conversation with ${name}.`}
              />
            </View>
          }
          renderItem={({ item, index }) => {
            const mine = item.sender_id === userId;
            const prev = messages[index - 1];
            const newDay = !prev || dayOf(prev.created_at) !== dayOf(item.created_at);
            const grouped = prev && prev.sender_id === item.sender_id && !newDay;
            return (
              <View>
                {newDay && (
                  <View style={{ alignItems: 'center', marginVertical: 12 }}>
                    <View
                      style={{
                        borderRadius: radius.pill,
                        paddingHorizontal: 12,
                        paddingVertical: 5,
                        ...glass.card,
                      }}
                    >
                      <Txt variant="tiny" color={colors.muted} tabular>
                        {dayOf(item.created_at)}
                      </Txt>
                    </View>
                  </View>
                )}
                <View
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    borderRadius: 20,
                    borderBottomRightRadius: mine ? 6 : 20,
                    borderBottomLeftRadius: mine ? 20 : 6,
                    paddingHorizontal: 15,
                    paddingVertical: 10,
                    marginTop: grouped ? 4 : 10,
                    maxWidth: '78%',
                    ...(mine
                      ? glass.oxblood
                      : {
                          backgroundColor: colors.white,
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.95)',
                          ...shadow,
                          shadowOpacity: 0.04,
                        }),
                  }}
                >
                  <Txt variant="body" color={mine ? colors.white : colors.ink}>
                    {item.body}
                  </Txt>
                  <Txt
                    variant="tiny"
                    color={mine ? 'rgba(255,255,255,0.72)' : colors.faint}
                    align="right"
                    tabular
                    style={{ marginTop: 4 }}
                  >
                    {timeOf(item.created_at)}
                  </Txt>
                </View>
              </View>
            );
          }}
        />

        {blockStatus !== 'none' ? (
          <View
            style={{
              margin: 18,
              marginBottom: Math.max(insets.bottom, 12) + 4,
              backgroundColor: colors.dangerSoft,
              borderWidth: 1,
              borderColor: 'rgba(179,38,30,0.18)',
              borderRadius: radius.lg,
              padding: 16,
              alignItems: 'center',
            }}
          >
            <Ionicons name="ban" size={22} color={colors.danger} />
            <Txt variant="title" style={{ marginTop: 6 }} align="center">
              {blockStatus === 'i_blocked' ? `You blocked @${other.username}` : 'This user has blocked you'}
            </Txt>
            <Txt variant="small" color={colors.muted} align="center" style={{ marginTop: 2 }}>
              {blockStatus === 'i_blocked'
                ? 'Unblock them to send messages again.'
                : 'You can no longer send messages in this chat.'}
            </Txt>
            {blockStatus === 'i_blocked' && (
              <Button
                title="Unblock"
                icon="lock-open"
                variant="secondary"
                size="md"
                onPress={doUnblock}
                style={{ marginTop: 12, alignSelf: 'stretch' }}
              />
            )}
          </View>
        ) : (
          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: keyboardOpen ? 10 : insets.bottom + 16,
              backgroundColor: colors.bg,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                backgroundColor: 'rgba(255, 255, 255, 0.92)',
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.98)',
                paddingLeft: 18,
                paddingRight: 6,
                paddingVertical: 6,
                ...dockShadow,
              }}
            >
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={`Message ${other.unavailable ? '...' : '@' + other.username}`}
                placeholderTextColor={colors.faint}
                multiline
                style={[{ flex: 1, color: colors.ink, fontSize: 15, maxHeight: 110, paddingVertical: 8, marginRight: 8 }, fontFor(500)]}
              />
              <Pressable
                onPress={send}
                disabled={!canSend}
                style={({ pressed }) => [
                  {
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: canSend ? colors.primary : colors.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [{ scale: pressed ? 0.95 : 1 }],
                  },
                  canSend && primaryShadow,
                ]}
              >
                <Ionicons name="arrow-up" size={20} color={canSend ? colors.white : colors.faint} />
              </Pressable>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
