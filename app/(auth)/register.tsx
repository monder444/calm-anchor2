import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, StyleSheet, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { dark } from '../../theme/colors';
import { GlassCard } from '../../components/ui/GlassCard';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { useAuth } from '../../hooks/use-auth';

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (password !== confirm) {
      Alert.alert('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    const { error } = await signUp(email.trim(), password);
    setLoading(false);
    if (error) {
      Alert.alert('Sign Up Failed', error);
    } else {
      Alert.alert('Check your email', 'We sent a confirmation link to activate your account.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <AmbientOrbs />
      <View style={styles.inner}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join Calm Anchor and start your wellness journey</Text>

        <GlassCard style={styles.card}>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={dark.mutedForeground}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min 8 characters)"
            placeholderTextColor={dark.mutedForeground}
            secureTextEntry
          />
          <TextInput
            style={styles.input}
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Confirm password"
            placeholderTextColor={dark.mutedForeground}
            secureTextEntry
          />

          <PremiumButton
            label={loading ? 'Creating account…' : 'Create Account'}
            onPress={handleSignUp}
            disabled={loading || !email || !password || !confirm}
            style={styles.btn}
          />
        </GlassCard>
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
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 8 },
  card: { padding: 24, gap: 12 },
  input: {
    backgroundColor: dark.muted, borderRadius: 12, paddingHorizontal: 16,
    paddingVertical: 13, color: dark.foreground, fontSize: 15,
    borderWidth: 1, borderColor: dark.border,
  },
  btn: { marginTop: 4 },
});
