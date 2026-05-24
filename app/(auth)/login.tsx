import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { dark } from '../../theme/colors';
import { GlassCard } from '../../components/ui/GlassCard';
import { PremiumButton } from '../../components/ui/PremiumButton';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { useAuth } from '../../hooks/use-auth';

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) return;
    setLoading(true);
    const { error } = await signIn(email.trim(), password);
    setLoading(false);
    if (error) Alert.alert('Sign In Failed', error);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <AmbientOrbs />
      <View style={styles.inner}>
        <Text style={styles.logo}>⚓</Text>
        <Text style={styles.title}>Calm Anchor</Text>
        <Text style={styles.subtitle}>Your mental wellness companion</Text>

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
            placeholder="Password"
            placeholderTextColor={dark.mutedForeground}
            secureTextEntry
          />

          <PremiumButton
            label={loading ? 'Signing in…' : 'Sign In'}
            onPress={handleSignIn}
            disabled={loading || !email || !password}
            style={styles.btn}
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/reset-password')}>
            <Text style={styles.link}>Forgot password?</Text>
          </TouchableOpacity>
        </GlassCard>

        <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
          <Text style={styles.registerLink}>Don't have an account? <Text style={styles.registerLinkBold}>Sign Up</Text></Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  logo: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 32, fontWeight: '700', color: dark.foreground, textAlign: 'center', fontFamily: 'PlayfairDisplay_700Bold' },
  subtitle: { fontSize: 14, color: dark.mutedForeground, textAlign: 'center', marginBottom: 8 },
  card: { padding: 24, gap: 12 },
  input: {
    backgroundColor: dark.muted,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: dark.foreground,
    fontSize: 15,
    borderWidth: 1,
    borderColor: dark.border,
  },
  btn: { marginTop: 4 },
  link: { color: dark.primary, fontSize: 13, textAlign: 'center', marginTop: 4 },
  registerLink: { color: dark.mutedForeground, fontSize: 14, textAlign: 'center' },
  registerLinkBold: { color: dark.primary, fontWeight: '700' },
});
