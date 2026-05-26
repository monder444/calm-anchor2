import { useState, useEffect, useMemo } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { AlertTriangle, ChevronRight, Check, Settings } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/use-auth';
import { THERAPISTS } from '../../lib/therapists';
import { useAppState } from '../../lib/app-state';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

// ─── Recommendation heuristic ─────────────────────────────────────────────────

function getRecommendedId(concern: string): string | null {
  if (!concern?.trim()) return null;
  const lower = concern.toLowerCase();
  for (const t of THERAPISTS) {
    if (t.recommendedFor.some(kw => lower.includes(kw))) return t.id;
  }
  return null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TherapistSelectScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { concern } = useAppState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const recommendedId = useMemo(() => getRecommendedId(concern), [concern]);

  useEffect(() => {
    if (!session?.user?.id) return;
    supabase
      .from('user_therapist_preferences')
      .select('selected_therapist_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.selected_therapist_id) {
          setSelectedId(data.selected_therapist_id);
        } else if (recommendedId) {
          // Pre-select the recommendation for first-time visitors
          setSelectedId(recommendedId);
        }
      });
  }, [session?.user?.id]);

  const handleTap = (therapistId: string) => {
    setSelectedId(therapistId);
  };

  const handleContinue = async () => {
    if (!selectedId) return;
    if (session?.user?.id) {
      await (supabase.from('user_therapist_preferences') as any).upsert(
        { user_id: session.user.id, selected_therapist_id: selectedId, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
    }
    router.push(`/therapist/${selectedId}` as any);
  };

  const selectedTherapist = THERAPISTS.find(t => t.id === selectedId);
  const recommendedTherapist = THERAPISTS.find(t => t.id === recommendedId);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>AI Therapists</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings' as any)}
            activeOpacity={0.7}
            style={styles.settingsBtn}
          >
            <Settings size={20} color={c.mutedForeground} />
          </TouchableOpacity>
        </Animated.View>

        {/* Intro copy */}
        <Animated.View entering={FadeInDown.delay(40).duration(400)}>
          <Text style={styles.introText}>
            Choose one guide to start — you can switch anytime.
          </Text>
          {recommendedTherapist ? (
            <Text style={styles.introSub}>
              Based on your goals,{' '}
              <Text style={styles.introHighlight}>{recommendedTherapist.name}</Text>
              {' '}may be a great fit. We've highlighted them below.
            </Text>
          ) : (
            <Text style={styles.introSub}>
              We'll refine our suggestion as you share more about what you're working on.
            </Text>
          )}
        </Animated.View>

        {/* Disclaimer */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <View style={styles.disclaimer}>
            <AlertTriangle size={14} color={c.amber} style={{ marginTop: 1 }} />
            <Text style={styles.disclaimerText}>
              AI wellness coaching — not a substitute for licensed therapy or crisis care.
            </Text>
          </View>
        </Animated.View>

        {/* Therapist cards */}
        {THERAPISTS.map((t, i) => {
          const isSelected = selectedId === t.id;
          const isRecommended = recommendedId === t.id;
          return (
            <Animated.View key={t.id} entering={FadeInDown.delay(100 + i * 60).duration(400)}>
              <TouchableOpacity
                onPress={() => handleTap(t.id)}
                activeOpacity={0.82}
                style={[
                  styles.card,
                  isSelected && styles.cardSelected,
                  !isSelected && isRecommended && styles.cardRecommended,
                ]}
              >
                {/* Selection glow layer */}
                {isSelected && (
                  <LinearGradient
                    colors={['rgba(139,92,246,0.14)', 'transparent']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                )}

                {/* Avatar + checkmark */}
                <View style={styles.avatarWrap}>
                  <Image
                    source={t.avatarSource}
                    style={[styles.avatar, isSelected && styles.avatarSelected]}
                  />
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Check size={9} color="#fff" strokeWidth={3} />
                    </View>
                  )}
                </View>

                {/* Text */}
                <View style={{ flex: 1, gap: 1 }}>
                  {isRecommended && (
                    <View style={styles.recommendedBadge}>
                      <Text style={styles.recommendedBadgeText}>✦ Recommended for you</Text>
                    </View>
                  )}
                  <Text style={[styles.name, isSelected && styles.nameSelected]}>{t.name}</Text>
                  <Text style={styles.approach}>{t.approach}</Text>
                  <Text style={styles.desc} numberOfLines={2}>{t.description}</Text>
                  <View style={styles.specialtyRow}>
                    {t.specialties.slice(0, 2).map(s => (
                      <View key={s} style={[styles.specialtyChip, isSelected && styles.specialtyChipSelected]}>
                        <Text style={[styles.specialtyChipText, isSelected && styles.specialtyChipTextSelected]}>
                          {s}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Right icon */}
                {isSelected ? (
                  <View style={styles.selectedCircle}>
                    <Check size={14} color={c.primary} strokeWidth={2.5} />
                  </View>
                ) : (
                  <ChevronRight size={16} color={c.mutedForeground} />
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* Continue button — always visible */}
        <Animated.View entering={FadeInDown.delay(100 + THERAPISTS.length * 60).duration(400)}>
          <TouchableOpacity
            onPress={selectedId ? handleContinue : undefined}
            activeOpacity={selectedId ? 0.8 : 1}
            style={[styles.continueBtn, !selectedId && styles.continueBtnDisabled]}
          >
            <Text style={[styles.continueBtnText, !selectedId && styles.continueBtnTextDisabled]}>
              {selectedTherapist
                ? `Continue with ${selectedTherapist.name}`
                : 'Choose a guide above'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 36, gap: 12 },

    header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    settingsBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center', marginTop: 4,
    },
    title: {
      fontSize: 28, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold',
    },

    introText: {
      fontSize: 15, fontWeight: '500', color: c.foreground, lineHeight: 22,
    },
    introSub: {
      fontSize: 13, color: c.mutedForeground, lineHeight: 20, marginTop: 4,
    },
    introHighlight: {
      color: c.primary, fontWeight: '600',
    },

    disclaimer: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
      borderRadius: 16, padding: 12,
    },
    disclaimerText: { flex: 1, fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    // ── Card ────────────────────────────────────────────────────────────────
    card: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1.5, borderColor: c.border,
      borderRadius: 24, padding: 14,
      overflow: 'hidden',
    },
    cardSelected: {
      borderColor: c.primary,
      borderWidth: 2,
      shadowColor: c.primary,
      shadowOffset: { width: 0, height: 0 },
      shadowRadius: 16,
      shadowOpacity: 0.3,
      elevation: 6,
    },
    cardRecommended: {
      borderColor: `${c.primary}50`,
    },

    // Avatar
    avatarWrap: { position: 'relative', width: 60, height: 60 },
    avatar: {
      width: 60, height: 60, borderRadius: 30,
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.2)',
    },
    avatarSelected: {
      borderColor: c.primary,
      borderWidth: 2.5,
    },
    checkBadge: {
      position: 'absolute', bottom: -2, right: -2,
      width: 20, height: 20, borderRadius: 10,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 2.5, borderColor: c.background,
    },

    // Recommended badge
    recommendedBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
      backgroundColor: `${c.primary}1e`,
      marginBottom: 3,
    },
    recommendedBadgeText: {
      fontSize: 10, fontWeight: '700', color: c.primary, letterSpacing: 0.2,
    },

    // Card text
    name: { fontSize: 15, fontWeight: '700', color: c.foreground },
    nameSelected: { color: c.primary },
    approach: { fontSize: 11, color: c.primary, fontWeight: '600', marginTop: 2 },
    desc: { fontSize: 12, color: c.mutedForeground, marginTop: 3, lineHeight: 17 },

    // Specialty chips
    specialtyRow: { flexDirection: 'row', gap: 5, marginTop: 6, flexWrap: 'wrap' },
    specialtyChip: {
      paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7,
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1, borderColor: c.border,
    },
    specialtyChipSelected: {
      backgroundColor: `${c.primary}15`,
      borderColor: `${c.primary}40`,
    },
    specialtyChipText: { fontSize: 10, color: c.mutedForeground, fontWeight: '500' },
    specialtyChipTextSelected: { color: c.primary },

    // Selected circle (right icon)
    selectedCircle: {
      width: 32, height: 32, borderRadius: 16,
      backgroundColor: `${c.primary}15`,
      borderWidth: 1.5, borderColor: `${c.primary}50`,
      alignItems: 'center', justifyContent: 'center',
    },

    // Continue button
    continueBtn: {
      height: 56, borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      marginTop: 4,
    },
    continueBtnDisabled: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
    },
    continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    continueBtnTextDisabled: { color: c.mutedForeground },
  });
}
