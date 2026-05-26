import { useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  FadeInDown, useSharedValue, withSpring, useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Svg, Circle } from 'react-native-svg';
import {
  Shield, Scan, Sprout, Settings, Activity,
  Wind, Brain, Heart, Sun, Zap, Watch, type LucideIcon,
} from 'lucide-react-native';
import { useAppState } from '../../lib/app-state';
import { classifyState, generateMockSnapshot, type MentalState } from '../../lib/stress-engine';
import { PROVIDERS, stressColor, formatLastSync } from '../../lib/wearable-service';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

const { width: SCREEN_W } = Dimensions.get('window');
const TILE_SIZE = (SCREEN_W - 40 - 12) / 2; // 40 = 2×20 padding, 12 = gap between tiles

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const CATEGORY_CARDS = [
  { icon: Shield,  label: 'Panic Shield',  route: '/shield',           glow: 'rgba(245,158,11,0.55)',  iconColor: '#f59e0b', bg: 'rgba(245,158,11,0.18)' },
  { icon: Scan,    label: 'VibeScan',      route: '/vibescan',         glow: 'rgba(139,92,246,0.55)',  iconColor: '#8b5cf6', bg: 'rgba(139,92,246,0.18)' },
  { icon: Brain,   label: 'Meditations',   route: '/meditations',      glow: 'rgba(157,78,221,0.55)',  iconColor: '#9d4edd', bg: 'rgba(157,78,221,0.18)' },
  { icon: Heart,   label: 'Mental Health', route: '/(tabs)/therapist', glow: 'rgba(67,97,238,0.55)',   iconColor: '#4361ee', bg: 'rgba(67,97,238,0.18)' },
];

function getSuggestions(state: string): { icon: LucideIcon; label: string; desc: string; route: string }[] {
  switch (state) {
    case 'panic':    return [
      { icon: Shield, label: 'Activate Shield',    desc: 'Immediate grounding support', route: '/shield' },
      { icon: Zap,    label: 'The Nudge',           desc: 'Box breathing or cold water',  route: '/nudge' },
      { icon: Scan,   label: 'Run VibeScan',        desc: 'Check your stress markers',    route: '/vibescan' },
    ];
    case 'anxiety':  return [
      { icon: Zap,    label: 'The Nudge',           desc: 'Quick coping exercises',        route: '/nudge' },
      { icon: Wind,   label: '2-min Box Breathing', desc: 'Calm your nervous system',      route: '/nudge' },
      { icon: Scan,   label: 'Run VibeScan',        desc: 'Monitor your state',            route: '/vibescan' },
    ];
    case 'depression': return [
      { icon: Sprout, label: '1% Win',        desc: 'One small step forward',  route: '/(tabs)/anchor' },
      { icon: Zap,    label: 'The Nudge',     desc: 'A 5-minute walk helps',   route: '/nudge' },
      { icon: Sun,    label: '1-min Sunlight', desc: 'A tiny dose of light',   route: '/(tabs)/anchor' },
    ];
    default: return [
      { icon: Zap,     label: 'The Nudge',          desc: 'Quick coping exercises',      route: '/nudge' },
      { icon: Scan,    label: 'Run VibeScan',        desc: 'Quick stress check',          route: '/vibescan' },
      { icon: Sprout,  label: 'Complete a 1% Win',  desc: 'Keep your streak going',      route: '/(tabs)/anchor' },
      { icon: Activity,label: 'Guided Meditations', desc: '5–20 minute mindfulness',     route: '/meditations' },
    ];
  }
}

function DeviceMetric({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 17, fontWeight: '700', color }}>{value}</Text>
      <Text style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)' }}>{unit}</Text>
      <Text style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', fontWeight: '600', letterSpacing: 0.4 }}>{label}</Text>
    </View>
  );
}

function WellnessCircle({ value, c }: { value: number; c: ColorScheme }) {
  const size = 80;
  const r = 30;
  const circ = 2 * Math.PI * r;
  const progress = (value / 100) * circ;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={4} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={c.primary} strokeWidth={4} fill="none"
          strokeDasharray={`${progress} ${circ}`}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ fontSize: 14, fontWeight: '700', color: c.foreground }}>{value}%</Text>
    </View>
  );
}

function CategoryCard({
  icon: Icon, label, route, glow, iconColor, bg, c, styles,
}: typeof CATEGORY_CARDS[0] & { c: ColorScheme; styles: ReturnType<typeof makeStyles> }) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const onPressIn = () => { scale.value = withSpring(0.93, { damping: 14, stiffness: 280 }); };
  const onPressOut = () => { scale.value = withSpring(1, { damping: 14, stiffness: 280 }); };

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={() => router.push(route as any)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        activeOpacity={1}
        style={styles.catCard}
      >
        {/* Bottom-fill color gradient */}
        <LinearGradient
          colors={['transparent', glow]}
          start={{ x: 0.5, y: 0.1 }}
          end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <View style={[styles.catIconBox, { backgroundColor: bg }]}>
          <Icon size={32} color={iconColor} />
        </View>
        <Text style={[styles.catLabel, { color: c.foreground }]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const STATE_LABELS: Record<MentalState, string> = {
  panic: 'High Alert',
  anxiety: 'Anxious',
  depression: 'Low Energy',
  baseline: 'Balanced',
};

export default function HomeScreen() {
  const router = useRouter();
  const { currentState, setCurrentState, ghostMode, completedWins, sensitivity, firstName, profilePhotoUri, wearableMetrics, wearableProvider } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const displayName = firstName || (ghostMode ? 'Anonymous' : 'Friend');
  const initials = firstName
    ? firstName.trim().split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
    : '?';

  useEffect(() => {
    if (!currentState) {
      setCurrentState(classifyState(generateMockSnapshot(), sensitivity));
    }
  }, []);

  const stateKey = currentState?.state ?? 'baseline';
  const rawWellness = currentState?.wellnessPercentage ?? 90;
  // Blend VibeScan (60%) with device wellness (40%) when wearable is connected
  const deviceWellness = wearableMetrics ? Math.round(100 - wearableMetrics.stressScore) : null;
  const wellness = deviceWellness !== null
    ? Math.round(rawWellness * 0.6 + deviceWellness * 0.4)
    : rawWellness;

  const connectedDevice = PROVIDERS.find(p => p.id === wearableProvider);
  const suggestions = getSuggestions(stateKey);

  const stateColor = (
    { panic: c.amber, anxiety: c.accent, depression: c.secondary, baseline: c.primary } as Record<string, string>
  )[stateKey] ?? c.primary;

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              onPress={() => router.push('/profile-edit' as any)}
              activeOpacity={0.85}
              style={styles.avatarBtn}
            >
              {profilePhotoUri ? (
                <Image source={{ uri: profilePhotoUri }} style={styles.avatarImg} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
              )}
              <View style={styles.avatarEditBadge} />
            </TouchableOpacity>
            <View>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text style={styles.name}>{displayName}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/settings')} style={styles.settingsBtn}>
            <Settings size={20} color={c.mutedForeground} />
          </TouchableOpacity>
        </Animated.View>

        {/* State card */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <TouchableOpacity onPress={() => router.push('/status' as any)} activeOpacity={0.88}>
          <LinearGradient
            colors={['rgba(139,92,246,0.25)', 'rgba(67,97,238,0.15)', 'rgba(14,14,23,0)']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.stateCard}
          >
            <View style={styles.stateCardTop}>
              <Text style={styles.stateCardLabel}>Status</Text>
              <Activity size={16} color={stateColor} />
            </View>
            <View style={styles.stateRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stateTitle, { color: stateColor }]}>
                  {STATE_LABELS[stateKey as MentalState] ?? 'Balanced'}
                </Text>
                <Text style={styles.stateDesc}>
                  {currentState?.description ?? "You're in a good place right now. Keep it up."}
                </Text>
              </View>
              <WellnessCircle value={wellness} c={c} />
            </View>
            <View style={styles.chips}>
              <View style={styles.chip}>
                <Sprout size={11} color={c.primary} />
                <Text style={styles.chipText}>{completedWins.length} wins</Text>
              </View>
              {wearableMetrics && (
                <>
                  <View style={styles.chip}>
                    <Heart size={11} color="#f87171" />
                    <Text style={styles.chipText}>{wearableMetrics.heartRate} bpm</Text>
                  </View>
                  <View style={styles.chip}>
                    <Activity size={11} color={stressColor(wearableMetrics.stressScore)} />
                    <Text style={styles.chipText}>stress {wearableMetrics.stressScore}</Text>
                  </View>
                  <View style={styles.chip}>
                    <Wind size={11} color="#4ade80" />
                    <Text style={styles.chipText}>SpO₂ {wearableMetrics.spO2}%</Text>
                  </View>
                </>
              )}
              {!wearableMetrics && (
                <TouchableOpacity onPress={() => router.push('/wearable' as any)} style={styles.chip}>
                  <Watch size={11} color={c.mutedForeground} />
                  <Text style={[styles.chipText, { color: c.mutedForeground }]}>Connect device</Text>
                </TouchableOpacity>
              )}
            </View>
          </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Device Insights */}
        {wearableMetrics && connectedDevice && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <TouchableOpacity onPress={() => router.push('/wearable' as any)} activeOpacity={0.85} style={styles.deviceCard}>
              <View style={styles.deviceCardTop}>
                <View style={styles.deviceCardLeft}>
                  <Text style={styles.deviceIcon}>{connectedDevice.icon}</Text>
                  <View>
                    <Text style={styles.deviceName}>{connectedDevice.name}</Text>
                    <Text style={styles.deviceSync}>Synced {formatLastSync(wearableMetrics.lastSync)}</Text>
                  </View>
                </View>
                <View style={styles.deviceBattery}>
                  <Text style={styles.deviceBatteryText}>🔋 {wearableMetrics.batteryLevel}%</Text>
                </View>
              </View>
              <View style={styles.deviceMetrics}>
                <DeviceMetric label="HR" value={`${wearableMetrics.heartRate}`} unit="bpm" color={c.primary} />
                <DeviceMetric label="HRV" value={`${wearableMetrics.hrv}`} unit="ms" color="#9d4edd" />
                <DeviceMetric label="SpO₂" value={`${wearableMetrics.spO2}`} unit="%" color="#4ade80" />
                <DeviceMetric label="Stress" value={`${wearableMetrics.stressScore}`} unit="/100" color={stressColor(wearableMetrics.stressScore)} />
              </View>
              {wearableMetrics.sleepScore !== null && (
                <View style={styles.deviceSleepRow}>
                  <Text style={styles.deviceSleepLabel}>Sleep score</Text>
                  <View style={styles.deviceSleepTrack}>
                    <View style={[styles.deviceSleepFill, { width: `${wearableMetrics.sleepScore}%` as any }]} />
                  </View>
                  <Text style={styles.deviceSleepValue}>{wearableMetrics.sleepScore}/100</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Quick Actions */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.grid}>
            {CATEGORY_CARDS.map((card, i) => (
              <Animated.View key={card.route} entering={FadeInDown.delay(160 + i * 60).duration(350)}>
                <CategoryCard
                  {...card}
                  c={c}
                  styles={styles}
                  label={
                    ghostMode && card.label === 'Panic Shield' ? 'Quick Action'
                    : ghostMode && card.label === 'Mental Health' ? 'Journal'
                    : card.label
                  }
                />
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* Suggestions */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <Text style={styles.sectionTitle}>Suggested for You</Text>
          <View style={styles.suggestionList}>
            {suggestions.map((s, i) => (
              <Animated.View key={i} entering={FadeInDown.delay(220 + i * 50).duration(350)}>
                <TouchableOpacity onPress={() => router.push(s.route as any)} activeOpacity={0.8} style={styles.suggestionRow}>
                  <View style={styles.suggestionIcon}>
                    <s.icon size={20} color={c.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionLabel}>{s.label}</Text>
                    <Text style={styles.suggestionDesc}>{s.desc}</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 24 },

    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },

    avatarBtn: { position: 'relative' },
    avatarImg: {
      width: 52, height: 52, borderRadius: 26,
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.5)',
    },
    avatarPlaceholder: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: 'rgba(139,92,246,0.15)',
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.35)',
    },
    avatarText: { color: c.primary, fontWeight: '700', fontSize: 16 },
    avatarEditBadge: {
      position: 'absolute', bottom: 0, right: 0,
      width: 16, height: 16, borderRadius: 8,
      backgroundColor: c.primary,
      borderWidth: 2, borderColor: c.background,
    },

    greeting: { fontSize: 11, color: c.mutedForeground, fontWeight: '500', letterSpacing: 0.3 },
    name: { fontSize: 22, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
    settingsBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },

    stateCard: {
      borderRadius: 24, padding: 20,
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
      backgroundColor: 'rgba(139,92,246,0.06)',
    },
    stateCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    stateCardLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: c.mutedForeground, textTransform: 'uppercase' },
    stateRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    stateTitle: { fontSize: 22, fontWeight: '700', marginBottom: 4, fontFamily: 'PlayfairDisplay_700Bold' },
    stateDesc: { fontSize: 12, color: c.mutedForeground, lineHeight: 18 },
    chips: { flexDirection: 'row', gap: 16, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    chipText: { fontSize: 10, fontWeight: '600', color: c.mutedForeground },

    sectionTitle: { fontSize: 13, fontWeight: '700', color: c.foreground, marginBottom: 12 },

    deviceCard: {
      borderRadius: 24, padding: 18,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      gap: 14,
    },
    deviceCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    deviceCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    deviceIcon: { fontSize: 24 },
    deviceName: { fontSize: 13, fontWeight: '700', color: c.foreground },
    deviceSync: { fontSize: 10, color: c.mutedForeground, marginTop: 1 },
    deviceBattery: {},
    deviceBatteryText: { fontSize: 11, color: c.mutedForeground },
    deviceMetrics: {
      flexDirection: 'row',
      backgroundColor: 'rgba(139,92,246,0.06)',
      borderRadius: 16, padding: 12,
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.12)',
    },
    deviceSleepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    deviceSleepLabel: { fontSize: 11, color: c.mutedForeground, width: 70 },
    deviceSleepTrack: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' },
    deviceSleepFill: { height: '100%', backgroundColor: '#4361ee', borderRadius: 3 },
    deviceSleepValue: { fontSize: 11, color: c.mutedForeground, width: 44, textAlign: 'right' },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    catCard: {
      width: TILE_SIZE,
      height: TILE_SIZE,
      borderRadius: 24,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
      gap: 14, overflow: 'hidden',
    },
    catIconBox: { width: 68, height: 68, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    catLabel: { fontSize: 13, fontWeight: '600', textAlign: 'center', paddingHorizontal: 8 },

    suggestionList: { gap: 10 },
    suggestionRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 18, padding: 14,
    },
    suggestionIcon: {
      width: 44, height: 44, borderRadius: 14,
      backgroundColor: 'rgba(139,92,246,0.1)',
      alignItems: 'center', justifyContent: 'center',
    },
    suggestionLabel: { fontSize: 13, fontWeight: '600', color: c.foreground },
    suggestionDesc: { fontSize: 11, color: c.mutedForeground, marginTop: 2 },
  });
}
