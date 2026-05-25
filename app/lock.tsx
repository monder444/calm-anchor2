import { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Vibration } from 'react-native';
import Animated, {
  FadeIn, useSharedValue, withSequence, withTiming, useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Svg, Path, Circle } from 'react-native-svg';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { verifyPin, authenticateBiometric } from '../lib/local-auth';

const PAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
] as const;

export default function LockScreen() {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { pinEnabled, biometricEnabled, setSessionUnlocked } = useAppState();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const shake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-12, { duration: 50 }),
      withTiming(12, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, [shakeX]);

  const tryBiometric = useCallback(async () => {
    if (!biometricEnabled) return;
    const ok = await authenticateBiometric();
    if (ok) setSessionUnlocked(true);
  }, [biometricEnabled, setSessionUnlocked]);

  useEffect(() => {
    if (biometricEnabled) {
      const t = setTimeout(tryBiometric, 400);
      return () => clearTimeout(t);
    }
  }, []);

  const handleDigit = useCallback(async (d: string) => {
    if (checking) return;
    if (d === '⌫') {
      setPin(prev => prev.slice(0, -1));
      setError('');
      return;
    }
    if (!d) return;
    const next = pin + d;
    if (next.length > 6) return;
    setPin(next);

    if (next.length === 6) {
      setChecking(true);
      const ok = await verifyPin(next);
      setChecking(false);
      if (ok) {
        setSessionUnlocked(true);
      } else {
        shake();
        Vibration.vibrate(300);
        setError('Incorrect PIN. Try again.');
        setTimeout(() => setPin(''), 300);
      }
    }
  }, [pin, checking, shake, setSessionUnlocked]);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <Animated.View entering={FadeIn.duration(400)} style={styles.inner}>
        {/* Logo */}
        <LinearGradient
          colors={['#1a0e2e', '#2d1b69', '#1e1040']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.logoBox}
        >
          <Svg width={36} height={36} viewBox="0 0 64 64">
            <Circle cx="32" cy="32" r="14" fill="rgba(167,139,250,0.18)" />
            <Path
              d="M 32 2 L 40 24 L 60 32 L 40 40 L 32 62 L 24 40 L 4 32 L 24 24 Z"
              fill="#e9d5ff"
            />
            <Circle cx="32" cy="32" r="5" fill="#fff" />
          </Svg>
        </LinearGradient>

        <Text style={styles.title}>Vesper</Text>
        <Text style={styles.subtitle}>
          {pinEnabled ? 'Enter your PIN to continue' : 'Verify your identity to continue'}
        </Text>

        {pinEnabled && (
          <Animated.View style={[styles.dotsRow, shakeStyle]}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
            ))}
          </Animated.View>
        )}

        {!!error && <Text style={styles.errorText}>{error}</Text>}

        {pinEnabled && (
          <View style={styles.pad}>
            {PAD_ROWS.map((row, ri) => (
              <View key={ri} style={styles.padRow}>
                {row.map((d, di) => (
                  <TouchableOpacity
                    key={di}
                    onPress={() => handleDigit(d)}
                    disabled={!d || checking}
                    activeOpacity={d ? 0.65 : 1}
                    style={[styles.padKey, !d && styles.padKeyEmpty]}
                  >
                    <Text style={[styles.padKeyText, !d && { color: 'transparent' }]}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        )}

        {biometricEnabled && (
          <TouchableOpacity onPress={tryBiometric} style={styles.bioBtn} activeOpacity={0.8}>
            <Text style={styles.bioBtnText}>
              {pinEnabled ? 'Use fingerprint instead' : 'Unlock with fingerprint'}
            </Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    inner: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 32, paddingBottom: 40,
    },

    logoBox: {
      width: 72, height: 72, borderRadius: 24,
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: 'rgba(167,139,250,0.25)',
      marginBottom: 20,
    },
    title: {
      fontSize: 32, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', letterSpacing: 2, marginBottom: 8,
    },
    subtitle: {
      fontSize: 14, color: c.mutedForeground, textAlign: 'center',
      marginBottom: 36, lineHeight: 20,
    },

    dotsRow: { flexDirection: 'row', gap: 16, marginBottom: 8 },
    dot: {
      width: 14, height: 14, borderRadius: 7,
      borderWidth: 2, borderColor: c.mutedForeground,
    },
    dotFilled: { backgroundColor: c.primary, borderColor: c.primary },

    errorText: {
      fontSize: 13, color: c.destructive, textAlign: 'center',
      marginBottom: 4, marginTop: 8,
    },

    pad: { gap: 10, marginTop: 16 },
    padRow: { flexDirection: 'row', gap: 10 },
    padKey: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    padKeyEmpty: { backgroundColor: 'transparent', borderColor: 'transparent' },
    padKeyText: { fontSize: 26, fontWeight: '300', color: c.foreground },

    bioBtn: {
      marginTop: 28, paddingVertical: 12, paddingHorizontal: 24,
      backgroundColor: 'rgba(139,92,246,0.1)',
      borderRadius: 12, borderWidth: 1, borderColor: 'rgba(139,92,246,0.2)',
    },
    bioBtnText: { fontSize: 14, color: c.primary, fontWeight: '600' },
  });
}
