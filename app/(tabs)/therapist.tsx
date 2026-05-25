import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AlertTriangle, ChevronRight } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/use-auth';
import { THERAPISTS } from '../../lib/therapists';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { dark } from '../../theme/colors';

export default function TherapistSelectScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('user_therapist_preferences')
      .select('selected_therapist_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.selected_therapist_id) setSelectedId(data.selected_therapist_id);
      });
  }, [session?.user?.id]);

  const handleSelect = async (therapistId: string) => {
    if (session?.user?.id) {
      await (supabase.from('user_therapist_preferences') as any).upsert(
        { user_id: session.user.id, selected_therapist_id: therapistId, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
      setSelectedId(therapistId);
    }
    router.push(`/therapist/${therapistId}` as any);
  };

  const selectedTherapist = THERAPISTS.find(t => t.id === selectedId);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <Text style={styles.guideLabel}>Choose your guide</Text>
          <Text style={styles.title}>AI Therapists</Text>
        </Animated.View>

        {/* Disclaimer */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <View style={styles.disclaimer}>
            <AlertTriangle size={16} color={dark.amber} style={{ marginTop: 2 }} />
            <Text style={styles.disclaimerText}>
              AI wellness coaching — not a substitute for licensed therapy or crisis care.
            </Text>
          </View>
        </Animated.View>

        {/* Therapist list */}
        {THERAPISTS.map((t, i) => (
          <Animated.View key={t.id} entering={FadeInDown.delay(80 + i * 60).duration(400)}>
            <TouchableOpacity
              onPress={() => handleSelect(t.id)}
              activeOpacity={0.8}
              style={[styles.therapistCard, selectedId === t.id && styles.therapistCardSelected]}
            >
              <View style={styles.therapistAvatar}>
                <Text style={styles.therapistEmoji}>{t.avatarName}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.therapistName}>{t.name}</Text>
                <Text style={styles.therapistApproach}>{t.approach}</Text>
                <Text style={styles.therapistDesc} numberOfLines={1}>{t.description}</Text>
              </View>
              <ChevronRight size={16} color={dark.mutedForeground} />
            </TouchableOpacity>
          </Animated.View>
        ))}

        {/* Continue button when selected */}
        {selectedTherapist && (
          <Animated.View entering={FadeInDown.delay(0).duration(400)}>
            <TouchableOpacity
              onPress={() => router.push(`/therapist/${selectedId}` as any)}
              style={styles.continueBtn}
            >
              <Text style={styles.continueBtnText}>Continue with {selectedTherapist.name}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 32, gap: 10 },

  guideLabel: { fontSize: 13, color: dark.mutedForeground, fontWeight: '500' },
  title: {
    fontSize: 28, fontWeight: '700', color: dark.foreground,
    fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 16,
  },

  disclaimer: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
    borderRadius: 16, padding: 12, marginBottom: 4,
  },
  disclaimerText: { flex: 1, fontSize: 12, color: dark.mutedForeground, lineHeight: 18 },

  therapistCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 24, padding: 14,
  },
  therapistCardSelected: {
    borderColor: 'rgba(139,92,246,0.4)',
    backgroundColor: 'rgba(139,92,246,0.06)',
  },
  therapistAvatar: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  therapistEmoji: { fontSize: 28 },
  therapistName: { fontSize: 14, fontWeight: '600', color: dark.foreground },
  therapistApproach: { fontSize: 11, color: dark.primary, fontWeight: '600', marginTop: 2 },
  therapistDesc: { fontSize: 12, color: dark.mutedForeground, marginTop: 2 },

  continueBtn: {
    height: 52, borderRadius: 16,
    backgroundColor: dark.primary,
    alignItems: 'center', justifyContent: 'center',
    marginTop: 8,
  },
  continueBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
