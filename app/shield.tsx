import { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  FadeIn, FadeOut, useSharedValue, withRepeat, withSequence, withTiming, useAnimatedStyle,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { X, Shield, Volume2, VolumeX } from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

const BRAVE_STEPS = [
  { text: "Hey… you're safe. This is just your body's alarm — it can't hurt you.", duration: 9000 },
  { text: "Let the feelings be there. Don't fight them. Let the wave rise gently.", duration: 9000 },
  { text: "Now breathe in with me… slowly… four seconds…", duration: 6000 },
  { text: "Hold it softly… four seconds…", duration: 5000 },
  { text: "And breathe out… nice and slow… six seconds…", duration: 7000 },
  { text: "Good. The wave is already passing. You're still here.", duration: 8000 },
  { text: "Feel your feet on the ground. You are anchored, right here.", duration: 8000 },
  { text: "One more gentle breath. You're doing so well.", duration: 7000 },
];

const GROUNDING_PROMPTS = [
  { text: "Look around. Find 3 blue objects and tap when ready.", action: "I found them" },
  { text: "Now find a square shape near you. Tap when you see it.", action: "I see it" },
  { text: "Touch something soft. Feel its texture. Tap when done.", action: "Done" },
  { text: "Listen carefully. What's the quietest sound you can hear?", action: "I hear it" },
  { text: "Take a slow breath. You are safe. You are here.", action: "I'm here" },
];

export default function ShieldScreen() {
  const router = useRouter();
  const { shieldMode } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const onExit = () => router.replace('/(tabs)' as any);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      {shieldMode === 'brave'
        ? <BraveMode onExit={onExit} />
        : <SafetyMode onExit={onExit} />}
    </View>
  );
}

function BraveMode({ onExit }: { onExit: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [heartbeatSpeed, setHeartbeatSpeed] = useState(0.8);
  const { voiceMuted, setVoiceMuted } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = BRAVE_STEPS[stepIndex];
  const done = stepIndex >= BRAVE_STEPS.length - 1;

  const scale1 = useSharedValue(1);
  const scale2 = useSharedValue(1);

  useEffect(() => {
    scale1.value = withRepeat(
      withSequence(withTiming(1.1, { duration: heartbeatSpeed * 1000 }), withTiming(1, { duration: heartbeatSpeed * 1000 })),
      -1, false,
    );
    scale2.value = withRepeat(
      withSequence(withTiming(1.15, { duration: heartbeatSpeed * 1000 }), withTiming(1, { duration: heartbeatSpeed * 1000 })),
      -1, false,
    );
  }, [heartbeatSpeed]);

  useEffect(() => {
    if (!voiceMuted) Speech.speak(current.text, { rate: 0.85, pitch: 1.0 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    timerRef.current = setTimeout(() => {
      if (stepIndex < BRAVE_STEPS.length - 1) {
        setStepIndex(s => s + 1);
        setHeartbeatSpeed(prev => Math.min(2, prev + 0.15));
      }
    }, current.duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [stepIndex]);

  const handleExit = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    Speech.stop();
    onExit();
  };

  const outerStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale1.value }] }));
  const innerStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale2.value }] }));

  return (
    <View style={styles.center}>
      <TouchableOpacity
        onPress={() => { if (!voiceMuted) Speech.stop(); setVoiceMuted(!voiceMuted); }}
        style={styles.controlBtnLeft}
      >
        {voiceMuted
          ? <VolumeX size={20} color={c.mutedForeground} />
          : <Volume2 size={20} color={c.primary} />}
      </TouchableOpacity>

      <TouchableOpacity onPress={handleExit} style={styles.controlBtnRight}>
        <X size={22} color={c.mutedForeground} />
      </TouchableOpacity>

      <Animated.View style={[styles.outerCircle, outerStyle]}>
        <Animated.View style={[styles.innerCircle, innerStyle]}>
          <Shield size={40} color={c.amber} />
        </Animated.View>
      </Animated.View>

      <View style={styles.modeTag}>
        <Volume2 size={14} color={c.primary} />
        <Text style={styles.modeTagText}>BRAVE VOICE</Text>
      </View>

      <Animated.Text key={stepIndex} entering={FadeIn.duration(600)} exiting={FadeOut.duration(400)} style={styles.stepText}>
        {current.text}
      </Animated.Text>

      {done && (
        <Animated.View entering={FadeIn.delay(2000).duration(600)}>
          <TouchableOpacity onPress={handleExit} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>I Feel Better</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

function SafetyMode({ onExit }: { onExit: () => void }) {
  const [promptIndex, setPromptIndex] = useState(0);
  const { voiceMuted, setVoiceMuted } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const current = GROUNDING_PROMPTS[promptIndex];
  const done = promptIndex >= GROUNDING_PROMPTS.length;

  useEffect(() => {
    if (!done && !voiceMuted) Speech.speak(current.text, { rate: 0.85 });
    return () => { Speech.stop(); };
  }, [promptIndex, voiceMuted]);

  const handleExit = () => {
    Speech.stop();
    onExit();
  };

  const advance = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPromptIndex(p => p + 1);
  };

  return (
    <View style={styles.center}>
      <TouchableOpacity
        onPress={() => { Speech.stop(); setVoiceMuted(!voiceMuted); }}
        style={styles.controlBtnLeft}
      >
        {voiceMuted
          ? <VolumeX size={20} color={c.mutedForeground} />
          : <Volume2 size={20} color={c.primary} />}
      </TouchableOpacity>

      <TouchableOpacity onPress={handleExit} style={styles.controlBtnRight}>
        <X size={22} color={c.mutedForeground} />
      </TouchableOpacity>

      <View style={styles.modeTag}>
        <Shield size={14} color={c.primary} />
        <Text style={styles.modeTagText}>GROUNDING GUIDE</Text>
      </View>

      {!done ? (
        <>
          <Animated.Text key={promptIndex} entering={FadeIn.duration(600)} exiting={FadeOut.duration(400)} style={styles.stepText}>
            {current.text}
          </Animated.Text>
          <TouchableOpacity onPress={advance} style={styles.groundingBtn}>
            <Text style={styles.groundingBtnText}>{current.action}</Text>
          </TouchableOpacity>
          <Text style={styles.stepCounter}>
            Step {promptIndex + 1} of {GROUNDING_PROMPTS.length}
          </Text>
        </>
      ) : (
        <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: 'center' }}>
          <Text style={styles.waveEmoji}>🌊</Text>
          <Text style={styles.doneTitle}>The wave has passed</Text>
          <Text style={styles.doneSubtitle}>You stayed present. You did it.</Text>
          <TouchableOpacity onPress={handleExit} style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>Return Home</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },

    controlBtnLeft: {
      position: 'absolute', top: 56, left: 20,
      width: 48, height: 48, borderRadius: 16,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    controlBtnRight: {
      position: 'absolute', top: 56, right: 20,
      width: 48, height: 48, borderRadius: 16,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },

    outerCircle: {
      width: 144, height: 144, borderRadius: 72,
      backgroundColor: 'rgba(245,158,11,0.08)',
      borderWidth: 2, borderColor: 'rgba(245,158,11,0.2)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 48,
    },
    innerCircle: {
      width: 96, height: 96, borderRadius: 48,
      backgroundColor: 'rgba(245,158,11,0.12)',
      alignItems: 'center', justifyContent: 'center',
    },

    modeTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 },
    modeTagText: {
      fontSize: 11, fontWeight: '700', letterSpacing: 2,
      color: c.mutedForeground, textTransform: 'uppercase',
    },

    stepText: {
      fontSize: 20, fontWeight: '500', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold',
      textAlign: 'center', lineHeight: 32, letterSpacing: 0.3,
      marginBottom: 40,
    },

    groundingBtn: {
      width: '100%', maxWidth: 280, height: 76,
      borderRadius: 24, backgroundColor: 'rgba(139,92,246,0.12)',
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.25)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 20,
    },
    groundingBtnText: { fontSize: 20, fontWeight: '700', color: c.primary },
    stepCounter: { fontSize: 12, color: c.mutedForeground, fontWeight: '500' },

    waveEmoji: { fontSize: 56, marginBottom: 20 },
    doneTitle: { fontSize: 24, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 8 },
    doneSubtitle: { fontSize: 14, color: c.mutedForeground, marginBottom: 32, lineHeight: 22 },

    doneBtn: {
      height: 54, paddingHorizontal: 40,
      backgroundColor: c.primary, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center', marginTop: 8,
    },
    doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  });
}
