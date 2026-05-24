import { useState, useCallback, useRef } from 'react';
import * as Speech from 'expo-speech';

// Voice recognition is available only in dev builds (requires @react-native-voice/voice native module).
// In Expo Go, we degrade gracefully — STT is disabled, TTS still works via expo-speech.
let Voice: typeof import('@react-native-voice/voice').default | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Voice = require('@react-native-voice/voice').default;
} catch {
  // Not available in Expo Go
}

export type SpeechState = 'idle' | 'listening' | 'speaking';

export function useSpeech() {
  const [state, setState] = useState<SpeechState>('idle');
  const [partial, setPartial] = useState('');
  const onResultRef = useRef<((text: string) => void) | null>(null);

  const speak = useCallback((text: string) => {
    Speech.stop();
    setState('speaking');
    Speech.speak(text, {
      rate: 0.9,
      onDone: () => setState('idle'),
      onStopped: () => setState('idle'),
      onError: () => setState('idle'),
    });
  }, []);

  const stopSpeaking = useCallback(() => {
    Speech.stop();
    setState('idle');
  }, []);

  const startListening = useCallback((onResult: (text: string) => void) => {
    if (!Voice) {
      // Graceful degradation — STT unavailable in Expo Go
      return;
    }
    onResultRef.current = onResult;
    setPartial('');

    Voice.onSpeechResults = (e) => {
      const text = e.value?.[0] ?? '';
      if (text) {
        onResultRef.current?.(text);
        setState('idle');
        setPartial('');
      }
    };

    Voice.onSpeechPartialResults = (e) => {
      setPartial(e.value?.[0] ?? '');
    };

    Voice.onSpeechError = () => {
      setState('idle');
      setPartial('');
    };

    Voice.start('en-US').catch(() => setState('idle'));
    setState('listening');
  }, []);

  const stopListening = useCallback(() => {
    Voice?.stop().catch(() => {});
    setState('idle');
    setPartial('');
  }, []);

  const sttAvailable = Voice !== null;

  return { state, partial, sttAvailable, speak, stopSpeaking, startListening, stopListening };
}
