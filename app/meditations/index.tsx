import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { dark } from '../../theme/colors';
import { MEDITATIONS } from '../../lib/meditations';
import { GlassCard } from '../../components/ui/GlassCard';

export default function MeditationsIndex() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Meditations</Text>
      <Text style={styles.subtitle}>Guided sessions to calm your mind</Text>

      {MEDITATIONS.map((m, i) => (
        <Animated.View key={m.id} entering={FadeInDown.delay(i * 60).springify()}>
          <TouchableOpacity onPress={() => router.push(`/meditations/${m.id}` as any)}>
            <GlassCard style={styles.card}>
              <View style={[styles.iconWrap, { backgroundColor: m.color + '22' }]}>
                <Text style={styles.icon}>{m.icon}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.medTitle}>{m.title}</Text>
                <Text style={styles.medSub}>{m.subtitle}</Text>
              </View>
              <Text style={styles.duration}>{m.duration}</Text>
            </GlassCard>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 10 },
  backBtn: { marginBottom: 12 },
  backText: { color: dark.primary, fontSize: 16 },
  title: { fontSize: 28, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 4 },
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 16 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  iconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 24 },
  info: { flex: 1 },
  medTitle: { fontSize: 15, fontWeight: '700', color: dark.foreground },
  medSub: { fontSize: 12, color: dark.mutedForeground, marginTop: 2 },
  duration: { fontSize: 12, color: dark.primary, fontWeight: '600' },
});
