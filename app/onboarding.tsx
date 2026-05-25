import { useState, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, FadeIn, useSharedValue, withRepeat, withTiming, useAnimatedStyle } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Shield, Eye, Lock, Sprout, ChevronRight, Check } from 'lucide-react-native';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

const STEPS = ['name', 'mission', 'vibescan', 'shield-config', 'privacy', 'first-anchor'] as const;
type Step = typeof STEPS[number];

export default function OnboardingScreen() {
  const [stepIndex, setStepIndex] = useState(0);
  const router = useRouter();
  const { setOnboarded, setConcern, setShieldMode, setFirstName } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const currentStep = STEPS[stepIndex];

  const next = () => {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex(s => s + 1);
    } else {
      setOnboarded(true);
      router.replace('/(tabs)' as any);
    }
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Progress bar */}
      <View style={styles.progressRow}>
        {STEPS.map((_, i) => (
          <View key={i} style={styles.progressTrack}>
            <LinearGradient
              colors={i <= stepIndex ? ['#8b5cf6', '#9d4edd'] : ['transparent', 'transparent']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 4 }]}
            />
          </View>
        ))}
      </View>

      <Animated.View
        key={currentStep}
        entering={FadeInRight.duration(400)}
        exiting={FadeOutLeft.duration(300)}
        style={styles.stepContainer}
      >
        {currentStep === 'name' && (
          <NameStep onNext={(name) => { setFirstName(name); next(); }} />
        )}
        {currentStep === 'mission' && (
          <MissionStep onSelect={(concern) => { setConcern(concern); next(); }} />
        )}
        {currentStep === 'vibescan' && (
          <VibeScanIntroStep onNext={next} />
        )}
        {currentStep === 'shield-config' && (
          <ShieldConfigStep onSelect={(mode) => { setShieldMode(mode); next(); }} />
        )}
        {currentStep === 'privacy' && (
          <PrivacyStep onNext={next} />
        )}
        {currentStep === 'first-anchor' && (
          <FirstAnchorStep onComplete={next} />
        )}
      </Animated.View>
    </View>
  );
}

function NameStep({ onNext }: { onNext: (name: string) => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [name, setName] = useState('');

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={styles.stepContent}>
        <Text style={styles.stepTag}>Welcome</Text>
        <Text style={styles.stepTitle}>What should we call you?</Text>
        <Text style={styles.stepSubtitle}>Your name stays on your device and is never shared.</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your first name"
          placeholderTextColor={c.mutedForeground}
          style={styles.nameInput}
          autoCapitalize="words"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => name.trim() && onNext(name.trim())}
        />
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          onPress={() => onNext(name.trim() || 'Friend')}
          activeOpacity={0.8}
          style={[styles.primaryBtn, { marginTop: 0 }]}
        >
          <Text style={styles.primaryBtnText}>{name.trim() ? `Continue as ${name.trim()}` : 'Skip for now'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function MissionStep({ onSelect }: { onSelect: (c: string) => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const OPTIONS = [
    { id: 'panic', emoji: '⚡', label: 'Panic Attacks', desc: 'Sudden overwhelming fear and physical symptoms' },
    { id: 'anxiety', emoji: '🌫️', label: 'Anxiety', desc: 'Persistent worry, tension, and unease' },
    { id: 'depression', emoji: '🌑', label: 'Depression', desc: 'Low energy, flat mood, feeling stuck' },
  ];
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Your Mission</Text>
      <Text style={styles.stepTitle}>Where do you need the most support today?</Text>
      <Text style={styles.stepSubtitle}>This helps us personalize your experience. You can always change this later.</Text>
      <View style={{ gap: 12, flex: 1 }}>
        {OPTIONS.map((opt) => (
          <TouchableOpacity key={opt.id} onPress={() => onSelect(opt.id)} activeOpacity={0.8} style={styles.optionCard}>
            <View style={styles.optionIconBox}>
              <Text style={styles.optionEmoji}>{opt.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionLabel}>{opt.label}</Text>
              <Text style={styles.optionDesc}>{opt.desc}</Text>
            </View>
            <ChevronRight size={20} color={c.mutedForeground} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function VibeScanIntroStep({ onNext }: { onNext: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.2);
  scale.value = withRepeat(withTiming(1.2, { duration: 3000 }), -1, true);
  opacity.value = withRepeat(withTiming(0.5, { duration: 3000 }), -1, true);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View style={[styles.stepContent, { alignItems: 'center' }]}>
      <View style={styles.vibeCircleWrap}>
        <Animated.View style={[styles.vibeRing, ringStyle]} />
        <View style={styles.vibeInner}>
          <Eye size={48} color={c.primary} />
        </View>
      </View>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>VibeScan AI</Text>
      <Text style={[styles.stepSubtitle, { textAlign: 'center' }]}>
        A 30-second facial scan that reads your physiological stress markers using your camera.
      </Text>
      <View style={styles.privacyNote}>
        <Lock size={16} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.privacyNoteTitle}>100% On-Device</Text>
          <Text style={styles.privacyNoteText}>Video never leaves your phone. Only derived stress scores are stored.</Text>
        </View>
      </View>
      <TouchableOpacity onPress={onNext} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Got It</Text>
      </TouchableOpacity>
    </View>
  );
}

function ShieldConfigStep({ onSelect }: { onSelect: (m: 'brave' | 'safety') => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Shield Mode</Text>
      <Text style={styles.stepTitle}>Choose Your Crisis Companion</Text>
      <Text style={styles.stepSubtitle}>How would you like to be supported during a panic episode?</Text>
      <View style={{ gap: 14, flex: 1 }}>
        <TouchableOpacity onPress={() => onSelect('brave')} activeOpacity={0.8} style={styles.modeCard}>
          <View style={styles.modeCardHeader}>
            <Shield size={22} color={c.primary} />
            <Text style={styles.modeCardTitle}>Brave Voice</Text>
          </View>
          <Text style={styles.modeCardDesc}>
            CBT-inspired audio guidance. Encourages you to lean into sensations and ride the wave. Voice-first, minimal text.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onSelect('safety')} activeOpacity={0.8} style={styles.modeCard}>
          <View style={styles.modeCardHeader}>
            <Eye size={22} color={c.accent} />
            <Text style={styles.modeCardTitle}>Grounding Guide</Text>
          </View>
          <Text style={styles.modeCardDesc}>
            AR-style grounding exercises. Look around your environment and find objects to anchor yourself in reality.
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function PrivacyStep({ onNext }: { onNext: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const ITEMS = [
    'Face video never leaves your device',
    'Only derived stress scores are stored',
    'No data sold to third parties, ever',
    'Delete all data anytime from settings',
    'Compliant with EU AI Act principles',
  ];
  return (
    <View style={[styles.stepContent, { alignItems: 'center' }]}>
      <View style={styles.privacyIconWrap}>
        <Lock size={40} color={c.primary} />
      </View>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>Our Privacy Oath</Text>
      <View style={{ gap: 14, marginBottom: 32, width: '100%', maxWidth: 320 }}>
        {ITEMS.map((item, i) => (
          <View key={i} style={styles.privacyItemRow}>
            <View style={styles.checkCircle}>
              <Check size={12} color={c.primary} />
            </View>
            <Text style={styles.privacyItemText}>{item}</Text>
          </View>
        ))}
      </View>
      <TouchableOpacity onPress={onNext} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>I Understand</Text>
      </TouchableOpacity>
    </View>
  );
}

function FirstAnchorStep({ onComplete }: { onComplete: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [selected, setSelected] = useState<string | null>(null);
  const WINS = [
    { id: 'water',   emoji: '💧', label: 'Drink a glass of water' },
    { id: 'stretch', emoji: '🙆', label: 'Stretch for 1 minute' },
    { id: 'sunlight',emoji: '☀️', label: '1 minute of sunlight' },
    { id: 'breathe', emoji: '🌬️', label: 'Take 5 deep breaths' },
  ];
  const ty = useSharedValue(0);
  ty.value = withRepeat(withTiming(-6, { duration: 2000 }), -1, true);
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));

  return (
    <View style={styles.stepContent}>
      <View style={{ alignItems: 'center', marginBottom: 24 }}>
        <Animated.View style={floatStyle}>
          <Sprout size={56} color={c.primary} />
        </Animated.View>
        <Text style={[styles.stepTitle, { textAlign: 'center', marginTop: 12 }]}>Plant Your First Seed</Text>
        <Text style={[styles.stepSubtitle, { textAlign: 'center' }]}>
          Pick your first 1% win. Small steps grow into something beautiful.
        </Text>
      </View>
      <View style={{ gap: 10, flex: 1 }}>
        {WINS.map((w) => (
          <TouchableOpacity
            key={w.id}
            onPress={() => setSelected(w.id)}
            activeOpacity={0.8}
            style={[styles.winCard, selected === w.id && styles.winCardActive]}
          >
            <Text style={styles.winEmoji}>{w.emoji}</Text>
            <Text style={styles.winLabel}>{w.label}</Text>
            {selected === w.id && <Check size={18} color={c.primary} />}
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        onPress={onComplete}
        disabled={!selected}
        style={[styles.primaryBtn, !selected && styles.primaryBtnDisabled]}
      >
        <Text style={styles.primaryBtnText}>Let's Begin</Text>
      </TouchableOpacity>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },

    progressRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 52 },
    progressTrack: {
      flex: 1, height: 4, borderRadius: 4,
      backgroundColor: c.muted,
      overflow: 'hidden',
    },

    stepContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
    stepContent: { flex: 1 },

    stepTag: {
      fontSize: 11, fontWeight: '700', letterSpacing: 2,
      color: c.primary, textTransform: 'uppercase', marginBottom: 10,
    },
    stepTitle: {
      fontSize: 28, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', lineHeight: 36,
      letterSpacing: -0.5, marginBottom: 10,
    },
    stepSubtitle: {
      fontSize: 14, color: c.mutedForeground, lineHeight: 22, marginBottom: 28,
    },

    optionCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 18,
    },
    optionIconBox: {
      width: 52, height: 52, borderRadius: 16,
      backgroundColor: c.card,
      alignItems: 'center', justifyContent: 'center',
    },
    optionEmoji: { fontSize: 26 },
    optionLabel: { fontSize: 16, fontWeight: '600', color: c.foreground },
    optionDesc: { fontSize: 13, color: c.mutedForeground, marginTop: 2 },

    vibeCircleWrap: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
    vibeRing: {
      position: 'absolute', width: 160, height: 160, borderRadius: 80,
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.3)',
    },
    vibeInner: {
      width: 120, height: 120, borderRadius: 60,
      backgroundColor: 'rgba(139,92,246,0.08)',
      alignItems: 'center', justifyContent: 'center',
    },

    privacyNote: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 12,
      backgroundColor: c.muted,
      borderRadius: 16, padding: 16, marginBottom: 28, width: '100%', maxWidth: 320,
    },
    privacyNoteTitle: { fontSize: 13, fontWeight: '600', color: c.foreground, marginBottom: 4 },
    privacyNoteText: { fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    modeCard: {
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 20,
    },
    modeCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
    modeCardTitle: { fontSize: 17, fontWeight: '600', color: c.foreground },
    modeCardDesc: { fontSize: 13, color: c.mutedForeground, lineHeight: 20 },

    privacyIconWrap: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: 'rgba(139,92,246,0.1)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 20,
    },
    privacyItemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    checkCircle: {
      width: 20, height: 20, borderRadius: 10,
      backgroundColor: 'rgba(139,92,246,0.15)',
      alignItems: 'center', justifyContent: 'center',
      marginTop: 2,
    },
    privacyItemText: { flex: 1, fontSize: 14, color: c.foreground, lineHeight: 22 },

    winCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 18, padding: 16,
    },
    winCardActive: { borderColor: 'rgba(139,92,246,0.4)', backgroundColor: 'rgba(139,92,246,0.08)' },
    winEmoji: { fontSize: 24 },
    winLabel: { flex: 1, fontSize: 15, fontWeight: '500', color: c.foreground },

    nameInput: {
      height: 56, borderRadius: 18,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 20,
      fontSize: 20, fontWeight: '600', color: c.foreground,
    },

    primaryBtn: {
      height: 54, borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      marginTop: 16,
    },
    primaryBtnDisabled: { opacity: 0.4 },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  });
}
