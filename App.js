import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { supabase } from './src/lib/supabase';
import { AuthProvider } from './src/lib/AuthContext';
import { LocationProvider } from './src/lib/LocationContext';
import { isRecoveryPending, markRecovery } from './src/lib/recovery';
import { DialogHost } from './src/components/Dialog';
import TabBar from './src/components/TabBar';
import { Loader } from './src/components/ui';
import AuthScreen from './src/screens/AuthScreen';
import NewPasswordScreen from './src/screens/NewPasswordScreen';
import NearbyScreen from './src/screens/NearbyScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import MeScreen from './src/screens/MeScreen';
import ChatsScreen from './src/screens/ChatsScreen';
import ChatScreen from './src/screens/ChatScreen';
import ConfessionScreen from './src/screens/ConfessionScreen';
import { colors, setFontsReady } from './src/theme';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.white,
    text: colors.ink,
    primary: colors.primary,
    border: colors.line,
  },
};

function MainTabs() {
  return (
    <Tabs.Navigator screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="Nearby" component={NearbyScreen} />
      <Tabs.Screen name="Chats" component={ChatsScreen} />
      <Tabs.Screen name="Confession" component={ConfessionScreen} />
      <Tabs.Screen name="Me" component={MeScreen} />
    </Tabs.Navigator>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [recovering, setRecovering] = useState(false);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const fontsDone = fontsLoaded || !!fontError;
  if (fontsDone) setFontsReady(fontsLoaded && !fontError);

  useEffect(() => {
    const t = setTimeout(() => setMinSplashDone(true), 1500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    // App start: if a reset was interrupted, go back to the New Password screen
    supabase.auth.getSession().then(async ({ data }) => {
      const rec = data.session ? await isRecoveryPending() : false;
      setRecovering(rec);
      setSession(data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT' || !s) {
        markRecovery(false);
        setRecovering(false);
        setSession(null);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY' || event === 'INITIAL_SESSION') {
        // Decide BEFORE showing the app whether this login came from a reset code
        isRecoveryPending().then((flag) => {
          setRecovering(event === 'PASSWORD_RECOVERY' || flag);
          setSession(s);
        });
        return;
      }
      setSession(s); // token refresh, user updated, etc.
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined || !fontsDone || !minSplashDone) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Loader />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {session && recovering ? (
        <NewPasswordScreen onDone={() => setRecovering(false)} />
      ) : session ? (
        <AuthProvider session={session} key={session.user.id}>
          <LocationProvider userId={session.user.id}>
            <NavigationContainer theme={navTheme}>
              <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
                <Stack.Screen name="Main" component={MainTabs} />
                <Stack.Screen name="Profile" component={ProfileScreen} options={{ animation: 'slide_from_right' }} />
                <Stack.Screen name="Chat" component={ChatScreen} options={{ animation: 'slide_from_right' }} />
              </Stack.Navigator>
            </NavigationContainer>
          </LocationProvider>
        </AuthProvider>
      ) : (
        <AuthScreen />
      )}
      <DialogHost />
    </SafeAreaProvider>
  );
}
