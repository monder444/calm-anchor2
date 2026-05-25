import { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Animated, {
  useSharedValue, withTiming, withRepeat, useAnimatedStyle,
  Easing, withSequence,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppState } from '../lib/app-state';
import { analyzeEmotion } from '../lib/gemini-client';
import { generateMockSnapshot, classifyState } from '../lib/stress-engine';
import type { StressClassification } from '../lib/stress-engine';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

const OVAL_W = 200;
const OVAL_H = 268;

// Countdown before capture starts (seconds the user sees the oval)
const LOCK_DURATION_MS = 3500;

const ANALYZE_MESSAGES = [
  'Reading your stress markers…',
  'Analyzing micro-expressions…',
  'Mapping tension patterns…',
  'Calibrating your wellness score…',
  'Finalizing results…',
];

const GUIDE_MESSAGES = [
  'Center your face in the oval',
  'Hold still — locking on…',
  'Almost there…',
];

export interface VibeScanCameraProps {
  onDone: (result: StressClassification) => void;
  onCameraUnavailable?: () => void;
}

export default function VibeScanCamera({ onDone, onCameraUnavailable }: VibeScanCameraProps) {
  const { sensitivity } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const phaseRef = useRef<'locking' | 'capturing' | 'analyzing'>('locking');
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Render state
  const [analyzing, setAnalyzing] = useState(false);
  const [lockPct, setLockPct] = useState(0);       // 0–100 drives the green lock bar
  const [guideIdx, setGuideIdx] = useState(0);     // which hint message to show
  const [scanProgress, setScanProgress] = useState(0);
  const [analyzeMessage, setAnalyzeMessage] = useState(ANALYZE_MESSAGES[0]);

  // Scan line animation (analysis phase)
  const scanY = useSharedValue(-OVAL_H / 2);
  useEffect(() => {
    scanY.value = withRepeat(
      withTiming(OVAL_H / 2, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1, true,
    );
  }, []);
  const scanLineStyle = useAnimatedStyle(() => ({ transform: [{ translateY: scanY.value }] }));

  // Oval border pulse (locking phase)
  const ovalOpacity = useSharedValue(1);
  const ovalStyle = useAnimatedStyle(() => ({ opacity: ovalOpacity.value }));

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        const res = await requestPermission();
        if (!res.granted) { onCameraUnavailable?.(); return; }
      }
      startLockSequence();
    })();

    return () => {
      lockTimerRef.current && clearTimeout(lockTimerRef.current);
      progressTimerRef.current && clearInterval(progressTimerRef.current);
    };
  }, []);

  // ─── Lock sequence ─────────────────────────────────────────────────────────

  const startLockSequence = () => {
    // Progress: 0 → 100 over LOCK_DURATION_MS
    const tickMs = 80;
    const increment = (tickMs / LOCK_DURATION_MS) * 100;

    let pct = 0;
    progressTimerRef.current = setInterval(() => {
      pct = Math.min(pct + increment, 100);
      setLockPct(Math.round(pct));

      // Cycle guide messages
      const idx = pct < 30 ? 0 : pct < 75 ? 1 : 2;
      setGuideIdx(idx);

      // Pulse the oval border as it locks
      if (pct > 40 && pct < 98) {
        ovalOpacity.value = withSequence(
          withTiming(0.6, { duration: 180 }),
          withTiming(1, { duration: 180 }),
        );
      }

      if (pct >= 100) {
        clearInterval(progressTimerRef.current!);
        captureAndAnalyze();
      }
    }, tickMs);
  };

  // ─── Capture + Gemini analysis ─────────────────────────────────────────────

  const captureAndAnalyze = async () => {
    if (phaseRef.current !== 'locking') return;
    phaseRef.current = 'capturing';
    setAnalyzing(true);
    setScanProgress(0);
    setAnalyzeMessage(ANALYZE_MESSAGES[0]);

    // Slow progress: 0 → 88% over ~8 s, then jump to 100 when Gemini returns
    let progress = 0;
    progressTimerRef.current = setInterval(() => {
      progress = Math.min(progress + 1.1, 88);
      setScanProgress(Math.round(progress));
      const idx = Math.min(
        Math.floor((progress / 88) * ANALYZE_MESSAGES.length),
        ANALYZE_MESSAGES.length - 1,
      );
      setAnalyzeMessage(ANALYZE_MESSAGES[idx]);
    }, 100);

    phaseRef.current = 'analyzing';

    try {
      const photo = cameraRef.current
        ? await cameraRef.current.takePictureAsync({ quality: 0.85, base64: true })
        : null;

      let result: StressClassification;
      if (photo?.base64) {
        result = await analyzeEmotion(photo.base64);
      } else {
        result = classifyState(generateMockSnapshot(), sensitivity);
      }

      clearInterval(progressTimerRef.current!);
      setScanProgress(100);
      setAnalyzeMessage('Analysis complete');
      setTimeout(() => onDone(result), 700);
    } catch {
      clearInterval(progressTimerRef.current!);
      const fallback = classifyState(generateMockSnapshot(), sensitivity);
      setScanProgress(100);
      setTimeout(() => onDone(fallback), 700);
    }
  };

  // ─── Oval color: grey → amber → yellow → green as lock progresses ──────────

  const ovalBorderColor =
    lockPct < 30 ? 'rgba(139,92,246,0.7)' :
    lockPct < 60 ? '#fb923c' :
    lockPct < 90 ? '#facc15' :
    '#4ade80';

  // ─── Render: analysis overlay ───────────────────────────────────────────────

  if (analyzing) {
    return (
      <View style={styles.container}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
        <View style={styles.analyzeOverlay}>
          <View style={styles.ovalWrap}>
            <View style={[styles.oval, { borderColor: 'rgba(139,92,246,0.9)', borderStyle: 'solid' }]}>
              <Animated.View style={[styles.scanLine, scanLineStyle]} />
            </View>
          </View>
          <View style={styles.analyzeBottom}>
            <Text style={styles.analyzeMsg}>{analyzeMessage}</Text>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={['#8b5cf6', '#9d4edd', '#a78bfa']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${scanProgress}%` as any }]}
              />
            </View>
            <Text style={styles.progressPct}>{scanProgress}%</Text>
          </View>
        </View>
      </View>
    );
  }

  // ─── Render: locking phase ──────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />

      {/* Dimmed surround with oval cutout */}
      <View style={StyleSheet.absoluteFill}>
        <View style={[styles.dim, { flex: 1 }]} />
        <View style={styles.ovalRow}>
          <View style={[styles.dim, { flex: 1 }]} />
          <View style={{ width: OVAL_W }}>
            <Animated.View style={[styles.oval, { borderColor: ovalBorderColor, borderStyle: 'solid' }, ovalStyle]}>
              {/* Lock progress bar at oval bottom */}
              {lockPct > 0 && (
                <View style={styles.lockBarTrack}>
                  <LinearGradient
                    colors={['#4ade80', '#22c55e']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={[styles.lockBarFill, { width: `${lockPct}%` as any }]}
                  />
                </View>
              )}
            </Animated.View>
          </View>
          <View style={[styles.dim, { flex: 1 }]} />
        </View>
        <View style={[styles.dim, { flex: 1 }]} />
      </View>

      {/* Top instruction */}
      <View style={styles.instructions}>
        <Text style={styles.instrTitle}>{GUIDE_MESSAGES[guideIdx]}</Text>
        <Text style={styles.instrSub}>Keep your face inside the oval</Text>
      </View>

      {/* Status pill */}
      <View style={styles.statusPill}>
        <View style={[styles.statusDot, { backgroundColor: lockPct >= 90 ? '#4ade80' : lockPct >= 40 ? '#facc15' : '#a78bfa' }]} />
        <Text style={styles.statusText}>
          {lockPct >= 100 ? 'Captured' : lockPct >= 40 ? `Locking… ${lockPct}%` : 'Scanning…'}
        </Text>
      </View>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000' },

    dim: { backgroundColor: 'rgba(0,0,0,0.55)' },
    ovalRow: { flexDirection: 'row', height: OVAL_H },
    oval: {
      width: OVAL_W, height: OVAL_H, borderRadius: OVAL_W / 2,
      borderWidth: 2.5,
      alignItems: 'center', justifyContent: 'flex-end',
      overflow: 'hidden',
    },

    lockBarTrack: { width: '100%', paddingHorizontal: 16, paddingBottom: 12 },
    lockBarFill: { height: 4, borderRadius: 2 },

    instructions: {
      position: 'absolute', top: 28, left: 0, right: 0,
      alignItems: 'center', paddingHorizontal: 20,
    },
    instrTitle: {
      color: '#fff', fontSize: 15, fontWeight: '700',
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },
    instrSub: {
      color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4,
      textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
    },

    statusPill: {
      position: 'absolute', bottom: 24, left: 0, right: 0,
      flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: {
      color: '#fff', fontSize: 14, fontWeight: '600',
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },

    // Analysis overlay
    analyzeOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.75)',
      alignItems: 'center', justifyContent: 'center',
    },
    ovalWrap: { marginBottom: 32 },
    scanLine: {
      position: 'absolute', left: -4, right: -4, height: 2,
      backgroundColor: 'rgba(139,92,246,0.9)',
      shadowColor: '#a78bfa', shadowOffset: { width: 0, height: 0 },
      shadowRadius: 8, shadowOpacity: 1, elevation: 4,
    },
    analyzeBottom: { alignItems: 'center', width: '78%' },
    analyzeMsg: {
      color: '#fff', fontSize: 14, fontWeight: '500',
      textAlign: 'center', marginBottom: 16, lineHeight: 20,
    },
    progressTrack: {
      width: '100%', height: 6,
      backgroundColor: 'rgba(255,255,255,0.15)',
      borderRadius: 3, overflow: 'hidden', marginBottom: 8,
    },
    progressFill: { height: '100%', borderRadius: 3 },
    progressPct: { color: 'rgba(255,255,255,0.6)', fontSize: 12 },
  });
}
