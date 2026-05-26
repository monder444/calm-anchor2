import { useState, useMemo, useRef } from 'react';
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  Alert, Switch, StyleSheet,
} from 'react-native';
import Animated, {
  FadeInRight, FadeOutLeft, FadeInLeft, FadeOutRight,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Brain, Zap, Heart, Shield, Moon, Users,
  Home, Anchor, Wrench, MessageCircle,
  Camera, Activity, Check, ArrowLeft, Lock,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import StarLogo from '../components/ui/StarLogo';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useAppState } from '../lib/app-state';
import { THERAPISTS } from '../lib/therapists';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/use-auth';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

// ─── Constants ────────────────────────────────────────────────────────────────

const STEPS = ['welcome', 'goals', 'style', 'sensors', 'notifications', 'therapist', 'tour'] as const;
type Step = typeof STEPS[number];

interface GoalItem { id: string; label: string; Icon: LucideIcon; }
const GOALS: GoalItem[] = [
  { id: 'anxiety', label: 'Anxiety & worry', Icon: Brain },
  { id: 'stress', label: 'Stress & burnout', Icon: Zap },
  { id: 'depression', label: 'Low mood', Icon: Heart },
  { id: 'panic', label: 'Panic attacks', Icon: Shield },
  { id: 'sleep', label: 'Sleep issues', Icon: Moon },
  { id: 'relationship', label: 'Emotions & relationships', Icon: Users },
];

interface TourItem { label: string; desc: string; Icon: LucideIcon; color: string; }
const TOUR_ITEMS: TourItem[] = [
  { Icon: Home, color: '#8b5cf6', label: 'Home', desc: 'Your daily snapshot and wellbeing score' },
  { Icon: Anchor, color: '#2dd4bf', label: 'Anchor', desc: '1% wins to build positive momentum' },
  { Icon: Wrench, color: '#f59e0b', label: 'Tools', desc: 'Breathing, movement, and grounding techniques' },
  { Icon: MessageCircle, color: '#4361ee', label: 'Therapist', desc: 'Your AI guide for deeper support' },
];

const NOTIFICATION_PRESETS: {
  id: 'daily' | 'supportive' | 'none'; emoji: string; label: string; desc: string;
}[] = [
  { id: 'daily', emoji: '🌅', label: 'Daily check-in', desc: 'A gentle morning reminder to open the app' },
  { id: 'supportive', emoji: '💙', label: 'Supportive nudges', desc: 'We check in when your patterns suggest you might need it' },
  { id: 'none', emoji: '🔕', label: 'No notifications', desc: "I'll open the app when I'm ready" },
];

function getRecommendedId(goals: string[]): string | null {
  if (!goals.length) return null;
  const search = goals.join(' ');
  for (const t of THERAPISTS) {
    if (t.recommendedFor.some(kw => search.includes(kw))) return t.id;
  }
  return null;
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const [stepIndex, setStepIndex] = useState(0);
  const router = useRouter();
  const {
    setOnboarded, setConcern,
    setGoals, setAppStyle, setNotificationPreset,
    vibeScanEnabled, setVibeScanEnabled,
    wearableStressEnabled, setWearableStressEnabled,
  } = useAppState();
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const currentStep = STEPS[stepIndex];
  const directionRef = useRef<'forward' | 'back'>('forward');

  const next = () => {
    directionRef.current = 'forward';
    if (stepIndex < STEPS.length - 1) setStepIndex(s => s + 1);
    else completeOnboarding();
  };

  const back = () => {
    if (stepIndex === 0) return;
    directionRef.current = 'back';
    setStepIndex(s => s - 1);
  };

  const completeOnboarding = () => {
    setOnboarded(true);
    router.replace('/(tabs)' as any);
  };

  const toggleGoal = (id: string) =>
    setSelectedGoals(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      {/* Progress header */}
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
        {currentStep === 'welcome' && (
          <WelcomeStep onNext={next} onSkip={completeOnboarding} />
        )}
        {currentStep === 'goals' && (
          <GoalsStep
            selectedGoals={selectedGoals}
            onToggle={toggleGoal}
            onNext={() => { setGoals(selectedGoals); setConcern(selectedGoals.join(' ')); next(); }}
          />
        )}
        {currentStep === 'style' && (
          <StyleStep onSelect={(s) => { setAppStyle(s); next(); }} />
        )}
        {currentStep === 'sensors' && (
          <SensorsStep
            vibeScanEnabled={vibeScanEnabled}
            setVibeScanEnabled={setVibeScanEnabled}
            wearableStressEnabled={wearableStressEnabled}
            setWearableStressEnabled={setWearableStressEnabled}
            onNext={next}
          />
        )}
        {currentStep === 'notifications' && (
          <NotificationsStep onSelect={(p) => { setNotificationPreset(p); next(); }} />
        )}
        {currentStep === 'therapist' && (
          <TherapistStep selectedGoals={selectedGoals} onNext={next} />
        )}
        {currentStep === 'tour' && (
          <TourStep onComplete={completeOnboarding} />
        )}
      </Animated.View>
    </View>
  );
}

// ─── Step 1: Welcome ──────────────────────────────────────────────────────────

function WelcomeStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <View style={styles.logoWrap}>
        <StarLogo size={80} />
      </View>
      <Text style={styles.stepTitle}>Welcome to{'\n'}Calm Anchor</Text>
      <Text style={styles.stepSubtitle}>
        A private space for emotional support, grounding tools, and AI-guided wellness — available whenever you need it.
      </Text>

      <View style={styles.safetyCard}>
        <View style={styles.safetyRow}>
          <Shield size={14} color={c.amber} />
          <Text style={styles.safetyTitle}>Crisis support reminder</Text>
        </View>
        <Text style={styles.safetyText}>
          This app provides wellness coaching, not clinical therapy. If you're in crisis or having thoughts of self-harm, please reach out:
        </Text>
        <Text style={[styles.safetyText, { fontWeight: '600', marginTop: 4, color: c.foreground }]}>
          988 Suicide & Crisis Lifeline — call or text 988
        </Text>
      </View>

      <View style={{ flex: 1 }} />

      <TouchableOpacity onPress={onNext} activeOpacity={0.8} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Get started</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onSkip} style={styles.skipLink}>
        <Text style={styles.skipText}>Just look around</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 2: Goals ────────────────────────────────────────────────────────────

function GoalsStep({
  selectedGoals, onToggle, onNext,
}: { selectedGoals: string[]; onToggle: (id: string) => void; onNext: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Your goals</Text>
      <Text style={styles.stepTitle}>What brings you here?</Text>
      <Text style={styles.stepSubtitle}>Select all that apply — or skip if you prefer.</Text>
      <View style={styles.chipGrid}>
        {GOALS.map(({ id, label, Icon }) => {
          const sel = selectedGoals.includes(id);
          return (
            <TouchableOpacity
              key={id}
              onPress={() => onToggle(id)}
              activeOpacity={0.75}
              style={[styles.goalChip, sel && styles.goalChipSel]}
            >
              <Icon size={15} color={sel ? c.primary : c.mutedForeground} />
              <Text style={[styles.goalChipText, sel && styles.goalChipTextSel]}>{label}</Text>
              {sel && <Check size={11} color={c.primary} strokeWidth={3} />}
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      <TouchableOpacity onPress={onNext} activeOpacity={0.8} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>
          {selectedGoals.length > 0 ? 'Continue' : 'Skip for now'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 3: Style ────────────────────────────────────────────────────────────

function StyleStep({ onSelect }: { onSelect: (s: 'gentle' | 'full') => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Support style</Text>
      <Text style={styles.stepTitle}>How would you like to be supported?</Text>
      <Text style={styles.stepSubtitle}>You can change this at any time in Settings.</Text>
      <View style={{ gap: 14 }}>
        <TouchableOpacity onPress={() => onSelect('gentle')} activeOpacity={0.8} style={styles.modeCard}>
          <View style={styles.modeCardHeader}>
            <View style={[styles.modeIconBg, { backgroundColor: 'rgba(139,92,246,0.12)' }]}>
              <Heart size={20} color={c.primary} />
            </View>
            <Text style={styles.modeCardTitle}>Gentle support</Text>
          </View>
          <Text style={styles.modeCardDesc}>
            Soft nudges, shorter sessions, calmer pacing. Perfect if you're just getting started or feeling fragile.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onSelect('full')} activeOpacity={0.8} style={styles.modeCard}>
          <View style={styles.modeCardHeader}>
            <View style={[styles.modeIconBg, { backgroundColor: 'rgba(45,212,191,0.12)' }]}>
              <Brain size={20} color={c.teal} />
            </View>
            <Text style={styles.modeCardTitle}>Active coaching</Text>
          </View>
          <Text style={styles.modeCardDesc}>
            Structured CBT exercises, deeper techniques, and voice guidance. For when you're ready to do the work.
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Step 4: Sensors ──────────────────────────────────────────────────────────

function SensorsStep({
  vibeScanEnabled, setVibeScanEnabled,
  wearableStressEnabled, setWearableStressEnabled,
  onNext,
}: {
  vibeScanEnabled: boolean;
  setVibeScanEnabled: (v: boolean) => void;
  wearableStressEnabled: boolean;
  setWearableStressEnabled: (v: boolean) => void;
  onNext: () => void;
}) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const showPrivacyInfo = () => Alert.alert(
    'How we handle your health data',
    'Camera: Processes frames locally on your device. No images or video ever leave your phone — only the derived emotional-state result is used.\n\nWearable: Heart rate and HRV data stays on your device and blends into your wellness score locally — never uploaded.\n\nAll health data uses encrypted on-device storage. You can delete everything from Settings at any time.',
    [{ text: 'Got it' }],
  );

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Privacy & sensors</Text>
      <Text style={styles.stepTitle}>Choose what to share</Text>
      <Text style={styles.stepSubtitle}>
        These features are optional and private by design. You can change them at any time in Settings.
      </Text>

      <View style={styles.sensorCard}>
        <View style={styles.sensorRow}>
          <View style={[styles.sensorIconBg, { backgroundColor: 'rgba(139,92,246,0.12)' }]}>
            <Camera size={18} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sensorLabel}>Camera VibeScan</Text>
            <Text style={styles.sensorSub}>Reads your facial expression to estimate your emotional state — no images stored</Text>
          </View>
          <Switch
            value={vibeScanEnabled}
            onValueChange={setVibeScanEnabled}
            trackColor={{ false: c.border, true: `${c.primary}60` }}
            thumbColor={vibeScanEnabled ? c.primary : c.mutedForeground}
          />
        </View>
        <View style={styles.sensorDivider} />
        <View style={styles.sensorRow}>
          <View style={[styles.sensorIconBg, { backgroundColor: 'rgba(45,212,191,0.12)' }]}>
            <Activity size={18} color={c.teal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sensorLabel}>Wearable stress detection</Text>
            <Text style={styles.sensorSub}>Uses heart rate & HRV from a connected device — data stays on your device</Text>
          </View>
          <Switch
            value={wearableStressEnabled}
            onValueChange={setWearableStressEnabled}
            trackColor={{ false: c.border, true: `${c.teal}60` }}
            thumbColor={wearableStressEnabled ? c.teal : c.mutedForeground}
          />
        </View>
      </View>

      <TouchableOpacity onPress={showPrivacyInfo} style={styles.privacyLink}>
        <Lock size={12} color={c.mutedForeground} />
        <Text style={styles.privacyLinkText}>How we handle your health data</Text>
      </TouchableOpacity>

      <View style={{ flex: 1 }} />

      <TouchableOpacity onPress={onNext} activeOpacity={0.8} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 5: Notifications ────────────────────────────────────────────────────

function NotificationsStep({ onSelect }: { onSelect: (p: 'daily' | 'supportive' | 'none') => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Reminders</Text>
      <Text style={styles.stepTitle}>How should we check in?</Text>
      <Text style={styles.stepSubtitle}>You can always change this in Settings.</Text>
      <View style={{ gap: 12 }}>
        {NOTIFICATION_PRESETS.map(p => (
          <TouchableOpacity
            key={p.id}
            onPress={() => onSelect(p.id)}
            activeOpacity={0.8}
            style={styles.optionCard}
          >
            <View style={styles.optionIconBox}>
              <Text style={styles.optionEmoji}>{p.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionLabel}>{p.label}</Text>
              <Text style={styles.optionDesc}>{p.desc}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ─── Step 6: Therapist ────────────────────────────────────────────────────────

function TherapistStep({
  selectedGoals, onNext,
}: { selectedGoals: string[]; onNext: () => void }) {
  const { session } = useAuth();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const recommendedId = useMemo(() => getRecommendedId(selectedGoals), [selectedGoals]);
  const [selectedId, setSelectedId] = useState<string | null>(() => getRecommendedId(selectedGoals));

  const handleContinue = async () => {
    if (selectedId && session?.user?.id) {
      await (supabase.from('user_therapist_preferences') as any).upsert(
        { user_id: session.user.id, selected_therapist_id: selectedId, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
    }
    onNext();
  };

  const selectedTherapist = THERAPISTS.find(t => t.id === selectedId);

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>Your guide</Text>
      <Text style={styles.stepTitle}>Choose your AI therapist</Text>
      <Text style={styles.stepSubtitle}>You can switch at any time — this is just a starting point.</Text>

      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 10 }}>
        {THERAPISTS.map(t => {
          const isSel = selectedId === t.id;
          const isRec = recommendedId === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => setSelectedId(t.id)}
              activeOpacity={0.8}
              style={[styles.therapistCard, isSel && styles.therapistCardSel]}
            >
              {isSel && (
                <LinearGradient
                  colors={['rgba(139,92,246,0.12)', 'transparent']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              )}
              <Image source={t.avatarSource} style={[styles.therapistAvatar, isSel && styles.therapistAvatarSel]} />
              <View style={{ flex: 1 }}>
                {isRec && (
                  <View style={styles.recBadge}>
                    <Text style={styles.recBadgeText}>✦ Recommended</Text>
                  </View>
                )}
                <Text style={[styles.therapistName, isSel && styles.therapistNameSel]}>{t.name}</Text>
                <Text style={styles.therapistApproach}>{t.approach}</Text>
              </View>
              {isSel && (
                <View style={styles.therapistCheck}>
                  <Check size={13} color={c.primary} strokeWidth={2.5} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        onPress={handleContinue}
        activeOpacity={0.8}
        style={styles.primaryBtn}
      >
        <Text style={styles.primaryBtnText}>
          {selectedTherapist ? `Continue with ${selectedTherapist.name}` : 'Continue'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onNext} style={styles.skipLink}>
        <Text style={styles.skipText}>Skip for now</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 7: Tour ─────────────────────────────────────────────────────────────

function TourStep({ onComplete }: { onComplete: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTag}>You're all set</Text>
      <Text style={styles.stepTitle}>Here's what's waiting</Text>
      <Text style={styles.stepSubtitle}>
        Calm Anchor is built around four pillars — explore them at your own pace.
      </Text>
      <View style={{ gap: 12, flex: 1 }}>
        {TOUR_ITEMS.map(({ Icon, color, label, desc }) => (
          <View key={label} style={styles.tourCard}>
            <View style={[styles.tourIconBg, { backgroundColor: `${color}18` }]}>
              <Icon size={22} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tourLabel}>{label}</Text>
              <Text style={styles.tourDesc}>{desc}</Text>
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity onPress={onComplete} activeOpacity={0.8} style={styles.primaryBtn}>
        <Text style={styles.primaryBtnText}>Go to Home</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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
      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    },
    backBtnHidden: { opacity: 0 },
    progressRow: { flex: 1, flexDirection: 'row', gap: 6 },
    progressTrack: { flex: 1, height: 4, borderRadius: 4, backgroundColor: c.muted, overflow: 'hidden' },

    stepContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
    stepContent: { flex: 1 },
    logoWrap: { alignItems: 'center', marginBottom: 24, marginTop: 4 },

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
      fontSize: 14, color: c.mutedForeground, lineHeight: 22, marginBottom: 24,
    },

    // Welcome — safety card
    safetyCard: {
      backgroundColor: 'rgba(245,158,11,0.08)',
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.22)',
      borderRadius: 18, padding: 16,
    },
    safetyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    safetyTitle: { fontSize: 13, fontWeight: '700', color: c.amber },
    safetyText: { fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    // Goals — chip grid
    chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
    goalChip: {
      flexDirection: 'row', alignItems: 'center', gap: 7,
      paddingHorizontal: 14, paddingVertical: 10,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 24,
    },
    goalChipSel: { backgroundColor: `${c.primary}15`, borderColor: `${c.primary}50` },
    goalChipText: { fontSize: 13, fontWeight: '500', color: c.mutedForeground },
    goalChipTextSel: { color: c.primary },

    // Style — mode cards
    modeCard: {
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 20,
    },
    modeCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
    modeIconBg: {
      width: 40, height: 40, borderRadius: 12,
      alignItems: 'center', justifyContent: 'center',
    },
    modeCardTitle: { fontSize: 17, fontWeight: '600', color: c.foreground },
    modeCardDesc: { fontSize: 13, color: c.mutedForeground, lineHeight: 20 },

    // Sensors
    sensorCard: {
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 20, paddingVertical: 4, marginBottom: 12,
    },
    sensorRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      padding: 14,
    },
    sensorDivider: { height: 1, backgroundColor: c.border, marginHorizontal: 14 },
    sensorIconBg: {
      width: 40, height: 40, borderRadius: 12,
      alignItems: 'center', justifyContent: 'center',
    },
    sensorLabel: { fontSize: 14, fontWeight: '600', color: c.foreground, marginBottom: 2 },
    sensorSub: { fontSize: 12, color: c.mutedForeground, lineHeight: 17 },
    privacyLink: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
    privacyLinkText: { fontSize: 12, color: c.mutedForeground },

    // Notifications — option cards
    optionCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 24, padding: 18,
    },
    optionIconBox: {
      width: 52, height: 52, borderRadius: 16,
      backgroundColor: c.card, alignItems: 'center', justifyContent: 'center',
    },
    optionEmoji: { fontSize: 26 },
    optionLabel: { fontSize: 16, fontWeight: '600', color: c.foreground },
    optionDesc: { fontSize: 13, color: c.mutedForeground, marginTop: 2 },

    // Therapist cards
    therapistCard: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: c.muted, borderWidth: 1.5, borderColor: c.border,
      borderRadius: 20, padding: 12, overflow: 'hidden',
    },
    therapistCardSel: { borderColor: c.primary, borderWidth: 2 },
    therapistAvatar: {
      width: 52, height: 52, borderRadius: 26,
      borderWidth: 2, borderColor: 'rgba(139,92,246,0.2)',
    },
    therapistAvatarSel: { borderColor: c.primary },
    therapistName: { fontSize: 15, fontWeight: '700', color: c.foreground },
    therapistNameSel: { color: c.primary },
    therapistApproach: { fontSize: 11, color: c.primary, fontWeight: '600', marginTop: 2 },
    recBadge: {
      alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2,
      borderRadius: 6, backgroundColor: `${c.primary}1e`, marginBottom: 3,
    },
    recBadgeText: { fontSize: 9, fontWeight: '700', color: c.primary, letterSpacing: 0.2 },
    therapistCheck: {
      width: 30, height: 30, borderRadius: 15,
      backgroundColor: `${c.primary}15`, borderWidth: 1.5, borderColor: `${c.primary}40`,
      alignItems: 'center', justifyContent: 'center',
    },

    // Tour cards
    tourCard: {
      flexDirection: 'row', alignItems: 'center', gap: 16,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 20, padding: 16,
    },
    tourIconBg: {
      width: 48, height: 48, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center',
    },
    tourLabel: { fontSize: 15, fontWeight: '600', color: c.foreground },
    tourDesc: { fontSize: 12, color: c.mutedForeground, marginTop: 2, lineHeight: 17 },

    // Shared buttons
    primaryBtn: {
      height: 54, borderRadius: 16, backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      marginTop: 16, alignSelf: 'stretch',
    },
    primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
    skipLink: { paddingVertical: 14, alignItems: 'center' },
    skipText: { fontSize: 14, color: c.mutedForeground, fontWeight: '500' },
  });
}
