import { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Svg, Ellipse, Path, G } from 'react-native-svg';
import Animated, {
  useSharedValue, withTiming, withRepeat, useAnimatedStyle,
  Easing, withSequence,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppState } from '../lib/app-state';
import { analyzeEmotion } from '../lib/gemini-client';
import { classifyState, generateMockSnapshot } from '../lib/stress-engine';
import type { StressClassification } from '../lib/stress-engine';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

const OVAL_W = 200;
const OVAL_H = 268;
const LOCK_DURATION_MS = 3500;

// Seconds before auto-scan fires
const AUTO_SCAN_INITIAL = 3;
const AUTO_SCAN_RETRY   = 4;
// Sentinel: error that requires manual tap, no auto-scan
const MANUAL_ONLY = -1;

const ANALYZE_MESSAGES = [
  'Reading your stress markers…',
  'Analyzing micro-expressions…',
  'Checking liveness signals…',
  'Calibrating your wellness score…',
  'Finalizing results…',
];

const GUIDE_MESSAGES = [
  'Hold still — locking on…',
  'Stay still — almost there…',
  'Capturing…',
];

const POSITION_STEPS = [
  'Good lighting — face the camera directly',
  'Center your face inside the oval',
  'Keep a natural expression and stay still',
];

function FaceGuide() {
  return (
    <Svg width={OVAL_W} height={OVAL_H} style={StyleSheet.absoluteFill}>
      <G opacity={0.22}>
        <Ellipse cx="72" cy="108" rx="20" ry="13" stroke="white" strokeWidth="1.5" fill="none" />
        <Ellipse cx="128" cy="108" rx="20" ry="13" stroke="white" strokeWidth="1.5" fill="none" />
        <Path d="M 100 128 L 94 155 Q 100 162 106 155 L 100 128" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M 78 178 Q 100 193 122 178" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </G>
    </Svg>
  );
}

export interface VibeScanCameraProps {
  onDone: (result: StressClassification) => void;
  onCameraUnavailable?: () => void;
}

type ScanPhase = 'positioning' | 'locking' | 'analyzing';

export default function VibeScanCamera({ onDone, onCameraUnavailable }: VibeScanCameraProps) {
  const { sensitivity } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const phaseRef = useRef<'idle' | 'locking' | 'capturing' | 'analyzing'>('idle');
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [scanPhase, setScanPhase] = useState<ScanPhase>('positioning');
  const [faceError, setFaceError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [lockPct, setLockPct] = useState(0);
  const [guideIdx, setGuideIdx] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [analyzeMessage, setAnalyzeMessage] = useState(ANALYZE_MESSAGES[0]);
  const [countdown, setCountdown] = useState(AUTO_SCAN_INITIAL);

  const scanY = useSharedValue(-OVAL_H / 2);
  useEffect(() => {
    scanY.value = withRepeat(
      withTiming(OVAL_H / 2, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1, true,
    );
  }, []);
  const scanLineStyle = useAnimatedStyle(() => ({ transform: [{ translateY: scanY.value }] }));

  const ovalOpacity = useSharedValue(1);
  const ovalStyle = useAnimatedStyle(() => ({ opacity: ovalOpacity.value }));

  // ─── Permissions ───────────────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        const res = await requestPermission();
        if (!res.granted) { onCameraUnavailable?.(); return; }
      }
    })();
    return () => {
      progressTimerRef.current && clearInterval(progressTimerRef.current);
      countdownTimerRef.current && clearInterval(countdownTimerRef.current);
    };
  }, []);

  // ─── Auto-scan countdown ────────────────────────────────────────────────────
  // Fires when scanPhase enters 'positioning'. Infrastructure errors (rate limit,
  // connection) set MANUAL_ONLY so the user must tap — face/liveness errors
  // auto-retry after a longer delay.

  useEffect(() => {
    if (scanPhase !== 'positioning') return;

    // Infrastructure errors require manual tap — don't loop on rate limits
    const isInfraError = !!(faceError && (
      faceError.startsWith('Too many scans') ||
      faceError.startsWith('Analysis failed') ||
      faceError.startsWith('Could not')
    ));

    if (isInfraError) {
      setCountdown(MANUAL_ONLY);
      return;
    }

    const start = faceError ? AUTO_SCAN_RETRY : AUTO_SCAN_INITIAL;
    setCountdown(start);

    countdownTimerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current!);
          countdownTimerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      countdownTimerRef.current && clearInterval(countdownTimerRef.current);
    };
  }, [scanPhase]); // runs each time we (re-)enter positioning

  useEffect(() => {
    if (countdown === 0 && scanPhase === 'positioning') startScan();
  }, [countdown, scanPhase]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const startScan = () => {
    countdownTimerRef.current && clearInterval(countdownTimerRef.current);
    setFaceError(null);
    setLockPct(0);
    setGuideIdx(0);
    phaseRef.current = 'locking';
    setScanPhase('locking');
    startLockSequence();
  };

  const resetToPositioning = (errorMsg: string) => {
    progressTimerRef.current && clearInterval(progressTimerRef.current);
    countdownTimerRef.current && clearInterval(countdownTimerRef.current);
    phaseRef.current = 'idle';
    setAnalyzing(false);
    setLockPct(0);
    setGuideIdx(0);
    setScanProgress(0);
    setFaceError(errorMsg);
    setCountdown(MANUAL_ONLY); // clear stale countdown=0 before scanPhase triggers the effect
    setScanPhase('positioning'); // triggers countdown useEffect
  };

  // ─── Lock sequence ──────────────────────────────────────────────────────────

  const startLockSequence = () => {
    const tickMs = 80;
    const increment = (tickMs / LOCK_DURATION_MS) * 100;
    let pct = 0;

    progressTimerRef.current = setInterval(() => {
      pct = Math.min(pct + increment, 100);
      setLockPct(Math.round(pct));
      setGuideIdx(pct < 45 ? 0 : pct < 80 ? 1 : 2);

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

  // ─── Capture + Gemini analysis ──────────────────────────────────────────────

  const captureAndAnalyze = async () => {
    if (phaseRef.current !== 'locking') return;
    phaseRef.current = 'capturing';
    setAnalyzing(true);
    setScanPhase('analyzing');
    setScanProgress(0);
    setAnalyzeMessage(ANALYZE_MESSAGES[0]);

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
    } catch (e) {
      clearInterval(progressTimerRef.current!);
      const msg = e instanceof Error ? e.message : '';
      const isNoFace   = msg === 'FACE_NOT_DETECTED';
      const isNotLive  = msg === 'LIVENESS_FAILED';
      const isRateLimit = msg === 'RATE_LIMITED';

      const displayMsg = isNoFace ? 'No face detected'
        : isNotLive ? 'Liveness check failed'
        : 'Scan failed';

      const errorMsg = isNoFace
        ? 'Face not detected — make sure your face fills the oval and the lighting is good.'
        : isNotLive
        ? 'Please use your real face — a photo or screen was detected instead.'
        : isRateLimit
        ? 'Too many scans — wait a moment and tap Scan now when ready.'
        : 'Analysis failed. Check your connection and tap Scan now to retry.';

      setScanProgress(100);
      setAnalyzeMessage(displayMsg);
      setTimeout(() => resetToPositioning(errorMsg), 1200);
    }
  };

  // ─── Derived display values ─────────────────────────────────────────────────

  const ovalBorderColor = (scanPhase === 'positioning' || scanPhase === 'analyzing')
    ? 'rgba(139,92,246,0.55)'
    : lockPct < 30 ? 'rgba(139,92,246,0.7)'
    : lockPct < 60 ? '#fb923c'
    : lockPct < 90 ? '#facc15'
    : '#4ade80';

  const countdownLabel = countdown === MANUAL_ONLY ? null
    : countdown > 0 ? `Scanning in ${countdown}…`
    : 'Starting scan…';

  // ─── Render ─────────────────────────────────────────────────────────────────
  // Single unified tree — the oval overlay is ALWAYS rendered so its flex layout
  // never jumps. The analyze overlay is an additional absolute layer on top.

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />

      {/* Dimmed surround with oval cutout — always present, position never changes */}
      <View style={StyleSheet.absoluteFill}>
        <View style={[styles.dim, { flex: 1 }]} />
        <View style={styles.ovalRow}>
          <View style={[styles.dim, { flex: 1 }]} />
          <View style={{ width: OVAL_W }}>
            <Animated.View style={[styles.oval, { borderColor: ovalBorderColor, borderStyle: 'solid' }, ovalStyle]}>
              {scanPhase === 'positioning' && <FaceGuide />}
              {scanPhase === 'locking' && lockPct > 0 && (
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

      {/* Analyze overlay — layered on top during analysis, doesn't affect oval position */}
      {analyzing && (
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
      )}

      {/* Top instructions — hidden during analysis */}
      {!analyzing && (
        <View style={styles.instructions}>
          {scanPhase === 'positioning' ? (
            <>
              <Text style={styles.instrTitle}>Position Your Face</Text>
              {POSITION_STEPS.map((step, i) => (
                <View key={i} style={styles.stepRow}>
                  <Text style={styles.stepNum}>{i + 1}</Text>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </>
          ) : (
            <>
              <Text style={styles.instrTitle}>{GUIDE_MESSAGES[guideIdx]}</Text>
              <Text style={styles.instrSub}>Keep your face inside the oval</Text>
            </>
          )}
        </View>
      )}

      {/* Bottom — countdown / status — hidden during analysis */}
      {!analyzing && (
        scanPhase === 'positioning' ? (
          <View style={styles.autoScanWrap}>
            {faceError ? (
              <Text style={styles.faceErrorText}>{faceError}</Text>
            ) : null}
            {countdownLabel ? (
              <Text style={styles.countdownText}>{countdownLabel}</Text>
            ) : null}
            <TouchableOpacity onPress={startScan} activeOpacity={0.7}>
              <Text style={styles.scanNowText}>
                {countdown === MANUAL_ONLY ? 'Tap to scan now' : 'Scan now'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.statusPill}>
            <View style={[styles.statusDot, { backgroundColor: lockPct >= 90 ? '#4ade80' : lockPct >= 40 ? '#facc15' : '#a78bfa' }]} />
            <Text style={styles.statusText}>
              {lockPct >= 100 ? 'Captured' : lockPct >= 40 ? `Locking… ${lockPct}%` : 'Scanning…'}
            </Text>
          </View>
        )
      )}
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
      alignItems: 'center', paddingHorizontal: 24,
    },
    instrTitle: {
      color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 8,
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },
    instrSub: {
      color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4,
      textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
    },
    stepRow: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      marginBottom: 5, width: '100%', paddingHorizontal: 8,
    },
    stepNum: {
      color: '#a78bfa', fontSize: 12, fontWeight: '800', width: 16,
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
    },
    stepText: {
      color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 17, flex: 1,
      textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
    },

    autoScanWrap: {
      position: 'absolute', bottom: 28, left: 24, right: 24,
      alignItems: 'center', gap: 8,
    },
    faceErrorText: {
      color: '#fca5a5', fontSize: 12, textAlign: 'center', lineHeight: 18,
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
      marginBottom: 4,
    },
    countdownText: {
      color: '#fff', fontSize: 16, fontWeight: '700',
      textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },
    scanNowText: {
      color: 'rgba(167,139,250,0.9)', fontSize: 13, fontWeight: '600',
      textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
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

    analyzeOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.88)',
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
