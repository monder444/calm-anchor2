import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions,
} from 'react-native';
import Animated, {
  FadeIn, FadeOut, FadeInDown,
  useSharedValue, withTiming, withRepeat, withSequence,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import {
  Zap, Activity, Wind, Waves, Volume2, VolumeX, X, ChevronRight, Check,
  type LucideIcon,
} from 'lucide-react-native';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { useColors } from '../../hooks/use-colors';
import { useAppState } from '../../lib/app-state';
import type { ColorScheme } from '../../theme/colors';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExerciseStep {
  text: string;
  duration: number;
  breathPhase?: 'inhale' | 'hold' | 'exhale' | 'rest';
  bodyPart?: string;
  action?: 'neutral' | 'tense' | 'release' | 'tap' | 'move';
  haptic?: 'light' | 'medium' | 'success';
  showTimer?: boolean;
}

interface Exercise {
  id: string;
  title: string;
  subtitle: string;
  category: 'breathing' | 'muscle' | 'movement' | 'body' | 'tapping';
  duration: string;
  benefit: string;
  icon: LucideIcon;
  accentColor: string;
  glowColor: string;
  forStates: string[];
  steps: ExerciseStep[];
  completionText: string;
  completionSub: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SCREEN_W = Dimensions.get('window').width;
const TRACK_W = SCREEN_W - 48;
const CATEGORIES = ['All', 'Breathing', 'Muscle', 'Movement', 'Body'];

function boxRound(): ExerciseStep[] {
  return [
    { text: 'Inhale... 2... 3... 4', duration: 4500, breathPhase: 'inhale', haptic: 'light' },
    { text: 'Hold... 2... 3... 4', duration: 4500, breathPhase: 'hold' },
    { text: 'Exhale... 2... 3... 4', duration: 4500, breathPhase: 'exhale', haptic: 'light' },
    { text: 'Hold... 2... 3... 4', duration: 4500, breathPhase: 'hold' },
  ];
}

function round478(): ExerciseStep[] {
  return [
    { text: 'Inhale quietly through your nose... 4...', duration: 4200, breathPhase: 'inhale', haptic: 'light' },
    { text: "Hold... don't let any air out... 7...", duration: 7200, breathPhase: 'hold' },
    { text: 'Exhale completely through your mouth... 8...', duration: 8200, breathPhase: 'exhale', haptic: 'light' },
  ];
}

// ─── Exercise Data ────────────────────────────────────────────────────────────

const EXERCISES: Exercise[] = [
  {
    id: 'physiological_sigh',
    title: 'Physiological Sigh',
    subtitle: 'Double inhale + full exhale × 3',
    category: 'breathing',
    duration: '60 sec',
    benefit: 'Fastest panic off-switch — works in 3 breaths',
    icon: Wind,
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45,212,191,0.18)',
    forStates: ['panic', 'anxiety'],
    steps: [
      { text: 'The physiological sigh is the fastest way to reduce stress. Ready?', duration: 3500, breathPhase: 'rest' },
      { text: 'Round 1 — Deep inhale through your nose...', duration: 3200, breathPhase: 'inhale', haptic: 'light' },
      { text: 'Quick sniff to completely fill your lungs...', duration: 2000, breathPhase: 'inhale' },
      { text: 'Long, slow exhale through your mouth... all the way out...', duration: 7000, breathPhase: 'exhale', haptic: 'light' },
      { text: 'Round 2 — Big inhale through your nose...', duration: 3200, breathPhase: 'inhale', haptic: 'light' },
      { text: 'Top-up sniff...', duration: 2000, breathPhase: 'inhale' },
      { text: 'Full exhale... feel your shoulders drop...', duration: 7000, breathPhase: 'exhale', haptic: 'light' },
      { text: 'Last round — Breathe in deeply...', duration: 3200, breathPhase: 'inhale', haptic: 'light' },
      { text: 'One more sniff...', duration: 2000, breathPhase: 'inhale' },
      { text: 'Complete exhale... and rest here...', duration: 8000, breathPhase: 'exhale', haptic: 'light' },
    ],
    completionText: 'Your nervous system just reset.',
    completionSub: 'The physiological sigh offloads CO₂ faster than any other technique. You\'ve done what takes science decades to prove.',
  },
  {
    id: 'box_breathing',
    title: 'Box Breathing',
    subtitle: '4 counts × 4 sides × 4 rounds',
    category: 'breathing',
    duration: '2 min',
    benefit: 'Navy SEAL technique for staying calm under pressure',
    icon: Wind,
    accentColor: '#2dd4bf',
    glowColor: 'rgba(45,212,191,0.18)',
    forStates: ['anxiety', 'stress', 'baseline'],
    steps: [
      { text: 'Box breathing signals safety to your nervous system.', duration: 3500, breathPhase: 'rest' },
      ...boxRound(), ...boxRound(), ...boxRound(), ...boxRound(),
    ],
    completionText: 'Four perfect squares of breath.',
    completionSub: 'Your heart rate variability is higher now. Your system has shifted into calm.',
  },
  {
    id: 'breathing_478',
    title: '4-7-8 Breathing',
    subtitle: 'Inhale 4 · Hold 7 · Exhale 8',
    category: 'breathing',
    duration: '3 min',
    benefit: 'Activates the parasympathetic system — great before sleep',
    icon: Wind,
    accentColor: '#4361ee',
    glowColor: 'rgba(67,97,238,0.18)',
    forStates: ['anxiety', 'depression'],
    steps: [
      { text: '4-7-8 breathing is one of the most studied techniques for anxiety relief.', duration: 4000, breathPhase: 'rest' },
      ...round478(), ...round478(), ...round478(), ...round478(),
    ],
    completionText: 'Four rounds complete.',
    completionSub: 'Regular practice of 4-7-8 reduces baseline anxiety within 4 weeks. You\'re building a skill.',
  },
  {
    id: 'pmr_full',
    title: 'Full Body Muscle Release',
    subtitle: 'Tense & release · 7 muscle groups',
    category: 'muscle',
    duration: '5 min',
    benefit: 'Releases tension stored in muscles during anxiety & depression',
    icon: Activity,
    accentColor: '#8b5cf6',
    glowColor: 'rgba(139,92,246,0.18)',
    forStates: ['anxiety', 'depression', 'baseline'],
    steps: [
      { text: 'PMR releases tension your body holds unconsciously. Work from hands to feet.', duration: 4000, action: 'neutral' },
      { text: 'HANDS — Curl both fists as tightly as you can.', duration: 2500, bodyPart: 'Hands', action: 'tense', haptic: 'medium' },
      { text: 'Hold the tension... squeeze harder...', duration: 5000, bodyPart: 'Hands', action: 'tense' },
      { text: 'Release. Open your hands wide. Feel the warmth flooding in.', duration: 10000, bodyPart: 'Hands', action: 'release', haptic: 'success' },
      { text: 'ARMS — Flex both biceps tightly.', duration: 2500, bodyPart: 'Arms', action: 'tense', haptic: 'medium' },
      { text: 'Hold it... feel the intensity...', duration: 5000, bodyPart: 'Arms', action: 'tense' },
      { text: 'Release. Let your arms hang heavy. Notice the contrast.', duration: 10000, bodyPart: 'Arms', action: 'release', haptic: 'success' },
      { text: 'SHOULDERS — Shrug both shoulders up to your ears.', duration: 2500, bodyPart: 'Shoulders', action: 'tense', haptic: 'medium' },
      { text: 'Hold the shrug... this is where anxiety lives...', duration: 5000, bodyPart: 'Shoulders', action: 'tense' },
      { text: 'Drop them completely. Feel the release.', duration: 10000, bodyPart: 'Shoulders', action: 'release', haptic: 'success' },
      { text: 'FACE — Scrunch your entire face: eyes, nose, forehead, jaw.', duration: 2500, bodyPart: 'Face', action: 'tense', haptic: 'medium' },
      { text: 'Hold it... tighter...', duration: 5000, bodyPart: 'Face', action: 'tense' },
      { text: 'Let your face completely relax. Jaw soft. Brow smooth.', duration: 10000, bodyPart: 'Face', action: 'release', haptic: 'success' },
      { text: 'CORE — Tighten your stomach muscles hard.', duration: 2500, bodyPart: 'Core', action: 'tense', haptic: 'medium' },
      { text: 'Hold that tension...', duration: 5000, bodyPart: 'Core', action: 'tense' },
      { text: 'Release. Breathe into your belly. Feel it soften.', duration: 10000, bodyPart: 'Core', action: 'release', haptic: 'success' },
      { text: 'LEGS — Press your thighs together and squeeze.', duration: 2500, bodyPart: 'Legs', action: 'tense', haptic: 'medium' },
      { text: 'Hold the squeeze...', duration: 5000, bodyPart: 'Legs', action: 'tense' },
      { text: 'Let your legs go heavy and relaxed. Feel them sinking.', duration: 10000, bodyPart: 'Legs', action: 'release', haptic: 'success' },
      { text: 'FEET — Curl your toes tightly and tense your feet.', duration: 2500, bodyPart: 'Feet', action: 'tense', haptic: 'medium' },
      { text: 'Hold... toes curled tight...', duration: 5000, bodyPart: 'Feet', action: 'tense' },
      { text: 'Release. Let your feet relax. Breathe slowly.', duration: 10000, bodyPart: 'Feet', action: 'release', haptic: 'success' },
      { text: 'Scan your whole body now. Notice how different it feels from the start.', duration: 12000, action: 'neutral' },
    ],
    completionText: 'Every muscle group released.',
    completionSub: 'PMR has 70+ years of clinical research behind it. What you just felt is your nervous system shifting out of fight-or-flight.',
  },
  {
    id: 'pmr_quick',
    title: 'Jaw & Shoulder Release',
    subtitle: 'Anxiety hotspots · targeted relief',
    category: 'muscle',
    duration: '3 min',
    benefit: 'The two places anxiety hides first — jaw and shoulders',
    icon: Activity,
    accentColor: '#8b5cf6',
    glowColor: 'rgba(139,92,246,0.18)',
    forStates: ['anxiety', 'stress'],
    steps: [
      { text: 'Anxiety is stored first in the jaw and shoulders. We\'ll target both.', duration: 3500, action: 'neutral' },
      { text: 'JAW — Clench your teeth as hard as you can.', duration: 2500, bodyPart: 'Jaw', action: 'tense', haptic: 'medium' },
      { text: 'Hold it... clench harder...', duration: 5000, bodyPart: 'Jaw', action: 'tense' },
      { text: 'Release. Let your jaw drop open slightly. Feel the difference.', duration: 9000, bodyPart: 'Jaw', action: 'release', haptic: 'success' },
      { text: 'SHOULDERS — Draw them up to your ears tightly.', duration: 2500, bodyPart: 'Shoulders', action: 'tense', haptic: 'medium' },
      { text: 'Hold... and hold...', duration: 5000, bodyPart: 'Shoulders', action: 'tense' },
      { text: 'Drop them completely. Take a breath. Feel the space.', duration: 9000, bodyPart: 'Shoulders', action: 'release', haptic: 'success' },
      { text: 'NECK (right) — Gently tilt your right ear toward your right shoulder.', duration: 2500, bodyPart: 'Neck · Right', action: 'tense', haptic: 'light' },
      { text: 'Hold the gentle stretch...', duration: 6000, bodyPart: 'Neck · Right', action: 'tense' },
      { text: 'NECK (left) — Slowly return to center then tilt left.', duration: 2500, bodyPart: 'Neck · Left', action: 'tense', haptic: 'light' },
      { text: 'Hold...', duration: 6000, bodyPart: 'Neck · Left', action: 'tense' },
      { text: 'Return to center. Breathe. Let everything settle.', duration: 10000, action: 'neutral', haptic: 'success' },
    ],
    completionText: 'Tension hotspots cleared.',
    completionSub: 'Most people hold their anxiety in these exact spots without realising it. Notice how light your jaw and shoulders feel.',
  },
  {
    id: 'shake_out',
    title: 'Shake-Out Release',
    subtitle: 'TRE-inspired somatic discharge',
    category: 'movement',
    duration: '3 min',
    benefit: 'Releases trauma-stored tension that breathing alone cannot reach',
    icon: Zap,
    accentColor: '#f59e0b',
    glowColor: 'rgba(245,158,11,0.18)',
    forStates: ['panic', 'depression', 'anxiety'],
    steps: [
      { text: 'Animals shake to discharge stress naturally. Humans suppress it. Let\'s undo that.', duration: 4000, action: 'move' },
      { text: 'Start with your HANDS — shake them gently like flicking water off your fingertips.', duration: 10000, bodyPart: 'Hands', action: 'move' },
      { text: 'Let the shaking travel up your wrists and forearms...', duration: 8000, bodyPart: 'Arms', action: 'move', haptic: 'light' },
      { text: 'Add your whole arms — loose, floppy, free.', duration: 8000, bodyPart: 'Arms', action: 'move' },
      { text: 'SHOULDERS — roll and shake them freely. Be a little silly.', duration: 10000, bodyPart: 'Shoulders', action: 'move', haptic: 'light' },
      { text: 'Whole upper body now — shake everything. There\'s no wrong way to do this.', duration: 12000, bodyPart: 'Upper Body', action: 'move' },
      { text: 'If you\'re standing, add gentle knee bounces and leg shakes.', duration: 10000, bodyPart: 'Legs', action: 'move', haptic: 'light' },
      { text: 'EVERYTHING at once — hands, arms, body, legs. Shake it all out!', duration: 12000, bodyPart: 'Full Body', action: 'move', haptic: 'medium' },
      { text: 'Gradually slow down... getting quieter and softer...', duration: 8000, action: 'move' },
      { text: 'Complete stillness. One deep breath. Notice what\'s different.', duration: 9000, action: 'neutral', haptic: 'success' },
    ],
    completionText: 'Tension discharged.',
    completionSub: 'You\'ve done what animals do instinctively. The tension that was stored in your nervous system has moved.',
  },
  {
    id: 'cold_splash',
    title: 'Cold Splash Protocol',
    subtitle: 'Dive reflex · vagus nerve activation',
    category: 'body',
    duration: '90 sec',
    benefit: 'Slows heart rate in seconds — fastest panic circuit-breaker',
    icon: Waves,
    accentColor: '#4361ee',
    glowColor: 'rgba(67,97,238,0.18)',
    forStates: ['panic', 'anxiety'],
    steps: [
      { text: 'The dive reflex is hardwired into your nervous system. Cold water activates it in seconds.', duration: 4000, action: 'neutral' },
      { text: 'Head to a sink now. Run the cold tap — as cold as it gets.', duration: 5000, action: 'neutral' },
      { text: 'Option A: Splash cold water onto your face 3–4 times.', duration: 5000, action: 'neutral' },
      { text: 'Option B: Hold your wrists under the cold running water.', duration: 5000, action: 'neutral' },
      { text: 'Hold for 30 seconds. Your heart rate is slowing right now.', duration: 30000, action: 'neutral', haptic: 'light', showTimer: true },
      { text: 'Dry off gently. Take 3 slow, deep breaths.', duration: 10000, action: 'neutral' },
      { text: 'Notice your pulse. The cold has activated your vagus nerve.', duration: 6000, action: 'neutral', haptic: 'success' },
    ],
    completionText: 'Nervous system reset.',
    completionSub: 'Cold water activates the vagus nerve — the same effect elite athletes and meditators train for years to achieve.',
  },
  {
    id: 'eft_tapping',
    title: 'EFT Tapping',
    subtitle: '9 acupoints · anxiety release sequence',
    category: 'tapping',
    duration: '4 min',
    benefit: "Sends calming signals directly to the amygdala — your brain's alarm",
    icon: Zap,
    accentColor: '#f43f5e',
    glowColor: 'rgba(244,63,94,0.15)',
    forStates: ['anxiety', 'panic', 'depression'],
    steps: [
      { text: 'Tap each point firmly with two fingers. Repeat the phrase aloud or in your head.', duration: 4000, action: 'tap' },
      { text: "KARATE CHOP · Outer edge of your hand\n'Even though I feel anxious, I deeply accept myself.'", duration: 10000, bodyPart: 'Karate Chop', action: 'tap', haptic: 'light' },
      { text: "TOP OF HEAD · Crown of your head\n'I release this anxiety from my body and mind.'", duration: 9000, bodyPart: 'Crown of Head', action: 'tap', haptic: 'light' },
      { text: "EYEBROW · Inner edge of your eyebrow\n'I choose to feel calm and safe.'", duration: 9000, bodyPart: 'Eyebrow', action: 'tap', haptic: 'light' },
      { text: "SIDE OF EYE · Outer corner of your eye\n'I am safe right now.'", duration: 9000, bodyPart: 'Side of Eye', action: 'tap', haptic: 'light' },
      { text: "UNDER EYE · Cheekbone below your eye\n'I release this tension.'", duration: 9000, bodyPart: 'Under Eye', action: 'tap', haptic: 'light' },
      { text: "UNDER NOSE · Between nose and upper lip\n'I am okay. I can handle this.'", duration: 9000, bodyPart: 'Under Nose', action: 'tap', haptic: 'light' },
      { text: "CHIN · Below your lower lip\n'I choose peace right now.'", duration: 9000, bodyPart: 'Chin', action: 'tap', haptic: 'light' },
      { text: "COLLARBONE · Just below your collarbone\n'My body is safe and calm.'", duration: 9000, bodyPart: 'Collarbone', action: 'tap', haptic: 'light' },
      { text: "UNDER ARM · 4 inches below your armpit\n'I am at peace.'", duration: 9000, bodyPart: 'Under Arm', action: 'tap', haptic: 'light' },
      { text: 'Take a slow, deep breath. The tapping sequence is complete.', duration: 7000, action: 'neutral', haptic: 'success' },
    ],
    completionText: 'Alarm system quieted.',
    completionSub: 'EFT tapping is recognised by the American Psychological Association. You\'ve sent direct calming signals to your amygdala.',
  },
];

// ─── BreathingOrb ─────────────────────────────────────────────────────────────

function BreathingOrb({ step, accentColor }: { step: ExerciseStep; accentColor: string }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    const dur = Math.max(200, step.duration - 400);
    if (step.breathPhase === 'inhale') {
      scale.value = withTiming(1.55, { duration: dur });
    } else if (step.breathPhase === 'hold') {
      scale.value = withTiming(1.55, { duration: 200 });
    } else if (step.breathPhase === 'exhale') {
      scale.value = withTiming(1.0, { duration: dur });
    } else {
      scale.value = withRepeat(
        withSequence(withTiming(1.06, { duration: 1500 }), withTiming(1.0, { duration: 1500 })),
        -1, true,
      );
    }
  }, [step]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const phaseLabel =
    step.breathPhase === 'inhale' ? 'INHALE'
    : step.breathPhase === 'hold' ? 'HOLD'
    : step.breathPhase === 'exhale' ? 'EXHALE'
    : '';

  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={[{
        width: 200, height: 200, borderRadius: 100,
        borderWidth: 2, borderColor: `${accentColor}33`,
        alignItems: 'center', justifyContent: 'center',
      }, animStyle]}>
        <View style={{
          width: 140, height: 140, borderRadius: 70,
          backgroundColor: `${accentColor}1a`,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Wind size={36} color={accentColor} />
        </View>
      </Animated.View>
      {phaseLabel ? (
        <Text style={{
          fontSize: 10, fontWeight: '800', letterSpacing: 2,
          color: accentColor, textTransform: 'uppercase', marginTop: 20,
          fontFamily: 'PlusJakartaSans_600SemiBold',
        }}>
          {phaseLabel}
        </Text>
      ) : null}
    </View>
  );
}

// ─── BodyPartCard ─────────────────────────────────────────────────────────────

function BodyPartCard({ step, accentColor }: { step: ExerciseStep; accentColor: string }) {
  const isTense = step.action === 'tense';
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    if (isTense) {
      badgeScale.value = withRepeat(
        withSequence(withTiming(1.02, { duration: 600 }), withTiming(1.0, { duration: 600 })),
        -1, false,
      );
    } else {
      badgeScale.value = withTiming(1.0, { duration: 200 });
    }
  }, [isTense]);

  const badgeAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: badgeScale.value }] }));

  const actionColor = isTense ? '#f59e0b' : step.action === 'release' ? '#2dd4bf' : accentColor;
  const ActionIcon = isTense ? Zap : step.action === 'release' ? Check : Wind;
  const actionLabel = isTense ? 'SQUEEZE' : step.action === 'release' ? 'RELEASE' : 'BREATHE';

  return (
    <View style={{
      width: '100%', height: 160, borderRadius: 24,
      backgroundColor: `${accentColor}0d`,
      borderWidth: 1, borderColor: `${accentColor}33`,
      padding: 20, justifyContent: 'space-between',
    }}>
      <Text style={{
        fontSize: 32, fontWeight: '700', color: '#e8eaf0',
        fontFamily: 'PlayfairDisplay_700Bold',
      }}>
        {step.bodyPart}
      </Text>
      <Animated.View style={[{
        flexDirection: 'row', alignItems: 'center', gap: 8,
        alignSelf: 'flex-start',
        backgroundColor: `${actionColor}33`,
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
      }, badgeAnimStyle]}>
        <ActionIcon size={14} color={actionColor} />
        <Text style={{ fontSize: 11, fontWeight: '800', color: actionColor, letterSpacing: 1.5 }}>
          {actionLabel}
        </Text>
      </Animated.View>
    </View>
  );
}

// ─── TappingPointCard ─────────────────────────────────────────────────────────

function TappingPointCard({ step, accentColor }: { step: ExerciseStep; accentColor: string }) {
  const c = useColors();
  const cardScale = useSharedValue(1);

  useEffect(() => {
    cardScale.value = withRepeat(
      withSequence(withTiming(0.97, { duration: 300 }), withTiming(1.0, { duration: 300 })),
      -1, false,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: cardScale.value }] }));

  return (
    <Animated.View style={[{
      width: '100%', borderRadius: 24,
      backgroundColor: `${accentColor}0d`,
      borderWidth: 1, borderColor: `${accentColor}33`,
      padding: 24, alignItems: 'center', gap: 8,
    }, animStyle]}>
      <Text style={{
        fontSize: 28, fontWeight: '700', color: c.foreground,
        fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center',
      }}>
        {step.bodyPart ?? 'Begin'}
      </Text>
      <Text style={{ fontSize: 12, color: c.mutedForeground, textAlign: 'center' }}>
        Tap firmly with two fingers
      </Text>
    </Animated.View>
  );
}

// ─── MovementDisplay ──────────────────────────────────────────────────────────

function MovementDisplay({ step, exercise }: { step: ExerciseStep; exercise: Exercise }) {
  const c = useColors();
  const translateY = useSharedValue(0);
  const IconComp = exercise.icon;

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(withTiming(-8, { duration: 600 }), withTiming(0, { duration: 600 })),
      -1, true,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      {step.bodyPart ? (
        <Text style={{
          fontSize: 24, fontWeight: '600', color: c.foreground,
          fontFamily: 'PlayfairDisplay_700Bold',
        }}>
          {step.bodyPart}
        </Text>
      ) : null}
      <Animated.View style={animStyle}>
        <IconComp size={48} color={exercise.accentColor} />
      </Animated.View>
    </View>
  );
}

// ─── PlayerView ───────────────────────────────────────────────────────────────

function PlayerView({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [stepProgress, setStepProgress] = useState(0);

  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceMutedRef = useRef(voiceMuted);

  const progressWidth = useSharedValue(0);
  const progressBarStyle = useAnimatedStyle(() => ({ width: progressWidth.value }));

  useEffect(() => { voiceMutedRef.current = voiceMuted; }, [voiceMuted]);

  useEffect(() => {
    if (isComplete) return;

    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);

    const step = exercise.steps[stepIndex];
    setStepProgress(0);

    progressWidth.value = withTiming(
      ((stepIndex + 1) / exercise.steps.length) * TRACK_W,
      { duration: 300 },
    );

    if (!voiceMutedRef.current) {
      Speech.speak(step.text.replace(/\n/g, ' '), { rate: 0.85, pitch: 1.0 });
    }

    if (step.haptic === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (step.haptic === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (step.haptic === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const startTime = Date.now();
    intervalRef.current = setInterval(() => {
      setStepProgress(Math.min(1, (Date.now() - startTime) / step.duration));
    }, 100);

    stepTimerRef.current = setTimeout(() => {
      clearInterval(intervalRef.current!);
      setStepProgress(1);
      if (stepIndex < exercise.steps.length - 1) {
        setStepIndex(i => i + 1);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setIsComplete(true);
      }
    }, step.duration);

    return () => {
      clearTimeout(stepTimerRef.current!);
      clearInterval(intervalRef.current!);
      Speech.stop();
    };
  }, [stepIndex, isComplete]);

  const handleClose = () => {
    clearTimeout(stepTimerRef.current!);
    clearInterval(intervalRef.current!);
    Speech.stop();
    onClose();
  };

  const handleSkip = () => {
    clearTimeout(stepTimerRef.current!);
    clearInterval(intervalRef.current!);
    Speech.stop();
    if (stepIndex < exercise.steps.length - 1) {
      setStepIndex(i => i + 1);
    } else {
      setIsComplete(true);
    }
  };

  const handleMuteToggle = () => {
    if (!voiceMuted) Speech.stop();
    setVoiceMuted(v => !v);
  };

  const currentStep = exercise.steps[stepIndex];
  const remainingSeconds = Math.ceil((1 - stepProgress) * currentStep.duration / 1000);

  const showBreathingOrb = !!currentStep.breathPhase;
  const showBodyPartCard = !!currentStep.bodyPart && (currentStep.action === 'tense' || currentStep.action === 'release');
  const showMovement = currentStep.action === 'move';
  const showTimer = !!currentStep.showTimer;
  const showTapping = currentStep.action === 'tap' && !!currentStep.bodyPart;

  return (
    <View style={styles.playerRoot}>
      <AmbientOrbs />

      {/* Top bar */}
      <View style={styles.playerTopBar}>
        <TouchableOpacity onPress={handleClose} style={styles.playerCtrlBtn}>
          <X size={20} color={c.mutedForeground} />
        </TouchableOpacity>
        <Text style={styles.playerTitle} numberOfLines={1}>{exercise.title}</Text>
        <TouchableOpacity onPress={handleMuteToggle} style={styles.playerCtrlBtn}>
          {voiceMuted
            ? <VolumeX size={18} color={c.mutedForeground} />
            : <Volume2 size={18} color={c.primary} />}
        </TouchableOpacity>
      </View>

      {/* Step progress bar */}
      <View style={styles.progressTrack}>
        <Animated.View style={progressBarStyle}>
          <LinearGradient
            colors={[c.primary, c.accent]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.progressFill}
          />
        </Animated.View>
      </View>

      {/* Main content */}
      <View style={styles.playerCenter}>
        {isComplete ? (
          <Animated.View entering={FadeIn.duration(600)} style={styles.completionWrap}>
            <View style={styles.completionCircle}>
              <Check size={44} color={c.primary} />
            </View>
            <Text style={styles.completionTitle}>{exercise.completionText}</Text>
            <Text style={styles.completionSub}>{exercise.completionSub}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.doneBtn}>
              <Text style={styles.doneBtnText}>I Feel Better</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <>
            {/* Main visual */}
            <View style={styles.visualArea}>
              {showBreathingOrb && (
                <BreathingOrb key={stepIndex} step={currentStep} accentColor={exercise.accentColor} />
              )}
              {!showBreathingOrb && showBodyPartCard && (
                <BodyPartCard key={stepIndex} step={currentStep} accentColor={exercise.accentColor} />
              )}
              {!showBreathingOrb && !showBodyPartCard && showMovement && (
                <MovementDisplay key={stepIndex} step={currentStep} exercise={exercise} />
              )}
              {!showBreathingOrb && !showBodyPartCard && !showMovement && showTapping && (
                <TappingPointCard key={stepIndex} step={currentStep} accentColor={exercise.accentColor} />
              )}
              {!showBreathingOrb && !showBodyPartCard && !showMovement && !showTapping && showTimer && (
                <View style={{ alignItems: 'center', gap: 8 }}>
                  <Text style={[styles.timerNumber, { color: exercise.accentColor }]}>
                    {remainingSeconds}
                  </Text>
                  <Text style={styles.timerLabel}>seconds remaining</Text>
                </View>
              )}
            </View>

            {/* Step timer bar */}
            <View style={styles.stepTimerTrack}>
              <View style={[styles.stepTimerFill, {
                width: `${stepProgress * 100}%`,
                backgroundColor: `${exercise.accentColor}99`,
              }]} />
            </View>

            {/* Instruction text */}
            <Animated.Text
              key={stepIndex}
              entering={FadeIn.duration(500)}
              exiting={FadeOut.duration(300)}
              style={styles.stepText}
            >
              {currentStep.text.split('\n')[0]}
              {currentStep.text.includes('\n') && (
                <Text style={styles.stepSubText}>{'\n'}{currentStep.text.split('\n').slice(1).join('\n')}</Text>
              )}
            </Animated.Text>

            {/* Skip */}
            <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
              <Text style={styles.skipBtnText}>Skip →</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

// ─── ExerciseCard ─────────────────────────────────────────────────────────────

function ExerciseCard({ exercise, onPress }: { exercise: Exercise; onPress: () => void }) {
  const c = useColors();
  const IconComp = exercise.icon;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={{
      borderRadius: 24,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      overflow: 'hidden',
    }}>
      <LinearGradient
        colors={['transparent', exercise.glowColor]}
        start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
        {/* Icon box */}
        <View style={{
          width: 48, height: 48, borderRadius: 14,
          backgroundColor: `${exercise.accentColor}26`,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <IconComp size={20} color={exercise.accentColor} />
        </View>

        {/* Text */}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: c.foreground, fontFamily: 'PlusJakartaSans_600SemiBold' }}>
            {exercise.title}
          </Text>
          <Text style={{ fontSize: 12, color: c.mutedForeground }} numberOfLines={1}>
            {exercise.benefit}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
            {exercise.forStates.map(s => (
              <View key={s} style={{
                paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
                backgroundColor: `${exercise.accentColor}1a`,
              }}>
                <Text style={{ fontSize: 10, color: exercise.accentColor, fontWeight: '600', textTransform: 'capitalize' }}>
                  {s}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Duration + chevron */}
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <View style={{
            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
            backgroundColor: `${exercise.accentColor}26`,
          }}>
            <Text style={{ fontSize: 10, color: exercise.accentColor, fontWeight: '600' }}>
              {exercise.duration}
            </Text>
          </View>
          <ChevronRight size={14} color={c.mutedForeground} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── ListView ─────────────────────────────────────────────────────────────────

function ListView({ onSelect }: { onSelect: (e: Exercise) => void }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { currentState } = useAppState();
  const [activeCategory, setActiveCategory] = useState('All');

  const isHighAlert = currentState?.state === 'panic' || currentState?.state === 'anxiety';
  const sigh = EXERCISES.find(e => e.id === 'physiological_sigh')!;

  const filtered = EXERCISES.filter(e =>
    activeCategory === 'All' ||
    e.category === activeCategory.toLowerCase() ||
    (activeCategory === 'Body' && e.category === 'tapping'),
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

      {/* Header */}
      <Animated.View entering={FadeInDown.delay(0).duration(400)}>
        <Text style={styles.title}>Exercise</Text>
        <Text style={styles.subtitle}>Evidence-based techniques for anxiety, panic & depression</Text>
      </Animated.View>

      {/* Emergency banner */}
      {isHighAlert && (
        <Animated.View entering={FadeInDown.delay(40).duration(400)}>
          <TouchableOpacity
            onPress={() => onSelect(sigh)}
            activeOpacity={0.82}
            style={styles.emergencyBanner}
          >
            <View style={styles.emergencyAccent} />
            <Zap size={16} color={c.amber} />
            <Text style={styles.emergencyText}>
              Feeling it right now? → <Text style={{ fontWeight: '700' }}>Physiological Sigh</Text>  (60 sec)
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Category filter chips */}
      <Animated.View entering={FadeInDown.delay(80).duration(400)}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat === activeCategory;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setActiveCategory(cat)}
                activeOpacity={0.75}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </Animated.View>

      {/* Exercise cards */}
      {filtered.map((ex, i) => (
        <Animated.View key={ex.id} entering={FadeInDown.delay(120 + i * 50).duration(400)}>
          <ExerciseCard exercise={ex} onPress={() => onSelect(ex)} />
        </Animated.View>
      ))}

    </ScrollView>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ExerciseScreen() {
  const c = useColors();
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <AmbientOrbs />
      <ListView onSelect={setSelectedExercise} />
      {selectedExercise && (
        <View style={StyleSheet.absoluteFill}>
          <PlayerView
            exercise={selectedExercise}
            onClose={() => setSelectedExercise(null)}
          />
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 14 },

    title: { fontSize: 26, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
    subtitle: { fontSize: 13, color: c.mutedForeground, marginTop: 4 },

    emergencyBanner: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: 'rgba(245,158,11,0.08)',
      borderWidth: 1, borderColor: 'rgba(245,158,11,0.25)',
      borderRadius: 18, padding: 14,
      overflow: 'hidden',
    },
    emergencyAccent: {
      position: 'absolute', left: 0, top: 0, bottom: 0,
      width: 3, backgroundColor: '#f59e0b',
    },
    emergencyText: { flex: 1, fontSize: 13, color: c.foreground, lineHeight: 20 },

    chip: {
      paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
    },
    chipActive: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: c.mutedForeground },
    chipTextActive: { color: '#fff' },

    // Player
    playerRoot: {
      flex: 1, backgroundColor: c.background,
    },
    playerTopBar: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingTop: 56, paddingHorizontal: 24, paddingBottom: 12,
    },
    playerCtrlBtn: {
      width: 44, height: 44, borderRadius: 14,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    playerTitle: {
      flex: 1, textAlign: 'center',
      fontSize: 14, fontWeight: '700', color: c.foreground,
      marginHorizontal: 12,
    },

    progressTrack: {
      height: 3, marginHorizontal: 24, marginTop: 8,
      backgroundColor: c.border, borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: { height: 3 },

    playerCenter: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 24,
    },

    visualArea: {
      width: '100%', alignItems: 'center', justifyContent: 'center',
      marginBottom: 24,
    },

    stepTimerTrack: {
      height: 2, width: '100%', backgroundColor: c.border,
      borderRadius: 1, overflow: 'hidden', marginBottom: 24,
    },
    stepTimerFill: { height: 2, borderRadius: 1 },

    stepText: {
      fontSize: 19, fontWeight: '500', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold',
      textAlign: 'center', lineHeight: 30, letterSpacing: 0.3,
    },
    stepSubText: {
      fontSize: 15, fontWeight: '400', color: '#a0aec0',
      fontStyle: 'italic',
    },

    skipBtn: { marginTop: 20, padding: 8 },
    skipBtnText: { fontSize: 12, color: c.mutedForeground },

    timerNumber: { fontSize: 72, fontWeight: '800' },
    timerLabel: { fontSize: 12, color: c.mutedForeground },

    completionWrap: { alignItems: 'center', paddingHorizontal: 20 },
    completionCircle: {
      width: 96, height: 96, borderRadius: 48,
      backgroundColor: 'rgba(139,92,246,0.15)',
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 24,
    },
    completionTitle: {
      fontSize: 24, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', textAlign: 'center', marginBottom: 8,
    },
    completionSub: {
      fontSize: 14, color: c.mutedForeground,
      textAlign: 'center', lineHeight: 22, marginBottom: 32,
    },

    doneBtn: {
      height: 54, paddingHorizontal: 40,
      backgroundColor: c.primary, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center', marginTop: 8,
    },
    doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  });
}
