import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Modal, Pressable, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Check, Lock } from 'lucide-react-native';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

export type PaywallReason = 'exercise' | 'meditation' | 'therapist' | 'vibescan' | 'general';

interface Props {
  visible: boolean;
  onClose: () => void;
  reason?: PaywallReason;
  contentTitle?: string;
}

const FREE_INCLUDES = [
  'Panic Shield — full grounding flow, always available',
  'Crisis resources and safety controls',
  '4 core breathing & release exercises',
  '3 guided meditations (5, 3 & 13 min)',
  'Daily 1% wins and Anchor board',
  '2 VibeScan emotion checks per day',
  '10 AI therapist messages per day',
];

const PREMIUM_ADDS = [
  'Full library of 8 exercises (EFT, full PMR, Shake-Out, 4-7-8)',
  'All 8 guided meditations',
  'Unlimited AI therapist chat',
  'Personalized multi-day plans and routines',
  'Stress, mood & sleep trends over time',
  'Rich reminders and check-in scheduling',
];

const REASON_TITLES: Record<PaywallReason, string> = {
  exercise:  'This exercise is part of Premium',
  meditation:'This meditation is part of Premium',
  therapist: "You've reached today's message limit",
  vibescan:  "Today's free scans used up",
  general:   'Unlock Calm Anchor Premium',
};

const REASON_SUBS: Record<PaywallReason, string> = {
  exercise:  'Upgrade to access the full library of techniques.',
  meditation:'Upgrade to stream all guided meditations.',
  therapist: 'Premium gives you unlimited AI coaching — no daily caps.',
  vibescan:  'Premium members can check in as often as they need.',
  general:   'Deeper guidance and unlimited support await.',
};

export default function PaywallModal({
  visible, onClose, reason = 'general', contentTitle,
}: Props) {
  const router = useRouter();
  const c = useColors();
  const styles = makeStyles(c);

  const handleUpgrade = () => {
    onClose();
    setTimeout(() => router.push('/upgrade' as any), 300);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: c.card }]}>
        <View style={styles.handle} />

        <View style={styles.header}>
          <View style={[styles.lockBadge, { backgroundColor: `${c.primary}18` }]}>
            <Lock size={20} color={c.primary} />
          </View>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: c.muted }]}>
            <X size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>
          {REASON_TITLES[reason]}
        </Text>
        {contentTitle ? (
          <Text style={[styles.contentTitle, { color: c.primary }]}>"{contentTitle}"</Text>
        ) : null}
        <Text style={[styles.sub, { color: c.mutedForeground }]}>
          {REASON_SUBS[reason]}
        </Text>

        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 300 }}>
          <View style={[styles.tierCard, { backgroundColor: c.muted, borderColor: c.border }]}>
            <Text style={[styles.tierLabel, { color: c.mutedForeground }]}>
              YOUR FREE PLAN INCLUDES
            </Text>
            {FREE_INCLUDES.map(item => (
              <View key={item} style={styles.featureRow}>
                <Check size={13} color={c.mutedForeground} />
                <Text style={[styles.featureText, { color: c.mutedForeground }]}>{item}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.tierCard, { backgroundColor: `${c.primary}0d`, borderColor: `${c.primary}33` }]}>
            <Text style={[styles.tierLabel, { color: c.primary }]}>PREMIUM ADDS</Text>
            {PREMIUM_ADDS.map(item => (
              <View key={item} style={styles.featureRow}>
                <Check size={13} color={c.primary} />
                <Text style={[styles.featureText, { color: c.foreground }]}>{item}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <TouchableOpacity
          onPress={handleUpgrade}
          activeOpacity={0.85}
          style={[styles.upgradeBtn, { backgroundColor: c.primary }]}
        >
          <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onClose} style={styles.laterBtn}>
          <Text style={[styles.laterBtnText, { color: c.mutedForeground }]}>Maybe later</Text>
        </TouchableOpacity>

        <Text style={[styles.note, { color: `${c.mutedForeground}80` }]}>
          No pressure — your free tools stay available.
        </Text>
      </View>
    </Modal>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
    sheet: {
      borderTopLeftRadius: 28, borderTopRightRadius: 28,
      paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36,
    },
    handle: {
      width: 36, height: 4, borderRadius: 2,
      backgroundColor: 'rgba(128,128,128,0.3)',
      alignSelf: 'center', marginBottom: 20,
    },
    header: {
      flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', marginBottom: 16,
    },
    lockBadge: {
      width: 44, height: 44, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center',
    },
    closeBtn: {
      width: 32, height: 32, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
    },
    title: {
      fontSize: 20, fontWeight: '700',
      fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 4,
    },
    contentTitle: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
    sub: { fontSize: 13, lineHeight: 19, marginBottom: 16 },
    tierCard: {
      borderWidth: 1, borderRadius: 16,
      padding: 14, marginBottom: 10, gap: 8,
    },
    tierLabel: {
      fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 4,
    },
    featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    featureText: { fontSize: 12, flex: 1, lineHeight: 17 },
    upgradeBtn: {
      height: 52, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center',
      marginTop: 16, marginBottom: 10,
    },
    upgradeBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    laterBtn: { height: 40, alignItems: 'center', justifyContent: 'center' },
    laterBtnText: { fontSize: 14, fontWeight: '500' },
    note: { fontSize: 11, textAlign: 'center', marginTop: 6 },
  });
}
