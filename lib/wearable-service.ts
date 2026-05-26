import AsyncStorage from '@react-native-async-storage/async-storage';

export type WearableProvider =
  | 'apple_watch'
  | 'garmin'
  | 'oura'
  | 'google_fit'
  | 'fitbit'
  | 'samsung'
  | 'polar';

export interface WearableProviderInfo {
  id: WearableProvider;
  name: string;
  icon: string;
  available: boolean; // true = demo mode available now
  description: string;
  metrics: string[];
}

export interface WearableMetrics {
  heartRate: number;         // bpm
  hrv: number;               // ms RMSSD
  spO2: number;              // %
  stressScore: number;       // 0–100, lower = calmer
  steps: number;             // today's step count
  sleepScore: number | null; // 0–100, null if no data
  batteryLevel: number;      // device battery 0–100 %
  lastSync: number;          // unix ms timestamp
}

export const PROVIDERS: WearableProviderInfo[] = [
  {
    id: 'apple_watch',
    name: 'Apple Watch',
    icon: '⌚',
    available: true,
    description: 'Heart rate, HRV, SpO₂, activity & sleep via Apple Health',
    metrics: ['Heart Rate', 'HRV', 'SpO₂', 'Steps', 'Sleep'],
  },
  {
    id: 'garmin',
    name: 'Garmin',
    icon: '🟢',
    available: true,
    description: 'Body Battery™, stress score, SpO₂ & HRV status',
    metrics: ['Stress Score', 'Body Battery', 'HRV', 'SpO₂'],
  },
  {
    id: 'oura',
    name: 'Oura Ring',
    icon: '💍',
    available: true,
    description: 'Readiness score, HRV, SpO₂ & sleep stage analysis',
    metrics: ['Readiness', 'HRV', 'SpO₂', 'Sleep Score'],
  },
  {
    id: 'google_fit',
    name: 'Google / Pixel Watch',
    icon: '🔵',
    available: true,
    description: 'Heart rate, stress & activity via Health Connect',
    metrics: ['Heart Rate', 'Steps', 'Stress Score'],
  },
  {
    id: 'fitbit',
    name: 'Fitbit / Charge',
    icon: '💪',
    available: false,
    description: 'Heart rate, SpO₂ & stress management score',
    metrics: ['Heart Rate', 'SpO₂', 'Stress Score'],
  },
  {
    id: 'samsung',
    name: 'Samsung Galaxy Watch',
    icon: '🌀',
    available: false,
    description: 'Heart rate, stress index & body composition',
    metrics: ['Heart Rate', 'Stress Index', 'SpO₂'],
  },
  {
    id: 'polar',
    name: 'Polar',
    icon: '🔴',
    available: false,
    description: 'Orthostatic test, HRV & training load',
    metrics: ['HRV', 'Recovery', 'Heart Rate'],
  },
];

const CONNECTED_KEY = 'wearable_connected';
const METRICS_KEY   = 'wearable_metrics';

export async function getConnectedProvider(): Promise<WearableProvider | null> {
  const v = await AsyncStorage.getItem(CONNECTED_KEY);
  return (v as WearableProvider) ?? null;
}

export async function connectWearable(provider: WearableProvider): Promise<WearableMetrics> {
  await new Promise((r) => setTimeout(r, 1800)); // simulate Bluetooth pairing
  await AsyncStorage.setItem(CONNECTED_KEY, provider);
  const metrics = generateMetrics();
  await AsyncStorage.setItem(METRICS_KEY, JSON.stringify(metrics));
  return metrics;
}

export async function disconnectWearable(): Promise<void> {
  await AsyncStorage.removeItem(CONNECTED_KEY);
  await AsyncStorage.removeItem(METRICS_KEY);
}

export async function syncWearable(): Promise<WearableMetrics> {
  await new Promise((r) => setTimeout(r, 1200)); // simulate BT data pull
  const metrics = generateMetrics();
  await AsyncStorage.setItem(METRICS_KEY, JSON.stringify(metrics));
  return metrics;
}

export async function getCachedMetrics(): Promise<WearableMetrics | null> {
  const v = await AsyncStorage.getItem(METRICS_KEY);
  return v ? (JSON.parse(v) as WearableMetrics) : null;
}

function rnd(min: number, max: number) {
  return Math.round(min + Math.random() * (max - min));
}

export function generateMetrics(): WearableMetrics {
  return {
    heartRate:    rnd(58, 84),
    hrv:          rnd(28, 72),
    spO2:         rnd(96, 99),
    stressScore:  rnd(18, 62),
    steps:        rnd(2800, 11400),
    sleepScore:   rnd(55, 90),
    batteryLevel: rnd(15, 100),
    lastSync:     Date.now(),
  };
}

export function stressColor(score: number): string {
  if (score <= 30) return '#4ade80';
  if (score <= 60) return '#fb923c';
  return '#f87171';
}

export function formatLastSync(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ago`;
}
