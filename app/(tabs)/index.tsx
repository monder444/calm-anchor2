import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Svg, Circle } from 'react-native-svg';
import {
  Shield, Scan, Sprout, Settings, Activity,
  Wind, Brain, Heart, Sun, type LucideIcon,
} from 'lucide-react-native';
import { useAppState } from '../../lib/app-state';
import { useProfile } from '../../hooks/use-profile';
import { classifyState, generateMockSnapshot, type MentalState } from '../../lib/stress-engine';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { dark } from '../../theme/colors';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const CATEGORY_CARDS = [
  { icon: Shield,  label: 'Panic Shield',  route: '/shield',       glow: 'rgba(245,158,11,0.35)',  iconColor: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  { icon: Scan,    label: 'VibeScan',      route: '/vibescan',     glow: 'rgba(139,92,246,0.35)',  iconColor: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  { icon: Brain,   label: 'Meditations',   route: '/meditations',  glow: 'rgba(157,78,221,0.35)',  iconColor: '#9d4edd', bg: 'rgba(157,78,221,0.12)' },
  { icon: Heart,   label: 'Mental Health', route: '/(tabs)/therapist', glow: 'rgba(67,97,238,0.35)', iconColor: '#4361ee', bg: 'rgba(67,97,238,0.12)' },
];

function getSuggestions(state: string): { icon: LucideIcon; label: string; desc: string; route: string }[] {
  switch (state) {
    case 'panic':    return [
      { icon: Shield, label: 'Activate Shield', desc: 'Immediate grounding support', route: '/shield' },
      { icon: Scan,   label: 'Run VibeScan',    desc: 'Check your stress markers',  route: '/vibescan' },
    ];
    case 'anxiety':  return [
      { icon: Wind,   label: '2-min Box Breathing', desc: 'Calm your nervous system', route: '/shield' },
      { icon: Scan,   label: 'Run VibeScan',         desc: 'Monitor your state',       route: '/vibescan' },
    ];
    case 'depression': return [
      { icon: Sprout, label: '1% Win',        desc: 'One small step forward', route: '/(tabs)/anchor' },
      { icon: Sun,    label: '1-min Sunlight', desc: 'A tiny dose of light',  route: '/(tabs)/anchor' },
    ];
    default: return [
      { icon: Scan,    label: 'Run VibeScan',         desc: 'Quick stress check',         route: '/vibescan' },
      { icon: Sprout,  label: 'Complete a 1% Win',    desc: 'Keep your streak going',     route: '/(tabs)/anchor' },
      { icon: Wind,    label: 'Box Breathing',         desc: '2-minute calm exercise',     route: '/shield' },
      { icon: Activity,label: 'Guided Meditations',   desc: '5–20 minute mindfulness',    route: '/meditations' },
    ];
  }
}

function WellnessCircle({ value }: { value: number }) {
  const size = 56;
  const r = 22;
  const circ = 2 * Math.PI * r;
  const progress = (value / 100) * circ;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={3} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r}
          stroke="#8b5cf6" strokeWidth={3} fill="none"
          strokeDasharray={`${progress} ${circ}`}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={styles.gaugeNum}>{value}%</Text>
    </View>
  );
}

function CategoryCard({ icon: Icon, label, route, glow, iconColor, bg }: typeof CATEGORY_CARDS[0]) {
  const router = useRouter();
  return (
    <TouchableOpacity onPress={() => router.push(route as any)} activeOpacity={0.8} style={styles.catCard}>
      {/* radial glow layer */}
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 24 }]}>
        <View style={[styles.catGlow, { backgroundColor: glow }]} />
      </View>
      <View style={[styles.catIconBox, { backgroundColor: bg }]}>
        <Icon size={32} color={iconColor} />
      </View>
      <Text style={styles.catLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { currentState, setCurrentState, ghostMode, completedWins, sensitivity } = useAppState();
  const { firstName, initials } = useProfile();

  useEffect(() => {
    if (!currentState) {
      setCurrentState(classifyState(generateMockSnapshot(), sensitivity));
    }
  }, []);

  const stateKey = currentState?.state ?? 'baseline';
  const wellness = currentState?.wellnessPercentage ?? 90;
  const suggestions = getSuggestions(stateKey);

  const STATE_LABELS: Record<MentalState, string> = {
    panic: 'High Alert',
    anxiety: 'Anxious',
    depression: 'Low Energy',
    baseline: 'Balanced',
  };

  const stateColor = {
    panic: dark.amber,
    anxiety: dark.accent,
    depression: dark.secondary,
    baseline: dark.primary,
  }[stateKey] ?? dark.primary;

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text style={styles.name}>{ghostMode ? 'Welcome' : firstName}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/settings')} style={styles.settingsBtn}>
            <Settings size={20} color={dark.mutedForeground} />
          </TouchableOpacity>
        </Animated.View>

        {/* State card */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <LinearGradient
            colors={['rgba(139,92,246,0.25)', 'rgba(67,97,238,0.15)', 'rgba(14,14,23,0)']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.stateCard}
          >
            <View style={styles.stateCardTop}>
              <Text style={styles.stateCardLabel}>{ghostMode ? 'Status' : 'Your Progress'}</Text>
              <Activity size={16} color={stateColor} />
            </View>
            <View style={styles.stateRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stateTitle, { color: stateColor }]}>
                  {STATE_LABELS[stateKey as MentalState] ?? 'Balanced'}
                </Text>
                <Text style={styles.stateDesc}>
                  {currentState?.description ?? "You're in a good place right now."}
                </Text>
              </View>
              <WellnessCircle value={wellness} />
            </View>
            <View style={styles.chips}>
              <View style={styles.chip}>
                <Sprout size={11} color={dark.primary} />
                <Text style={styles.chipText}>{completedWins.length} wins</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.grid}>
            {CATEGORY_CARDS.map((card) => (
              <CategoryCard key={card.route} {...card}
                label={ghostMode && card.label === 'Panic Shield' ? 'Quick Action'
                  : ghostMode && card.label === 'Mental Health' ? 'Journal'
                  : card.label}
              />
            ))}
          </View>
        </Animated.View>

        {/* Suggestions */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <Text style={styles.sectionTitle}>Suggested for You</Text>
          <View style={styles.suggestionList}>
            {suggestions.map((s, i) => (
              <TouchableOpacity key={i} onPress={() => router.push(s.route as any)} activeOpacity={0.8} style={styles.suggestionRow}>
                <View style={styles.suggestionIcon}>
                  <s.icon size={20} color={dark.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.suggestionLabel}>{s.label}</Text>
                  <Text style={styles.suggestionDesc}>{s.desc}</Text>
                </View>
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
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 24 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(139,92,246,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
  },
  avatarText: { color: dark.primary, fontWeight: '700', fontSize: 16 },
  greeting: { fontSize: 11, color: dark.mutedForeground, fontWeight: '500', letterSpacing: 0.3 },
  name: { fontSize: 22, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  settingsBtn: {
    width: 40, height: 40, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: dark.border,
    alignItems: 'center', justifyContent: 'center',
  },

  stateCard: {
    borderRadius: 24, padding: 20,
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    backgroundColor: 'rgba(139,92,246,0.06)',
  },
  stateCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  stateCardLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: 'rgba(232,234,240,0.6)', textTransform: 'uppercase' },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stateTitle: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  stateDesc: { fontSize: 12, color: dark.mutedForeground, lineHeight: 18 },
  gaugeNum: { fontSize: 11, fontWeight: '700', color: dark.foreground },
  chips: { flexDirection: 'row', gap: 16, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipText: { fontSize: 10, fontWeight: '600', color: dark.mutedForeground },

  sectionTitle: { fontSize: 13, fontWeight: '700', color: dark.foreground, marginBottom: 12 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catCard: {
    width: '47%', aspectRatio: 1, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    gap: 12, overflow: 'hidden',
  },
  catGlow: {
    position: 'absolute', bottom: -20, left: '10%', right: '10%', height: '70%', borderRadius: 100,
    opacity: 0.5,
  },
  catIconBox: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontSize: 12, fontWeight: '600', color: dark.foreground, textAlign: 'center' },

  suggestionList: { gap: 10 },
  suggestionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, padding: 14,
  },
  suggestionIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(139,92,246,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  suggestionLabel: { fontSize: 13, fontWeight: '600', color: dark.foreground },
  suggestionDesc: { fontSize: 11, color: dark.mutedForeground, marginTop: 2 },
});
