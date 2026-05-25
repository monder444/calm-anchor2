import { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, Phone, AlertTriangle, ExternalLink } from 'lucide-react-native';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';

const CRISIS_LINES = [
  { country: 'US',  name: 'National Suicide Prevention Lifeline',       number: '988',               action: () => Linking.openURL('tel:988') },
  { country: 'US',  name: 'Crisis Text Line',                           number: 'Text HOME to 741741', action: () => Linking.openURL('sms:741741?body=HOME') },
  { country: 'UK',  name: 'Samaritans',                                 number: '116 123',             action: () => Linking.openURL('tel:116123') },
  { country: 'EU',  name: 'European Emergency',                         number: '112',                 action: () => Linking.openURL('tel:112') },
  { country: 'INT', name: "Int'l Association for Suicide Prevention",   url: 'https://www.iasp.info/resources/Crisis_Centres/', action: () => Linking.openURL('https://www.iasp.info/resources/Crisis_Centres/') },
];

const PRIVACY_ITEMS = [
  'Face video processed on-device only',
  'No raw biometric data leaves your phone',
  'Stress scores stored locally with optional encrypted sync',
  'Delete all data anytime from Settings',
];

export default function SafetyScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
            <ArrowLeft size={20} color={c.foreground} />
          </TouchableOpacity>
          <Text style={styles.title}>Safety & Emergency</Text>
        </View>

        {/* Disclaimer */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <View style={styles.disclaimer}>
            <AlertTriangle size={18} color={c.amber} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.disclaimerTitle}>Important Notice</Text>
              <Text style={styles.disclaimerText}>
                Anchor AI is a support tool, not a replacement for professional mental health care.
                If you are in immediate danger, please contact emergency services or a crisis helpline.
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Crisis Helplines */}
        <Text style={styles.sectionLabel}>Crisis Helplines</Text>
        {CRISIS_LINES.map((line, i) => (
          <Animated.View key={i} entering={FadeInDown.delay(80 + i * 50).duration(400)}>
            <TouchableOpacity onPress={line.action} activeOpacity={0.7} style={styles.lineCard}>
              <Phone size={16} color={c.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.lineName}>{line.name}</Text>
                <Text style={styles.lineCountry}>{line.country}</Text>
              </View>
              {line.url ? (
                <View style={styles.visitBtn}>
                  <Text style={styles.visitBtnText}>Visit</Text>
                  <ExternalLink size={12} color="#fff" />
                </View>
              ) : (
                <Text style={styles.lineNumber}>{line.number}</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        ))}

        {/* Privacy */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Your Data</Text>
        <Animated.View entering={FadeInDown.delay(350).duration(400)}>
          <View style={styles.privacyCard}>
            {PRIVACY_ITEMS.map((item, i) => (
              <View key={i} style={styles.privacyItem}>
                <Text style={styles.privacyDot}>•</Text>
                <Text style={styles.privacyText}>{item}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 48 },

    header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    title: { fontSize: 18, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },

    disclaimer: {
      flexDirection: 'row', gap: 12,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)',
      borderRadius: 20, padding: 16, marginBottom: 20,
    },
    disclaimerTitle: { fontSize: 13, fontWeight: '600', color: c.foreground, marginBottom: 6 },
    disclaimerText: { fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase', marginBottom: 10,
    },

    lineCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 16, padding: 14, marginBottom: 8,
    },
    lineName: { fontSize: 13, fontWeight: '600', color: c.foreground },
    lineCountry: { fontSize: 11, color: c.mutedForeground, marginTop: 2 },
    lineNumber: { fontSize: 13, color: c.primary, fontWeight: '600' },
    visitBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: c.primary, borderRadius: 10,
      paddingHorizontal: 10, paddingVertical: 6,
    },
    visitBtnText: { fontSize: 11, color: '#fff', fontWeight: '600' },

    privacyCard: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 20, padding: 18, gap: 12,
    },
    privacyItem: { flexDirection: 'row', gap: 8 },
    privacyDot: { color: c.primary, fontSize: 14, marginTop: -1 },
    privacyText: { flex: 1, fontSize: 13, color: c.mutedForeground, lineHeight: 20 },
  });
}
