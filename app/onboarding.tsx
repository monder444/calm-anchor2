import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, FadeInLeft, FadeOutRight, FadeIn, useSharedValue, withRepeat, withTiming, useAnimatedStyle } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Shield, Eye, Lock, Sprout, ChevronRight, Check, ArrowLeft, Square, CheckSquare } from 'lucide-react-native';
import StarLogo from '../components/ui/StarLogo';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { savePin, isBiometricAvailable } from '../lib/local-auth';
import type { StressClassification } from '../lib/stress-engine';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';
import VibeScanCamera from '../components/VibeScanCamera';

const STEPS = ['name', 'mission', 'vibescan', 'shield-config', 'privacy', 'security', 'first-anchor'] as const;

const PIN_PAD = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
] as const;
type Step = typeof STEPS[number];

export default function OnboardingScreen() {
  const [stepIndex, setStepIndex] = useState(0);
  const router = useRouter();
  const { setOnboarded, setConcern, setShieldMode, setFirstName } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const currentStep = STEPS[stepIndex];
  const directionRef = useRef<'forward' | 'back'>('forward');

  const next = () => {
    directionRef.current = 'forward';
    if (stepIndex < STEPS.length - 1) {
      setStepIndex(s => s + 1);
    } else {
      setOnboarded(true);
      router.replace('/(tabs)' as any);
    }
  };

  const back = () => {
    if (stepIndex === 0) return;
    directionRef.current = 'back';
    setStepIndex(s => s - 1);
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Header: back button + progress bar */}
      <View style={styles.topRow}>
        <TouchableOpacity
          onPress={back}
          disabled={stepIndex === 0}
          activeOpacity={0.7}
          style={[styles.backBtn, stepIndex === 0 && styles.backBtnHidden]}
        >
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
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
      </View>

      <Animated.View
        key={currentStep}
        entering={directionRef.current === 'back' ? FadeInLeft.duration(400) : FadeInRight.duration(400)}
        exiting={directionRef.current === 'back' ? FadeOutRight.duration(300) : FadeOutLeft.duration(300)}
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
        {currentStep === 'security' && (
          <SecurityStep onNext={next} />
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
  const router = useRouter();
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={styles.stepContent}>
        <View style={styles.logoWrap}>
          <StarLogo size={72} />
        </View>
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
          onSubmitEditing={() => name.trim() && agreed && onNext(name.trim())}
        />
        <View style={{ flex: 1 }} />

        {/* Terms agreement */}
        <TouchableOpacity
          onPress={() => setAgreed(v => !v)}
          activeOpacity={0.7}
          style={styles.agreeRow}
        >
          {agreed
            ? <CheckSquare size={20} color={c.primary} />
            : <Square size={20} color={c.mutedForeground} />
          }
          <Text style={styles.agreeText}>
            I agree to the{' '}
            <Text
              style={styles.agreeLink}
              onPress={(e) => { e.stopPropagation?.(); router.push('/terms' as any); }}
            >Terms of Service</Text>
            {' '}and{' '}
            <Text
              style={styles.agreeLink}
              onPress={(e) => { e.stopPropagation?.(); router.push('/privacy' as any); }}
            >Privacy Policy</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => agreed && onNext(name.trim() || 'Friend')}
          activeOpacity={agreed ? 0.8 : 1}
          style={[styles.primaryBtn, { marginTop: 12 }, !agreed && styles.primaryBtnDisabled]}
        >
          <Text style={styles.primaryBtnText}>{name.trim() ? `Continue as ${name.trim()}` : 'Get started'}</Text>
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

type VSScanPhase = 'idle' | 'scanning' | 'done';

function VibeScanIntroStep({ onNext }: { onNext: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { setCurrentState } = useAppState();

  const [phase, setPhase] = useState<VSScanPhase>('idle');
  const [result, setResult] = useState<StressClassification | null>(null);

  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.2);
  ringScale.value = withRepeat(withTiming(1.2, { duration: 3000 }), -1, true);
  ringOpacity.value = withRepeat(withTiming(0.5, { duration: 3000 }), -1, true);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const vs = useMemo(() => StyleSheet.create({
    circleWrap: { width: 140, height: 140, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 20 },
    ring: { position: 'absolute' as const, width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: 'rgba(139,92,246,0.3)' },
    ring2: { position: 'absolute' as const, width: 100, height: 100, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(139,92,246,0.15)' },
    circle: { width: 80, height: 80, borderRadius: 40, backgroundColor: c.muted, borderWidth: 2, borderStyle: 'dashed' as const, borderColor: 'rgba(139,92,246,0.3)', alignItems: 'center' as const, justifyContent: 'center' as const },
    privacyNote: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 12, backgroundColor: c.muted, borderRadius: 16, padding: 14, marginBottom: 20, alignSelf: 'stretch' as const },
    privacyNoteTitle: { fontSize: 12, fontWeight: '600' as const, color: c.foreground, marginBottom: 2 },
    privacyNoteText: { fontSize: 11, color: c.mutedForeground, lineHeight: 16 },
    skipLink: { paddingVertical: 12 },
    skipText: { color: c.mutedForeground, fontSize: 13, textAlign: 'center' as const },
    camContainer: { flex: 1, borderRadius: 20, overflow: 'hidden' as const },
    resultCard: { alignSelf: 'stretch' as const, borderRadius: 22, borderWidth: 1, padding: 20, marginBottom: 16 },
    resultLabel: { fontSize: 10, fontWeight: '700' as const, letterSpacing: 1.5, color: c.mutedForeground, textTransform: 'uppercase' as const, marginBottom: 8 },
    resultState: { fontSize: 26, fontWeight: '700' as const, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 6 },
    resultDesc: { fontSize: 13, color: c.mutedForeground, lineHeight: 20, marginBottom: 14 },
    wellnessRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
    wellnessLabel: { fontSize: 12, color: c.mutedForeground, width: 52 },
    wellnessTrack: { flex: 1, height: 6, backgroundColor: c.muted, borderRadius: 3, overflow: 'hidden' as const },
    wellnessFill: { height: '100%' as const, borderRadius: 3 },
    wellnessPct: { fontSize: 12, fontWeight: '600' as const, width: 36, textAlign: 'right' as const },
  }), [c]);

  const STATE_COLORS: Record<string, string> = {
    panic: '#f59e0b', anxiety: c.accent, depression: c.secondary, baseline: c.primary,
  };
  const stateColor = result ? (STATE_COLORS[result.state] ?? c.primary) : c.primary;
  const stateGlow = result?.state === 'panic' ? 'rgba(245,158,11,0.2)'
    : result?.state === 'anxiety' ? 'rgba(157,78,221,0.2)'
    : 'rgba(139,92,246,0.2)';

  if (phase === 'scanning') {
    return (
      <View style={vs.camContainer}>
        <VibeScanCamera
          onDone={(classification) => {
            setCurrentState(classification);
            setResult(classification);
            setPhase('done');
          }}
          onCameraUnavailable={() => setPhase('idle')}
        />
      </View>
    );
  }

  if (phase === 'done' && result) {
    return (
      <View style={[styles.stepContent, { alignItems: 'center' }]}>
        <Text style={[styles.stepTitle, { textAlign: 'center', marginBottom: 20 }]}>Your Vibe</Text>
        <View style={[vs.resultCard, { borderColor: stateGlow, backgroundColor: stateGlow }]}>
          <Text style={vs.resultLabel}>Current State</Text>
          <Text style={[vs.resultState, { color: stateColor }]}>
            {result.state === 'panic' ? 'High Alert'
              : result.state === 'anxiety' ? 'Elevated'
              : result.state === 'depression' ? 'Low Energy'
              : 'Balanced'}
          </Text>
          <Text style={vs.resultDesc}>{result.description}</Text>
          <View style={vs.wellnessRow}>
            <Text style={vs.wellnessLabel}>Wellness</Text>
            <View style={vs.wellnessTrack}>
              <LinearGradient
                colors={[stateColor, stateColor + '88']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[vs.wellnessFill, { width: `${result.wellnessPercentage}%` as any }]}
              />
            </View>
            <Text style={[vs.wellnessPct, { color: stateColor }]}>{result.wellnessPercentage}%</Text>
          </View>
        </View>
        <TouchableOpacity onPress={onNext} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Continue</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setPhase('idle')} style={vs.skipLink}>
          <Text style={vs.skipText}>Scan again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.stepContent, { alignItems: 'center' }]}>
      <View style={vs.circleWrap}>
        <Animated.View style={[vs.ring, ringStyle]} />
        <View style={vs.ring2} />
        <View style={vs.circle}>
          <Eye size={36} color={`${c.primary}80`} />
        </View>
      </View>
      <Text style={[styles.stepTitle, { textAlign: 'center' }]}>VibeScan AI</Text>
      <Text style={[styles.stepSubtitle, { textAlign: 'center' }]}>
        A quick facial scan reads your stress signals using AI. Keep your shoulders relaxed and face the camera naturally.
      </Text>
      <View style={vs.privacyNote}>
        <Lock size={16} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={vs.privacyNoteTitle}>Private by design</Text>
          <Text style={vs.privacyNoteText}>Video never leaves your phone. Only the AI result is stored.</Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => setPhase('scanning')} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Start Scan</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onNext} style={vs.skipLink}>
        <Text style={vs.skipText}>Skip for now</Text>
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

function SecurityStep({ onNext }: { onNext: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { setPinEnabled, setBiometricEnabled } = useAppState();

  const [phase, setPhase] = useState<'choose' | 'pin-enter' | 'pin-confirm'>('choose');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSetup, setPinSetup] = useState(false);
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(false);

  const ss = useMemo(() => StyleSheet.create({
    dotsRow: { flexDirection: 'row' as const, gap: 16, marginVertical: 28, justifyContent: 'center' as const },
    dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.mutedForeground },
    dotFilled: { backgroundColor: c.primary, borderColor: c.primary },
    pinError: { fontSize: 13, color: c.destructive, textAlign: 'center' as const, marginBottom: 8 },
    pad: { gap: 10, marginTop: 8, alignItems: 'center' as const },
    padRow: { flexDirection: 'row' as const, gap: 10 },
    padKey: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center' as const, justifyContent: 'center' as const,
    },
    padKeyEmpty: { backgroundColor: 'transparent', borderColor: 'transparent' },
    padKeyText: { fontSize: 26, fontWeight: '300' as const, color: c.foreground },
    optionDone: { borderColor: 'rgba(139,92,246,0.5)', backgroundColor: 'rgba(139,92,246,0.06)' },
    toggle: {
      width: 44, height: 26, borderRadius: 13,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      justifyContent: 'center' as const, paddingHorizontal: 3,
    },
    toggleOn: { backgroundColor: c.primary, borderColor: c.primary },
    toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: c.mutedForeground },
    toggleThumbOn: { backgroundColor: '#fff', alignSelf: 'flex-end' as const },
  }), [c]);

  useEffect(() => { isBiometricAvailable().then(setBioAvailable); }, []);

  const currentEntry = phase === 'pin-confirm' ? confirmPin : pin;

  const addDigit = useCallback((d: string) => {
    if (d === '⌫') {
      if (phase === 'pin-enter') setPin(p => p.slice(0, -1));
      else { setConfirmPin(p => p.slice(0, -1)); setPinError(''); }
      return;
    }
    if (!d) return;

    if (phase === 'pin-enter') {
      const next = pin + d;
      if (next.length > 6) return;
      setPin(next);
      if (next.length === 6) setTimeout(() => setPhase('pin-confirm'), 200);
    } else {
      const next = confirmPin + d;
      if (next.length > 6) return;
      setConfirmPin(next);
      if (next.length === 6) {
        if (next === pin) {
          setTimeout(async () => {
            await savePin(pin);
            setPinEnabled(true);
            setPinSetup(true);
            setPhase('choose');
            setPin('');
            setConfirmPin('');
          }, 200);
        } else {
          setTimeout(() => { setPinError("PINs don't match. Try again."); setConfirmPin(''); }, 200);
        }
      }
    }
  }, [phase, pin, confirmPin, setPinEnabled]);

  const handleContinue = useCallback(async () => {
    if (bioEnabled && bioAvailable) setBiometricEnabled(true);
    onNext();
  }, [bioEnabled, bioAvailable, setBiometricEnabled, onNext]);

  if (phase !== 'choose') {
    return (
      <View style={styles.stepContent}>
        <TouchableOpacity onPress={() => { setPhase('choose'); setPin(''); setConfirmPin(''); setPinError(''); }}>
          <Text style={{ color: c.primary, fontSize: 14, marginBottom: 20 }}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.stepTitle}>
          {phase === 'pin-enter' ? 'Create Your PIN' : 'Confirm Your PIN'}
        </Text>
        <Text style={styles.stepSubtitle}>
          {phase === 'pin-enter'
            ? 'Choose a 6-digit PIN you’ll remember.'
            : 'Enter the same PIN again to confirm.'}
        </Text>
        <View style={ss.dotsRow}>
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={i} style={[ss.dot, i < currentEntry.length && ss.dotFilled]} />
          ))}
        </View>
        {!!pinError && <Text style={ss.pinError}>{pinError}</Text>}
        <View style={ss.pad}>
          {PIN_PAD.map((row, ri) => (
            <View key={ri} style={ss.padRow}>
              {row.map((d, di) => (
                <TouchableOpacity
                  key={di}
                  onPress={() => addDigit(d)}
                  disabled={!d}
                  activeOpacity={d ? 0.65 : 1}
                  style={[ss.padKey, !d && ss.padKeyEmpty]}
                >
                  <Text style={[ss.padKeyText, !d && { color: 'transparent' }]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Security</Text>
      <Text style={styles.stepTitle}>Secure Your App</Text>
      <Text style={styles.stepSubtitle}>
        Add an extra layer of protection so only you can open Vesper.
      </Text>
      <View style={{ gap: 12 }}>
        <TouchableOpacity
          onPress={() => { setPin(''); setConfirmPin(''); setPinError(''); setPhase('pin-enter'); }}
          activeOpacity={0.8}
          style={[styles.optionCard, pinSetup && ss.optionDone]}
        >
          <View style={styles.optionIconBox}>
            <Text style={styles.optionEmoji}>{pinSetup ? '✓' : '🔐'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionLabel}>{pinSetup ? 'PIN set up' : 'Set up 6-digit PIN'}</Text>
            <Text style={styles.optionDesc}>{pinSetup ? 'Tap to change' : 'Quick and secure access'}</Text>
          </View>
          {!pinSetup && <ChevronRight size={20} color={c.mutedForeground} />}
        </TouchableOpacity>

        {bioAvailable && (
          <TouchableOpacity
            onPress={() => setBioEnabled(v => !v)}
            activeOpacity={0.8}
            style={[styles.optionCard, bioEnabled && ss.optionDone]}
          >
            <View style={styles.optionIconBox}>
              <Text style={styles.optionEmoji}>👆</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionLabel}>Fingerprint unlock</Text>
              <Text style={styles.optionDesc}>Use your fingerprint to open the app</Text>
            </View>
            <View style={[ss.toggle, bioEnabled && ss.toggleOn]}>
              <View style={[ss.toggleThumb, bioEnabled && ss.toggleThumbOn]} />
            </View>
          </TouchableOpacity>
        )}
      </View>
      <View style={{ flex: 1 }} />
      <TouchableOpacity onPress={handleContinue} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>
          {pinSetup || bioEnabled ? 'Continue' : 'Skip for now'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },

    topRow: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 0,
    },
    backBtn: {
      width: 36, height: 36, borderRadius: 12,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    },
    backBtnHidden: { opacity: 0 },
    progressRow: { flex: 1, flexDirection: 'row', gap: 6 },
    progressTrack: {
      flex: 1, height: 4, borderRadius: 4,
      backgroundColor: c.muted,
      overflow: 'hidden',
    },

    stepContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
    stepContent: { flex: 1 },
    logoWrap: { alignItems: 'center', marginBottom: 24, marginTop: 8 },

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

    agreeRow: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      paddingVertical: 4,
    },
    agreeText: { flex: 1, fontSize: 13, color: c.mutedForeground, lineHeight: 20 },
    agreeLink: { color: c.primary, fontWeight: '600' },

    primaryBtn: {
      height: 54, borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      marginTop: 16, alignSelf: 'stretch',
    },
    primaryBtnDisabled: { opacity: 0.4 },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  });
}
