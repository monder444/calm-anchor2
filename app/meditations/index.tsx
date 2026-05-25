import { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeInUp, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Audio } from 'expo-av';
import {
  ArrowLeft, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Wind, Brain, Waves, Heart, ExternalLink, WifiOff,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { dark } from '../../theme/colors';

interface MeditationItem {
  id: string;
  Icon: typeof Wind;
  title: string;
  subtitle: string;
  duration: string;
  iconColor: string;
  iconBg: string;
}

const MEDITATIONS: MeditationItem[] = [
  { id: 'breathing-3', Icon: Wind, title: '3-Minute Breathing', subtitle: 'Quick mindful reset', duration: '3 min', iconColor: dark.primary, iconBg: 'rgba(139,92,246,0.12)' },
  { id: 'breathing-5', Icon: Wind, title: '5-Minute Breathing', subtitle: 'Focused breath awareness', duration: '5 min', iconColor: dark.primary, iconBg: 'rgba(139,92,246,0.12)' },
  { id: 'body-scan-4', Icon: Brain, title: '4-Minute Body Scan', subtitle: 'Release tension quickly', duration: '4 min', iconColor: dark.accent, iconBg: 'rgba(157,78,221,0.12)' },
  { id: 'tension-release', Icon: Waves, title: 'Tension Release', subtitle: 'Let go of held stress', duration: '6 min', iconColor: dark.secondary, iconBg: 'rgba(67,97,238,0.12)' },
  { id: 'breathing-space', Icon: Heart, title: 'The Breathing Space', subtitle: 'MBCT core practice', duration: '6 min', iconColor: dark.accent, iconBg: 'rgba(157,78,221,0.12)' },
  { id: 'body-scan-15', Icon: Brain, title: '15-Minute Body Scan', subtitle: 'Deep relaxation practice', duration: '15 min', iconColor: dark.secondary, iconBg: 'rgba(67,97,238,0.12)' },
];

function getAudioUrl(id: string): string {
  return `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/meditation-audio?id=${id}`;
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MeditationsScreen() {
  const router = useRouter();
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [offlineError, setOfflineError] = useState(false);

  const activeMeditation = MEDITATIONS.find(m => m.id === activeId);

  const clearTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const startTimer = useCallback(() => {
    clearTimer();
    timerRef.current = setInterval(async () => {
      if (!soundRef.current) return;
      const status = await soundRef.current.getStatusAsync();
      if (status.isLoaded) {
        const pos = status.positionMillis / 1000;
        const dur = (status.durationMillis ?? 0) / 1000;
        setCurrentTime(pos);
        setTotalDuration(dur);
        setProgress(dur > 0 ? (pos / dur) * 100 : 0);
        if (status.didJustFinish) {
          setIsPlaying(false);
          setProgress(100);
          clearTimer();
        }
      }
    }, 500);
  }, []);

  useEffect(() => {
    Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    return () => {
      clearTimer();
      soundRef.current?.unloadAsync();
    };
  }, []);

  const playMeditation = async (item: MeditationItem) => {
    setOfflineError(false);

    if (activeId === item.id && soundRef.current) {
      if (isPlaying) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
        clearTimer();
      } else {
        await soundRef.current.playAsync();
        setIsPlaying(true);
        startTimer();
      }
      return;
    }

    if (soundRef.current) {
      await soundRef.current.unloadAsync();
      soundRef.current = null;
      clearTimer();
    }

    setLoadingId(item.id);
    setActiveId(item.id);
    setProgress(0);
    setCurrentTime(0);
    setTotalDuration(0);

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: getAudioUrl(item.id) },
        { shouldPlay: true, volume: muted ? 0 : 1 },
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
          setProgress(100);
          clearTimer();
        }
      });
      setIsPlaying(true);
      setLoadingId(null);
      startTimer();
    } catch {
      setLoadingId(null);
      setOfflineError(true);
    }
  };

  const togglePlayPause = async () => {
    if (!soundRef.current) return;
    if (isPlaying) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
      clearTimer();
    } else {
      await soundRef.current.playAsync();
      setIsPlaying(true);
      startTimer();
    }
  };

  const seekRelative = async (secs: number) => {
    if (!soundRef.current) return;
    const status = await soundRef.current.getStatusAsync();
    if (status.isLoaded) {
      const newPos = Math.max(0, Math.min((status.durationMillis ?? 0), status.positionMillis + secs * 1000));
      await soundRef.current.setPositionAsync(newPos);
    }
  };

  const toggleMute = async () => {
    const next = !muted;
    setMuted(next);
    await soundRef.current?.setVolumeAsync(next ? 0 : 1);
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={dark.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Guided Meditations</Text>
          <Text style={styles.headerSub}>Ground your mind and body</Text>
        </View>
      </View>

      {/* Intro */}
      <Animated.View entering={FadeInDown.delay(60).duration(400)}>
        <Text style={styles.intro}>
          Free guided practices from the Free Mindfulness Project. Tap to play directly in the app.
        </Text>
      </Animated.View>

      {offlineError && (
        <View style={styles.offlineBar}>
          <WifiOff size={18} color={dark.destructive} />
          <Text style={styles.offlineText}>Meditations require an internet connection.</Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {MEDITATIONS.map((m, i) => {
          const isActive = activeId === m.id;
          const isLoading = loadingId === m.id;
          return (
            <Animated.View key={m.id} entering={FadeInDown.delay(80 + i * 60).duration(400)}>
              <TouchableOpacity
                onPress={() => playMeditation(m)}
                activeOpacity={0.8}
                style={[styles.meditationCard, isActive && styles.meditationCardActive]}
              >
                <View style={[styles.iconBox, { backgroundColor: m.iconBg }]}>
                  <m.Icon size={24} color={m.iconColor} />
                  {isActive && isPlaying && (
                    <View style={[StyleSheet.absoluteFill, { borderRadius: 16, borderWidth: 2, borderColor: `${m.iconColor}60` }]} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.medTitle}>{m.title}</Text>
                  <Text style={styles.medSub}>
                    {isLoading ? 'Loading…' : `${m.subtitle} · ${m.duration}`}
                  </Text>
                  {isActive && (
                    <View style={styles.medProgressTrack}>
                      <View style={[styles.medProgressFill, { width: `${progress}%` }]} />
                    </View>
                  )}
                </View>
                {isActive && isPlaying
                  ? <Pause size={18} color={dark.primary} />
                  : <Play size={18} color={dark.primary} />}
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* More meditations link */}
        <Animated.View entering={FadeInDown.delay(80 + MEDITATIONS.length * 60).duration(400)}>
          <TouchableOpacity
            onPress={() => Linking.openURL('https://www.freemindfulness.org/download')}
            activeOpacity={0.8}
            style={styles.meditationCard}
          >
            <View style={[styles.iconBox, { backgroundColor: 'rgba(255,255,255,0.06)' }]}>
              <ExternalLink size={20} color={dark.mutedForeground} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.medTitle}>More Guided Meditations</Text>
              <Text style={styles.medSub}>Explore dozens more at Free Mindfulness Project</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Attribution */}
        <Text style={styles.attribution}>
          Audio from Free Mindfulness Project — Creative Commons licensed.
        </Text>

        {/* Spacer for mini player */}
        {activeMeditation && <View style={{ height: 90 }} />}
      </ScrollView>

      {/* Mini player */}
      {activeMeditation && (
        <Animated.View entering={SlideInDown.duration(400)} exiting={SlideOutDown.duration(300)} style={styles.player}>
          <TouchableOpacity onPress={toggleMute} style={styles.playerMuteBtn}>
            {muted ? <VolumeX size={20} color={dark.primary} /> : <Volume2 size={20} color={dark.primary} />}
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.playerTitle} numberOfLines={1}>{activeMeditation.title}</Text>
            <Text style={styles.playerTime}>
              {formatTime(currentTime)} / {totalDuration ? formatTime(totalDuration) : activeMeditation.duration}
            </Text>
            <View style={styles.playerProgressTrack}>
              <LinearGradient
                colors={['#8b5cf6', '#9d4edd']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[styles.playerProgressFill, { width: `${progress}%` }]}
              />
            </View>
          </View>
          <View style={styles.playerControls}>
            <TouchableOpacity onPress={() => seekRelative(-15)} style={styles.playerControlBtn}>
              <SkipBack size={16} color={dark.foreground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={togglePlayPause} style={styles.playerPlayBtn}>
              {isPlaying ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" style={{ marginLeft: 2 }} />}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => seekRelative(15)} style={styles.playerControlBtn}>
              <SkipForward size={16} color={dark.foreground} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 8,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: dark.foreground },
  headerSub: { fontSize: 11, color: dark.mutedForeground },

  intro: {
    fontSize: 13, color: dark.mutedForeground, lineHeight: 20,
    paddingHorizontal: 20, paddingBottom: 8,
  },

  offlineBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: 20, marginBottom: 8, padding: 12,
    backgroundColor: 'rgba(220,38,38,0.08)',
    borderRadius: 12, borderWidth: 1, borderColor: 'rgba(220,38,38,0.2)',
  },
  offlineText: { fontSize: 13, color: dark.destructive, flex: 1 },

  scroll: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },

  meditationCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 22, padding: 16,
  },
  meditationCardActive: { borderColor: 'rgba(139,92,246,0.4)' },
  iconBox: {
    width: 52, height: 52, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  medTitle: { fontSize: 14, fontWeight: '600', color: dark.foreground },
  medSub: { fontSize: 12, color: dark.mutedForeground, marginTop: 2 },
  medProgressTrack: {
    height: 3, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2, overflow: 'hidden', marginTop: 6,
  },
  medProgressFill: { height: '100%', backgroundColor: dark.primary, borderRadius: 2 },

  attribution: {
    fontSize: 11, color: dark.mutedForeground,
    textAlign: 'center', paddingVertical: 12,
  },

  player: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    margin: 12, padding: 14,
    backgroundColor: dark.card,
    borderRadius: 22,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowRadius: 20, shadowOpacity: 0.4,
    elevation: 12,
  },
  playerMuteBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(139,92,246,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  playerTitle: { fontSize: 13, fontWeight: '600', color: dark.foreground },
  playerTime: { fontSize: 10, color: dark.mutedForeground, marginTop: 2 },
  playerProgressTrack: {
    height: 3, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2, overflow: 'hidden', marginTop: 5,
  },
  playerProgressFill: { height: '100%', borderRadius: 2 },
  playerControls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  playerControlBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  playerPlayBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: dark.primary,
    alignItems: 'center', justifyContent: 'center',
  },
});
