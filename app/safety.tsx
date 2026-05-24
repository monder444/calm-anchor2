import { View, Text, ScrollView, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../components/ui/GlassCard';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { dark } from '../theme/colors';

const HELPLINES = [
  {
    name: '988 Suicide & Crisis Lifeline',
    detail: 'Call or text 988 — available 24/7',
    icon: '📞',
    action: () => Linking.openURL('tel:988'),
    primary: true,
  },
  {
    name: 'Crisis Text Line',
    detail: 'Text HOME to 741741',
    icon: '💬',
    action: () => Linking.openURL('sms:741741?body=HOME'),
    primary: false,
  },
  {
    name: 'NAMI Helpline',
    detail: '1-800-950-NAMI (6264)',
    icon: '🤝',
    action: () => Linking.openURL('tel:18009506264'),
    primary: false,
  },
  {
    name: 'SAMHSA Helpline',
    detail: '1-800-662-4357 — substance & mental health',
    icon: '🏥',
    action: () => Linking.openURL('tel:18006624357'),
    primary: false,
  },
];

export default function SafetyScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <AmbientOrbs />
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Safety Resources</Text>
      <Text style={styles.subtitle}>You are not alone. Help is always available.</Text>

      <GlassCard style={styles.warningCard}>
        <Text style={styles.warningText}>
          ⚠️ If you are in immediate danger, call emergency services (911) immediately.
        </Text>
      </GlassCard>

      {HELPLINES.map((line) => (
        <TouchableOpacity key={line.name} onPress={line.action}>
          <GlassCard style={[styles.helplineCard, line.primary && styles.helplineCardPrimary]}>
            <Text style={styles.helplineIcon}>{line.icon}</Text>
            <View style={styles.helplineInfo}>
              <Text style={[styles.helplineName, line.primary && styles.helplineNamePrimary]}>{line.name}</Text>
              <Text style={styles.helplineDetail}>{line.detail}</Text>
            </View>
            <Text style={styles.helplineArrow}>›</Text>
          </GlassCard>
        </TouchableOpacity>
      ))}

      <GlassCard style={styles.privacyCard}>
        <Text style={styles.privacyTitle}>Privacy Note</Text>
        <Text style={styles.privacyText}>
          Calm Anchor never stores your conversations on our servers beyond your session. Your data stays private. This app is not a substitute for professional mental health care.
        </Text>
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 48, gap: 12 },
  backBtn: { marginBottom: 8 },
  backText: { color: dark.primary, fontSize: 16 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 4 },
  warningCard: { padding: 16, borderColor: dark.amber, borderWidth: 1, backgroundColor: dark.amber + '10' },
  warningText: { fontSize: 13, color: dark.amber, lineHeight: 20 },
  helplineCard: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  helplineCardPrimary: { borderColor: dark.primary, borderWidth: 1 },
  helplineIcon: { fontSize: 28 },
  helplineInfo: { flex: 1 },
  helplineName: { fontSize: 14, fontWeight: '700', color: dark.foreground },
  helplineNamePrimary: { color: dark.primary },
  helplineDetail: { fontSize: 12, color: dark.mutedForeground, marginTop: 2 },
  helplineArrow: { fontSize: 22, color: dark.mutedForeground },
  privacyCard: { padding: 18, gap: 8, marginTop: 8 },
  privacyTitle: { fontSize: 13, fontWeight: '700', color: dark.foreground },
  privacyText: { fontSize: 12, color: dark.mutedForeground, lineHeight: 20 },
});
