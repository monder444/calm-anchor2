import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeInDown, useSharedValue, withRepeat, withTiming, useAnimatedStyle } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  Sprout, Check, Wind, Music, Sun, Droplets, Heart, Headphones, Settings,
  type LucideIcon,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAppState } from '../../lib/app-state';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

const TASKS: { id: string; icon: LucideIcon; label: string; desc: string; nav?: string }[] = [
  { id: 'breathe',   icon: Wind,       label: 'Take 5 deep breaths',           desc: 'Slow and steady' },
  { id: 'water',     icon: Droplets,   label: 'Drink a glass of water',        desc: 'Hydration helps everything' },
  { id: 'sunlight',  icon: Sun,        label: '1-minute sunlight',             desc: 'Step near a window or outside' },
  { id: 'song',      icon: Music,      label: 'Listen to 1 upbeat song',       desc: 'Music can shift your energy' },
  { id: 'gratitude', icon: Heart,      label: 'Name 1 good thing today',       desc: 'Even the smallest counts' },
  { id: 'meditate',  icon: Headphones, label: 'Meditate for 10 minutes',        desc: 'Sit quietly and breathe' },
  { id: 'sprout',    icon: Sprout,     label: "Write tomorrow's 1% win",       desc: 'Plan ahead, however small' },
];

function FloatingPlant({ color }: { color: string }) {
  const ty = useSharedValue(0);
  ty.value = withRepeat(withTiming(-6, { duration: 1500 }), -1, true);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));
  return (
    <Animated.View style={anim}>
      <Sprout size={48} color={color} />
    </Animated.View>
  );
}

export default function AnchorScreen() {
  const router = useRouter();
  const { plantGrowth, completedWins, setPlantGrowth, setCompletedWins, ghostMode } = useAppState();
  const [completedToday, setCompletedToday] = useState<Set<string>>(new Set());
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const handleComplete = async (task: typeof TASKS[0]) => {
    if (completedToday.has(task.id)) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCompletedToday(prev => new Set([...prev, task.id]));
    setCompletedWins([...completedWins, task.id]);
    setPlantGrowth(Math.min(100, plantGrowth + 8));
  };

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
            <FloatingPlant color={c.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.growthLabel}>Your growth</Text>
              <View style={styles.progressTrack}>
                <LinearGradient
                  colors={['#8b5cf6', '#9d4edd']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={[styles.progressFill, { width: `${Math.max(4, plantGrowth)}%` }]}
                />
              </View>
              <Text style={styles.growthSub}>{completedWins.length} wins completed</Text>
            </View>
          </View>
        </Animated.View>

        {/* Section label */}
        <Text style={styles.sectionLabel}>Today's Micro-Tasks</Text>

        {/* Task list */}
        {TASKS.map((task, i) => {
          const done = completedToday.has(task.id);
          return (
            <Animated.View key={task.id} entering={FadeInDown.delay(80 + i * 50).duration(400)}>
              <TouchableOpacity
                onPress={() => handleComplete(task)}
                activeOpacity={0.8}
                style={[styles.taskRow, done && styles.taskRowDone]}
              >
                <View style={[styles.taskIconBox, done && styles.taskIconBoxDone]}>
                  {done
                    ? <Check size={20} color={c.primary} />
                    : <task.icon size={20} color={c.mutedForeground} />
                  }
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.taskLabel, done && styles.taskLabelDone]}>{task.label}</Text>
                  <Text style={styles.taskDesc}>{task.desc}</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          );
        })}

      </ScrollView>
    </View>
  );
}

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

    growthCard: {
      flexDirection: 'row', alignItems: 'center', gap: 20,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 20,
    },
    growthLabel: { fontSize: 12, color: c.mutedForeground, fontWeight: '500', marginBottom: 8 },
    progressTrack: { height: 10, backgroundColor: c.muted, borderRadius: 5, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 5 },
    growthSub: { fontSize: 11, color: c.mutedForeground, marginTop: 6 },

    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginTop: 4,
    },

    taskRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 18, padding: 14,
    },
    taskRowDone: { opacity: 0.5 },
    taskIconBox: {
      width: 48, height: 48, borderRadius: 14,
      backgroundColor: c.card,
      alignItems: 'center', justifyContent: 'center',
    },
    taskIconBoxDone: { backgroundColor: 'rgba(139,92,246,0.15)' },
    taskLabel: { fontSize: 14, fontWeight: '600', color: c.foreground },
    taskLabelDone: { textDecorationLine: 'line-through', color: c.mutedForeground },
    taskDesc: { fontSize: 12, color: c.mutedForeground, marginTop: 2 },
  });
}
