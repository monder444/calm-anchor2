import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, StyleSheet, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { dark } from '../../theme/colors';
import { GlassCard } from '../../components/ui/GlassCard';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { useAuth } from '../../hooks/use-auth';

export default function ResetPassword() {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (!email) return;
    setLoading(true);
    const { error } = await resetPassword(email.trim());
    setLoading(false);
    if (error) {
      Alert.alert('Error', error);
    } else {
      setSent(true);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Reset Password</Text>

        {sent ? (
          <GlassCard style={styles.card}>
            <Text style={styles.sentText}>
              ✉️ Check your email for a password reset link.
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.link}>Back to Sign In</Text>
            </TouchableOpacity>
          </GlassCard>
        ) : (
          <GlassCard style={styles.card}>
            <Text style={styles.hint}>Enter your email and we'll send a reset link.</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={dark.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <PremiumButton
              label={loading ? 'Sending…' : 'Send Reset Link'}
              onPress={handleReset}
              disabled={loading || !email}
              style={styles.btn}
            />
          </GlassCard>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  backBtn: { position: 'absolute', top: 52, left: 24 },
  backText: { color: dark.primary, fontSize: 16 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  card: { padding: 24, gap: 12 },
  hint: { fontSize: 13, color: dark.mutedForeground, lineHeight: 20 },
  input: {
    backgroundColor: dark.muted, borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 13, color: dark.foreground, fontSize: 15,
    borderWidth: 1, borderColor: dark.border,
  },
  btn: { marginTop: 4 },
  sentText: { fontSize: 15, color: dark.foreground, lineHeight: 24, textAlign: 'center' },
  link: { color: dark.primary, fontSize: 14, textAlign: 'center', marginTop: 8 },
});
