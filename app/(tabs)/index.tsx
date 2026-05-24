import { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppState } from '../../lib/app-state';
import { useProfile } from '../../hooks/use-profile';
import { classifyState, generateMockSnapshot } from '../../lib/stress-engine';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradientCard } from '../../components/ui/GradientCard';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { dark } from '../../theme/colors';

const STATE_CONFIG = {
  panic:    { color: dark.amber,   label: 'High Stress',  emoji: '⚡' },
  anxiety:  { color: dark.accent,  label: 'Anxious',      emoji: '🌊' },
  depression: { color: dark.secondary, label: 'Low Mood', emoji: '🌧️' },
  baseline: { color: dark.teal,    label: 'Balanced',     emoji: '🌿' },
};

const RECOMMENDATIONS = {
  panic:      [{ label: 'Open Shield', icon: '🛡️', route: '/shield' }, { label: 'Safety Resources', icon: '🆘', route: '/safety' }],
  anxiety:    [{ label: 'Breathe with Shield', icon: '🛡️', route: '/shield' }, { label: 'Scan My Vibe', icon: '📡', route: '/vibescan' }],
  depression: [{ label: 'Daily Anchor', icon: '🌱', route: '/(tabs)/anchor' }, { label: 'Meditations', icon: '🎧', route: '/meditations' }],
  baseline:   [{ label: 'Scan My Vibe', icon: '📡', route: '/vibescan' }, { label: 'Meditations', icon: '🎧', route: '/meditations' }],
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const { currentState, setCurrentState, ghostMode, sensitivity } = useAppState();
  const { firstName } = useProfile();

  useEffect(() => {
    if (!currentState) {
      setCurrentState(classifyState(generateMockSnapshot(), sensitivity));
    }
  }, []);

  const stateKey = currentState?.state ?? 'baseline';
  const config = STATE_CONFIG[stateKey];
  const recs = RECOMMENDATIONS[stateKey];

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Animated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.name}>{ghostMode ? 'Welcome' : firstName}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/settings')} style={styles.settingsBtn}>
            <Text style={{ fontSize: 20 }}>⚙️</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <GradientCard style={styles.stateCard}>
            <View style={styles.stateRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.stateEmojiLabel}>{config.emoji} {config.label}</Text>
                <Text style={styles.stateDesc}>{currentState?.description ?? "You're in a good place."}</Text>
              </View>
              <View style={styles.gauge}>
                <Text style={styles.gaugeNum}>{currentState?.wellnessPercentage ?? 80}%</Text>
                <Text style={styles.gaugeLabel}>wellness</Text>
              </View>
            </View>
          </GradientCard>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <PremiumButton label="📡  Scan My Vibe" onPress={() => router.push('/vibescan')} style={styles.scanBtn} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(400)}>
          <Text style={styles.sectionLabel}>Suggested for you</Text>
          <View style={styles.grid}>
            {recs.map((rec) => (
              <TouchableOpacity key={rec.route} onPress={() => router.push(rec.route as any)} style={styles.gridItem}>
                <GlassCard style={styles.gridCard}>
                  <Text style={{ fontSize: 26, marginBottom: 6 }}>{rec.icon}</Text>
                  <Text style={styles.gridLabel}>{rec.label}</Text>
                </GlassCard>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <Text style={styles.sectionLabel}>Quick access</Text>
          <View style={styles.grid}>
            {[
              { label: 'Shield', icon: '🛡️', route: '/shield' },
              { label: 'Anchor', icon: '🌱', route: '/(tabs)/anchor' },
              { label: 'Meditations', icon: '🎧', route: '/meditations' },
              { label: 'Safety', icon: '🆘', route: '/safety' },
            ].map((item) => (
              <TouchableOpacity key={item.route} onPress={() => router.push(item.route as any)} style={styles.gridItem}>
                <GlassCard style={styles.gridCard}>
                  <Text style={{ fontSize: 26, marginBottom: 6 }}>{item.icon}</Text>
                  <Text style={styles.gridLabel}>{item.label}</Text>
                </GlassCard>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { fontSize: 12, color: dark.mutedForeground, fontWeight: '500' },
  name: { fontSize: 26, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  settingsBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: dark.card, alignItems: 'center', justifyContent: 'center' },
  stateCard: { padding: 20 },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stateEmojiLabel: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 6 },
  stateDesc: { fontSize: 12, color: 'rgba(255,255,255,0.7)', lineHeight: 18 },
  gauge: { alignItems: 'center' },
  gaugeNum: { fontSize: 22, fontWeight: '800', color: '#fff' },
  gaugeLabel: { fontSize: 9, color: 'rgba(255,255,255,0.6)', fontWeight: '600', letterSpacing: 0.5 },
  scanBtn: { width: '100%' },
  sectionLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5, color: dark.mutedForeground },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { width: '46%' },
  gridCard: { padding: 16, alignItems: 'center', minHeight: 90, justifyContent: 'center' },
  gridLabel: { fontSize: 12, fontWeight: '600', color: dark.foreground, textAlign: 'center' },
});
