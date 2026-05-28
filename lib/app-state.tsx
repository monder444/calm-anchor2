import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';
import type { StressClassification } from './stress-engine';
import type { WearableMetrics, WearableProvider } from './wearable-service';
import { getConnectedProvider, getCachedMetrics } from './wearable-service';

const STORAGE_KEY = 'calm_anchor_state';

export interface AppState {
  onboarded: boolean;
  theme: 'dark' | 'light';
  sensitivity: 1 | 2 | 3 | 4 | 5;
  ghostMode: boolean;
  shieldMode: 'brave' | 'safety';
  notificationStyle: 'both' | 'haptic' | 'visual';
  wearableConnected: boolean;
  vibeScanCalibrated: boolean;
  voiceMuted: boolean;
  completedWins: string[];
  plantGrowth: number; // 0-100
  concern: string;
  firstName: string;
  profilePhotoUri: string;
  pinEnabled: boolean;
  biometricEnabled: boolean;
  analyticsEnabled: boolean;
  vibeScanEnabled: boolean;
  wearableStressEnabled: boolean;
  goals: string[];
  appStyle: 'gentle' | 'full';
  notificationPreset: 'daily' | 'supportive' | 'none';
  plan: 'free' | 'premium';
  vibeScanUsage: { count: number; date: string };
  therapistMsgUsage: { count: number; date: string };
  currentState: StressClassification | null;   // not persisted
  sessionUnlocked: boolean;                     // not persisted
  wearableMetrics: WearableMetrics | null;      // not persisted — loaded from cache
  wearableProvider: WearableProvider | null;    // not persisted — loaded from cache
}

interface AppStateContextValue extends AppState {
  stateLoaded: boolean;
  resetUserState: () => void;
  setOnboarded: (v: boolean) => void;
  setTheme: (v: 'dark' | 'light') => void;
  setSensitivity: (v: 1 | 2 | 3 | 4 | 5) => void;
  setGhostMode: (v: boolean) => void;
  setShieldMode: (v: 'brave' | 'safety') => void;
  setNotificationStyle: (v: 'both' | 'haptic' | 'visual') => void;
  setWearableConnected: (v: boolean) => void;
  setVibeScanCalibrated: (v: boolean) => void;
  setVoiceMuted: (v: boolean) => void;
  setCompletedWins: (v: string[]) => void;
  setPlantGrowth: (v: number) => void;
  setConcern: (v: string) => void;
  setFirstName: (v: string) => void;
  setProfilePhotoUri: (v: string) => void;
  setPinEnabled: (v: boolean) => void;
  setBiometricEnabled: (v: boolean) => void;
  setAnalyticsEnabled: (v: boolean) => void;
  setVibeScanEnabled: (v: boolean) => void;
  setWearableStressEnabled: (v: boolean) => void;
  setGoals: (v: string[]) => void;
  setAppStyle: (v: 'gentle' | 'full') => void;
  setNotificationPreset: (v: 'daily' | 'supportive' | 'none') => void;
  setPlan: (v: 'free' | 'premium') => void;
  setVibeScanUsage: (v: { count: number; date: string }) => void;
  setTherapistMsgUsage: (v: { count: number; date: string }) => void;
  setCurrentState: (v: StressClassification | null) => void;
  setSessionUnlocked: (v: boolean) => void;
  setWearableMetrics: (v: WearableMetrics | null) => void;
  setWearableProvider: (v: WearableProvider | null) => void;
}

const defaultState: AppState = {
  onboarded: false,
  theme: 'dark',
  sensitivity: 3,
  ghostMode: false,
  shieldMode: 'brave',
  notificationStyle: 'both',
  wearableConnected: false,
  vibeScanCalibrated: false,
  voiceMuted: false,
  completedWins: [],
  plantGrowth: 0,
  concern: '',
  firstName: '',
  profilePhotoUri: '',
  pinEnabled: false,
  biometricEnabled: false,
  analyticsEnabled: true,
  vibeScanEnabled: true,
  wearableStressEnabled: true,
  goals: [],
  appStyle: 'gentle',
  notificationPreset: 'daily',
  plan: 'free',
  vibeScanUsage: { count: 0, date: '' },
  therapistMsgUsage: { count: 0, date: '' },
  currentState: null,
  sessionUnlocked: false,
  wearableMetrics: null,
  wearableProvider: null,
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [loaded, setLoaded] = useState(false);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(async (raw) => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Partial<AppState>;
          setState((prev) => ({ ...prev, ...saved, currentState: null, sessionUnlocked: false }));
          setColorScheme(saved.theme ?? 'dark');
        } catch {
          // corrupted storage — use defaults
        }
      }
      // Load cached wearable data (non-persisted in main state)
      const [provider, metrics] = await Promise.all([getConnectedProvider(), getCachedMetrics()]);
      if (provider) {
        setState((prev) => ({ ...prev, wearableProvider: provider, wearableMetrics: metrics }));
      }
      setLoaded(true);
    });
  }, []);

  const persist = (patch: Partial<AppState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      const { currentState: _cs, sessionUnlocked: _su, wearableMetrics: _wm, wearableProvider: _wp, ...toSave } = next;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      return next;
    });
  };

  if (!loaded) {
    const loadingValue: AppStateContextValue = {
      ...defaultState,
      stateLoaded: false,
      resetUserState: () => {},
      setOnboarded: () => {},
      setTheme: () => {},
      setSensitivity: () => {},
      setGhostMode: () => {},
      setShieldMode: () => {},
      setNotificationStyle: () => {},
      setWearableConnected: () => {},
      setVibeScanCalibrated: () => {},
      setVoiceMuted: () => {},
      setCompletedWins: () => {},
      setPlantGrowth: () => {},
      setConcern: () => {},
      setFirstName: () => {},
      setProfilePhotoUri: () => {},
      setPinEnabled: () => {},
      setBiometricEnabled: () => {},
      setAnalyticsEnabled: () => {},
      setVibeScanEnabled: () => {},
      setWearableStressEnabled: () => {},
      setGoals: () => {},
      setAppStyle: () => {},
      setNotificationPreset: () => {},
      setPlan: () => {},
      setVibeScanUsage: () => {},
      setTherapistMsgUsage: () => {},
      setCurrentState: () => {},
      setSessionUnlocked: () => {},
      setWearableMetrics: () => {},
      setWearableProvider: () => {},
    };
    return <AppStateContext.Provider value={loadingValue}>{children}</AppStateContext.Provider>;
  }

  const value: AppStateContextValue = {
    ...state,
    stateLoaded: true,
    resetUserState: () => persist({
      onboarded: false,
      firstName: '',
      profilePhotoUri: '',
      concern: '',
      goals: [],
      completedWins: [],
      plantGrowth: 0,
      vibeScanUsage: { count: 0, date: '' },
      therapistMsgUsage: { count: 0, date: '' },
    }),
    setOnboarded: (v) => persist({ onboarded: v }),
    setTheme: (v) => {
      setColorScheme(v);
      persist({ theme: v });
    },
    setSensitivity: (v) => persist({ sensitivity: v }),
    setGhostMode: (v) => persist({ ghostMode: v }),
    setShieldMode: (v) => persist({ shieldMode: v }),
    setNotificationStyle: (v) => persist({ notificationStyle: v }),
    setWearableConnected: (v) => persist({ wearableConnected: v }),
    setVibeScanCalibrated: (v) => persist({ vibeScanCalibrated: v }),
    setVoiceMuted: (v) => persist({ voiceMuted: v }),
    setCompletedWins: (v) => persist({ completedWins: v }),
    setPlantGrowth: (v) => persist({ plantGrowth: v }),
    setConcern: (v) => persist({ concern: v }),
    setFirstName: (v) => persist({ firstName: v }),
    setProfilePhotoUri: (v) => persist({ profilePhotoUri: v }),
    setPinEnabled: (v) => persist({ pinEnabled: v }),
    setBiometricEnabled: (v) => persist({ biometricEnabled: v }),
    setAnalyticsEnabled: (v) => persist({ analyticsEnabled: v }),
    setVibeScanEnabled: (v) => persist({ vibeScanEnabled: v }),
    setWearableStressEnabled: (v) => persist({ wearableStressEnabled: v }),
    setGoals: (v) => persist({ goals: v }),
    setAppStyle: (v) => persist({ appStyle: v }),
    setNotificationPreset: (v) => persist({ notificationPreset: v }),
    setPlan: (v) => persist({ plan: v }),
    setVibeScanUsage: (v) => persist({ vibeScanUsage: v }),
    setTherapistMsgUsage: (v) => persist({ therapistMsgUsage: v }),
    setCurrentState: (v) => setState((prev) => ({ ...prev, currentState: v })),
    setSessionUnlocked: (v) => setState((prev) => ({ ...prev, sessionUnlocked: v })),
    setWearableMetrics: (v) => setState((prev) => ({ ...prev, wearableMetrics: v })),
    setWearableProvider: (v) => setState((prev) => ({ ...prev, wearableProvider: v })),
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
