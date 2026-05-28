import { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_300Light,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../hooks/use-auth';
import { AppStateProvider, useAppState } from '../lib/app-state';
import '../global.css';

SplashScreen.preventAutoHideAsync();

function NavigationGuard() {
  const { session, loading: authLoading } = useAuth();
  const { onboarded, stateLoaded, firstName, setFirstName, pinEnabled, biometricEnabled, sessionUnlocked } = useAppState();
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!stateLoaded || !session) return;
    const metaName = session.user.user_metadata?.full_name as string | undefined;
    if (metaName && !firstName) setFirstName(metaName);
  }, [session, stateLoaded]);

  useEffect(() => {
    if (!navigationState?.key) return; // navigation not ready yet
    if (authLoading) return;
    if (!stateLoaded) return; // wait for AsyncStorage to finish loading

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';
    const inLock = segments[0] === 'lock';
    const needsLock = onboarded && (pinEnabled || biometricEnabled) && !sessionUnlocked;

    if (!session && !inAuth) {
      router.replace('/(auth)/login');
    } else if (session && !onboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (session && needsLock && !inLock) {
      router.replace('/lock');
    } else if (session && onboarded && !needsLock && (inAuth || inOnboarding || inLock)) {
      router.replace('/(tabs)');
    }
  }, [navigationState?.key, session, authLoading, stateLoaded, onboarded, pinEnabled, biometricEnabled, sessionUnlocked, segments]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_300Light,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    PlayfairDisplay_400Regular,
    PlayfairDisplay_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
    <AuthProvider>
      <AppStateProvider>
        <NavigationGuard />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="vibescan" options={{ presentation: 'modal' }} />
          <Stack.Screen name="shield" options={{ presentation: 'modal' }} />
          <Stack.Screen name="profile-edit" options={{ presentation: 'transparentModal', animation: 'fade' }} />
          <Stack.Screen name="safety" />
          <Stack.Screen name="nudge" />
          <Stack.Screen name="wearable" />
          <Stack.Screen name="lock" />
          <Stack.Screen name="meditations" />
          <Stack.Screen name="therapist" />
          <Stack.Screen name="terms" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="status" />
        </Stack>
      </AppStateProvider>
    </AuthProvider>
    </SafeAreaProvider>
  );
}
