import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Safe to ship in the app: Row Level Security protects the data.
// Never put the secret / service_role key here.
const SUPABASE_URL = 'https://vqvusiwqxkqksiipzqpq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_b9lVE_hF9tkqvYpV2pzmVg_hpBsUEm3';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
