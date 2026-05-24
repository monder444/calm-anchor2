import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { dark } from '../../theme/colors';
import { GlassCard } from '../../components/ui/GlassCard';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { getTherapist } from '../../lib/therapists';

export default function TherapistIntro() {
  const { id, topic } = useLocalSearchParams<{ id: string; topic?: string }>();
  const router = useRouter();
  const therapist = getTherapist(id);

  if (!therapist) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.avatarRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarEmoji}>{therapist.avatarName}</Text>
        </View>
      </View>

      <Text style={styles.name}>{therapist.name}</Text>
      <Text style={styles.approach}>{therapist.approach}</Text>

      <GlassCard style={styles.card}>
        <Text style={styles.bio}>{therapist.description}</Text>
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.sectionLabel}>Specialties</Text>
        <View style={styles.chips}>
          {therapist.specialties.map((s) => (
            <View key={s} style={styles.chip}>
              <Text style={styles.chipText}>{s}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      <PremiumButton
        label={`Start Session with ${therapist.name}`}
        onPress={() => router.push({ pathname: `/therapist/${id}/chat` as any, params: topic ? { topic } : {} })}
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40 },
  backBtn: { marginBottom: 16 },
  backText: { color: dark.primary, fontSize: 16 },
  avatarRow: { alignItems: 'center', marginBottom: 16 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: dark.primary + '22', alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 44 },
  name: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center' },
  approach: { fontSize: 13, color: dark.primary, fontWeight: '600', textAlign: 'center', marginBottom: 20 },
  card: { padding: 18, marginBottom: 12 },
  bio: { fontSize: 14, color: dark.foreground, lineHeight: 22 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: dark.mutedForeground, marginBottom: 10, letterSpacing: 0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: dark.primary + '22', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 12, color: dark.primary, fontWeight: '600' },
});
