import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  FadeInDown, FadeIn, useSharedValue, withSpring, useAnimatedStyle,
  withRepeat, withTiming, withSequence,
} from 'react-native-reanimated';
import { ArrowLeft, Play, Pause, RotateCcw, Wind, Droplets, Footprints, Zap } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

interface CopingCard {
  id: string;
  Icon: typeof Wind;
  title: string;
  desc: string;
  duration: number;
  steps: string[];
  color: string;
  glow: string;
  bg: string;
}

const COPING_CARDS: CopingCard[] = [
  {
    id: 'box-breathing',
    Icon: Wind,
    title: '2-min Box Breathing',
    desc: 'Breathe in 4s · hold 4s · out 4s · hold 4s. Resets your nervous system.',
    duration: 120,
    steps: ['Breathe in… 4 seconds', 'Hold… 4 seconds', 'Breathe out… 4 seconds', 'Hold… 4 seconds'],
    color: '#8b5cf6',
    glow: 'rgba(139,92,246,0.45)',
    bg: 'rgba(139,92,246,0.14)',
  },
  {
    id: 'cold-water',
    Icon: Droplets,
    title: 'Cold Water Splash',
    desc: 'Splash cold water on your face and wrists to calm your heart rate fast.',
    duration: 60,
    steps: ['Go to a sink', 'Splash cold water on face', 'Hold cold water on wrists', 'Take a slow breath'],
    color: '#4361ee',
    glow: 'rgba(67,97,238,0.45)',
    bg: 'rgba(67,97,238,0.14)',
  },
  {
    id: 'walk',
    Icon: Footprints,
    title: '5-minute Walk',
    desc: 'Walk slowly and notice your feet touching the ground. Gentle movement helps.',
    duration: 300,
    steps: ['Stand up slowly', 'Walk at a gentle pace', 'Feel each footstep', 'Notice your surroundings'],
    color: '#9d4edd',
    glow: 'rgba(157,78,221,0.45)',
    bg: 'rgba(157,78,221,0.14)',
  },
];

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function ActiveCard({ card, onClose, c, styles }: { card: CopingCard; onClose: () => void; c: ColorScheme; styles: ReturnType<typeof makeStyles> }) {
  const [seconds, setSeconds] = useState(card.duration);
  const [running, setRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stepRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stepDuration = Math.floor((card.duration / card.steps.length) * 1000);

  const clearTimers = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (stepRef.current) { clearInterval(stepRef.current); stepRef.current = null; }
  };

  useEffect(() => {
    if (!running) { clearTimers(); return; }
    timerRef.current = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) { setRunning(false); return 0; }
        return s - 1;
      });
    }, 1000);
    stepRef.current = setInterval(() => {
      setStepIndex(i => (i + 1) % card.steps.length);
    }, stepDuration);
    return clearTimers;
  }, [running]);

  useEffect(() => () => clearTimers(), []);

  const reset = () => {
    clearTimers();
    setRunning(false);
    setSeconds(card.duration);
    setStepIndex(0);
  };

  // Pulse ring animation
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (running) {
      pulse.value = withRepeat(withSequence(
        withTiming(1.08, { duration: 800 }),
        withTiming(1, { duration: 800 }),
      ), -1, false);
    } else {
      pulse.value = withTiming(1, { duration: 300 });
    }
  }, [running]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const done = seconds === 0;

  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.activeCard}>
      <LinearGradient
        colors={['transparent', card.glow]}
        start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
      />

      {/* Card header */}
      <View style={styles.activeCardHeader}>
        <View style={[styles.iconBox, { backgroundColor: card.bg }]}>
          <card.Icon size={20} color={card.color} />
        </View>
        <Text style={[styles.activeCardTitle, { color: c.foreground }]}>{card.title}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>Close</Text>
        </TouchableOpacity>
      </View>

      {/* Timer */}
      <View style={styles.timerSection}>
        <Animated.View style={[styles.timerRing, { borderColor: card.color + '55' }, pulseStyle]}>
          <View style={[styles.timerInner, { borderColor: card.color }]}>
            <Text style={[styles.timerText, { color: card.color }]}>
              {done ? '✓' : formatTime(seconds)}
            </Text>
            {done && <Text style={[styles.timerDoneLabel, { color: card.color }]}>Done!</Text>}
          </View>
        </Animated.View>
      </View>

      {/* Current step */}
      {!done && (
        <Animated.View key={stepIndex} entering={FadeIn.duration(400)} style={styles.stepBox}>
          <Text style={[styles.stepText, { color: c.foreground }]}>{card.steps[stepIndex]}</Text>
        </Animated.View>
      )}
      {done && (
        <View style={styles.stepBox}>
          <Text style={[styles.stepText, { color: c.mutedForeground }]}>Great work. Take a moment to notice how you feel.</Text>
        </View>
      )}

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity onPress={reset} activeOpacity={0.8} style={styles.controlBtn}>
          <RotateCcw size={20} color={c.mutedForeground} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setRunning(r => !r)}
          activeOpacity={0.85}
          style={[styles.playBtn, { backgroundColor: card.color }]}
        >
          {running
            ? <Pause size={26} color="#fff" />
            : <Play size={26} color="#fff" style={{ marginLeft: 3 }} />}
        </TouchableOpacity>
        <View style={styles.controlBtn} />
      </View>
    </Animated.View>
  );
}

function IdleCard({ card, onActivate, index, c, styles }: { card: CopingCard; onActivate: () => void; index: number; c: ColorScheme; styles: ReturnType<typeof makeStyles> }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      entering={FadeInDown.delay(100 + index * 80).duration(400)}
      style={animStyle}
    >
      <TouchableOpacity
        onPress={onActivate}
        onPressIn={() => { scale.value = withSpring(0.96, { damping: 14, stiffness: 280 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 280 }); }}
        activeOpacity={1}
        style={styles.idleCard}
      >
        <LinearGradient
          colors={['transparent', card.glow]}
          start={{ x: 0.5, y: 0.2 }} end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 22 }]}
        />
        <View style={[styles.iconBox, { backgroundColor: card.bg }]}>
          <card.Icon size={24} color={card.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.idleTitle}>{card.title}</Text>
          <Text style={styles.idleDesc}>{card.desc}</Text>
        </View>
        <View style={[styles.startChip, { backgroundColor: card.bg, borderColor: card.color + '44' }]}>
          <Play size={10} color={card.color} style={{ marginLeft: 1 }} />
          <Text style={[styles.startChipText, { color: card.color }]}>{formatTime(card.duration)}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function NudgeScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const activeCard = COPING_CARDS.find(c => c.id === activeId) ?? null;

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>The Nudge</Text>
          <Text style={styles.headerSub}>Quick coping exercises</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.delay(40).duration(400)}>
          <View style={styles.introBanner}>
            <Zap size={16} color={c.primary} />
            <Text style={styles.introBannerText}>
              Pick an exercise. Tap play and follow the steps. Even 60 seconds helps.
            </Text>
          </View>
        </Animated.View>

        {COPING_CARDS.map((card, i) =>
          activeId === card.id && activeCard ? (
            <Animated.View key={card.id} entering={FadeInDown.delay(80).duration(400)}>
              <ActiveCard
                card={activeCard}
                onClose={() => setActiveId(null)}
                c={c}
                styles={styles}
              />
            </Animated.View>
          ) : (
            <IdleCard
              key={card.id}
              card={card}
              onActivate={() => setActiveId(card.id)}
              index={i}
              c={c}
              styles={styles}
            />
          )
        )}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },

    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 8,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: c.foreground },
    headerSub: { fontSize: 11, color: c.mutedForeground },

    scroll: { paddingHorizontal: 20, paddingBottom: 32, gap: 12, paddingTop: 8 },

    introBanner: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: 'rgba(139,92,246,0.08)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
      borderRadius: 16, padding: 14, marginBottom: 4,
    },
    introBannerText: { flex: 1, fontSize: 13, color: c.mutedForeground, lineHeight: 19 },

    iconBox: {
      width: 48, height: 48, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center',
    },

    // Idle card
    idleCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 22, padding: 16,
      overflow: 'hidden',
    },
    idleTitle: { fontSize: 14, fontWeight: '600', color: c.foreground, marginBottom: 3 },
    idleDesc: { fontSize: 12, color: c.mutedForeground, lineHeight: 17 },
    startChip: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      paddingHorizontal: 10, paddingVertical: 6,
      borderRadius: 10, borderWidth: 1,
    },
    startChipText: { fontSize: 11, fontWeight: '700' },

    // Active card
    activeCard: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 20,
      overflow: 'hidden', gap: 16,
    },
    activeCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    activeCardTitle: { flex: 1, fontSize: 15, fontWeight: '600' },
    closeBtn: { paddingHorizontal: 10, paddingVertical: 4 },
    closeBtnText: { fontSize: 12, color: c.mutedForeground, fontWeight: '500' },

    timerSection: { alignItems: 'center', paddingVertical: 8 },
    timerRing: {
      width: 120, height: 120, borderRadius: 60,
      borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    },
    timerInner: {
      width: 96, height: 96, borderRadius: 48,
      borderWidth: 3, alignItems: 'center', justifyContent: 'center',
    },
    timerText: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
    timerDoneLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },

    stepBox: {
      backgroundColor: 'rgba(255,255,255,0.04)',
      borderRadius: 14, padding: 14,
      alignItems: 'center',
    },
    stepText: { fontSize: 15, fontWeight: '500', textAlign: 'center', lineHeight: 22 },

    controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
    controlBtn: {
      width: 48, height: 48, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    playBtn: {
      width: 68, height: 68, borderRadius: 34,
      alignItems: 'center', justifyContent: 'center',
    },
  });
}
