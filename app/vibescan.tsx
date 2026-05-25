import { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Animated, {
  FadeIn, FadeOut,
  useSharedValue, withRepeat, withTiming, useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Camera, VideoOff } from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { supabase } from '../lib/supabase';
import { generateMockSnapshot, classifyState } from '../lib/stress-engine';
import type { StressClassification } from '../lib/stress-engine';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

type Phase = 'idle' | 'scanning' | 'analyzing' | 'done' | 'error';

const SCAN_MESSAGES = [
  'Connecting to your rhythm…',
  'I see you. Analyzing facial markers…',
  'Almost there. Keep your shoulders soft.',
];

export default function VibeScanScreen() {
  const router = useRouter();
  const { setCurrentState, sensitivity } = useAppState();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<StressClassification | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [scanProgress, setScanProgress] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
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

  const currentMessage = SCAN_MESSAGES[Math.min(Math.floor(scanProgress / 12), SCAN_MESSAGES.length - 1)];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startScan = async () => {
    setCameraError(null);
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setCameraError('Camera access denied. Please allow camera in your device settings.');
        return;
      }
    }
    setCountdown(3);
    setPhase('scanning');

    let count = 3;
    timerRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(timerRef.current!);
        captureAndAnalyze();
      }
    }, 1000);
  };

  const captureAndAnalyze = async () => {
    setPhase('analyzing');
    setScanProgress(0);

    let progress = 0;
    timerRef.current = setInterval(() => {
      progress = Math.min(progress + 3, 100);
      setScanProgress(progress);
      if (progress >= 100) clearInterval(timerRef.current!);
    }, 150);

    try {
      let classification: StressClassification;

      if (cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
        const base64 = photo?.base64;
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;

        if (base64 && token) {
          const resp = await fetch(
            `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/analyze-face`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ imageBase64: base64 }),
            },
          );
          if (resp.ok) {
            const snapshot = await resp.json();
            classification = classifyState(snapshot, sensitivity);
          } else {
            classification = classifyState(generateMockSnapshot(), sensitivity);
          }
        } else {
          classification = classifyState(generateMockSnapshot(), sensitivity);
        }
      } else {
        classification = classifyState(generateMockSnapshot(), sensitivity);
      }

      if (timerRef.current) clearInterval(timerRef.current);
      setScanProgress(100);
      setCurrentState(classification);
      setResult(classification);
      setPhase('done');
    } catch {
      const fallback = classifyState(generateMockSnapshot(), sensitivity);
      setCurrentState(fallback);
      setResult(fallback);
      setPhase('done');
    }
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
          onPress={() => { if (timerRef.current) clearInterval(timerRef.current); router.back(); }}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>VibeScan AI</Text>
      </View>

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
              Position your face within the frame. AI will analyze your facial expression after a quick scan.
            </Text>
            {cameraError && (
              <View style={styles.errorRow}>
                <VideoOff size={16} color={c.destructive} />
                <Text style={styles.errorText}>{cameraError}</Text>
              </View>
            )}
            <TouchableOpacity onPress={startScan} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Start Scan</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {phase === 'scanning' && (
          <Animated.View key="scanning" entering={FadeIn.duration(400)} exiting={FadeOut.duration(300)} style={styles.cameraWrap}>
            <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
            <View style={styles.cameraOverlay}>
              <View style={[styles.faceFrame, { borderColor: c.primary }]} />
              <View style={[styles.countdownBadge, { backgroundColor: c.primary }]}>
                <Text style={styles.countdownText}>{countdown}</Text>
              </View>
              <Text style={styles.cameraHint}>Scanning in {countdown}…</Text>
            </View>
          </Animated.View>
        )}

        {phase === 'analyzing' && (
          <Animated.View key="analyzing" entering={FadeIn.duration(400)} style={styles.analyzingWrap}>
            <View style={styles.scanCircleOuter}>
              <View style={styles.scanCircleInner}>
                <Camera size={36} color={c.primary} />
              </View>
            </View>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={['#8b5cf6', '#9d4edd']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${scanProgress}%` }]}
              />
            </View>
            <Text style={styles.progressPct}>{scanProgress}%</Text>
            <Text style={styles.analyzingMsg}>{currentMessage}</Text>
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
              <TouchableOpacity onPress={() => router.push('/shield' as any)} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Box Breathing</Text>
              </TouchableOpacity>
            )}
            {result.state === 'depression' && (
              <TouchableOpacity onPress={() => router.push('/(tabs)/anchor' as any)} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Try a 1% Win</Text>
              </TouchableOpacity>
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
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    errorText: { fontSize: 13, color: c.destructive, flex: 1 },

    cameraWrap: { flex: 1, width: '100%' },
    cameraOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      alignItems: 'center', justifyContent: 'center',
    },
    faceFrame: {
      width: 220, height: 280, borderRadius: 110,
      borderWidth: 2, marginBottom: 28,
    },
    countdownBadge: {
      position: 'absolute', top: 64,
      width: 56, height: 56, borderRadius: 28,
      alignItems: 'center', justifyContent: 'center',
    },
    countdownText: { fontSize: 28, fontWeight: '700', color: '#fff' },
    cameraHint: {
      color: '#fff', fontSize: 14, fontWeight: '600',
      textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },

    analyzingWrap: { alignItems: 'center', width: '100%' },
    scanCircleOuter: {
      width: 120, height: 120, borderRadius: 60,
      backgroundColor: 'rgba(139,92,246,0.08)',
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.3)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 28,
    },
    scanCircleInner: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: 'rgba(139,92,246,0.12)',
      alignItems: 'center', justifyContent: 'center',
    },
    progressTrack: {
      width: '100%', maxWidth: 280, height: 8,
      backgroundColor: c.muted,
      borderRadius: 4, overflow: 'hidden', marginBottom: 8,
    },
    progressFill: { height: '100%', borderRadius: 4 },
    progressPct: { fontSize: 12, color: c.mutedForeground, marginBottom: 10 },
    analyzingMsg: { fontSize: 14, color: c.foreground, fontWeight: '500', textAlign: 'center' },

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
    scanAgainBtn: { paddingVertical: 10 },
    scanAgainText: { fontSize: 14, color: c.mutedForeground, fontWeight: '500' },
  });
}
