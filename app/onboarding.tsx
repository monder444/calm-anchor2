import { useState, useRef } from 'react';
import { View, Text, FlatList, Dimensions, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppState } from '../lib/app-state';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { PremiumButton } from '../components/ui/PremiumButton';
import { dark } from '../theme/colors';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: '1',
    title: 'Your calm companion',
    body: 'Calm Anchor helps you detect stress, regulate in the moment, and build small daily recovery habits.',
    emoji: '⚓',
  },
  {
    key: '2',
    title: "What's on your mind?",
    body: 'Select your primary focus so I can tailor your experience.',
    emoji: '🌿',
    concerns: [
      { label: 'Anxiety & stress', value: 'anxiety' },
      { label: 'Low mood', value: 'depression' },
      { label: 'Panic & overwhelm', value: 'panic' },
      { label: 'General wellness', value: 'baseline' },
    ],
  },
  {
    key: '3',
    title: 'Almost ready',
    body: 'Choose your preferred look to get started.',
    emoji: '✨',
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [concern, setConcern] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const listRef = useRef<FlatList>(null);
  const router = useRouter();
  const { setOnboarded, setConcern: saveConcern, setTheme: saveTheme } = useAppState();

  const next = () => {
    if (step < SLIDES.length - 1) {
      const nextStep = step + 1;
      listRef.current?.scrollToIndex({ index: nextStep, animated: true });
      setStep(nextStep);
    } else {
      if (concern) saveConcern(concern);
      saveTheme(theme);
      setOnboarded(true);
      router.replace('/(tabs)');
    }
  };

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>

            {item.concerns && (
              <View style={styles.concerns}>
                {item.concerns.map((c: { label: string; value: string }) => (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.chip, concern === c.value && styles.chipActive]}
                    onPress={() => setConcern(c.value)}
                  >
                    <Text style={[styles.chipText, concern === c.value && styles.chipTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {item.key === '3' && (
              <View style={styles.themeRow}>
                {(['dark', 'light'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, theme === t && styles.chipActive]}
                    onPress={() => setTheme(t)}
                  >
                    <Text style={[styles.chipText, theme === t && styles.chipTextActive]}>
                      {t === 'dark' ? '🌙 Dark' : '☀️ Light'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
          ))}
        </View>
        <PremiumButton
          label={step === SLIDES.length - 1 ? "Let's begin" : 'Continue'}
          onPress={next}
          style={styles.btn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emoji: { fontSize: 72, marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, textAlign: 'center', fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 12 },
  body: { fontSize: 15, color: dark.mutedForeground, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  concerns: { gap: 10, width: '100%' },
  themeRow: { flexDirection: 'row', gap: 12 },
  chip: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 16, borderWidth: 1, borderColor: dark.border, backgroundColor: dark.card },
  chipActive: { borderColor: dark.primary, backgroundColor: 'rgba(139,92,246,0.12)' },
  chipText: { color: dark.mutedForeground, fontSize: 14, fontWeight: '500', textAlign: 'center' },
  chipTextActive: { color: dark.primary, fontWeight: '600' },
  footer: { paddingHorizontal: 28, paddingBottom: 40, gap: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: dark.border },
  dotActive: { width: 20, backgroundColor: dark.primary },
  btn: { width: '100%' },
});
