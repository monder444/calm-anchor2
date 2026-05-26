import { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Svg, Circle } from 'react-native-svg';
import {
  ArrowLeft, Scan, Shield, Zap, Wind, Heart, Activity,
  Watch, Brain, Sprout, RefreshCw,
} from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useColors } from '../hooks/use-colors';
import { useAppState } from '../lib/app-state';
import type { ColorScheme } from '../theme/colors';
import type { MentalState } from '../lib/stress-engine';
import { PROVIDERS, stressColor, formatLastSync } from '../lib/wearable-service';

// ─── State content ────────────────────────────────────────────────────────────

const STATE_META: Record<MentalState, {
  label: string;
  color: string;
  gradient: [string, string];
  what: string[];
  bodySignals: string;
}> = {
  panic: {
    label: 'High Alert',
    color: '#f59e0b',
    gradient: ['rgba(245,158,11,0.3)', 'rgba(245,158,11,0.05)'],
    what: [
      'Your nervous system is in fight-or-flight mode.',
      'Heart rate and tension markers are significantly elevated.',
      'This is a temporary physiological response — it will pass.',
      'Slow breathing directly activates your parasympathetic system.',
    ],
    bodySignals: 'High fear & tension markers detected. Relaxation signals are suppressed.',
  },
  anxiety: {
    label: 'Anxious',
    color: '#8b5cf6',
    gradient: ['rgba(139,92,246,0.3)', 'rgba(139,92,246,0.05)'],
    what: [
      'Elevated stress signals indicate anticipatory worry.',
      'Your mind is scanning for threats even without immediate danger.',
      'Tension is present but not at acute levels.',
      'Grounding and breathing exercises are highly effective here.',
    ],
    bodySignals: 'Moderate fear & tension signals. Confidence markers are reduced.',
  },
  depression: {
    label: 'Low Energy',
    color: '#4361ee',
    gradient: ['rgba(67,97,238,0.3)', 'rgba(67,97,238,0.05)'],
    what: [
      'Flat affect and low engagement signals detected.',
      'Energy and motivation markers are below baseline.',
      'Small physical actions help break the low-mood cycle.',
      'Connection and light exposure can shift your state.',
    ],
    bodySignals: 'Flat affect and low confidence signals. Relaxation is passive rather than active.',
  },
  baseline: {
    label: 'Balanced',
    color: '#4ade80',
    gradient: ['rgba(74,222,128,0.25)', 'rgba(74,222,128,0.04)'],
    what: [
      'Your stress markers are within healthy ranges.',
      'Fear and tension signals are low — your nervous system is calm.',
      'Confidence and relaxation indicators are strong.',
      'Consistency with your wellness habits is what keeps you here.',
    ],
    bodySignals: 'Low fear & tension. Strong relaxation and confidence markers.',
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ScoreRing({ value, size = 100, color }: { value: number; size?: number; color: string }) {
  const r = size * 0.35;
  const circ = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={5} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={color} strokeWidth={5} fill="none"
          strokeDasharray={`${(value / 100) * circ} ${circ}`}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ fontSize: size * 0.18, fontWeight: '800', color }}>{value}%</Text>
    </View>
  );
}

function SignalBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: '500' }}>{label}</Text>
        <Text style={{ fontSize: 12, color, fontWeight: '700' }}>{value}%</Text>
      </View>
      <View style={{ height: 5, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 3, overflow: 'hidden' }}>
        <View style={{ width: `${value}%`, height: '100%', backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function StatusScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const {
    currentState, wearableMetrics, wearableProvider,
    completedWins, sensitivity,
  } = useAppState();

  const stateKey = (currentState?.state ?? 'baseline') as MentalState;
  const meta = STATE_META[stateKey];
  const rawWellness = currentState?.wellnessPercentage ?? 90;
  const deviceWellness = wearableMetrics ? Math.round(100 - wearableMetrics.stressScore) : null;
  const blendedWellness = deviceWellness !== null
    ? Math.round(rawWellness * 0.6 + deviceWellness * 0.4)
    : rawWellness;

  const connectedDevice = PROVIDERS.find(p => p.id === wearableProvider);
  const confidence = Math.round((currentState?.confidence ?? 0.7) * 100);

  // Derive approximate signal values from wellness and state for visual display
  const tensionPct  = stateKey === 'panic' ? 82 : stateKey === 'anxiety' ? 55 : stateKey === 'depression' ? 30 : 15;
  const fearPct     = stateKey === 'panic' ? 74 : stateKey === 'anxiety' ? 48 : stateKey === 'depression' ? 20 : 10;
  const relaxedPct  = stateKey === 'baseline' ? 85 : stateKey === 'depression' ? 40 : stateKey === 'anxiety' ? 35 : 22;
  const energyPct   = stateKey === 'baseline' ? 80 : stateKey === 'anxiety' ? 55 : stateKey === 'depression' ? 25 : 45;

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Status Details</Text>
          <Text style={styles.headerSub}>Your current wellness reading</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/vibescan' as any)}
          activeOpacity={0.8}
          style={styles.refreshBtn}
        >
          <RefreshCw size={16} color={c.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Hero state card */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <LinearGradient
            colors={meta.gradient}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <View style={[styles.stateBadge, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}44` }]}>
                  <View style={[styles.stateDot, { backgroundColor: meta.color }]} />
                  <Text style={[styles.stateBadgeText, { color: meta.color }]}>{meta.label}</Text>
                </View>
                <Text style={styles.heroDesc}>
                  {currentState?.description ?? 'Your baseline state is calm and balanced.'}
                </Text>
                <Text style={styles.heroSignals}>{meta.bodySignals}</Text>
              </View>
              <ScoreRing value={blendedWellness} size={96} color={meta.color} />
            </View>

            {/* Score source breakdown */}
            <View style={styles.scoreBreakdown}>
              <View style={styles.scoreSource}>
                <Scan size={13} color={c.primary} />
                <Text style={styles.scoreSourceLabel}>VibeScan</Text>
                <Text style={[styles.scoreSourceValue, { color: c.primary }]}>{rawWellness}%</Text>
              </View>
              {deviceWellness !== null ? (
                <>
                  <Text style={styles.scorePlus}>+</Text>
                  <View style={styles.scoreSource}>
                    <Watch size={13} color="#9d4edd" />
                    <Text style={styles.scoreSourceLabel}>Device</Text>
                    <Text style={[styles.scoreSourceValue, { color: '#9d4edd' }]}>{deviceWellness}%</Text>
                  </View>
                  <Text style={styles.scorePlus}>=</Text>
                  <View style={styles.scoreSource}>
                    <Activity size={13} color={meta.color} />
                    <Text style={styles.scoreSourceLabel}>Blended</Text>
                    <Text style={[styles.scoreSourceValue, { color: meta.color }]}>{blendedWellness}%</Text>
                  </View>
                </>
              ) : (
                <TouchableOpacity onPress={() => router.push('/wearable' as any)} style={styles.scoreSource}>
                  <Watch size={13} color={c.mutedForeground} />
                  <Text style={[styles.scoreSourceLabel, { color: c.mutedForeground }]}>Connect device</Text>
                  <Text style={[styles.scoreSourceValue, { color: c.mutedForeground }]}>for richer data →</Text>
                </TouchableOpacity>
              )}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Signal breakdown */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Biometric Signals</Text>
            <Text style={styles.cardSub}>Derived from your latest VibeScan reading</Text>
            <View style={{ gap: 12, marginTop: 12 }}>
              <SignalBar label="Tension" value={tensionPct} color="#f59e0b" />
              <SignalBar label="Fear / Stress" value={fearPct} color="#f87171" />
              <SignalBar label="Relaxation" value={relaxedPct} color="#4ade80" />
              <SignalBar label="Energy" value={energyPct} color="#8b5cf6" />
            </View>
            <View style={styles.confidenceRow}>
              <Text style={styles.confidenceLabel}>Reading confidence</Text>
              <View style={styles.confidenceBar}>
                <View style={[styles.confidenceFill, { width: `${confidence}%` as any }]} />
              </View>
              <Text style={styles.confidenceValue}>{confidence}%</Text>
            </View>
          </View>
        </Animated.View>

        {/* Device data */}
        {wearableMetrics && connectedDevice && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <View style={styles.card}>
              <View style={styles.deviceHeader}>
                <Text style={styles.cardTitle}>Device Data</Text>
                <View style={styles.deviceBadge}>
                  <Text style={styles.deviceIcon}>{connectedDevice.icon}</Text>
                  <Text style={styles.deviceName}>{connectedDevice.name}</Text>
                </View>
              </View>
              <Text style={styles.cardSub}>Last sync {formatLastSync(wearableMetrics.lastSync)}</Text>
              <View style={styles.deviceGrid}>
                <DeviceStat label="Heart Rate" value={`${wearableMetrics.heartRate}`} unit="bpm" color={c.primary} />
                <DeviceStat label="HRV" value={`${wearableMetrics.hrv}`} unit="ms" color="#9d4edd" />
                <DeviceStat label="SpO₂" value={`${wearableMetrics.spO2}`} unit="%" color="#4ade80" />
                <DeviceStat label="Stress Score" value={`${wearableMetrics.stressScore}`} unit="/100" color={stressColor(wearableMetrics.stressScore)} />
                <DeviceStat label="Steps Today" value={wearableMetrics.steps.toLocaleString()} unit="steps" color="#fb923c" />
                {wearableMetrics.sleepScore !== null && (
                  <DeviceStat label="Sleep Score" value={`${wearableMetrics.sleepScore}`} unit="/100" color="#4361ee" />
                )}
              </View>

              {/* HRV context */}
              <View style={styles.hrvNote}>
                <Text style={styles.hrvNoteText}>
                  {wearableMetrics.hrv >= 50
                    ? '✓ HRV is in a healthy range — your recovery is good.'
                    : wearableMetrics.hrv >= 35
                    ? '⚠ HRV is moderate — consider rest or a calming practice.'
                    : '↓ HRV is low — your body may need more recovery time.'}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* What this means */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>What This Means</Text>
            <View style={{ gap: 10, marginTop: 10 }}>
              {meta.what.map((point, i) => (
                <View key={i} style={styles.bulletRow}>
                  <View style={[styles.bullet, { backgroundColor: meta.color }]} />
                  <Text style={styles.bulletText}>{point}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Wins context */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <View style={styles.card}>
            <View style={styles.winsRow}>
              <Sprout size={18} color={c.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Growth Tracker</Text>
                <Text style={styles.winsValue}>{completedWins.length} wins completed</Text>
              </View>
              <Text style={styles.winsEmoji}>
                {completedWins.length >= 20 ? '🌳' : completedWins.length >= 10 ? '🌿' : completedWins.length >= 5 ? '🌱' : '🌰'}
              </Text>
            </View>
            <Text style={styles.cardSub} style={{ marginTop: 6 }}>
              {completedWins.length === 0
                ? 'Start your first 1% win in The Anchor tab.'
                : completedWins.length < 5
                ? 'You\'ve started your journey. Every win compounds.'
                : completedWins.length < 15
                ? 'Good momentum. Small consistent actions build resilience.'
                : 'Strong consistency. Your habits are shaping your baseline.'}
            </Text>
          </View>
        </Animated.View>

        {/* Quick actions */}
        <Animated.View entering={FadeInDown.delay(220).duration(400)} style={styles.actions}>
          <Text style={styles.actionsLabel}>Recommended Actions</Text>
          <ActionBtn
            icon={<Scan size={18} color="#fff" />}
            label="Run New VibeScan"
            sub="Refresh your reading"
            color={c.primary}
            onPress={() => router.push('/vibescan' as any)}
          />
          {(stateKey === 'panic' || stateKey === 'anxiety') && (
            <ActionBtn
              icon={<Shield size={18} color="#fff" />}
              label="Activate Panic Shield"
              sub="Immediate grounding support"
              color="#f59e0b"
              onPress={() => router.push('/shield' as any)}
            />
          )}
          <ActionBtn
            icon={<Wind size={18} color="#fff" />}
            label="Breathing Exercise"
            sub="Calm your nervous system"
            color="#9d4edd"
            onPress={() => router.push('/nudge' as any)}
          />
          <ActionBtn
            icon={<Brain size={18} color="#fff" />}
            label="Guided Meditation"
            sub="5–19 minute mindfulness"
            color="#4361ee"
            onPress={() => router.push('/meditations' as any)}
          />
          {!wearableMetrics && (
            <ActionBtn
              icon={<Watch size={18} color="#fff" />}
              label="Connect a Wearable"
              sub="Add heart rate & stress data"
              color="#4ade80"
              onPress={() => router.push('/wearable' as any)}
            />
          )}
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function DeviceStat({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <View style={deviceStatStyle}>
      <Text style={[deviceStatValue, { color }]}>{value}</Text>
      <Text style={deviceStatUnit}>{unit}</Text>
      <Text style={deviceStatLabel}>{label}</Text>
    </View>
  );
}
const deviceStatStyle: any = { flex: 1, minWidth: '30%', alignItems: 'center', gap: 2, paddingVertical: 8 };
const deviceStatValue: any = { fontSize: 22, fontWeight: '800' };
const deviceStatUnit: any = { fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: -2 };
const deviceStatLabel: any = { fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: '600', textAlign: 'center' };

function ActionBtn({ icon, label, sub, color, onPress }: {
  icon: React.ReactNode; label: string; sub: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={actionBtnStyle}>
      <View style={[actionBtnIcon, { backgroundColor: color }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={actionBtnLabel}>{label}</Text>
        <Text style={actionBtnSub}>{sub}</Text>
      </View>
    </TouchableOpacity>
  );
}
const actionBtnStyle: any = {
  flexDirection: 'row', alignItems: 'center', gap: 14,
  backgroundColor: 'rgba(255,255,255,0.04)',
  borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  borderRadius: 18, padding: 14,
};
const actionBtnIcon: any = { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' };
const actionBtnLabel: any = { fontSize: 14, fontWeight: '600', color: '#fff' };
const actionBtnSub: any = { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 };

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 8,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: c.foreground, flex: 1 },
    headerSub: { fontSize: 11, color: c.mutedForeground, position: 'absolute', left: 74, top: 64 },
    refreshBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: 'rgba(139,92,246,0.1)', borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
      alignItems: 'center', justifyContent: 'center',
    },
    scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 14 },

    heroCard: { borderRadius: 24, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', gap: 16 },
    heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
    stateBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
      alignSelf: 'flex-start', marginBottom: 10,
    },
    stateDot: { width: 7, height: 7, borderRadius: 3.5 },
    stateBadgeText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
    heroDesc: { fontSize: 15, fontWeight: '600', color: c.foreground, lineHeight: 22, marginBottom: 4 },
    heroSignals: { fontSize: 11, color: c.mutedForeground, lineHeight: 16 },

    scoreBreakdown: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
      flexWrap: 'wrap',
    },
    scoreSource: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    scoreSourceLabel: { fontSize: 11, color: c.mutedForeground },
    scoreSourceValue: { fontSize: 12, fontWeight: '700' },
    scorePlus: { fontSize: 13, color: c.mutedForeground, fontWeight: '300' },

    card: {
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 22, padding: 18,
    },
    cardTitle: { fontSize: 14, fontWeight: '700', color: c.foreground },
    cardSub: { fontSize: 12, color: c.mutedForeground, marginTop: 3, lineHeight: 18 },

    confidenceRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    },
    confidenceLabel: { fontSize: 11, color: c.mutedForeground, width: 110 },
    confidenceBar: { flex: 1, height: 5, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 3, overflow: 'hidden' },
    confidenceFill: { height: '100%', backgroundColor: c.primary, borderRadius: 3 },
    confidenceValue: { fontSize: 11, color: c.primary, fontWeight: '700', width: 34, textAlign: 'right' },

    deviceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    deviceBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    deviceIcon: { fontSize: 14 },
    deviceName: { fontSize: 11, color: c.mutedForeground },
    deviceGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, gap: 4 },
    hrvNote: {
      marginTop: 12, padding: 10,
      backgroundColor: 'rgba(139,92,246,0.07)',
      borderRadius: 12, borderWidth: 1, borderColor: 'rgba(139,92,246,0.12)',
    },
    hrvNoteText: { fontSize: 12, color: c.mutedForeground, lineHeight: 17 },

    bulletRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
    bulletText: { flex: 1, fontSize: 13, color: c.mutedForeground, lineHeight: 20 },

    winsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    winsValue: { fontSize: 22, fontWeight: '800', color: c.foreground, marginTop: 2 },
    winsEmoji: { fontSize: 32 },

    actions: { gap: 10 },
    actionsLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginBottom: 2,
    },
  });
}
