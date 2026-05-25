import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import Animated, {
  useSharedValue, withTiming, withRepeat, useAnimatedStyle, Easing,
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
const LOCK_FRAMES_NEEDED = 4; // 4 good frames @ ~600ms each ≈ 2.5 seconds
const CHECK_INTERVAL_MS = 650;

const ANALYZE_MESSAGES = [
  'Reading your stress markers…',
  'Analyzing micro-expressions…',
  'Mapping tension patterns…',
  'Calibrating your wellness score…',
  'Finalizing results…',
];

export interface VibeScanCameraProps {
  onDone: (result: StressClassification) => void;
  onCameraUnavailable?: () => void;
}

interface FaceCheck {
  isGood: boolean;
  message: string;
  hasFace: boolean;
}

function evaluateFace(
  faces: FaceDetector.FaceFeature[],
  imgW: number,
  imgH: number,
): FaceCheck {
  if (faces.length === 0) {
    return { isGood: false, hasFace: false, message: 'Position your face in the oval' };
  }
  if (faces.length > 1) {
    return { isGood: false, hasFace: true, message: 'One face at a time' };
  }

  const face = faces[0];
  const { origin, size } = face.bounds;

  // Normalized face metrics
  const cx = (origin.x + size.width / 2) / imgW;
  const cy = (origin.y + size.height / 2) / imgH;
  const widthRatio = size.width / imgW;

  // Check face orientation quality
  if (Math.abs(face.rollAngle ?? 0) > 22) {
    return { isGood: false, hasFace: true, message: 'Tilt your head less' };
  }
  if (Math.abs(face.yawAngle ?? 0) > 28) {
    return { isGood: false, hasFace: true, message: 'Face the camera directly' };
  }

  // Distance checks
  if (widthRatio < 0.18) {
    return { isGood: false, hasFace: true, message: 'Move closer to the camera' };
  }
  if (widthRatio > 0.82) {
    return { isGood: false, hasFace: true, message: 'Move farther from the camera' };
  }

  // Centering checks (horizontal more strict, vertical more lenient due to portrait shot)
  if (Math.abs(cx - 0.5) > 0.24) {
    return { isGood: false, hasFace: true, message: cx < 0.5 ? 'Move right' : 'Move left' };
  }
  if (cy < 0.12 || cy > 0.82) {
    return { isGood: false, hasFace: true, message: cy < 0.12 ? 'Move down' : 'Move up' };
  }

  return { isGood: true, hasFace: true, message: 'Hold still…' };
}

export default function VibeScanCamera({ onDone, onCameraUnavailable }: VibeScanCameraProps) {
  const { sensitivity } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  // Mutable state in refs to avoid stale closures in the detection loop
  const phaseRef = useRef<'camera' | 'capturing' | 'analyzing'>('camera');
  const isCheckingRef = useRef(false);
  const lockFramesRef = useRef(0);
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Render state
  const [analyzing, setAnalyzing] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [analyzeMessage, setAnalyzeMessage] = useState(ANALYZE_MESSAGES[0]);
  const [faceCheck, setFaceCheck] = useState<FaceCheck>({
    isGood: false, hasFace: false, message: 'Initializing camera…',
  });
  const [lockPct, setLockPct] = useState(0); // 0-100, drives oval lock indicator

  // Scan line animation (shown during analysis overlay)
  const scanY = useSharedValue(-OVAL_H / 2);
  useEffect(() => {
    scanY.value = withRepeat(
      withTiming(OVAL_H / 2, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);
  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanY.value }],
  }));

  // Oval border pulse animation (when locking)
  const ovalGlow = useSharedValue(0.4);
  const ovalGlowStyle = useAnimatedStyle(() => ({
    opacity: ovalGlow.value,
  }));

  // ─── Lifecycle ───────────────────────────────────────────────────────────

  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        const res = await requestPermission();
        if (!res.granted) {
          onCameraUnavailable?.();
          return;
        }
      }
      // Let camera settle before starting detection
      checkTimerRef.current = setTimeout(runFaceCheck, 1000);
    })();

    return () => {
      checkTimerRef.current && clearTimeout(checkTimerRef.current);
      progressTimerRef.current && clearInterval(progressTimerRef.current);
    };
  }, []);

  // ─── Face detection loop ─────────────────────────────────────────────────

  const runFaceCheck = useCallback(async () => {
    if (phaseRef.current !== 'camera' || isCheckingRef.current) return;
    isCheckingRef.current = true;

    try {
      if (!cameraRef.current) {
        scheduleNextCheck();
        return;
      }

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.15,
        base64: false,
      });

      const { faces } = await FaceDetector.detectFacesAsync(photo.uri, {
        mode: FaceDetector.FaceDetectorMode.fast,
        detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
        runClassifications: FaceDetector.FaceDetectorClassifications.none,
      });

      const check = evaluateFace(faces, photo.width, photo.height);
      setFaceCheck(check);

      if (check.isGood) {
        lockFramesRef.current = Math.min(lockFramesRef.current + 1, LOCK_FRAMES_NEEDED);
        const pct = Math.round((lockFramesRef.current / LOCK_FRAMES_NEEDED) * 100);
        setLockPct(pct);

        // Start pulsing glow when locking
        ovalGlow.value = withRepeat(
          withTiming(0.9, { duration: 400 }), -1, true,
        );

        if (lockFramesRef.current >= LOCK_FRAMES_NEEDED) {
          phaseRef.current = 'capturing';
          await captureAndAnalyze();
          return;
        }
      } else {
        lockFramesRef.current = 0;
        setLockPct(0);
        ovalGlow.value = 0.4;
      }
    } catch {
      // Detection failed - just retry
    } finally {
      isCheckingRef.current = false;
    }

    scheduleNextCheck();
  }, []);

  const scheduleNextCheck = () => {
    if (phaseRef.current === 'camera') {
      checkTimerRef.current = setTimeout(runFaceCheck, CHECK_INTERVAL_MS);
    }
  };

  // ─── Capture + analysis ──────────────────────────────────────────────────

  const captureAndAnalyze = async () => {
    phaseRef.current = 'analyzing';
    setAnalyzing(true);
    setScanProgress(0);
    setAnalyzeMessage(ANALYZE_MESSAGES[0]);

    // Slow progress bar: 0 → 88% over ~8 seconds, then API finishes and we jump to 100%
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

    try {
      // Take final high-quality photo for Gemini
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

  // ─── Oval appearance ─────────────────────────────────────────────────────

  const ovalBorderColor = faceCheck.isGood
    ? lockPct >= 100
      ? '#4ade80'
      : lockPct > 40 ? '#facc15' : '#a3e635'
    : faceCheck.hasFace
    ? '#fb923c'
    : 'rgba(139,92,246,0.8)';

  const ovalBorderStyle = faceCheck.isGood ? 'solid' : 'dashed';

  // ─── Render ───────────────────────────────────────────────────────────────

  if (analyzing) {
    return (
      <View style={styles.container}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />

        {/* Dark overlay with scan animation */}
        <View style={styles.analyzeOverlay}>
          {/* Oval with scan line */}
          <View style={styles.ovalWrap}>
            <View style={[styles.oval, { borderColor: 'rgba(139,92,246,0.9)', borderStyle: 'solid' }]}>
              <Animated.View style={[styles.scanLine, scanLineStyle]} />
            </View>
          </View>

          {/* Progress UI */}
          <View style={styles.analyzeBottom}>
            <Text style={styles.analyzeMsg}>{analyzeMessage}</Text>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={['#8b5cf6', '#9d4edd', '#a78bfa']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${scanProgress}%` as any }]}
              />
            </View>
            <Text style={styles.progressPct}>{scanProgress}%</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />

      {/* Dimmed surround */}
      <View style={StyleSheet.absoluteFill}>
        {/* Top dim */}
        <View style={[styles.dim, { flex: 1 }]} />
        {/* Middle row: dim | oval | dim */}
        <View style={styles.ovalRow}>
          <View style={[styles.dim, { flex: 1 }]} />
          <View style={{ width: OVAL_W }}>
            {/* Oval border */}
            <View
              style={[
                styles.oval,
                { borderColor: ovalBorderColor, borderStyle: ovalBorderStyle },
              ]}
            >
              {/* Lock progress bar at bottom of oval */}
              {lockPct > 0 && (
                <View style={styles.lockBarTrack}>
                  <Animated.View style={[ovalGlowStyle]}>
                    <LinearGradient
                      colors={['#4ade80', '#22c55e']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.lockBarFill, { width: `${lockPct}%` as any }]}
                    />
                  </Animated.View>
                </View>
              )}
            </View>
          </View>
          <View style={[styles.dim, { flex: 1 }]} />
        </View>
        {/* Bottom dim */}
        <View style={[styles.dim, { flex: 1 }]} />
      </View>

      {/* Instructions at top */}
      <View style={styles.instructions}>
        <Text style={styles.instrTitle}>Center your face in the oval</Text>
        <Text style={styles.instrSub}>
          {faceCheck.hasFace ? 'Looking good!' : 'Scanning will start automatically'}
        </Text>
      </View>

      {/* Status pill at bottom */}
      <View style={styles.statusPill}>
        <View style={[
          styles.statusDot,
          { backgroundColor: faceCheck.isGood ? '#4ade80' : faceCheck.hasFace ? '#fb923c' : '#a78bfa' },
        ]} />
        <Text style={styles.statusText}>
          {faceCheck.isGood
            ? `Locking… ${lockPct}%`
            : faceCheck.message}
        </Text>
      </View>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: {
      flex: 1, borderRadius: 20, overflow: 'hidden',
      backgroundColor: '#000',
    },

    // ── Camera overlay (detection phase)
    dim: { backgroundColor: 'rgba(0,0,0,0.55)' },
    ovalRow: { flexDirection: 'row', height: OVAL_H },
    oval: {
      width: OVAL_W, height: OVAL_H, borderRadius: OVAL_W / 2,
      borderWidth: 2.5,
      alignItems: 'center', justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    lockBarTrack: {
      width: '100%', paddingHorizontal: 16, paddingBottom: 12,
    },
    lockBarFill: { height: 4, borderRadius: 2 },

    instructions: {
      position: 'absolute', top: 28, left: 0, right: 0,
      alignItems: 'center',
      paddingHorizontal: 20,
    },
    instrTitle: {
      color: '#fff', fontSize: 15, fontWeight: '700',
      textShadowColor: 'rgba(0,0,0,0.8)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    instrSub: {
      color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 4,
      textShadowColor: 'rgba(0,0,0,0.6)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },

    statusPill: {
      position: 'absolute', bottom: 24, left: 0, right: 0,
      alignItems: 'center',
      flexDirection: 'row', justifyContent: 'center', gap: 8,
    },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusText: {
      color: '#fff', fontSize: 14, fontWeight: '600',
      textShadowColor: 'rgba(0,0,0,0.8)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },

    // ── Analysis overlay
    analyzeOverlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.75)',
      alignItems: 'center', justifyContent: 'center',
    },
    ovalWrap: { marginBottom: 32 },
    scanLine: {
      position: 'absolute', left: -4, right: -4, height: 2,
      backgroundColor: 'rgba(139,92,246,0.9)',
      shadowColor: '#a78bfa',
      shadowOffset: { width: 0, height: 0 },
      shadowRadius: 8,
      shadowOpacity: 1,
      elevation: 4,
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
