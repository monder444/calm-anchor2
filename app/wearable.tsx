import { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { GlassCard } from '../components/ui/GlassCard';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';
import {
  PROVIDERS,
  type WearableProvider,
  getConnectedProvider,
  connectWearable,
  disconnectWearable,
} from '../lib/wearable-service';

export default function WearableScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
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

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
    backBtn: { marginBottom: 4 },
    backText: { color: c.primary, fontSize: 16 },
    title: { fontSize: 26, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
    subtitle: { fontSize: 13, color: c.mutedForeground, marginBottom: 8 },
    card: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
    cardActive: { borderColor: c.primary },
    icon: { fontSize: 28 },
    info: { flex: 1 },
    name: { fontSize: 14, fontWeight: '600', color: c.foreground },
    badge: { fontSize: 10, color: c.amber, fontWeight: '600', marginTop: 2 },
    connectBtn: { backgroundColor: c.primary, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
    connectText: { color: '#fff', fontSize: 12, fontWeight: '600' },
    disconnectBtn: { borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
    disconnectText: { color: c.mutedForeground, fontSize: 12 },
  });
}
