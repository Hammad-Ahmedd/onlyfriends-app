import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../lib/AuthContext';
import { listConversations } from '../lib/api';
import { supabase } from '../lib/supabase';
import { EmptyChatArt } from '../components/BrandMark';
import { Avatar, Button, Card, EmptyState, ScreenHeader, Txt } from '../components/ui';
import { colors } from '../theme';

function when(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function ChatsScreen({ navigation }) {
  const { userId } = useAuth();
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listConversations(userId));
    } catch (e) {
      console.warn(e.message);
      setItems((x) => x || []);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    const ch = supabase
      .channel('chat-list-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [load, userId]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title="Messages" subtitle="Your private conversations" />
      {items === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 }}
          data={items}
          keyExtractor={(c) => c.id}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <EmptyState
                illustration={<EmptyChatArt size={96} />}
                tone="sky"
                title="No messages yet"
                text="Start a private conversation with someone visible nearby."
              >
                <Button
                  title="Find people nearby"
                  size="md"
                  onPress={() => navigation.navigate('Nearby')}
                  style={{ marginTop: 18, minWidth: 200 }}
                />
              </EmptyState>
            </View>
          }
          renderItem={({ item }) => {
            const preview = item.iBlocked
              ? 'Blocked'
              : item.last
              ? (item.last.sender_id === userId ? 'You: ' : '') + item.last.body
              : 'Say hi';
            return (
              <Card
                onPress={() => navigation.navigate('Chat', { conversationId: item.id, other: item.other })}
                style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}
              >
                <Avatar uri={item.other.avatar_url} name={item.other.unavailable ? '?' : item.other.username} size={52} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Txt variant="title" style={{ flex: 1 }} numberOfLines={1}>
                      {item.other.unavailable ? 'Unavailable user' : item.other.full_name || '@' + item.other.username}
                    </Txt>
                    <Txt variant="caption" color={colors.muted} tabular>
                      {when(item.last?.created_at)}
                    </Txt>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                    {item.iBlocked && <Ionicons name="ban" size={13} color={colors.danger} style={{ marginRight: 4 }} />}
                    <Txt
                      variant="small"
                      color={item.iBlocked ? colors.danger : colors.muted}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {preview}
                    </Txt>
                  </View>
                </View>
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}
