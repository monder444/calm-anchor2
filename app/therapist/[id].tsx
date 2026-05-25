import { useMemo } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { ArrowLeft, AlertTriangle, Mic, MessageCircle } from 'lucide-react-native';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { getTherapist } from '../../lib/therapists';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';

const ALL_TOPICS = [
  { emoji: '😰', label: 'Anxiety' },
  { emoji: '😤', label: 'Stress' },
  { emoji: '🧘', label: 'Meditation' },
  { emoji: '💬', label: 'Just need to talk' },
  { emoji: '😴', label: 'Sleep' },
  { emoji: '🌀', label: 'Overthinking' },
  { emoji: '💼', label: 'Work pressure' },
  { emoji: '💔', label: 'Relationship stress' },
  { emoji: '🪞', label: 'Self-esteem' },
  { emoji: '🔥', label: 'Burnout' },
];

const GREETINGS: Record<string, string> = {
  aria: "Hi, I'm Aria. I can help you explore your thoughts and find clarity today.",
  maya: "Hello, I'm Maya. Whatever you're feeling right now, I'm here to listen.",
  noah: "Hey, I'm Noah. Let's work through what's on your mind — one step at a time.",
  luna: "Hi, I'm Luna. Take a breath with me. Let's find some calm together.",
  ethan: "Hey there, I'm Ethan. Let's tap into your strength and get moving forward!",
};

export default function TherapistIntroScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const therapist = getTherapist(id);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  if (!therapist) return null;

  const greeting = GREETINGS[id] ?? `Hi, I'm ${therapist.name}. How can I support you today?`;
  const greetingFirst = greeting.split('.')[0] + '.';
  const greetingRest = greeting.split('.').slice(1).join('.').trim();

  const handleTopic = (topic: string) => {
    router.push({ pathname: `/therapist/${id}/chat` as any, params: { topic } });
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
            <ArrowLeft size={20} color={c.foreground} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerName}>{therapist.name}</Text>
            <Text style={styles.headerSub}>{therapist.approach}</Text>
          </View>
        </View>

        {/* Avatar + greeting */}
        <Animated.View entering={FadeIn.duration(500)} style={styles.avatarSection}>
          <View style={styles.avatarCircle}>
            <Image source={{ uri: therapist.avatarUrl }} style={styles.avatarImg} />
          </View>
          <Text style={styles.greeting1}>{greetingFirst}</Text>
          {greetingRest ? (
            <Text style={styles.greeting2}>{greetingRest}</Text>
          ) : null}
        </Animated.View>

        {/* Disclaimer */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <View style={styles.disclaimer}>
            <AlertTriangle size={13} color={c.amber} style={{ marginTop: 2 }} />
            <Text style={styles.disclaimerText}>
              AI wellness guide — not licensed therapy.{' '}
              <Text style={styles.safetyLink} onPress={() => router.push('/safety' as any)}>
                Safety resources
              </Text>
            </Text>
          </View>
        </Animated.View>

        {/* Topic chips */}
        <Animated.View entering={FadeInDown.delay(160).duration(400)}>
          <Text style={styles.topicsLabel}>What's on your mind?</Text>
          <View style={styles.topicsWrap}>
            {ALL_TOPICS.map((topic, i) => (
              <Animated.View key={topic.label} entering={FadeInDown.delay(180 + i * 30).duration(300)}>
                <TouchableOpacity
                  onPress={() => handleTopic(topic.label)}
                  activeOpacity={0.7}
                  style={styles.topicChip}
                >
                  <Text style={styles.topicEmoji}>{topic.emoji}</Text>
                  <Text style={styles.topicLabel}>{topic.label}</Text>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* CTAs */}
        <Animated.View entering={FadeInDown.delay(500).duration(400)} style={styles.ctaSection}>
          <TouchableOpacity
            onPress={() => router.push({ pathname: `/therapist/${id}/chat` as any, params: { voiceMode: '1' } })}
            activeOpacity={0.8}
            style={styles.voiceBtn}
          >
            <Mic size={20} color="#fff" />
            <Text style={styles.voiceBtnText}>Tap to Talk with {therapist.name}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push(`/therapist/${id}/chat` as any)}
            activeOpacity={0.8}
            style={styles.textBtn}
          >
            <MessageCircle size={16} color={c.foreground} />
            <Text style={styles.textBtnText}>Start Text Session</Text>
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 20 },

    header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerName: { fontSize: 16, fontWeight: '700', color: c.foreground },
    headerSub: { fontSize: 11, color: c.mutedForeground },

    avatarSection: { alignItems: 'center', paddingVertical: 8 },
    avatarCircle: {
      width: 104, height: 104, borderRadius: 52,
      backgroundColor: 'rgba(139,92,246,0.12)',
      borderWidth: 3, borderColor: 'rgba(139,92,246,0.35)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 16,
      overflow: 'hidden',
    },
    avatarImg: { width: 104, height: 104, borderRadius: 52 },
    greeting1: {
      fontSize: 22, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center', marginBottom: 6,
    },
    greeting2: { fontSize: 14, color: c.mutedForeground, textAlign: 'center', maxWidth: 280, lineHeight: 22 },

    disclaimer: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 8,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
      borderRadius: 14, padding: 10,
    },
    disclaimerText: { flex: 1, fontSize: 11, color: c.mutedForeground, lineHeight: 17 },
    safetyLink: { color: c.primary, fontWeight: '600' },

    topicsLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginBottom: 12,
    },
    topicsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    topicChip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8,
    },
    topicEmoji: { fontSize: 14 },
    topicLabel: { fontSize: 13, color: c.foreground, fontWeight: '500' },

    ctaSection: { gap: 10, paddingTop: 4 },
    voiceBtn: {
      height: 54, borderRadius: 16,
      backgroundColor: c.primary,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    },
    voiceBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
    textBtn: {
      height: 48, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    textBtnText: { color: c.foreground, fontSize: 14, fontWeight: '500' },
  });
}
