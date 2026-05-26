import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { ArrowLeft, RefreshCw, Unplug, Watch, Bluetooth, Info } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AmbientOrbs } from '../components/ui/AmbientOrbs';
import { useColors } from '../hooks/use-colors';
import { useAppState } from '../lib/app-state';
import type { ColorScheme } from '../theme/colors';
import {
  PROVIDERS,
  type WearableProvider,
  type WearableMetrics,
  connectWearable,
  disconnectWearable,
  syncWearable,
  stressColor,
  formatLastSync,
} from '../lib/wearable-service';

export default function WearableScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const { wearableProvider, wearableMetrics, setWearableConnected, setWearableProvider, setWearableMetrics } = useAppState();

  const [connecting, setConnecting] = useState<WearableProvider | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const connectedInfo = PROVIDERS.find(p => p.id === wearableProvider);

  const handleConnect = useCallback(async (id: WearableProvider) => {
    setConnecting(id);
    try {
      const metrics = await connectWearable(id);
      setWearableProvider(id);
      setWearableMetrics(metrics);
      setWearableConnected(true);
    } finally {
      setConnecting(null);
    }
  }, [setWearableProvider, setWearableMetrics, setWearableConnected]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    try {
      const metrics = await syncWearable();
      setWearableMetrics(metrics);
    } finally {
      setSyncing(false);
    }
  }, [setWearableMetrics]);

  const handleDisconnect = useCallback(async () => {
    setDisconnecting(true);
    try {
      await disconnectWearable();
      setWearableProvider(null);
      setWearableMetrics(null);
      setWearableConnected(false);
    } finally {
      setDisconnecting(false);
    }
  }, [setWearableProvider, setWearableMetrics, setWearableConnected]);

  const available = PROVIDERS.filter(p => p.available && p.id !== wearableProvider);
  const comingSoon = PROVIDERS.filter(p => !p.available);

  return (
    <View style={styles.container}>
      <AmbientOrbs />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <ArrowLeft size={20} color={c.foreground} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Wearable Devices</Text>
          <Text style={styles.headerSub}>Connect for deeper health insights</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Demo notice */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <View style={styles.noticeCard}>
            <Info size={15} color={c.primary} style={{ marginTop: 1 }} />
            <Text style={styles.noticeText}>
              Demo mode — simulated biometric data. Real SDK integrations for each platform are prepared and ready to connect when available.
            </Text>
          </View>
        </Animated.View>

        {/* Connected device card */}
        {wearableProvider && wearableMetrics && connectedInfo && (
          <Animated.View entering={FadeInDown.delay(40).duration(400)}>
            <LinearGradient
              colors={['rgba(139,92,246,0.22)', 'rgba(67,97,238,0.12)', 'rgba(14,14,23,0)']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.connectedCard}
            >
              {/* Device header */}
              <View style={styles.connectedHeader}>
                <View style={styles.connectedLeft}>
                  <Text style={styles.connectedIcon}>{connectedInfo.icon}</Text>
                  <View>
                    <View style={styles.connectedNameRow}>
                      <Text style={styles.connectedName}>{connectedInfo.name}</Text>
                      <View style={styles.connectedBadge}>
                        <Bluetooth size={9} color={c.primary} />
                        <Text style={styles.connectedBadgeText}>Connected</Text>
                      </View>
                    </View>
                    <Text style={styles.connectedSub}>
                      🔋 {wearableMetrics.batteryLevel}% · Last sync {formatLastSync(wearableMetrics.lastSync)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Metrics grid */}
              <View style={styles.metricsGrid}>
                <MetricTile label="Heart Rate" value={`${wearableMetrics.heartRate}`} unit="bpm" color={c.primary} />
                <MetricTile label="HRV" value={`${wearableMetrics.hrv}`} unit="ms" color="#9d4edd" />
                <MetricTile label="SpO₂" value={`${wearableMetrics.spO2}`} unit="%" color="#4ade80" />
                <MetricTile
                  label="Stress"
                  value={`${wearableMetrics.stressScore}`}
                  unit="/100"
                  color={stressColor(wearableMetrics.stressScore)}
                />
                <MetricTile label="Steps" value={wearableMetrics.steps.toLocaleString()} unit="today" color="#fb923c" />
                {wearableMetrics.sleepScore !== null && (
                  <MetricTile label="Sleep" value={`${wearableMetrics.sleepScore}`} unit="/100" color="#4361ee" />
                )}
              </View>

              {/* Actions */}
              <View style={styles.connectedActions}>
                <TouchableOpacity
                  onPress={handleSync}
                  disabled={syncing}
                  activeOpacity={0.8}
                  style={styles.syncBtn}
                >
                  {syncing
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <><RefreshCw size={14} color="#fff" /><Text style={styles.syncBtnText}>Sync Now</Text></>
                  }
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleDisconnect}
                  disabled={disconnecting}
                  activeOpacity={0.8}
                  style={styles.disconnectBtn}
                >
                  {disconnecting
                    ? <ActivityIndicator size="small" color={c.mutedForeground} />
                    : <><Unplug size={14} color={c.mutedForeground} /><Text style={styles.disconnectBtnText}>Disconnect</Text></>
                  }
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Available providers */}
        {available.length > 0 && (
          <Animated.View entering={FadeInDown.delay(80).duration(400)} style={{ gap: 8 }}>
            <Text style={styles.sectionLabel}>
              {wearableProvider ? 'Switch Device' : 'Available Devices'}
            </Text>
            {available.map((p, i) => (
              <Animated.View key={p.id} entering={FadeInDown.delay(100 + i * 50).duration(400)}>
                <ProviderCard
                  provider={p}
                  connecting={connecting === p.id}
                  onConnect={() => handleConnect(p.id)}
                  c={c}
                  styles={styles}
                />
              </Animated.View>
            ))}
          </Animated.View>
        )}

        {/* Coming soon */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>Coming Soon</Text>
          {comingSoon.map((p, i) => (
            <Animated.View key={p.id} entering={FadeInDown.delay(220 + i * 40).duration(400)}>
              <View style={styles.providerCard}>
                <Text style={styles.providerIcon}>{p.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.providerName}>{p.name}</Text>
                  <Text style={styles.providerDesc}>{p.description}</Text>
                  <View style={styles.metricChips}>
                    {p.metrics.map(m => (
                      <View key={m} style={styles.metricChip}>
                        <Text style={styles.metricChipText}>{m}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View style={styles.soonBadge}>
                  <Text style={styles.soonBadgeText}>Soon</Text>
                </View>
              </View>
            </Animated.View>
          ))}
        </Animated.View>

      </ScrollView>
    </View>
  );
}

function MetricTile({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <View style={metricTileStyle}>
      <Text style={[metricValueStyle, { color }]}>{value}</Text>
      <Text style={metricUnitStyle}>{unit}</Text>
      <Text style={metricLabelStyle}>{label}</Text>
    </View>
  );
}
const metricTileStyle: any = {
  flex: 1, minWidth: '30%', alignItems: 'center',
  backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 10, gap: 2,
};
const metricValueStyle: any = { fontSize: 20, fontWeight: '700' };
const metricUnitStyle: any = { fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: -2 };
const metricLabelStyle: any = { fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: '600', letterSpacing: 0.5 };

function ProviderCard({
  provider, connecting, onConnect, c, styles,
}: {
  provider: typeof PROVIDERS[0];
  connecting: boolean;
  onConnect: () => void;
  c: ColorScheme;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.providerCard}>
      <Text style={styles.providerIcon}>{provider.icon}</Text>
      <View style={{ flex: 1 }}>
        <View style={styles.providerNameRow}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <View style={styles.demoBadge}>
            <Text style={styles.demoBadgeText}>Demo</Text>
          </View>
        </View>
        <Text style={styles.providerDesc}>{provider.description}</Text>
        <View style={styles.metricChips}>
          {provider.metrics.map(m => (
            <View key={m} style={styles.metricChip}>
              <Text style={styles.metricChipText}>{m}</Text>
            </View>
          ))}
        </View>
      </View>
      <TouchableOpacity
        onPress={onConnect}
        disabled={connecting}
        activeOpacity={0.8}
        style={styles.connectBtn}
      >
        {connecting
          ? <ActivityIndicator size="small" color="#fff" />
          : <Text style={styles.connectBtnText}>Connect</Text>
        }
      </TouchableOpacity>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingTop: 52, paddingBottom: 8,
    },
    backBtn: {
      width: 40, height: 40, borderRadius: 14,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: c.foreground },
    headerSub: { fontSize: 11, color: c.mutedForeground },
    scroll: { paddingHorizontal: 20, paddingBottom: 40, gap: 16 },

    noticeCard: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      backgroundColor: 'rgba(139,92,246,0.08)',
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.18)',
      borderRadius: 16, padding: 12,
    },
    noticeText: { flex: 1, fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    connectedCard: {
      borderRadius: 24, padding: 18,
      borderWidth: 1, borderColor: 'rgba(139,92,246,0.3)',
      gap: 16,
    },
    connectedHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    connectedLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    connectedIcon: { fontSize: 32 },
    connectedNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    connectedName: { fontSize: 15, fontWeight: '700', color: c.foreground },
    connectedBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: 'rgba(139,92,246,0.15)',
      borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3,
    },
    connectedBadgeText: { fontSize: 10, color: c.primary, fontWeight: '700' },
    connectedSub: { fontSize: 11, color: c.mutedForeground, marginTop: 2 },

    metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

    connectedActions: { flexDirection: 'row', gap: 10 },
    syncBtn: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      height: 42, borderRadius: 12, backgroundColor: c.primary,
    },
    syncBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
    disconnectBtn: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      height: 42, borderRadius: 12,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
    },
    disconnectBtnText: { color: c.mutedForeground, fontSize: 13, fontWeight: '600' },

    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase',
    },

    providerCard: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 12,
      backgroundColor: c.muted, borderWidth: 1, borderColor: c.border,
      borderRadius: 20, padding: 14,
    },
    providerIcon: { fontSize: 26, marginTop: 2 },
    providerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
    providerName: { fontSize: 14, fontWeight: '600', color: c.foreground },
    providerDesc: { fontSize: 12, color: c.mutedForeground, lineHeight: 17, marginBottom: 6 },
    metricChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
    metricChip: {
      backgroundColor: 'rgba(139,92,246,0.1)',
      borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3,
    },
    metricChipText: { fontSize: 10, color: c.primary, fontWeight: '600' },
    demoBadge: {
      backgroundColor: 'rgba(139,92,246,0.15)', borderRadius: 6,
      paddingHorizontal: 7, paddingVertical: 2,
    },
    demoBadgeText: { fontSize: 10, color: c.primary, fontWeight: '700' },
    soonBadge: {
      backgroundColor: c.muted, borderRadius: 8,
      paddingHorizontal: 8, paddingVertical: 4,
      borderWidth: 1, borderColor: c.border,
      alignSelf: 'flex-start', marginTop: 4,
    },
    soonBadgeText: { fontSize: 10, color: c.mutedForeground, fontWeight: '600' },
    connectBtn: {
      backgroundColor: c.primary, borderRadius: 12,
      paddingHorizontal: 14, paddingVertical: 9,
      alignSelf: 'flex-start', marginTop: 4, minWidth: 80, alignItems: 'center',
    },
    connectBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  });
}
