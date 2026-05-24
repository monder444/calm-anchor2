import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BiometricSnapshot } from './stress-engine';

export type WearableProvider = 'apple_watch' | 'garmin' | 'fitbit' | 'samsung';

export interface WearableProviderInfo {
  id: WearableProvider;
  name: string;
  icon: string;
  available: boolean;
}

export const PROVIDERS: WearableProviderInfo[] = [
  { id: 'apple_watch', name: 'Apple Watch', icon: '⌚', available: false },
  { id: 'garmin', name: 'Garmin', icon: '🏃', available: false },
  { id: 'fitbit', name: 'Fitbit', icon: '💪', available: false },
  { id: 'samsung', name: 'Samsung Galaxy Watch', icon: '📱', available: false },
];

const CONNECTED_KEY = 'wearable_connected';

export async function getConnectedProvider(): Promise<WearableProvider | null> {
  const v = await AsyncStorage.getItem(CONNECTED_KEY);
  return (v as WearableProvider) ?? null;
}

export async function connectWearable(provider: WearableProvider): Promise<void> {
  await new Promise((r) => setTimeout(r, 1500));
  await AsyncStorage.setItem(CONNECTED_KEY, provider);
}

export async function disconnectWearable(): Promise<void> {
  await AsyncStorage.removeItem(CONNECTED_KEY);
}

export function getLatestSnapshot(): BiometricSnapshot {
  return {
    heartRate: 72 + Math.round(Math.random() * 20),
    hrv: 40 + Math.round(Math.random() * 20),
    fear: Math.random() * 0.25,
    tension: Math.random() * 0.25,
    flatAffect: Math.random() * 0.15,
    relaxed: 0.65 + Math.random() * 0.35,
    confidence: 0.7,
  };
}
