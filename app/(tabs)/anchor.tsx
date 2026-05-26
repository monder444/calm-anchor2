import { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  FadeInDown, FadeOut,
  useSharedValue, withRepeat, withTiming, withSequence,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Sprout, Check, Wind, Music, Sun, Droplets, Heart, Headphones,
  Settings, EyeOff, Eye,
  type LucideIcon,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../../lib/app-state';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

// ─── Constants ────────────────────────────────────────────────────────────────

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const TASKS: { id: string; icon: LucideIcon; label: string; desc: string }[] = [
  { id: 'breathe',   icon: Wind,       label: 'Take 5 deep breaths',     desc: 'Slow and steady' },
  { id: 'water',     icon: Droplets,   label: 'Drink a glass of water',  desc: 'Hydration helps everything' },
  { id: 'sunlight',  icon: Sun,        label: '1-minute sunlight',        desc: 'Step near a window or outside' },
  { id: 'song',      icon: Music,      label: 'Listen to 1 upbeat song',  desc: 'Music can shift your energy' },
  { id: 'gratitude', icon: Heart,      label: 'Name 1 good thing today',  desc: 'Even the smallest counts' },
  { id: 'meditate',  icon: Headphones, label: 'Meditate for 10 minutes',  desc: 'Sit quietly and breathe' },
  { id: 'sprout',    icon: Sprout,     label: "Write tomorrow's 1% win",  desc: 'Plan ahead, however small' },
];

const TOAST_MSGS = [
  "Nice, that's 1% better.",
  "One small win. It counts.",
  "That one matters.",
  "Every bit helps.",
  "Progress, not perfection.",
  "Keep going, gently.",
];

const HIDDEN_KEY = 'anchor_hidden_tasks';

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function AnchorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { plantGrowth, completedWins, setPlantGrowth, setCompletedWins, ghostMode } = useAppState();

  const [completedToday, setCompletedToday] = useState<Set<string>>(new Set());
  const [hiddenToday, setHiddenToday]       = useState<Set<string>>(new Set());
  const [toastText, setToastText]           = useState('');

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const winIndexRef   = useRef(completedWins.length);

  const c      = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  // ── Animations ───────────────────────────────────────────────────────────────

  const floatY           = useSharedValue(0);
  const plantPulse       = useSharedValue(1);
  const plantGlowOpacity = useSharedValue(0);
  // Flex-based progress bar: 4–100 range shared between fill and spacer
  const progressAnim     = useSharedValue(Math.max(4, plantGrowth));
  const toastOpacity     = useSharedValue(0);
  const toastY           = useSharedValue(10);

  useEffect(() => {
    floatY.value = withRepeat(withTiming(-6, { duration: 1600 }), -1, true);
  }, []);

  // Load today's hidden tasks (auto-resets the next calendar day)
  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_KEY).then(raw => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed.date === getTodayStr()) {
          setHiddenToday(new Set(parsed.ids as string[]));
        }
      } catch {}
    });
  }, []);

  const floatStyle         = useAnimatedStyle(() => ({ transform: [{ translateY: floatY.value }] }));
  const plantPulseStyle    = useAnimatedStyle(() => ({ transform: [{ scale: plantPulse.value }] }));
  const plantGlowStyle     = useAnimatedStyle(() => ({ opacity: plantGlowOpacity.value }));
  const progressFillStyle  = useAnimatedStyle(() => ({ flex: progressAnim.value }));
  const progressSpacerStyle = useAnimatedStyle(() => ({ flex: Math.max(0, 100 - progressAnim.value) }));
  const toastStyle         = useAnimatedStyle(() => ({
    opacity: toastOpacity.value,
    transform: [{ translateY: toastY.value }],
  }));

  // ── Toast helper ─────────────────────────────────────────────────────────────

  const triggerToast = (msg: string) => {
    setToastText(msg);
    toastOpacity.value = withTiming(1, { duration: 250 });
    toastY.value       = withTiming(0, { duration: 250 });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      toastOpacity.value = withTiming(0, { duration: 400 });
      toastY.value       = withTiming(10, { duration: 400 });
    }, 2600);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleComplete = async (task: typeof TASKS[0]) => {
    if (completedToday.has(task.id)) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    setCompletedToday(prev => new Set([...prev, task.id]));
    const newWins = [...completedWins, task.id];
    setCompletedWins(newWins);
    winIndexRef.current = newWins.length;

    const newGrowth = Math.min(100, plantGrowth + 8);
    setPlantGrowth(newGrowth);

    // Smooth progress bar increase
    progressAnim.value = withTiming(Math.max(4, newGrowth), { duration: 700 });

    // Gentle plant pulse + brief glow
    plantPulse.value = withSequence(
      withTiming(1.18, { duration: 180 }),
      withTiming(1.0,  { duration: 380 }),
    );
    plantGlowOpacity.value = withSequence(
      withTiming(1,    { duration: 150 }),
      withTiming(0,    { duration: 1000 }),
    );

    triggerToast(TOAST_MSGS[newWins.length % TOAST_MSGS.length]);
  };

  const handleHide = async (taskId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newHidden = new Set([...hiddenToday, taskId]);
    setHiddenToday(newHidden);
    await AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify({
      date: getTodayStr(),
      ids: Array.from(newHidden),
    }));
  };

  const handleRestoreAll = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setHiddenToday(new Set());
    await AsyncStorage.removeItem(HIDDEN_KEY);
  };

  const visibleTasks = TASKS.filter(t => !hiddenToday.has(t.id));
  const hiddenCount  = hiddenToday.size;

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{ghostMode ? 'Daily Tasks' : 'The Anchor'}</Text>
            <Text style={styles.subtitle}>1% Wins — small steps count</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings' as any)}
            activeOpacity={0.7}
            style={styles.settingsBtn}
          >
            <Settings size={20} color={c.mutedForeground} />
          </TouchableOpacity>
        </Animated.View>

        {/* Growth card */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <View style={styles.growthCard}>

            {/* Plant + glow */}
            <View style={styles.plantWrap}>
              <Animated.View style={[styles.plantGlow, plantGlowStyle]} />
              <Animated.View style={[floatStyle, plantPulseStyle]}>
                <Sprout size={48} color={c.primary} />
              </Animated.View>
            </View>

            {/* Progress */}
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.growthLabel}>Your growth</Text>
              <View style={styles.progressTrack}>
                {/* Animated fill (flex proportion) */}
                <Animated.View style={[styles.progressFillWrap, progressFillStyle]}>
                  <LinearGradient
                    colors={['#8b5cf6', '#9d4edd']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
                {/* Spacer takes remaining flex */}
                <Animated.View style={progressSpacerStyle} />
              </View>
              <Text style={styles.growthSub}>{completedWins.length} wins completed</Text>
            </View>

          </View>
        </Animated.View>

        {/* Section label */}
        <Text style={styles.sectionLabel}>Today's Micro-Tasks</Text>

        {/* Task list */}
        {visibleTasks.map((task, i) => {
          const done = completedToday.has(task.id);
          return (
            <Animated.View
              key={task.id}
              entering={FadeInDown.delay(80 + i * 50).duration(400)}
              exiting={FadeOut.duration(220)}
            >
              <View style={[styles.taskRow, done && styles.taskRowDone]}>

                {/* Main tap area */}
                <TouchableOpacity
                  onPress={() => handleComplete(task)}
                  activeOpacity={0.8}
                  style={styles.taskPressable}
                >
                  <View style={[styles.taskIconBox, done && styles.taskIconBoxDone]}>
                    {done
                      ? <Check size={20} color={c.primary} />
                      : <task.icon size={20} color={c.mutedForeground} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.taskLabel, done && styles.taskLabelDone]}>{task.label}</Text>
                    <Text style={styles.taskDesc}>{task.desc}</Text>
                  </View>
                </TouchableOpacity>

                {/* Hide button — only on incomplete tasks */}
                {!done && (
                  <TouchableOpacity
                    onPress={() => handleHide(task.id)}
                    activeOpacity={0.6}
                    style={styles.hideBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <EyeOff size={14} color={c.mutedForeground} />
                  </TouchableOpacity>
                )}

              </View>
            </Animated.View>
          );
        })}

        {/* Restore hidden tasks */}
        {hiddenCount > 0 && (
          <Animated.View entering={FadeInDown.duration(300)}>
            <TouchableOpacity onPress={handleRestoreAll} activeOpacity={0.7} style={styles.restoreRow}>
              <Eye size={14} color={c.mutedForeground} />
              <Text style={styles.restoreText}>
                Restore {hiddenCount} hidden task{hiddenCount > 1 ? 's' : ''}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}

      </ScrollView>

      {/* Completion toast — non-blocking, floats above tab bar */}
      <Animated.View
        pointerEvents="none"
        style={[styles.toast, { bottom: insets.bottom + 88 }, toastStyle]}
      >
        <Sprout size={13} color={c.primary} />
        <Text style={styles.toastText}>{toastText}</Text>
      </Animated.View>

    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 14 },

    header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    title: { fontSize: 26, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
    subtitle: { fontSize: 13, color: c.mutedForeground, marginTop: 4 },
    settingsBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },

    // Growth card
    growthCard: {
      flexDirection: 'row', alignItems: 'center', gap: 20,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 20,
    },
    plantWrap: {
      width: 68, height: 68,
      alignItems: 'center', justifyContent: 'center',
    },
    plantGlow: {
      position: 'absolute',
      width: 68, height: 68, borderRadius: 34,
      backgroundColor: 'rgba(139,92,246,0.35)',
    },
    growthLabel: { fontSize: 12, color: c.mutedForeground, fontWeight: '500' },
    progressTrack: {
      height: 10, borderRadius: 5, overflow: 'hidden',
      flexDirection: 'row',
      backgroundColor: 'rgba(255,255,255,0.06)',
    },
    progressFillWrap: { height: '100%', borderRadius: 5 },
    growthSub: { fontSize: 11, color: c.mutedForeground },

    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginTop: 4,
    },

    // Task rows
    taskRow: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 18, overflow: 'hidden',
    },
    taskRowDone: { opacity: 0.45 },
    taskPressable: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      padding: 14, flex: 1,
    },
    taskIconBox: {
      width: 48, height: 48, borderRadius: 14,
      backgroundColor: c.card,
      alignItems: 'center', justifyContent: 'center',
    },
    taskIconBoxDone: { backgroundColor: 'rgba(139,92,246,0.15)' },
    taskLabel: { fontSize: 14, fontWeight: '600', color: c.foreground },
    taskLabelDone: { textDecorationLine: 'line-through', color: c.mutedForeground },
    taskDesc: { fontSize: 12, color: c.mutedForeground, marginTop: 2 },
    hideBtn: {
      paddingHorizontal: 16, paddingVertical: 16,
      alignItems: 'center', justifyContent: 'center',
    },

    // Restore row
    restoreRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      alignSelf: 'center',
      paddingHorizontal: 16, paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.04)',
      borderWidth: 1, borderColor: c.border,
    },
    restoreText: { fontSize: 12, color: c.mutedForeground, fontWeight: '500' },

    // Toast
    toast: {
      position: 'absolute',
      alignSelf: 'center',
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingHorizontal: 18, paddingVertical: 10,
      borderRadius: 20,
      backgroundColor: 'rgba(18,14,28,0.93)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
    },
    toastText: {
      fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.9)',
    },
  });
}
