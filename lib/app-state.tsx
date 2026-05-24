import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';
import type { StressClassification } from './stress-engine';

const STORAGE_KEY = 'calm_anchor_state';

export interface AppState {
  onboarded: boolean;
  theme: 'dark' | 'light';
  sensitivity: 1 | 2 | 3 | 4 | 5;
  ghostMode: boolean;
  shieldMode: boolean;
  notificationStyle: 'gentle' | 'direct' | 'off';
  completedWins: string[];
  plantGrowth: number; // 0-100
  concern: string;
  currentState: StressClassification | null; // not persisted — resets on app open
}

interface AppStateContextValue extends AppState {
  setOnboarded: (v: boolean) => void;
  setTheme: (v: 'dark' | 'light') => void;
  setSensitivity: (v: 1 | 2 | 3 | 4 | 5) => void;
  setGhostMode: (v: boolean) => void;
  setShieldMode: (v: boolean) => void;
  setNotificationStyle: (v: 'gentle' | 'direct' | 'off') => void;
  setCompletedWins: (v: string[]) => void;
  setPlantGrowth: (v: number) => void;
  setConcern: (v: string) => void;
  setCurrentState: (v: StressClassification | null) => void;
}

const defaultState: AppState = {
  onboarded: false,
  theme: 'dark',
  sensitivity: 3,
  ghostMode: false,
  shieldMode: false,
  notificationStyle: 'gentle',
  completedWins: [],
  plantGrowth: 0,
  concern: '',
  currentState: null,
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [loaded, setLoaded] = useState(false);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Partial<AppState>;
          setState((prev) => ({ ...prev, ...saved, currentState: null }));
          setColorScheme(saved.theme ?? 'dark');
        } catch {
          // corrupted storage — use defaults
        }
      }
      setLoaded(true);
    });
  }, []);

  const persist = (patch: Partial<AppState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      const { currentState: _cs, ...toSave } = next;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      return next;
    });
  };

  if (!loaded) return null;

  const value: AppStateContextValue = {
    ...state,
    setOnboarded: (v) => persist({ onboarded: v }),
    setTheme: (v) => {
      setColorScheme(v);
      persist({ theme: v });
    },
    setSensitivity: (v) => persist({ sensitivity: v }),
    setGhostMode: (v) => persist({ ghostMode: v }),
    setShieldMode: (v) => persist({ shieldMode: v }),
    setNotificationStyle: (v) => persist({ notificationStyle: v }),
    setCompletedWins: (v) => persist({ completedWins: v }),
    setPlantGrowth: (v) => persist({ plantGrowth: v }),
    setConcern: (v) => persist({ concern: v }),
    setCurrentState: (v) => setState((prev) => ({ ...prev, currentState: v })),
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
