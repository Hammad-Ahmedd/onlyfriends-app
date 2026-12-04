// All database calls in one place.
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import { cellRangeForRadius, haversine } from '../algorithms/geo';
import { MaxHeap, offer, drain } from '../algorithms/heap';

const PROFILE_FIELDS = 'id, username, full_name, bio, avatar_url, interests';

// ---------------- Profiles ----------------
export async function getProfile(id) {
  const { data, error } = await supabase.from('profiles').select(PROFILE_FIELDS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getProfiles(ids) {
  if (!ids.length) return [];
  const { data, error } = await supabase.from('profiles').select(PROFILE_FIELDS).in('id', ids);
  if (error) throw error;
  return data;
}

export async function updateProfile(id, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', id);
  if (error) {
    if (error.code === '23505') throw new Error('That username is already taken.');
    throw error;
  }
}

export async function uploadAvatar(userId, base64) {
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, decode(base64), { contentType: 'image/jpeg' });
  if (error) throw error;
  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

// ---------------- Location / visibility ----------------
export async function getMyLocationRow(userId) {
  const { data } = await supabase.from('locations').select('*').eq('user_id', userId).maybeSingle();
  return data;
}

export async function saveMyLocation(row) {
  const { error } = await supabase.from('locations').upsert(row, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function hideMe(userId) {
  await supabase.from('locations').update({ is_visible: false }).eq('user_id', userId);
}

// Fetch visible users from the grid cells that overlap the search circle.
// The database index on (cell_x, cell_y) is the spatial hash table.
async function fetchCells(lat, lng, radius, myId) {
  const range = cellRangeForRadius(lat, lng, radius);
  const { data, error } = await supabase
    .from('locations')
    .select(`user_id, approx_lat, approx_lng, cell_x, cell_y, privacy_mode, profiles(${PROFILE_FIELDS})`)
    .eq('is_visible', true)
    .neq('user_id', myId)
    .gte('cell_x', range.minX)
    .lte('cell_x', range.maxX)
    .gte('cell_y', range.minY)
    .lte('cell_y', range.maxY);
  if (error) throw error;
  const cellsScanned = (range.maxX - range.minX + 1) * (range.maxY - range.minY + 1);
  return { rows: data || [], cellsScanned };
}

export async function countVisibleUsers() {
  const { count } = await supabase
    .from('locations')
    .select('user_id', { count: 'exact', head: true })
    .eq('is_visible', true);
  return count || 0;
}

// People Nearby + Custom Radius + Top-K + Interest filter.
export async function searchNearby({ lat, lng, radius, k, myId, filter }) {
  const { rows, cellsScanned } = await fetchCells(lat, lng, radius, myId);
  const heap = new MaxHeap();
  let distCalcs = 0;
  let inRadius = 0;
  for (const r of rows) {
    if (!r.profiles) continue;
    const d = haversine(lat, lng, r.approx_lat, r.approx_lng);
    distCalcs++;
    if (d > radius) continue;
    inRadius++;
    if (filter && !filter(r.profiles)) continue;
    offer(heap, k, { d, row: r });
  }
  const results = drain(heap).map(({ d, row }) => ({
    distance: d,
    lat: row.approx_lat,
    lng: row.approx_lng,
    mode: row.privacy_mode,
    profile: row.profiles,
  }));
  return { results, stats: { cellsScanned, candidates: rows.length, distCalcs, inRadius } };
}

// Crowd detection input: only cell ids are used, never positions.
export async function fetchCellsForCrowds(lat, lng, radius, myId) {
  const { rows } = await fetchCells(lat, lng, radius, myId);
  return rows.map((r) => ({ cell_x: r.cell_x, cell_y: r.cell_y }));
}

// ---------------- Follows ----------------
export async function getFollowingSet(userId) {
  const { data } = await supabase.from('follows').select('following_id').eq('follower_id', userId);
  return new Set((data || []).map((r) => r.following_id));
}

export async function getFollowersSet(userId) {
  const { data } = await supabase.from('follows').select('follower_id').eq('following_id', userId);
  return new Set((data || []).map((r) => r.follower_id));
}

export async function follow(me, other) {
  const { error } = await supabase.from('follows').insert({ follower_id: me, following_id: other });
  if (error && error.code !== '23505') throw error;
}

export async function unfollow(me, other) {
  const { error } = await supabase.from('follows').delete().eq('follower_id', me).eq('following_id', other);
  if (error) throw error;
}

// ---------------- Blocks ----------------
export async function block(me, other) {
  const { error } = await supabase.from('blocks').insert({ blocker_id: me, blocked_id: other });
  if (error && error.code !== '23505') throw error;
}

export async function unblock(me, other) {
  const { error } = await supabase.from('blocks').delete().eq('blocker_id', me).eq('blocked_id', other);
  if (error) throw error;
}

export async function getBlockedUsers(me) {
  const { data } = await supabase.from('blocks').select('blocked_id').eq('blocker_id', me);
  const ids = (data || []).map((r) => r.blocked_id);
  // Blocked users' profiles are hidden by RLS, so show their ids as a fallback.
  return ids;
}

// 'none' | 'i_blocked' | 'blocked_me'
export async function getBlockStatus(otherId) {
  const { data, error } = await supabase.rpc('block_status', { other: otherId });
  if (error) return 'none';
  return data || 'none';
}

// ---------------- Chat ----------------
export async function startChat(otherId) {
  const { data, error } = await supabase.rpc('start_chat', { other: otherId });
  if (error) throw error;
  return data;
}

export async function listConversations(me) {
  const { data: convs, error } = await supabase
    .from('conversations')
    .select('id, user_a, user_b, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!convs.length) return [];
  const otherIds = convs.map((c) => (c.user_a === me ? c.user_b : c.user_a));
  const [profiles, blockedIds] = await Promise.all([getProfiles(otherIds), getBlockedUsers(me)]);
  const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
  const iBlocked = new Set(blockedIds);
  const { data: msgs } = await supabase
    .from('messages')
    .select('conversation_id, body, created_at, sender_id')
    .in('conversation_id', convs.map((c) => c.id))
    .order('created_at', { ascending: false })
    .limit(500);
  const last = {};
  for (const m of msgs || []) if (!last[m.conversation_id]) last[m.conversation_id] = m;
  return convs
    .map((c) => {
      const otherId = c.user_a === me ? c.user_b : c.user_a;
      const other = byId[otherId] || { id: otherId, username: 'unavailable', avatar_url: null, unavailable: true };
      return { id: c.id, other, last: last[c.id], iBlocked: iBlocked.has(otherId) };
    })
    .sort((a, b) => new Date(b.last?.created_at || 0) - new Date(a.last?.created_at || 0));
}

export async function getMessages(conversationId) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(500);
  if (error) throw error;
  return data;
}

export async function sendMessage(conversationId, senderId, body) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body })
    .select()
    .single();
  if (error) throw new Error('Message not sent. This user may have blocked you.');
  return data;
}
