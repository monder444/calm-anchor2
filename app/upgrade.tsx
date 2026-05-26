import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Check, Crown, ArrowLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

type Phase = 'offer' | 'processing' | 'success';

const PREMIUM_FEATURES = [
  'Full library of 8 exercises (EFT, full PMR, Shake-Out, 4-7-8)',
  'All 8 guided meditations',
  'Unlimited AI therapist chat — no daily message caps',
  'Personalized multi-day plans and routines',
  'Stress, mood & sleep trends over time',
  'Rich reminders and daily check-in scheduling',
];

export default function UpgradeScreen() {
  const router = useRouter();
  const { plan, setPlan } = useAppState();
  const c = useColors();
  const styles = makeStyles(c);
  const [phase, setPhase] = useState<Phase>(plan === 'premium' ? 'success' : 'offer');

  const handleUpgrade = async () => {
    setPhase('processing');
    await new Promise(r => setTimeout(r, 1600)); // simulate payment
    setPlan('premium');
    setPhase('success');
  };

  const handleReturnToFree = () => {
    Alert.alert(
      'Return to Free Plan',
      'This resets your plan to Free. (Developer mode only)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset to Free', style: 'destructive',
          onPress: () => { setPlan('free'); router.back(); },
        },
      ],
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <AmbientOrbs />

      {phase !== 'processing' && (
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: c.muted, borderColor: c.border }]}
        >
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
      )}

      {/* ── Offer phase ─────────────────────────────────────────────────── */}
      {phase === 'offer' && (
        <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1 }}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scroll}
          >
            <View style={styles.crownWrap}>
              <LinearGradient
                colors={[`${c.primary}30`, `${c.accent}20`]}
                style={styles.crownBg}
              >
                <Crown size={36} color={c.primary} />
              </LinearGradient>
            </View>

            <Text style={[styles.title, { color: c.foreground }]}>
              Calm Anchor Premium
            </Text>
            <Text style={[styles.sub, { color: c.mutedForeground }]}>
              Deeper guidance, unlimited support, and personalized tools — all in one place.
            </Text>

            <View style={[styles.featureCard, { backgroundColor: c.muted, borderColor: c.border }]}>
              <Text style={[styles.featureCardLabel, { color: c.mutedForeground }]}>
                EVERYTHING IN PREMIUM
              </Text>
              {PREMIUM_FEATURES.map((f, i) => (
                <Animated.View
                  key={f}
                  entering={FadeInDown.delay(i * 60).duration(300)}
                  style={styles.featureRow}
                >
                  <View style={[styles.checkCircle, { backgroundColor: `${c.primary}20` }]}>
                    <Check size={12} color={c.primary} />
                  </View>
                  <Text style={[styles.featureText, { color: c.foreground }]}>{f}</Text>
                </Animated.View>
              ))}
            </View>

            <Text style={[styles.priceNote, { color: c.mutedForeground }]}>
              Simulated upgrade — no real payment in this build.
            </Text>

            <TouchableOpacity
              onPress={handleUpgrade}
              activeOpacity={0.85}
              style={[styles.upgradeBtn, { overflow: 'hidden', borderRadius: 18 }]}
            >
              <LinearGradient
                colors={[c.primary, c.accent]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.upgradeBtnInner}
              >
                <Crown size={18} color="#fff" />
                <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.back()} style={styles.laterBtn}>
              <Text style={[styles.laterBtnText, { color: c.mutedForeground }]}>Maybe later</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      )}

      {/* ── Processing phase ─────────────────────────────────────────────── */}
      {phase === 'processing' && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.centerWrap}>
          <ActivityIndicator size="large" color={c.primary} />
          <Text style={[styles.processingText, { color: c.foreground }]}>Processing…</Text>
          <Text style={[styles.processingSub, { color: c.mutedForeground }]}>Just a moment</Text>
        </Animated.View>
      )}

      {/* ── Success phase ────────────────────────────────────────────────── */}
      {phase === 'success' && (
        <Animated.View entering={FadeIn.duration(600)} style={styles.centerWrap}>
          <LinearGradient
            colors={[`${c.primary}25`, `${c.accent}18`]}
            style={styles.successCircle}
          >
            <Crown size={44} color={c.primary} />
          </LinearGradient>

          <Text style={[styles.successTitle, { color: c.foreground }]}>You're Premium!</Text>
          <Text style={[styles.successSub, { color: c.mutedForeground }]}>
            Deeper guidance and unlimited support are now unlocked. Enjoy every tool.
          </Text>

          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.doneBtn, { backgroundColor: c.primary }]}
          >
            <Text style={styles.doneBtnText}>Start Exploring</Text>
          </TouchableOpacity>

          {__DEV__ && (
            <TouchableOpacity onPress={handleReturnToFree} style={styles.devBtn}>
              <Text style={[styles.devBtnText, { color: c.mutedForeground }]}>
                ⚙️ Dev: Return to Free
              </Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      )}
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1 },
    backBtn: {
      position: 'absolute', top: 52, left: 20, zIndex: 10,
      width: 40, height: 40, borderRadius: 14, borderWidth: 1,
      alignItems: 'center', justifyContent: 'center',
    },
    scroll: { paddingHorizontal: 24, paddingTop: 100, paddingBottom: 48, gap: 16 },
    crownWrap: { alignItems: 'center', marginBottom: 8 },
    crownBg: {
      width: 80, height: 80, borderRadius: 24,
      alignItems: 'center', justifyContent: 'center',
    },
    title: {
      fontSize: 26, fontWeight: '700',
      fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center',
    },
    sub: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
    featureCard: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 10 },
    featureCardLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 4 },
    featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    checkCircle: {
      width: 22, height: 22, borderRadius: 11,
      alignItems: 'center', justifyContent: 'center',
    },
    featureText: { fontSize: 13, flex: 1 },
    priceNote: { fontSize: 11, textAlign: 'center' },
    upgradeBtn: { height: 56 },
    upgradeBtnInner: {
      flex: 1, flexDirection: 'row',
      alignItems: 'center', justifyContent: 'center', gap: 10,
    },
    upgradeBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
    laterBtn: { height: 44, alignItems: 'center', justifyContent: 'center' },
    laterBtnText: { fontSize: 14 },
    centerWrap: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 32, gap: 12,
    },
    processingText: { fontSize: 18, fontWeight: '600', marginTop: 16 },
    processingSub: { fontSize: 13 },
    successCircle: {
      width: 96, height: 96, borderRadius: 32,
      alignItems: 'center', justifyContent: 'center', marginBottom: 8,
    },
    successTitle: {
      fontSize: 26, fontWeight: '700',
      fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center',
    },
    successSub: { fontSize: 14, textAlign: 'center', lineHeight: 21 },
    doneBtn: {
      height: 52, paddingHorizontal: 40, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center', marginTop: 16,
    },
    doneBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    devBtn: { marginTop: 12, padding: 8 },
    devBtnText: { fontSize: 12 },
  });
}
