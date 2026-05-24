import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { dark } from '../theme/colors';

type Mode = 'menu' | 'breathing' | 'grounding';

// Breathing: 4s inhale, 7s hold, 8s exhale (4-7-8 technique)
const INHALE = 4000;
const HOLD = 7000;
const EXHALE = 8000;
const CYCLE = INHALE + HOLD + EXHALE;

type BreathPhase = 'inhale' | 'hold' | 'exhale';

const GROUNDING_STEPS = [
  { count: 5, sense: 'see', prompt: 'Name 5 things you can SEE right now. Look around slowly.' },
  { count: 4, sense: 'touch', prompt: 'Name 4 things you can TOUCH. Feel their texture.' },
  { count: 3, sense: 'hear', prompt: 'Name 3 things you can HEAR. Listen carefully.' },
  { count: 2, sense: 'smell', prompt: 'Name 2 things you can SMELL. Take a slow breath.' },
  { count: 1, sense: 'taste', prompt: 'Name 1 thing you can TASTE. Notice sensations in your mouth.' },
];

export default function Shield() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('menu');

  return (
    <View style={styles.root}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      {mode === 'menu' && <ShieldMenu onSelect={setMode} />}
      {mode === 'breathing' && <BreathingExercise onBack={() => setMode('menu')} />}
      {mode === 'grounding' && <GroundingExercise onBack={() => setMode('menu')} />}
    </View>
  );
}

function ShieldMenu({ onSelect }: { onSelect: (m: Mode) => void }) {
  return (
    <View style={styles.center}>
      <Text style={styles.shieldEmoji}>🛡️</Text>
      <Text style={styles.title}>Shield Mode</Text>
      <Text style={styles.subtitle}>Two grounding techniques to calm your nervous system</Text>

      <TouchableOpacity style={styles.menuCard} onPress={() => onSelect('breathing')}>
        <Text style={styles.menuCardEmoji}>🌬️</Text>
        <View style={styles.menuCardInfo}>
          <Text style={styles.menuCardTitle}>Brave Voice Breathing</Text>
          <Text style={styles.menuCardDesc}>4-7-8 breath cycle with guided audio</Text>
        </View>
        <Text style={styles.menuCardArrow}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuCard} onPress={() => onSelect('grounding')}>
        <Text style={styles.menuCardEmoji}>🧘</Text>
        <View style={styles.menuCardInfo}>
          <Text style={styles.menuCardTitle}>5-4-3-2-1 Grounding</Text>
          <Text style={styles.menuCardDesc}>Anchor to your senses, step by step</Text>
        </View>
        <Text style={styles.menuCardArrow}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

function BreathingExercise({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<BreathPhase>('inhale');
  const [cycles, setCycles] = useState(0);
  const [running, setRunning] = useState(false);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.4);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const phaseLabel = phase === 'inhale' ? 'Breathe In' : phase === 'hold' ? 'Hold' : 'Breathe Out';
  const phaseSeconds = phase === 'inhale' ? 4 : phase === 'hold' ? 7 : 8;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const runCycle = (startPhase: BreathPhase = 'inhale') => {
    // Inhale
    setPhase('inhale');
    scale.value = withTiming(1.5, { duration: INHALE, easing: Easing.inOut(Easing.ease) });
    opacity.value = withTiming(0.9, { duration: INHALE });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Speech.speak('Breathe in', { rate: 0.8, pitch: 1.0 });

    timerRef.current = setTimeout(() => {
      // Hold
      setPhase('hold');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Speech.speak('Hold', { rate: 0.8 });

      timerRef.current = setTimeout(() => {
        // Exhale
        setPhase('exhale');
        scale.value = withTiming(1, { duration: EXHALE, easing: Easing.inOut(Easing.ease) });
        opacity.value = withTiming(0.4, { duration: EXHALE });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Speech.speak('Breathe out', { rate: 0.8 });

        timerRef.current = setTimeout(() => {
          setCycles((c) => {
            const next = c + 1;
            if (next < 4) runCycle();
            else {
              setRunning(false);
              Speech.speak('Well done. Take a moment to notice how you feel.', { rate: 0.85 });
            }
            return next;
          });
        }, EXHALE);
      }, HOLD);
    }, INHALE);
  };

  const start = () => {
    setRunning(true);
    setCycles(0);
    runCycle();
  };

  const stop = () => {
    clearTimer();
    cancelAnimation(scale);
    cancelAnimation(opacity);
    Speech.stop();
    scale.value = withTiming(1, { duration: 400 });
    opacity.value = withTiming(0.4, { duration: 400 });
    setRunning(false);
    setPhase('inhale');
  };

  useEffect(() => () => { clearTimer(); Speech.stop(); }, []);

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={styles.center}>
      <Text style={styles.title}>4-7-8 Breathing</Text>
      <Text style={styles.subtitle}>4 cycles · Inhale 4s · Hold 7s · Exhale 8s</Text>

      <View style={styles.breathCircleWrap}>
        <Animated.View style={[styles.breathCircle, circleStyle]} />
        <View style={styles.breathInner}>
          <Text style={styles.breathPhaseLabel}>{phaseLabel}</Text>
          {running && <Text style={styles.breathSecs}>{phaseSeconds}s</Text>}
          {cycles > 0 && <Text style={styles.cycleCount}>{cycles}/4</Text>}
        </View>
      </View>

      {!running ? (
        <TouchableOpacity style={styles.primaryBtn} onPress={start}>
          <Text style={styles.primaryBtnText}>{cycles >= 4 ? 'Repeat' : 'Begin'}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.secondaryBtn} onPress={stop}>
          <Text style={styles.secondaryBtnText}>Stop</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.textBtn} onPress={onBack}>
        <Text style={styles.textBtnText}>← Choose another technique</Text>
      </TouchableOpacity>
    </View>
  );
}

function GroundingExercise({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);

  const current = GROUNDING_STEPS[step];

  const advance = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < GROUNDING_STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      setDone(true);
      Speech.speak('You are safe. You are present. Well done.', { rate: 0.85 });
    }
  };

  useEffect(() => {
    if (!done && current) {
      Speech.speak(current.prompt, { rate: 0.82 });
    }
    return () => { Speech.stop(); };
  }, [step, done]);

  if (done) {
    return (
      <View style={styles.center}>
        <Text style={styles.shieldEmoji}>✅</Text>
        <Text style={styles.title}>Well Done</Text>
        <Text style={styles.subtitle}>
          You've completed the grounding exercise. Take a moment to notice how you feel.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => { setDone(false); setStep(0); }}>
          <Text style={styles.primaryBtnText}>Repeat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.textBtn} onPress={onBack}>
          <Text style={styles.textBtnText}>← Choose another technique</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.groundingScroll}>
      <View style={styles.groundingProgress}>
        {GROUNDING_STEPS.map((s, i) => (
          <View
            key={s.sense}
            style={[styles.progressDot, i <= step && styles.progressDotActive]}
          />
        ))}
      </View>

      <Text style={styles.groundingCount}>{current.count}</Text>
      <Text style={styles.title}>Things you can {current.sense.toUpperCase()}</Text>
      <Text style={styles.groundingPrompt}>{current.prompt}</Text>

      <TouchableOpacity style={styles.primaryBtn} onPress={advance}>
        <Text style={styles.primaryBtnText}>
          {step < GROUNDING_STEPS.length - 1 ? 'Next →' : 'Finish'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.textBtn} onPress={onBack}>
        <Text style={styles.textBtnText}>← Choose another technique</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: dark.background },
  backBtn: { position: 'absolute', top: 52, left: 20, zIndex: 10 },
  backText: { color: dark.primary, fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  shieldEmoji: { fontSize: 64, marginBottom: 12 },
  title: { fontSize: 26, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 13, color: dark.mutedForeground, textAlign: 'center', lineHeight: 20, marginBottom: 32 },
  menuCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: dark.card, borderRadius: 18, padding: 18, marginBottom: 12,
    borderWidth: 1, borderColor: dark.border, width: '100%',
  },
  menuCardEmoji: { fontSize: 32 },
  menuCardInfo: { flex: 1 },
  menuCardTitle: { fontSize: 15, fontWeight: '700', color: dark.foreground, marginBottom: 3 },
  menuCardDesc: { fontSize: 12, color: dark.mutedForeground },
  menuCardArrow: { fontSize: 22, color: dark.primary },
  breathCircleWrap: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  breathCircle: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: dark.primary },
  breathInner: { alignItems: 'center', zIndex: 1 },
  breathPhaseLabel: { fontSize: 18, fontWeight: '700', color: '#fff', textShadowColor: '#00000060', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  breathSecs: { fontSize: 13, color: '#ffffffcc', marginTop: 2 },
  cycleCount: { fontSize: 11, color: '#ffffff88', marginTop: 4 },
  primaryBtn: { backgroundColor: dark.primary, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 36, marginBottom: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { borderWidth: 1, borderColor: dark.primary, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 36, marginBottom: 12 },
  secondaryBtnText: { color: dark.primary, fontWeight: '600', fontSize: 15 },
  textBtn: { paddingVertical: 8 },
  textBtnText: { color: dark.mutedForeground, fontSize: 13 },
  groundingScroll: { paddingTop: 100, paddingHorizontal: 28, paddingBottom: 40, alignItems: 'center' },
  groundingProgress: { flexDirection: 'row', gap: 8, marginBottom: 32 },
  progressDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: dark.muted },
  progressDotActive: { backgroundColor: dark.primary },
  groundingCount: { fontSize: 80, fontWeight: '700', color: dark.primary, lineHeight: 90 },
  groundingPrompt: { fontSize: 15, color: dark.mutedForeground, textAlign: 'center', lineHeight: 24, marginBottom: 32 },
});
