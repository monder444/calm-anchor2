import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../components/ui/GlassCard';
import { dark } from '../theme/colors';
import {
  PROVIDERS,
  type WearableProvider,
  getConnectedProvider,
  connectWearable,
  disconnectWearable,
} from '../lib/wearable-service';

export default function WearableScreen() {
  const router = useRouter();
  const [connected, setConnected] = useState<WearableProvider | null>(null);
  const [connecting, setConnecting] = useState<WearableProvider | null>(null);

  useEffect(() => {
    getConnectedProvider().then(setConnected);
  }, []);

  const handleConnect = async (id: WearableProvider) => {
    setConnecting(id);
    await connectWearable(id);
    setConnected(id);
    setConnecting(null);
  };

  const handleDisconnect = async () => {
    await disconnectWearable();
    setConnected(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Wearable Setup</Text>
      <Text style={styles.subtitle}>Connect a device to enhance your stress readings</Text>

      {PROVIDERS.map((p) => {
        const isConnected = connected === p.id;
        const isConnecting = connecting === p.id;
        return (
          <GlassCard key={p.id} style={[styles.card, isConnected && styles.cardActive]}>
            <Text style={styles.icon}>{p.icon}</Text>
            <View style={styles.info}>
              <Text style={styles.name}>{p.name}</Text>
              {!p.available && (
                <Text style={styles.badge}>Coming Soon</Text>
              )}
            </View>
            {isConnected ? (
              <TouchableOpacity onPress={handleDisconnect} style={styles.disconnectBtn}>
                <Text style={styles.disconnectText}>Disconnect</Text>
              </TouchableOpacity>
            ) : p.available ? (
              <TouchableOpacity onPress={() => handleConnect(p.id)} disabled={!!connecting} style={styles.connectBtn}>
                {isConnecting
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.connectText}>Connect</Text>}
              </TouchableOpacity>
            ) : null}
          </GlassCard>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
  backBtn: { marginBottom: 4 },
  backText: { color: dark.primary, fontSize: 16 },
  title: { fontSize: 26, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
  subtitle: { fontSize: 13, color: dark.mutedForeground, marginBottom: 8 },
  card: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardActive: { borderColor: dark.primary },
  icon: { fontSize: 28 },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: dark.foreground },
  badge: { fontSize: 10, color: dark.amber, fontWeight: '600', marginTop: 2 },
  connectBtn: { backgroundColor: dark.primary, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  connectText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  disconnectBtn: { borderWidth: 1, borderColor: dark.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  disconnectText: { color: dark.mutedForeground, fontSize: 12 },
});
