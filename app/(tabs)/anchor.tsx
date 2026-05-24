import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useAppState } from '../../lib/app-state';
import { ANCHOR_TASKS } from '../../lib/anchor-tasks';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradientCard } from '../../components/ui/GradientCard';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { dark } from '../../theme/colors';

const PLANT_STAGES = ['🌱', '🌿', '🍀', '🌳', '🌲'];

function plantEmoji(growth: number) {
  const idx = Math.floor((growth / 100) * (PLANT_STAGES.length - 1));
  return PLANT_STAGES[Math.min(idx, PLANT_STAGES.length - 1)];
}

export default function AnchorScreen() {
  const [completedToday, setCompletedToday] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const router = useRouter();
  const { plantGrowth, completedWins, setPlantGrowth, setCompletedWins, ghostMode } = useAppState();

  const handleComplete = async (id: string, deepLink?: string) => {
    if (completedToday.has(id)) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCompletedToday((prev) => new Set([...prev, id]));
    const newWins = [...completedWins, id];
    setCompletedWins(newWins);
    setPlantGrowth(Math.min(100, plantGrowth + 8));
    if (deepLink) router.push(deepLink as any);
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{ghostMode ? 'Daily Tasks' : 'Anchor'}</Text>
        <Text style={styles.subtitle}>Small actions that ground your day</Text>

        {/* Plant growth card */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <GradientCard style={styles.plantCard}>
            <Text style={styles.plantEmoji}>{plantEmoji(plantGrowth)}</Text>
            <View style={styles.plantInfo}>
              <Text style={styles.plantLabel}>Growth</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${plantGrowth}%` }]} />
              </View>
              <Text style={styles.plantPercent}>{plantGrowth}% of journey</Text>
            </View>
          </GradientCard>
        </Animated.View>

        {/* Tasks */}
        {ANCHOR_TASKS.map((task, i) => {
          const done = completedToday.has(task.id);
          return (
            <Animated.View key={task.id} entering={FadeInDown.delay(60 + i * 40).duration(400)}>
              <TouchableOpacity onPress={() => handleComplete(task.id, task.deepLink)} disabled={done}>
                <GlassCard style={[styles.taskCard, done && styles.taskCardDone]}>
                  <Text style={styles.taskIcon}>{task.icon}</Text>
                  <View style={styles.taskInfo}>
                    <Text style={[styles.taskLabel, done && styles.taskLabelDone]}>{task.label}</Text>
                    <Text style={styles.taskDesc}>{task.description}</Text>
                  </View>
                  <Text style={styles.taskCheck}>{done ? '✓' : '○'}</Text>
                </GlassCard>
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* Nudge */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)}>
          <GlassCard style={styles.nudgeCard}>
            <Text style={styles.nudgeTitle}>Your nudge</Text>
            <TextInput
              style={styles.nudgeInput}
              value={note}
              onChangeText={setNote}
              placeholder="What do you need to hear today?"
              placeholderTextColor={dark.mutedForeground}
              multiline
            />
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 8 },
  plantCard: { padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  plantEmoji: { fontSize: 48 },
  plantInfo: { flex: 1, gap: 6 },
  plantLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.6)', letterSpacing: 0.8, textTransform: 'uppercase' },
  progressBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
  plantPercent: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  taskCard: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  taskCardDone: { opacity: 0.5 },
  taskIcon: { fontSize: 28 },
  taskInfo: { flex: 1 },
  taskLabel: { fontSize: 14, fontWeight: '600', color: dark.foreground },
  taskLabelDone: { textDecorationLine: 'line-through', color: dark.mutedForeground },
  taskDesc: { fontSize: 12, color: dark.mutedForeground, marginTop: 2 },
  taskCheck: { fontSize: 18, color: dark.primary, fontWeight: '700' },
  nudgeCard: { padding: 18, gap: 10, marginTop: 8 },
  nudgeTitle: { fontSize: 13, fontWeight: '700', color: dark.foreground },
  nudgeInput: { color: dark.foreground, fontSize: 14, lineHeight: 22, minHeight: 60 },
});
