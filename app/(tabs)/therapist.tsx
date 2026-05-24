import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { dark } from '../../theme/colors';
import { GlassCard } from '../../components/ui/GlassCard';
import { THERAPISTS } from '../../lib/therapists';
import { useAppState } from '../../lib/app-state';

const TOPIC_OPTIONS = [
  'Anxiety & Worry', 'Low Mood', 'Work Stress', 'Relationships',
  'Sleep Issues', 'Self-Esteem', 'General Support',
];

export default function TherapistTab() {
  const router = useRouter();
  const { ghostMode } = useAppState();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>{ghostMode ? 'Chat' : 'Your Therapist'}</Text>
      <Text style={styles.subtitle}>Choose a persona that resonates with you</Text>

      {THERAPISTS.map((t, i) => (
        <Animated.View key={t.id} entering={FadeInDown.delay(i * 60).springify()}>
          <TouchableOpacity onPress={() => router.push(`/therapist/${t.id}` as any)}>
            <GlassCard style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarEmoji}>{t.avatarName}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{t.name}</Text>
                <Text style={styles.approach}>{t.approach}</Text>
                <Text style={styles.desc} numberOfLines={2}>{t.description}</Text>
              </View>
            </GlassCard>
          </TouchableOpacity>
        </Animated.View>
      ))}

      <Text style={styles.sectionTitle}>Focus Area</Text>
      <View style={styles.topics}>
        {TOPIC_OPTIONS.map((topic) => (
          <TouchableOpacity key={topic} style={styles.topicChip}
            onPress={() => router.push({ pathname: '/therapist/aria', params: { topic } } as any)}>
            <Text style={styles.topicText}>{topic}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 8 },
  card: { flexDirection: 'row', padding: 16, gap: 14, alignItems: 'flex-start' },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: dark.primary + '22', alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 26 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: dark.foreground },
  approach: { fontSize: 11, color: dark.primary, fontWeight: '600', marginTop: 2, marginBottom: 4 },
  desc: { fontSize: 12, color: dark.mutedForeground, lineHeight: 18 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: dark.foreground, marginTop: 8 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicChip: { backgroundColor: dark.muted, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  topicText: { fontSize: 12, color: dark.mutedForeground },
});
