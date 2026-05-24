import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { dark } from '../theme/colors';

export default function NotFound() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <Text style={styles.emoji}>🌊</Text>
      <Text style={styles.title}>Page not found</Text>
      <Text style={styles.subtitle}>The screen you're looking for doesn't exist.</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.replace('/(tabs)' as any)}>
        <Text style={styles.btnText}>Go Home</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: dark.background, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 8 },
  subtitle: { fontSize: 14, color: dark.mutedForeground, textAlign: 'center', marginBottom: 32 },
  btn: { backgroundColor: dark.primary, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 28 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
