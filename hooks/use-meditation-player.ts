import { useState, useEffect, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import { supabase } from '../lib/supabase';

export type PlayerState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export function useMeditationPlayer(meditationId: string | null) {
  const [playerState, setPlayerState] = useState<PlayerState>('idle');
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const soundRef = useRef<Audio.Sound | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearInterval_ = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const unload = useCallback(async () => {
    clearInterval_();
    if (soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
    setPlayerState('idle');
    setPositionMs(0);
    setDurationMs(0);
  }, []);

  useEffect(() => {
    return () => {
      unload();
    };
  }, [unload]);

  const load = useCallback(async (id: string) => {
    await unload();
    setPlayerState('loading');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const resp = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/meditation-audio`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id }),
        },
      );

      if (!resp.ok) throw new Error('No audio URL');
      const { url } = await resp.json();
      if (!url) throw new Error('No audio URL');

      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true });
      const { sound } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: false });
      soundRef.current = sound;

      const status = await sound.getStatusAsync();
      if (status.isLoaded) setDurationMs(status.durationMillis ?? 0);

      setPlayerState('paused');
    } catch {
      setPlayerState('error');
    }
  }, [unload]);

  const play = useCallback(async () => {
    if (!soundRef.current) return;
    await soundRef.current.playAsync();
    setPlayerState('playing');
    intervalRef.current = setInterval(async () => {
      const status = await soundRef.current?.getStatusAsync();
      if (status?.isLoaded) {
        setPositionMs(status.positionMillis);
        if (status.didJustFinish) {
          clearInterval_();
          setPlayerState('paused');
          setPositionMs(0);
          await soundRef.current?.setPositionAsync(0);
        }
      }
    }, 500);
  }, []);

  const pause = useCallback(async () => {
    clearInterval_();
    await soundRef.current?.pauseAsync();
    setPlayerState('paused');
  }, []);

  const seek = useCallback(async (ms: number) => {
    await soundRef.current?.setPositionAsync(ms);
    setPositionMs(ms);
  }, []);

  return { playerState, positionMs, durationMs, load, play, pause, seek, unload };
}
