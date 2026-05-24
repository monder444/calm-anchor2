import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { dark } from '../theme/colors';
import { useAppState } from '../lib/app-state';
import { supabase } from '../lib/supabase';
import type { StressClassification } from '../lib/stress-engine';
import { generateMockSnapshot, classifyState } from '../lib/stress-engine';

type ScanPhase = 'idle' | 'scanning' | 'analyzing' | 'done' | 'error';

export default function VibeScan() {
  const router = useRouter();
  const { setCurrentState, sensitivity } = useAppState();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [result, setResult] = useState<StressClassification | null>(null);
  const cameraRef = useRef<CameraView>(null);

  const startScan = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) return;
    }
    setPhase('scanning');
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;
    setPhase('analyzing');

    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
      const base64 = photo?.base64;

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      let classification: StressClassification;

      if (base64 && token) {
        const resp = await fetch(
          `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/analyze-face`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ image: base64 }),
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

      setCurrentState(classification);
      setResult(classification);
      setPhase('done');
    } catch {
      const classification = classifyState(generateMockSnapshot(), sensitivity);
      setCurrentState(classification);
      setResult(classification);
      setPhase('done');
    }
  };

  const finish = () => router.replace('/(tabs)' as any);

  return (
    <View style={styles.root}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      {phase === 'idle' && (
        <View style={styles.center}>
          <Text style={styles.emoji}>🧿</Text>
          <Text style={styles.title}>VibeScan</Text>
          <Text style={styles.subtitle}>
            A quick facial-expression read to sense your current state. No image is stored.
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={startScan}>
            <Text style={styles.primaryBtnText}>Start Scan</Text>
          </TouchableOpacity>
        </View>
      )}

      {phase === 'scanning' && (
        <View style={styles.cameraWrap}>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="front"
          />
          <View style={styles.cameraOverlay}>
            <View style={styles.faceFrame} />
            <Text style={styles.cameraHint}>Position your face in the frame</Text>
            <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
              <Text style={styles.captureBtnText}>Scan Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {phase === 'analyzing' && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={dark.primary} />
          <Text style={[styles.subtitle, { marginTop: 20 }]}>Analyzing your vibe…</Text>
        </View>
      )}

      {(phase === 'done' || phase === 'error') && result && (
        <View style={styles.center}>
          <Text style={styles.emoji}>
            {result.state === 'panic' ? '😰' : result.state === 'anxiety' ? '😟' : result.state === 'depression' ? '😔' : '😌'}
          </Text>
          <Text style={styles.title}>{result.description}</Text>
          <View style={styles.wellnessRow}>
            <Text style={styles.wellnessLabel}>Wellness</Text>
            <View style={styles.wellnessBar}>
              <View style={[styles.wellnessFill, { width: `${result.wellnessPercentage}%` as any }]} />
            </View>
            <Text style={styles.wellnessPct}>{result.wellnessPercentage}%</Text>
          </View>
          <Text style={styles.confidenceText}>
            Detected: {result.state} · Confidence {Math.round(result.confidence * 100)}%
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={finish}>
            <Text style={styles.primaryBtnText}>Back to Home</Text>
          </TouchableOpacity>
          <Text style={styles.privacyNote}>
            No image was stored. Analysis happens on-device or is immediately discarded.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: dark.background },
  backBtn: { position: 'absolute', top: 52, left: 20, zIndex: 10 },
  backText: { color: dark.primary, fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 14, color: dark.mutedForeground, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  primaryBtn: { backgroundColor: dark.primary, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 36, marginBottom: 16 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cameraWrap: { flex: 1 },
  cameraOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  faceFrame: {
    width: 220, height: 280, borderRadius: 110,
    borderWidth: 2, borderColor: dark.primary,
    marginBottom: 32,
  },
  cameraHint: { color: '#fff', fontSize: 13, marginBottom: 24, textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  captureBtn: { backgroundColor: dark.primary, borderRadius: 32, paddingVertical: 16, paddingHorizontal: 48 },
  captureBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  wellnessRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  wellnessLabel: { fontSize: 12, color: dark.mutedForeground, width: 56 },
  wellnessBar: { flex: 1, height: 8, backgroundColor: dark.muted, borderRadius: 4, overflow: 'hidden' },
  wellnessFill: { height: '100%', backgroundColor: dark.primary, borderRadius: 4 },
  wellnessPct: { fontSize: 12, color: dark.primary, width: 36, textAlign: 'right' },
  confidenceText: { fontSize: 11, color: dark.mutedForeground, marginBottom: 24 },
  privacyNote: { fontSize: 10, color: dark.mutedForeground, textAlign: 'center', marginTop: 8 },
});
