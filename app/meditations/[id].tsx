import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { dark } from '../../theme/colors';
import { MEDITATIONS } from '../../lib/meditations';
import { useMeditationPlayer } from '../../hooks/use-meditation-player';

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export default function MeditationPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const meditation = MEDITATIONS.find((m) => m.id === id);
  const { playerState, positionMs, durationMs, load, play, pause, seek } = useMeditationPlayer(id ?? null);
  const [loaded, setLoaded] = useState(false);
  const [barWidth, setBarWidth] = useState(1);

  const pulse = useSharedValue(1);

  useEffect(() => {
    if (playerState === 'playing') {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 1500 }),
          withTiming(1, { duration: 1500 }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1, { duration: 300 });
    }
  }, [playerState]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const handleLoadAndPlay = async () => {
    if (!id) return;
    if (!loaded) {
      await load(id);
      setLoaded(true);
    }
    play();
  };

  const progress = durationMs > 0 ? positionMs / durationMs : 0;

  if (!meditation) return null;

  return (
    <View style={styles.root}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.center}>
        {/* Pulsing orb */}
        <Animated.View style={[styles.orb, { backgroundColor: meditation.color + '33' }, pulseStyle]}>
          <Text style={styles.orbIcon}>{meditation.icon}</Text>
        </Animated.View>

        <Text style={styles.title}>{meditation.title}</Text>
        <Text style={styles.subtitle}>{meditation.subtitle}</Text>
        <Text style={styles.durationLabel}>{meditation.duration}</Text>

        {/* Progress bar (tappable to seek) */}
        {durationMs > 0 && (
          <View style={styles.progressWrap}>
            <TouchableOpacity
              activeOpacity={0.9}
              onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
              onPress={(e) => {
                if (durationMs > 0) {
                  seek(Math.round((e.nativeEvent.locationX / barWidth) * durationMs));
                }
              }}
              style={styles.progressBar}
            >
              <View style={[styles.progressFill, { width: `${progress * 100}%` as any, backgroundColor: meditation.color }]} />
            </TouchableOpacity>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTime(positionMs)}</Text>
              <Text style={styles.timeText}>{formatTime(durationMs)}</Text>
            </View>
          </View>
        )}

        {/* Controls */}
        <View style={styles.controls}>
          {playerState === 'playing' ? (
            <TouchableOpacity style={[styles.playBtn, { backgroundColor: meditation.color }]} onPress={pause}>
              <Text style={styles.playBtnText}>⏸</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.playBtn, { backgroundColor: meditation.color }, playerState === 'loading' && styles.playBtnDisabled]}
              onPress={handleLoadAndPlay}
              disabled={playerState === 'loading'}
            >
              <Text style={styles.playBtnText}>
                {playerState === 'loading' ? '⏳' : '▶'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {playerState === 'error' && (
          <Text style={styles.errorText}>Audio not available. Check your connection.</Text>
        )}

        <Text style={styles.disclaimer}>
          Find a comfortable position. Close your eyes when ready.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: dark.background },
  backBtn: { position: 'absolute', top: 52, left: 20, zIndex: 10 },
  backText: { color: dark.primary, fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  orb: { width: 160, height: 160, borderRadius: 80, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  orbIcon: { fontSize: 64 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: dark.mutedForeground, textAlign: 'center', lineHeight: 22, marginBottom: 6 },
  durationLabel: { fontSize: 13, color: dark.primary, fontWeight: '600', marginBottom: 28 },
  progressWrap: { width: '100%', marginBottom: 24 },
  progressBar: { height: 4, backgroundColor: dark.muted, borderRadius: 2, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: '100%', borderRadius: 2 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { fontSize: 11, color: dark.mutedForeground },
  controls: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  playBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  playBtnDisabled: { opacity: 0.5 },
  playBtnText: { fontSize: 28, color: '#fff' },
  errorText: { fontSize: 12, color: dark.amber, marginBottom: 16, textAlign: 'center' },
  disclaimer: { fontSize: 11, color: dark.mutedForeground, textAlign: 'center', lineHeight: 18, marginTop: 8 },
});
