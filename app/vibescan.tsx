import { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  FadeIn, FadeOut,
  useSharedValue, withRepeat, withTiming, useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import type { StressClassification } from '../lib/stress-engine';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';
import VibeScanCamera from '../components/VibeScanCamera';
import {
  DAILY_SCAN_LIMIT, getUsageToday, todayString,
} from '../lib/subscription';
import PaywallModal from '../components/PaywallModal';

type Phase = 'idle' | 'scanning' | 'done' | 'timeout';

export default function VibeScanScreen() {
  const router = useRouter();
  const { setCurrentState, vibeScanEnabled, plan, vibeScanUsage, setVibeScanUsage } = useAppState();
  const isPremium = plan === 'premium';
  const scansToday = getUsageToday(vibeScanUsage);
  const scanLimitReached = !isPremium && scansToday >= DAILY_SCAN_LIMIT;
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<StressClassification | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const STATE_COLORS: Record<string, string> = {
    panic: c.amber,
    anxiety: c.accent,
    depression: c.secondary,
    baseline: c.primary,
  };

  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.2);
  ringScale.value = withRepeat(withTiming(1.2, { duration: 3000 }), -1, true);
  ringOpacity.value = withRepeat(withTiming(0.5, { duration: 3000 }), -1, true);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const handleScanDone = (classification: StressClassification) => {
    setCurrentState(classification);
    setResult(classification);
    setPhase('done');
    setVibeScanUsage({ count: getUsageToday(vibeScanUsage) + 1, date: todayString() });
  };

  const handleSessionTimeout = () => {
    setPhase('timeout');
  };

  const stateColor = result ? (STATE_COLORS[result.state] ?? c.primary) : c.primary;
  const stateGlow = result?.state === 'panic'
    ? 'rgba(245,158,11,0.2)'
    : result?.state === 'anxiety'
    ? 'rgba(157,78,221,0.2)'
    : 'rgba(139,92,246,0.2)';

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>VibeScan AI</Text>
      </View>

      {!vibeScanEnabled ? (
        <View style={styles.content}>
          <Animated.View entering={FadeIn.duration(400)} style={styles.idleWrap}>
            <View style={styles.idleCircleWrap}>
              <Animated.View style={[styles.idleRing, { opacity: 0.3 }, ringStyle]} />
              <View style={styles.idleRing2} />
              <View style={[styles.idleCircle, { opacity: 0.45 }]}>
                <Camera size={40} color={c.mutedForeground} />
              </View>
            </View>
            <Text style={styles.idleTitle}>VibeScan is Off</Text>
            <Text style={styles.idleSubtitle}>
              Camera analysis is turned off. You can switch it back on in Settings under Sensors & AI whenever you're ready — no pressure.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/settings' as any)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Open Settings</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : phase === 'scanning' ? (
        <View style={styles.cameraContainer}>
          <VibeScanCamera
            onDone={handleScanDone}
            onSessionTimeout={handleSessionTimeout}
            onCameraUnavailable={() => {
              setCameraError('Camera access denied. Please allow camera in your device settings.');
              setPhase('idle');
            }}
          />
        </View>
      ) : (
      <View style={styles.content}>
        {phase === 'idle' && (
          <Animated.View key="idle" entering={FadeIn.duration(400)} exiting={FadeOut.duration(300)} style={styles.idleWrap}>
            <View style={styles.idleCircleWrap}>
              <Animated.View style={[styles.idleRing, ringStyle]} />
              <View style={styles.idleRing2} />
              <View style={styles.idleCircle}>
                <Camera size={40} color={`${c.primary}80`} />
              </View>
            </View>
            <Text style={styles.idleTitle}>Ready to Scan</Text>
            <Text style={styles.idleSubtitle}>
              The camera reads your facial expression in real time to estimate your emotional state. No images are stored or used for identification. You can turn VibeScan off at any time in Settings.
            </Text>
            {cameraError && (
              <View style={styles.errorRow}>
                <Text style={styles.errorText}>{cameraError}</Text>
              </View>
            )}
            <TouchableOpacity
              onPress={() => {
                if (scanLimitReached) {
                  setPaywallVisible(true);
                  return;
                }
                setPhase('scanning');
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Start Scan</Text>
            </TouchableOpacity>
            {!isPremium && (
              <Text style={{ fontSize: 11, color: c.mutedForeground, textAlign: 'center', marginTop: 8 }}>
                {`${Math.max(0, DAILY_SCAN_LIMIT - scansToday)} of ${DAILY_SCAN_LIMIT} free scans remaining today`}
              </Text>
            )}
          </Animated.View>
        )}

        {phase === 'timeout' && (
          <Animated.View key="timeout" entering={FadeIn.duration(400)} style={styles.idleWrap}>
            <View style={styles.idleCircleWrap}>
              <Animated.View style={[styles.idleRing, { opacity: 0.3 }, ringStyle]} />
              <View style={styles.idleRing2} />
              <View style={[styles.idleCircle, { opacity: 0.5 }]}>
                <Camera size={40} color={c.mutedForeground} />
              </View>
            </View>
            <Text style={styles.idleTitle}>Scan Not Successful</Text>
            <Text style={styles.idleSubtitle}>
              We couldn't detect your face clearly within 30 seconds. Make sure your face is well-lit and centered in the oval, then try again.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setCameraError(null);
                setPhase('scanning');
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Try Again</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {phase === 'done' && result && (
          <Animated.View key="done" entering={FadeIn.duration(500)} style={styles.resultWrap}>
            <View style={[styles.resultCard, { borderColor: stateGlow, backgroundColor: stateGlow }]}>
              <Text style={styles.resultCardLabel}>Your State</Text>
              <Text style={[styles.resultState, { color: stateColor }]}>
                {result.state === 'panic' ? 'High Alert' :
                 result.state === 'anxiety' ? 'Elevated' :
                 result.state === 'depression' ? 'Low Energy' : 'Balanced'}
              </Text>
              <Text style={styles.resultDesc}>{result.description}</Text>
              <View style={styles.wellnessRow}>
                <Text style={styles.wellnessLabel}>Wellness</Text>
                <View style={styles.wellnessTrack}>
                  <LinearGradient
                    colors={[stateColor, stateColor + '88']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={[styles.wellnessFill, { width: `${result.wellnessPercentage}%` }]}
                  />
                </View>
                <Text style={[styles.wellnessPct, { color: stateColor }]}>{result.wellnessPercentage}%</Text>
              </View>
            </View>

            {result.state === 'panic' && (
              <TouchableOpacity onPress={() => router.push('/shield' as any)} style={[styles.actionBtn, { backgroundColor: 'rgba(245,158,11,0.15)', borderColor: 'rgba(245,158,11,0.3)' }]}>
                <Text style={[styles.actionBtnText, { color: c.amber }]}>Activate Shield →</Text>
              </TouchableOpacity>
            )}
            {result.state === 'anxiety' && (
              <>
                <TouchableOpacity onPress={() => router.push('/(tabs)/tools' as any)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Box Breathing</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/(tabs)/therapist' as any)} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Talk to Therapist</Text>
                </TouchableOpacity>
              </>
            )}
            {result.state === 'depression' && (
              <>
                <TouchableOpacity onPress={() => router.push('/meditations' as any)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Try a Meditation</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => router.push('/(tabs)/anchor' as any)} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>1% Win</Text>
                </TouchableOpacity>
              </>
            )}
            {result.state === 'baseline' && (
              <TouchableOpacity onPress={() => router.replace('/(tabs)' as any)} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Back to Home</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => setPhase('idle')} style={styles.scanAgainBtn}>
              <Text style={styles.scanAgainText}>Scan Again</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
      )}

      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        reason="vibescan"
      />
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },

    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 12,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: c.foreground },

    content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
    cameraContainer: { flex: 1, marginHorizontal: 0, marginBottom: 0 },

    idleWrap: { alignItems: 'center', width: '100%' },
    idleCircleWrap: { width: 192, height: 192, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
    idleRing: {
      position: 'absolute', width: 192, height: 192, borderRadius: 96,
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.3)',
    },
    idleRing2: {
      position: 'absolute', width: 148, height: 148, borderRadius: 74,
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.15)',
    },
    idleCircle: {
      width: 120, height: 120, borderRadius: 60,
      backgroundColor: c.muted,
      borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(139,92,246,0.3)',
      alignItems: 'center', justifyContent: 'center',
    },
    idleTitle: {
      fontSize: 26, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 10,
    },
    idleSubtitle: {
      fontSize: 14, color: c.mutedForeground, textAlign: 'center',
      lineHeight: 22, marginBottom: 28, maxWidth: 300,
    },
    errorRow: { marginBottom: 16 },
    errorText: { fontSize: 13, color: c.destructive, textAlign: 'center' },

    resultWrap: { alignItems: 'center', width: '100%' },
    resultCard: {
      width: '100%', borderRadius: 24,
      borderWidth: 1, padding: 24, marginBottom: 16,
    },
    resultCardLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginBottom: 8,
    },
    resultState: { fontSize: 32, fontWeight: '700', fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 8 },
    resultDesc: { fontSize: 13, color: c.mutedForeground, lineHeight: 20, marginBottom: 16 },
    wellnessRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    wellnessLabel: { fontSize: 12, color: c.mutedForeground, width: 56 },
    wellnessTrack: { flex: 1, height: 6, backgroundColor: c.muted, borderRadius: 3, overflow: 'hidden' },
    wellnessFill: { height: '100%', borderRadius: 3 },
    wellnessPct: { fontSize: 12, fontWeight: '600', width: 36, textAlign: 'right' },

    actionBtn: {
      width: '100%', height: 56, borderRadius: 16,
      borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    },
    actionBtnText: { fontSize: 16, fontWeight: '700' },
    primaryBtn: {
      width: '100%', height: 52, borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    },
    primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
    secondaryBtn: {
      width: '100%', height: 46, borderRadius: 16,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    },
    secondaryBtnText: { color: c.mutedForeground, fontSize: 14, fontWeight: '600' },
    scanAgainBtn: { paddingVertical: 10 },
    scanAgainText: { fontSize: 14, color: c.mutedForeground, fontWeight: '500' },
  });
}
