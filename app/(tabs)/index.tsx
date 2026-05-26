import { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  FadeInDown, FadeInUp, useSharedValue, withSpring, useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Svg, Circle } from 'react-native-svg';
import {
  Shield, Scan, Sprout, Settings, Activity,
  Wind, Brain, Heart, Zap, Watch, MessageCircle,
  ChevronDown, ChevronUp, type LucideIcon,
} from 'lucide-react-native';
import { useAppState } from '../../lib/app-state';
import { classifyState, generateMockSnapshot, type MentalState } from '../../lib/stress-engine';
import { PROVIDERS, stressColor, formatLastSync } from '../../lib/wearable-service';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

const { width: SCREEN_W } = Dimensions.get('window');
const TILE_SIZE = (SCREEN_W - 40 - 12) / 2;

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// ─── State config ──────────────────────────────────────────────────────────────

const STATE_LABELS: Record<MentalState, string> = {
  panic: 'High Alert',
  anxiety: 'Elevated',
  depression: 'Low Energy',
  baseline: 'Balanced',
};

const STATE_ACTIONS: Record<string, { label: string; Icon: LucideIcon; route: string; color: string }> = {
  panic:      { label: 'Activate Panic Shield',  Icon: Shield,  route: '/shield',        color: '#f59e0b' },
  anxiety:    { label: 'Start 2-min Breathing',  Icon: Wind,    route: '/(tabs)/tools',  color: '#2dd4bf' },
  depression: { label: 'Do 1 Small Win',          Icon: Sprout,  route: '/(tabs)/anchor', color: '#8b5cf6' },
  baseline:   { label: 'Run VibeScan',            Icon: Scan,    route: '/vibescan',      color: '#8b5cf6' },
};

// ─── 4 Quick Action tiles — Tools tab pillars ─────────────────────────────────

const QUICK_ACTIONS = [
  { icon: Shield,   label: 'Panic Shield',  ghostLabel: 'Quick Action', route: '/shield',        glow: 'rgba(245,158,11,0.55)', iconColor: '#f59e0b', bg: 'rgba(245,158,11,0.18)' },
  { icon: Scan,     label: 'VibeScan',      ghostLabel: 'Scan',         route: '/vibescan',      glow: 'rgba(139,92,246,0.55)', iconColor: '#8b5cf6', bg: 'rgba(139,92,246,0.18)' },
  { icon: Zap,      label: 'Exercises',     ghostLabel: 'Wellness',     route: '/(tabs)/tools',  glow: 'rgba(67,97,238,0.5)',   iconColor: '#4361ee', bg: 'rgba(67,97,238,0.15)' },
  { icon: Brain,    label: 'Meditations',   ghostLabel: 'Calm',         route: '/meditations',   glow: 'rgba(157,78,221,0.55)', iconColor: '#9d4edd', bg: 'rgba(157,78,221,0.18)' },
];

// ─── Suggestions — max 3, state-tailored, avoiding Quick Action duplicates ────

function getSuggestions(state: string): { icon: LucideIcon; label: string; desc: string; route: string }[] {
  switch (state) {
    case 'panic': return [
      { icon: Shield,        label: 'Activate Shield Now',  desc: 'Immediate grounding — 60 seconds',    route: '/shield' },
      { icon: Wind,          label: '60-sec Sigh Breath',   desc: 'Fastest panic circuit-breaker',        route: '/(tabs)/tools' },
      { icon: MessageCircle, label: 'Talk to a Therapist',  desc: 'AI support available right now',       route: '/(tabs)/therapist' },
    ];
    case 'anxiety': return [
      { icon: Wind,          label: '2-min Box Breathing',  desc: 'Calm your nervous system',             route: '/(tabs)/tools' },
      { icon: Sprout,        label: 'Complete a 1% Win',    desc: 'One small step builds momentum',       route: '/(tabs)/anchor' },
      { icon: MessageCircle, label: 'Talk to a Therapist',  desc: 'A listening ear helps most',           route: '/(tabs)/therapist' },
    ];
    case 'depression': return [
      { icon: Sprout,        label: 'Do 1 Small Win',       desc: 'One tiny step is enough today',        route: '/(tabs)/anchor' },
      { icon: MessageCircle, label: 'Talk to a Therapist',  desc: 'You don\'t have to do this alone',     route: '/(tabs)/therapist' },
      { icon: Brain,         label: 'Try a Meditation',     desc: '5-minute guided session',              route: '/meditations' },
    ];
    default: return [
      { icon: Scan,   label: 'Run VibeScan',        desc: 'Quick stress check',        route: '/vibescan' },
      { icon: Sprout, label: 'Complete a 1% Win',   desc: 'Keep your streak going',    route: '/(tabs)/anchor' },
      { icon: Brain,  label: 'Guided Meditation',   desc: '5–20 min mindfulness',      route: '/meditations' },
    ];
  }
}

// ─── Helper components ────────────────────────────────────────────────────────

function WellnessCircle({ value, c }: { value: number; c: ColorScheme }) {
  const size = 72;
  const r = 26;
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
      <Text style={{ fontSize: 13, fontWeight: '700', color: c.foreground }}>{value}%</Text>
    </View>
  );
}

function MetricPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2, minWidth: 44 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color }}>{value}</Text>
      <Text style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', fontWeight: '600', letterSpacing: 0.3 }}>{label}</Text>
    </View>
  );
}

function CategoryCard({
  icon: Icon, label, route, glow, iconColor, bg, c, styles,
}: typeof QUICK_ACTIONS[0] & { c: ColorScheme; styles: ReturnType<typeof makeStyles> }) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={() => router.push(route as any)}
        onPressIn={() => { scale.value = withSpring(0.93, { damping: 14, stiffness: 280 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 280 }); }}
        activeOpacity={1}
        style={styles.catCard}
      >
        <LinearGradient
          colors={['transparent', glow]}
          start={{ x: 0.5, y: 0.1 }} end={{ x: 0.5, y: 1 }}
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

// ─── State Card ───────────────────────────────────────────────────────────────

function StateCard({
  stateKey, wellness, currentState, wearableMetrics, wearableProvider, completedWins, c, styles,
}: {
  stateKey: string;
  wellness: number;
  currentState: ReturnType<typeof classifyState> | null;
  wearableMetrics: any;
  wearableProvider: any;
  completedWins: string[];
  c: ColorScheme;
  styles: ReturnType<typeof makeStyles>;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);

  const stateColor = (
    { panic: c.amber, anxiety: '#2dd4bf', depression: c.secondary, baseline: c.primary } as Record<string, string>
  )[stateKey] ?? c.primary;

  const action = STATE_ACTIONS[stateKey] ?? STATE_ACTIONS.baseline;
  const connectedDevice = PROVIDERS.find(p => p.id === wearableProvider);

  return (
    <LinearGradient
      colors={['rgba(139,92,246,0.22)', 'rgba(67,97,238,0.12)', 'rgba(14,14,23,0)']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={styles.stateCard}
    >
      {/* Card header row */}
      <View style={styles.stateCardTop}>
        <Text style={styles.stateCardLabel}>My Status</Text>
        <TouchableOpacity
          onPress={() => setExpanded(e => !e)}
          style={styles.detailsToggle}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.detailsToggleText}>{expanded ? 'Less' : 'Details'}</Text>
          {expanded
            ? <ChevronUp size={12} color={c.mutedForeground} />
            : <ChevronDown size={12} color={c.mutedForeground} />}
        </TouchableOpacity>
      </View>

      {/* State label row */}
      <View style={styles.stateLabelRow}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <View style={[styles.stateDot, { backgroundColor: stateColor }]} />
            <Text style={[styles.stateTitle, { color: stateColor }]}>
              {STATE_LABELS[stateKey as MentalState] ?? 'Balanced'}
            </Text>
          </View>
          <Text style={styles.stateDesc}>
            {currentState?.description ?? "You're in a good place right now. Keep it up."}
          </Text>
        </View>
        {expanded && <WellnessCircle value={wellness} c={c} />}
      </View>

      {/* Expanded metrics */}
      {expanded && (
        <Animated.View entering={FadeInDown.duration(260)} style={styles.metricsSection}>
          <View style={styles.metricsDivider} />

          {/* Biometric row */}
          <View style={styles.metricsRow}>
            <MetricPill label="WELLNESS" value={`${wellness}%`} color={c.primary} />
            {wearableMetrics ? (
              <>
                <MetricPill label="HR" value={`${wearableMetrics.heartRate}`} color="#f87171" />
                <MetricPill label="HRV" value={`${wearableMetrics.hrv}ms`} color="#9d4edd" />
                <MetricPill label="SpO₂" value={`${wearableMetrics.spO2}%`} color="#4ade80" />
                <MetricPill label="STRESS" value={`${wearableMetrics.stressScore}`} color={stressColor(wearableMetrics.stressScore)} />
                {wearableMetrics.sleepScore !== null && (
                  <MetricPill label="SLEEP" value={`${wearableMetrics.sleepScore}`} color="#4361ee" />
                )}
              </>
            ) : (
              <TouchableOpacity
                onPress={() => router.push('/wearable' as any)}
                style={styles.connectDeviceBtn}
                activeOpacity={0.8}
              >
                <Watch size={12} color={c.mutedForeground} />
                <Text style={styles.connectDeviceText}>Connect wearable</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Device + wins row */}
          <View style={styles.metricsFooter}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Sprout size={11} color={c.primary} />
              <Text style={styles.metricsFooterText}>{completedWins.length} wins</Text>
            </View>
            {connectedDevice && wearableMetrics && (
              <TouchableOpacity onPress={() => router.push('/wearable' as any)} activeOpacity={0.7}>
                <Text style={styles.metricsFooterText}>
                  {connectedDevice.icon} {connectedDevice.name} · synced {formatLastSync(wearableMetrics.lastSync)}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => router.push('/status' as any)}
              activeOpacity={0.7}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
            >
              <Text style={[styles.metricsFooterText, { color: c.primary }]}>Full status</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Primary action button */}
      <TouchableOpacity
        onPress={() => router.push(action.route as any)}
        activeOpacity={0.85}
        style={[styles.primaryAction, { backgroundColor: `${action.color}22`, borderColor: `${action.color}44` }]}
      >
        <action.Icon size={16} color={action.color} />
        <Text style={[styles.primaryActionText, { color: action.color }]}>{action.label}</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const {
    currentState, setCurrentState, ghostMode, completedWins, sensitivity,
    firstName, profilePhotoUri, wearableMetrics, wearableProvider,
  } = useAppState();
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
  const deviceWellness = wearableMetrics ? Math.round(100 - wearableMetrics.stressScore) : null;
  const wellness = deviceWellness !== null
    ? Math.round(rawWellness * 0.6 + deviceWellness * 0.4)
    : rawWellness;

  const suggestions = getSuggestions(stateKey);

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

          {/* Header right: crisis button + settings */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              onPress={() => router.push('/shield' as any)}
              activeOpacity={0.8}
              style={styles.crisisBtn}
            >
              <Shield size={17} color="#f59e0b" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(tabs)/settings')} style={styles.settingsBtn}>
              <Settings size={20} color={c.mutedForeground} />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Crisis pill — subtle but always visible */}
        <Animated.View entering={FadeInDown.delay(20).duration(400)}>
          <TouchableOpacity
            onPress={() => router.push('/safety' as any)}
            activeOpacity={0.8}
            style={styles.crisisPill}
          >
            <Shield size={12} color="#f59e0b" />
            <Text style={styles.crisisPillText}>Need help now?</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* State card */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <StateCard
            stateKey={stateKey}
            wellness={wellness}
            currentState={currentState}
            wearableMetrics={wearableMetrics}
            wearableProvider={wearableProvider}
            completedWins={completedWins}
            c={c}
            styles={styles}
          />
        </Animated.View>

        {/* Quick Actions — exactly 4 tiles */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.grid}>
            {QUICK_ACTIONS.map((card, i) => (
              <Animated.View key={card.route} entering={FadeInDown.delay(160 + i * 60).duration(350)}>
                <CategoryCard
                  {...card}
                  label={ghostMode ? card.ghostLabel : card.label}
                  c={c}
                  styles={styles}
                />
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* Suggested for you — max 3 */}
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

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 20 },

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

    crisisBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: 'rgba(245,158,11,0.1)',
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)',
      alignItems: 'center', justifyContent: 'center',
    },
    settingsBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },

    crisisPill: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      alignSelf: 'flex-end',
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: 'rgba(245,158,11,0.08)',
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.22)',
    },
    crisisPillText: { fontSize: 11, fontWeight: '600', color: '#f59e0b' },

    // State card
    stateCard: {
      borderRadius: 24, padding: 20,
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
      backgroundColor: 'rgba(139,92,246,0.06)',
      gap: 14,
    },
    stateCardTop: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    },
    stateCardLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase',
    },
    detailsToggle: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      paddingHorizontal: 10, paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1, borderColor: c.border,
    },
    detailsToggleText: { fontSize: 11, fontWeight: '600', color: c.mutedForeground },

    stateLabelRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    stateDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
    stateTitle: {
      fontSize: 22, fontWeight: '700',
      fontFamily: 'PlayfairDisplay_700Bold',
    },
    stateDesc: { fontSize: 13, color: c.mutedForeground, lineHeight: 19, marginTop: 2 },

    // Expanded metrics
    metricsSection: { gap: 12 },
    metricsDivider: {
      height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginTop: -2,
    },
    metricsRow: {
      flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.03)',
      borderRadius: 16, padding: 12,
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    },
    connectDeviceBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 10, paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1, borderColor: c.border,
    },
    connectDeviceText: { fontSize: 11, color: c.mutedForeground },
    metricsFooter: {
      flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap',
    },
    metricsFooterText: { fontSize: 11, color: c.mutedForeground },

    // Primary action
    primaryAction: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      height: 48, borderRadius: 14,
      borderWidth: 1,
    },
    primaryActionText: { fontSize: 14, fontWeight: '700' },

    sectionTitle: { fontSize: 13, fontWeight: '700', color: c.foreground, marginBottom: 4 },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    catCard: {
      width: TILE_SIZE, height: TILE_SIZE,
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
