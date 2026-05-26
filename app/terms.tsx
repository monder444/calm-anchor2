import { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

const LAST_UPDATED = 'May 2025';
const APP_NAME = 'Vesper';
const CONTACT_EMAIL = 'support@vesper.app';

export default function TermsScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Terms of Service</Text>
          <Text style={styles.headerSub}>Last updated {LAST_UPDATED}</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Section title="1. Acceptance of Terms" styles={styles}>
          By creating an account or using {APP_NAME}, you agree to these Terms of Service. If you do not agree, please do not use the app. We may update these terms from time to time; continued use after changes constitutes acceptance.
        </Section>

        <Section title="2. About Vesper" styles={styles}>
          {APP_NAME} is a personal wellness app offering guided meditations, mood check-ins, breathing exercises, and AI-assisted emotional support. {APP_NAME} is designed to support general mental wellbeing and is not a medical device, clinical service, or substitute for professional mental health care.
        </Section>

        <Section title="3. Not Medical Advice" styles={styles}>
          The content, features, and AI interactions within {APP_NAME} are for informational and wellness purposes only. Nothing in this app constitutes medical advice, diagnosis, or treatment. Always seek the advice of a qualified healthcare provider for any medical or mental health condition. If you are in crisis or experiencing a psychiatric emergency, call your local emergency services or a crisis hotline immediately.
        </Section>

        <Section title="4. Eligibility" styles={styles}>
          You must be at least 13 years old to use {APP_NAME}. By using the app you confirm you meet this requirement. If you are under 18, you should have parental consent before using the app.
        </Section>

        <Section title="5. Your Account" styles={styles}>
          You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. Please notify us immediately at {CONTACT_EMAIL} if you suspect unauthorized access. We reserve the right to suspend or terminate accounts that violate these terms.
        </Section>

        <Section title="6. Acceptable Use" styles={styles}>
          You agree not to misuse {APP_NAME}. Prohibited conduct includes attempting to reverse-engineer the app, using it to harm others, submitting false information, or circumventing security features. You may use {APP_NAME} only for lawful personal wellness purposes.
        </Section>

        <Section title="7. AI-Assisted Features" styles={styles}>
          {APP_NAME} includes AI companions designed to provide empathetic support. These AI features are not therapists, counselors, or mental health professionals. Conversations are processed to generate responses but do not constitute a therapeutic relationship. Do not rely solely on AI interactions for mental health support.
        </Section>

        <Section title="8. Intellectual Property" styles={styles}>
          All content within {APP_NAME} — including the app design, graphics, text, meditations, and guided exercises — is owned by or licensed to Vesper. You may not reproduce, distribute, or create derivative works from any app content without prior written permission.{'\n\n'}
          Guided meditations sourced from UCLA Mindful (uclahealth.org/uclamindful) are provided under the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0) license. © The Regents of the University of California.
        </Section>

        <Section title="9. Disclaimers and Limitation of Liability" styles={styles}>
          {APP_NAME} is provided "as is" without warranties of any kind. We do not guarantee uninterrupted access or that the app will meet your specific needs. To the fullest extent permitted by law, Vesper shall not be liable for any indirect, incidental, or consequential damages arising from your use of the app.
        </Section>

        <Section title="10. Termination" styles={styles}>
          You may delete your account at any time from the Privacy & Data settings. We reserve the right to suspend or terminate your access if you violate these terms. Upon termination, your right to use {APP_NAME} ceases immediately.
        </Section>

        <Section title="11. Governing Law" styles={styles}>
          These terms are governed by and construed in accordance with applicable law. Any disputes arising from these terms shall be resolved through good-faith negotiation. If resolution cannot be reached, disputes shall be subject to binding arbitration.
        </Section>

        <Section title="12. Contact" styles={styles}>
          If you have questions about these terms, please contact us at {CONTACT_EMAIL}.
        </Section>

      </ScrollView>
    </View>
  );
}

function Section({ title, children, styles }: { title: string; children: React.ReactNode; styles: ReturnType<typeof makeStyles> }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{children}</Text>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 12,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: c.foreground },
    headerSub: { fontSize: 11, color: c.mutedForeground },
    scroll: { paddingHorizontal: 20, paddingBottom: 40, gap: 20 },
    section: { gap: 6 },
    sectionTitle: { fontSize: 13, fontWeight: '700', color: c.foreground },
    sectionBody: { fontSize: 13, color: c.mutedForeground, lineHeight: 20 },
  });
}
