import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Audio } from 'expo-av';
import {
  ArrowLeft, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Wind, Brain, Waves, Heart, Moon, ExternalLink, Wifi, WifiOff, X, Lock,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { useAppState } from '../../lib/app-state';
import { isMeditationFree } from '../../lib/subscription';
import PaywallModal from '../../components/PaywallModal';

interface MeditationItem {
  id: string;
  Icon: typeof Wind;
  title: string;
  subtitle: string;
  duration: string;
  iconColor: string;
  iconBg: string;
  audioUrl: string;
  tone: 'Very calming' | 'Neutral' | 'Emotion-focused';
  online: true;
}

// Guided meditations provided by UCLA Mindful (uclahealth.org/uclamindful)
// © The Regents of the University of California — CC BY-NC-ND 4.0
const MEDITATIONS: MeditationItem[] = [
  {
    id: 'breathing',
    Icon: Wind,
    title: 'Breathing Meditation',
    subtitle: 'Anchor attention to the breath',
    duration: '5 min',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/01_Breathing_Meditation.mp3',
    tone: 'Very calming',
    online: true,
  },
  {
    id: 'body-scan-short',
    Icon: Brain,
    title: 'Short Body Scan',
    subtitle: 'Release tension quickly',
    duration: '3 min',
    iconColor: '#9d4edd',
    iconBg: 'rgba(157,78,221,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/Body-Scan-Meditation.mp3',
    tone: 'Very calming',
    online: true,
  },
  {
    id: 'body-sound',
    Icon: Waves,
    title: 'Body & Sound',
    subtitle: 'Awareness through sensation',
    duration: '3 min',
    iconColor: '#4361ee',
    iconBg: 'rgba(67,97,238,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/Body-Sound-Meditation.mp3',
    tone: 'Neutral',
    online: true,
  },
  {
    id: 'difficulties',
    Icon: Heart,
    title: 'Working with Difficulties',
    subtitle: 'Meet challenges with compassion',
    duration: '7 min',
    iconColor: '#9d4edd',
    iconBg: 'rgba(157,78,221,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/04_Meditation_for_Working_with_Difficulties.mp3',
    tone: 'Emotion-focused',
    online: true,
  },
  {
    id: 'loving-kindness',
    Icon: Heart,
    title: 'Loving Kindness',
    subtitle: 'Cultivate warmth and compassion',
    duration: '9 min',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/05_Loving_Kindness_Meditation.mp3',
    tone: 'Emotion-focused',
    online: true,
  },
  {
    id: 'breath-sound-body',
    Icon: Waves,
    title: 'Breath, Sound & Body',
    subtitle: 'Full sensory mindfulness',
    duration: '12 min',
    iconColor: '#4361ee',
    iconBg: 'rgba(67,97,238,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/02_Breath_Sound_Body_Meditation.mp3',
    tone: 'Neutral',
    online: true,
  },
  {
    id: 'body-scan-sleep',
    Icon: Moon,
    title: 'Body Scan for Sleep',
    subtitle: 'Wind down for deep rest',
    duration: '13 min',
    iconColor: '#9d4edd',
    iconBg: 'rgba(157,78,221,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/Body-Scan-for-Sleep.mp3',
    tone: 'Very calming',
    online: true,
  },
  {
    id: 'complete',
    Icon: Brain,
    title: 'Complete Meditation',
    subtitle: 'Full mindfulness instructions',
    duration: '19 min',
    iconColor: '#4361ee',
    iconBg: 'rgba(67,97,238,0.12)',
    audioUrl: 'https://d1cy5zxxhbcbkk.cloudfront.net/guided-meditations/03_Complete_Meditation_Instructions.mp3',
    tone: 'Neutral',
    online: true,
  },
];

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MeditationsScreen() {
  const router = useRouter();
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const c = useColors();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(c, insets.bottom), [c, insets.bottom]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const { plan } = useAppState();
  const isPremium = plan === 'premium';
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallTitle, setPaywallTitle] = useState<string | undefined>();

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
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: false,
    });
    return () => {
      clearTimer();
      soundRef.current?.unloadAsync();
    };
  }, []);

  const playMeditation = async (item: MeditationItem) => {
    setOfflineError(false);

    if (!isPremium && !isMeditationFree(item.id)) {
      setPaywallTitle(item.title);
      setPaywallVisible(true);
      return;
    }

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
        { uri: item.audioUrl },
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

  const dismissPlayer = async () => {
    clearTimer();
    await soundRef.current?.stopAsync();
    await soundRef.current?.unloadAsync();
    soundRef.current = null;
    setActiveId(null);
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setTotalDuration(0);
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Guided Meditations</Text>
          <Text style={styles.headerSub}>Ground your mind and body</Text>
        </View>
      </View>

      {/* Intro */}
      <Animated.View entering={FadeInDown.delay(60).duration(400)}>
        <Text style={styles.intro}>
          Free guided practices from UCLA Mindful. Tap any track to listen directly in the app.
        </Text>
      </Animated.View>

      {offlineError && (
        <View style={styles.offlineBar}>
          <WifiOff size={18} color={c.destructive} />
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
                  {!isLoading && (
                    <View style={{ flexDirection: 'row', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                      <View style={styles.onlineBadge}>
                        <Wifi size={9} color={c.mutedForeground} />
                        <Text style={styles.badgeText}>Streams online</Text>
                      </View>
                      <View style={[styles.toneBadge, {
                        backgroundColor: m.tone === 'Very calming' ? 'rgba(45,212,191,0.12)'
                          : m.tone === 'Emotion-focused' ? 'rgba(245,158,11,0.12)'
                          : 'rgba(255,255,255,0.06)',
                      }]}>
                        <Text style={[styles.badgeText, {
                          color: m.tone === 'Very calming' ? '#2dd4bf'
                            : m.tone === 'Emotion-focused' ? '#f59e0b'
                            : c.mutedForeground,
                        }]}>{m.tone}</Text>
                      </View>
                    </View>
                  )}
                  {isActive && (
                    <View style={styles.medProgressTrack}>
                      <View style={[styles.medProgressFill, { width: `${progress}%` }]} />
                    </View>
                  )}
                </View>
                {!isPremium && !isMeditationFree(m.id) ? (
                  <View style={{
                    flexDirection: 'row', alignItems: 'center', gap: 3,
                    backgroundColor: `${c.primary}22`,
                    paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8,
                  }}>
                    <Lock size={11} color={c.primary} />
                    <Text style={{ fontSize: 10, color: c.primary, fontWeight: '700' }}>Premium</Text>
                  </View>
                ) : isActive && isPlaying
                  ? <Pause size={18} color={c.primary} />
                  : <Play size={18} color={c.primary} />}
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* More meditations link */}
        <Animated.View entering={FadeInDown.delay(80 + MEDITATIONS.length * 60).duration(400)}>
          <TouchableOpacity
            onPress={() => Linking.openURL('https://www.uclahealth.org/uclamindful/guided-meditations')}
            activeOpacity={0.8}
            style={styles.meditationCard}
          >
            <View style={[styles.iconBox, { backgroundColor: c.muted }]}>
              <ExternalLink size={20} color={c.mutedForeground} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.medTitle}>More at UCLA Mindful</Text>
              <Text style={styles.medSub}>Explore meditations in 17+ languages</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Attribution */}
        <Animated.View entering={FadeInDown.delay(80 + (MEDITATIONS.length + 1) * 60).duration(400)}>
          <TouchableOpacity
            onPress={() => Linking.openURL('https://www.uclahealth.org/uclamindful')}
            activeOpacity={0.75}
            style={styles.attributionCard}
          >
            <Text style={styles.attributionTitle}>With gratitude to UCLA Mindful</Text>
            <Text style={styles.attributionText}>
              These guided meditations are provided by the UCLA Mindful Awareness Research Center
              (uclahealth.org/uclamindful). © The Regents of the University of California.
              Licensed under CC BY-NC-ND 4.0 — free for noncommercial use with attribution.
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Spacer for mini player */}
        {activeMeditation && <View style={{ height: 90 }} />}
      </ScrollView>

      {/* Mini player */}
      {activeMeditation && (
        <Animated.View entering={SlideInDown.duration(400)} exiting={SlideOutDown.duration(300)} style={styles.player}>
          <TouchableOpacity onPress={dismissPlayer} style={styles.playerCloseBtn} hitSlop={8}>
            <X size={12} color={c.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleMute} style={styles.playerMuteBtn}>
            {muted ? <VolumeX size={20} color={c.primary} /> : <Volume2 size={20} color={c.primary} />}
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
              <SkipBack size={16} color={c.foreground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={togglePlayPause} style={styles.playerPlayBtn}>
              {isPlaying ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" style={{ marginLeft: 2 }} />}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => seekRelative(15)} style={styles.playerControlBtn}>
              <SkipForward size={16} color={c.foreground} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
      <PaywallModal
        visible={paywallVisible}
        onClose={() => setPaywallVisible(false)}
        reason="meditation"
        contentTitle={paywallTitle}
      />
    </View>
  );
}

function makeStyles(c: ColorScheme, bottomInset: number = 0) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },

    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 8,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: c.foreground },
    headerSub: { fontSize: 11, color: c.mutedForeground },

    intro: {
      fontSize: 13, color: c.mutedForeground, lineHeight: 20,
      paddingHorizontal: 20, paddingBottom: 8,
    },

    offlineBar: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      marginHorizontal: 20, marginBottom: 8, padding: 12,
      backgroundColor: 'rgba(220,38,38,0.08)',
      borderRadius: 12, borderWidth: 1, borderColor: 'rgba(220,38,38,0.2)',
    },
    offlineText: { fontSize: 13, color: c.destructive, flex: 1 },

    scroll: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },

    meditationCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 22, padding: 16,
    },
    meditationCardActive: { borderColor: 'rgba(139,92,246,0.4)' },
    iconBox: {
      width: 52, height: 52, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center',
    },
    medTitle: { fontSize: 14, fontWeight: '600', color: c.foreground },
    medSub: { fontSize: 12, color: c.mutedForeground, marginTop: 2 },
    onlineBadge: {
      flexDirection: 'row' as const, alignItems: 'center' as const, gap: 3,
      paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1, borderColor: c.border,
    },
    toneBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    badgeText: { fontSize: 9, fontWeight: '600' as const, color: c.mutedForeground },
    medProgressTrack: {
      height: 3, backgroundColor: c.muted,
      borderRadius: 2, overflow: 'hidden', marginTop: 6,
    },
    medProgressFill: { height: '100%', backgroundColor: c.primary, borderRadius: 2 },

    attributionCard: {
      backgroundColor: 'rgba(139,92,246,0.06)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.15)',
      borderRadius: 18, padding: 16, gap: 6,
    },
    attributionTitle: {
      fontSize: 13, fontWeight: '700', color: c.primary,
    },
    attributionText: {
      fontSize: 11, color: c.mutedForeground, lineHeight: 17,
    },

    player: {
      position: 'absolute', bottom: 0, left: 0, right: 0,
      flexDirection: 'row', alignItems: 'center', gap: 12,
      marginHorizontal: 12, marginTop: 12, marginBottom: 12 + bottomInset, padding: 14,
      backgroundColor: c.card,
      borderRadius: 22,
      borderWidth: 1, borderColor: c.border,
      shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowRadius: 20, shadowOpacity: 0.4,
      elevation: 12,
    },
    playerCloseBtn: {
      position: 'absolute', top: -8, right: -8,
      width: 22, height: 22, borderRadius: 11,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
      zIndex: 1,
    },
    playerMuteBtn: {
      width: 40, height: 40, borderRadius: 12,
      backgroundColor: 'rgba(139,92,246,0.1)',
      alignItems: 'center', justifyContent: 'center',
    },
    playerTitle: { fontSize: 13, fontWeight: '600', color: c.foreground },
    playerTime: { fontSize: 10, color: c.mutedForeground, marginTop: 2 },
    playerProgressTrack: {
      height: 3, backgroundColor: c.muted,
      borderRadius: 2, overflow: 'hidden', marginTop: 5,
    },
    playerProgressFill: { height: '100%', borderRadius: 2 },
    playerControls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    playerControlBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    playerPlayBtn: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
    },
  });
}
