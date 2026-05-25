import { ReactNode, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Shield, Bell, Ghost, AlertTriangle, RotateCcw, LogOut, ChevronRight, Sun, Moon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAppState } from '../../lib/app-state';
import { useAuth } from '../../hooks/use-auth';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';

const SENSITIVITY_LABELS: Record<number, string> = {
  1: 'Minimal — only extreme signals trigger alerts, very few interruptions',
  2: 'Low — requires clear stress signs, reduces false positives',
  3: 'Balanced — recommended default for most users',
  4: 'Sensitive — picks up early warning signs before they escalate',
  5: 'Maximum — reacts to subtlest changes, may alert more often',
};

function SettingRow({ icon, label, value, onPress, c, styles }: {
  icon: ReactNode; label: string; value: string; onPress: () => void;
  c: ColorScheme; styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.settingRow}>
      {icon}
      <Text style={styles.settingLabel}>{label}</Text>
      {value ? <Text style={styles.settingValue}>{value}</Text> : null}
      <ChevronRight size={16} color={c.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, session } = useAuth();
  const {
    theme, setTheme,
    sensitivity, setSensitivity,
    ghostMode, setGhostMode,
    shieldMode, setShieldMode,
    notificationStyle, setNotificationStyle,
    setOnboarded,
  } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await signOut(); } },
    ]);
  };

  const cycleNotification = () => {
    const cycle: Array<'both' | 'haptic' | 'visual'> = ['both', 'haptic', 'visual'];
    const idx = cycle.indexOf(notificationStyle);
    setNotificationStyle(cycle[(idx + 1) % cycle.length]);
  };

  const notificationLabel =
    notificationStyle === 'both' ? 'Haptic + Visual' :
    notificationStyle === 'haptic' ? 'Haptic Only' : 'Visual Only';

  const rowProps = { c, styles };

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <Text style={styles.title}>Settings</Text>
        </Animated.View>

        {/* Crisis Settings */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <Text style={styles.sectionLabel}>Crisis Settings</Text>
          <View style={styles.card}>
            <SettingRow
              {...rowProps}
              icon={<Shield size={20} color={c.primary} />}
              label="Shield Mode"
              value={shieldMode === 'brave' ? 'Brave Voice' : 'Grounding Guide'}
              onPress={() => setShieldMode(shieldMode === 'brave' ? 'safety' : 'brave')}
            />
          </View>
        </Animated.View>

        {/* Notifications */}
        <Animated.View entering={FadeInDown.delay(90).duration(400)}>
          <Text style={styles.sectionLabel}>Notifications</Text>
          <View style={styles.card}>
            <SettingRow
              {...rowProps}
              icon={<Bell size={20} color={c.primary} />}
              label="Notification Style"
              value={notificationLabel}
              onPress={cycleNotification}
            />
            <View style={styles.sensitivitySection}>
              <Text style={styles.innerLabel}>Sensitivity (1–5)</Text>
              <View style={styles.sensitivityRow}>
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setSensitivity(n)}
                    style={[styles.sensitivityBtn, sensitivity === n && styles.sensitivityBtnActive]}
                  >
                    <Text style={[styles.sensitivityNum, sensitivity === n && styles.sensitivityNumActive]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.sensitivityHint}>{SENSITIVITY_LABELS[sensitivity]}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Appearance */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <Text style={styles.sectionLabel}>Appearance</Text>
          <View style={styles.card}>
            <SettingRow
              {...rowProps}
              icon={theme === 'dark'
                ? <Moon size={20} color={c.primary} />
                : <Sun size={20} color={c.primary} />}
              label="Theme"
              value={theme === 'dark' ? 'Dark' : 'Light'}
              onPress={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            />
          </View>
        </Animated.View>

        {/* Privacy */}
        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Text style={styles.sectionLabel}>Privacy</Text>
          <View style={styles.card}>
            <SettingRow
              {...rowProps}
              icon={<Ghost size={20} color={c.accent} />}
              label="Ghost Mode"
              value={ghostMode ? 'On' : 'Off'}
              onPress={() => setGhostMode(!ghostMode)}
            />
            {ghostMode && (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  Ghost Mode hides mental-health labels throughout the app for added privacy.
                </Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Safety */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <Text style={styles.sectionLabel}>Safety</Text>
          <View style={styles.card}>
            <SettingRow
              {...rowProps}
              icon={<AlertTriangle size={20} color={c.amber} />}
              label="Emergency Information"
              value=""
              onPress={() => router.push('/safety' as any)}
            />
          </View>
        </Animated.View>

        {/* Account */}
        <Animated.View entering={FadeInDown.delay(210).duration(400)}>
          <Text style={styles.sectionLabel}>Account</Text>
          <View style={styles.card}>
            {session?.user?.email && (
              <View style={styles.emailBox}>
                <Text style={styles.emailText}>{session.user.email}</Text>
              </View>
            )}
            <TouchableOpacity
              onPress={handleSignOut}
              style={[styles.actionRow, session?.user?.email ? styles.borderTop : null]}
            >
              <LogOut size={20} color={c.destructive} />
              <Text style={styles.destructiveText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Data */}
        <Animated.View entering={FadeInDown.delay(240).duration(400)}>
          <Text style={styles.sectionLabel}>Data</Text>
          <View style={styles.card}>
            <TouchableOpacity onPress={() => setOnboarded(false)} style={styles.actionRow}>
              <RotateCcw size={20} color={c.mutedForeground} />
              <Text style={styles.mutedText}>Reset Onboarding</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 48 },

    title: {
      fontSize: 26, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 20,
    },

    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.5,
      color: c.mutedForeground, textTransform: 'uppercase',
      marginTop: 20, marginBottom: 8,
    },

    card: {
      backgroundColor: c.card,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 20, overflow: 'hidden',
    },

    settingRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingHorizontal: 16, paddingVertical: 14,
    },
    settingLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: c.foreground },
    settingValue: { fontSize: 12, color: c.mutedForeground, fontWeight: '500', marginRight: 4 },

    borderTop: { borderTopWidth: 1, borderTopColor: c.border },

    sensitivitySection: {
      paddingHorizontal: 16, paddingVertical: 14,
      borderTopWidth: 1, borderTopColor: c.border,
    },
    innerLabel: { fontSize: 12, color: c.mutedForeground, fontWeight: '500', marginBottom: 10 },
    sensitivityRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    sensitivityBtn: {
      flex: 1, height: 36, borderRadius: 10,
      backgroundColor: c.muted,
      alignItems: 'center', justifyContent: 'center',
    },
    sensitivityBtnActive: { backgroundColor: c.primary },
    sensitivityNum: { fontSize: 13, fontWeight: '600', color: c.mutedForeground },
    sensitivityNumActive: { color: '#fff' },
    sensitivityHint: { fontSize: 11, color: c.mutedForeground, lineHeight: 16 },

    infoBox: {
      paddingHorizontal: 16, paddingVertical: 12,
      borderTopWidth: 1, borderTopColor: c.border,
    },
    infoText: { fontSize: 12, color: c.mutedForeground, lineHeight: 18 },

    emailBox: { paddingHorizontal: 16, paddingVertical: 12 },
    emailText: { fontSize: 12, color: c.mutedForeground },

    actionRow: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingHorizontal: 16, paddingVertical: 14,
    },
    destructiveText: { fontSize: 14, fontWeight: '600', color: c.destructive },
    mutedText: { fontSize: 14, fontWeight: '500', color: c.mutedForeground },
  });
}
