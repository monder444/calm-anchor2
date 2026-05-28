import { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, StyleSheet, ScrollView, Alert,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import StarLogo from '../../components/ui/StarLogo';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { useAuth } from '../../hooks/use-auth';
import { useAppState } from '../../lib/app-state';

type Mode = 'login' | 'signup' | 'forgot';

export default function AuthScreen() {
  const router = useRouter();
  const { signIn, signUp, resetPassword } = useAuth();
  const { resetUserState } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const subtitle = {
    login: 'Welcome back. Sign in to continue.',
    signup: 'Create your account to get started.',
    forgot: 'Enter your email to reset your password.',
  }[mode];

  const handleSubmit = async () => {
    if (!email) return;
    setSubmitting(true);

    if (mode === 'forgot') {
      const { error } = await resetPassword(email.trim());
      setSubmitting(false);
      if (error) { Alert.alert('Error', error); return; }
      Alert.alert('Email sent', 'Check your inbox for a reset link.');
      setMode('login');
      return;
    }

    if (mode === 'signup') {
      const { error } = await signUp(email.trim(), password, displayName.trim());
      if (error) { setSubmitting(false); Alert.alert('Sign Up Failed', error); return; }
      resetUserState();
      const { error: signInError } = await signIn(email.trim(), password);
      setSubmitting(false);
      if (signInError) Alert.alert('Sign In Failed', signInError);
      return;
    }

    const { error } = await signIn(email.trim(), password);
    setSubmitting(false);
    if (error) Alert.alert('Sign In Failed', error);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <AmbientOrbs />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo + heading */}
        <Animated.View entering={FadeInDown.delay(0).duration(500)} style={styles.header}>
          <LinearGradient
            colors={['#1a0e2e', '#2d1b69', '#1e1040']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoBox}
          >
            <View style={styles.logoGlow} />
            <StarLogo size={48} />
          </LinearGradient>
          <Text style={styles.title}>Vesper</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.form}>
          {mode === 'signup' && (
            <View style={styles.inputWrapper}>
              <User size={16} color={c.mutedForeground} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Display name"
                placeholderTextColor={c.mutedForeground}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
          )}

          <View style={styles.inputWrapper}>
            <Mail size={16} color={c.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={c.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {mode !== 'forgot' && (
            <View style={styles.inputWrapper}>
              <Lock size={16} color={c.mutedForeground} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.inputWithTrail]}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={c.mutedForeground}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
                {showPassword
                  ? <EyeOff size={16} color={c.mutedForeground} />
                  : <Eye size={16} color={c.mutedForeground} />
                }
              </TouchableOpacity>
            </View>
          )}

          {mode === 'login' && (
            <TouchableOpacity onPress={() => setMode('forgot')}>
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </TouchableOpacity>
          )}

          {/* Submit button */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || !email || (mode !== 'forgot' && !password)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={submitting || !email || (mode !== 'forgot' && !password)
                ? ['#4a3070', '#3b2760']
                : ['#8b5cf6', '#7c3aed', '#9d4edd']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitBtn}
            >
              <Text style={styles.submitLabel}>
                {submitting ? 'Please wait…'
                  : mode === 'login' ? 'Sign In'
                  : mode === 'signup' ? 'Create Account'
                  : 'Send Reset Link'}
              </Text>
              {!submitting && <ArrowRight size={16} color="#fff" />}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Footer toggle */}
        <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.footer}>
          {mode === 'login' && (
            <Text style={styles.footerText}>
              Don't have an account?{' '}
              <Text style={styles.footerLink} onPress={() => setMode('signup')}>Sign up</Text>
            </Text>
          )}
          {(mode === 'signup' || mode === 'forgot') && (
            <Text style={styles.footerText}>
              Already have an account?{' '}
              <Text style={styles.footerLink} onPress={() => setMode('login')}>Sign in</Text>
            </Text>
          )}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 48 },

    header: { alignItems: 'center', marginBottom: 40 },
    logoBox: {
      width: 80, height: 80, borderRadius: 26,
      alignItems: 'center', justifyContent: 'center', marginBottom: 20,
      borderWidth: 1, borderColor: 'rgba(167,139,250,0.25)',
      shadowColor: '#a78bfa', shadowOffset: { width: 0, height: 0 },
      shadowRadius: 24, shadowOpacity: 0.5, elevation: 12,
    },
    logoGlow: {
      position: 'absolute', width: 48, height: 48, borderRadius: 24,
      backgroundColor: 'rgba(167,139,250,0.12)',
    },
    title: {
      fontSize: 34, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', letterSpacing: 2, marginBottom: 10,
    },
    subtitle: { fontSize: 14, color: c.mutedForeground, textAlign: 'center', lineHeight: 20 },

    form: { gap: 12 },
    inputWrapper: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: c.muted,
      borderRadius: 16, borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 16,
    },
    inputIcon: { marginRight: 10 },
    input: {
      flex: 1, paddingVertical: 16, fontSize: 14,
      color: c.foreground,
    },
    inputWithTrail: { paddingRight: 8 },
    eyeBtn: { padding: 4 },

    forgotLink: {
      fontSize: 12, color: c.primary, fontWeight: '600', marginLeft: 2, marginTop: 2,
    },

    submitBtn: {
      borderRadius: 16, paddingVertical: 16,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      marginTop: 4,
    },
    submitLabel: { color: '#fff', fontSize: 15, fontWeight: '600' },

    footer: { alignItems: 'center', marginTop: 32 },
    footerText: { fontSize: 14, color: c.mutedForeground },
    footerLink: { color: c.primary, fontWeight: '700' },
  });
}
