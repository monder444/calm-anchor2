import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, Image, Alert, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppState } from '../../lib/app-state';
import { useAuth } from '../../hooks/use-auth';
import { useProfile } from '../../hooks/use-profile';
import { GlassCard } from '../../components/ui/GlassCard';
import { dark } from '../../theme/colors';
import ProfileSheet from '../../components/ProfileSheet';

const NOTIFICATION_CYCLE: Array<'gentle' | 'direct' | 'off'> = ['gentle', 'direct', 'off'];

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { firstName, initials, avatarUrl } = useProfile();
  const {
    theme, setTheme,
    sensitivity, setSensitivity,
    ghostMode, setGhostMode,
    shieldMode, setShieldMode,
    notificationStyle, setNotificationStyle,
    setOnboarded,
  } = useAppState();
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await signOut(); } },
    ]);
  };

  const cycleNotification = () => {
    const idx = NOTIFICATION_CYCLE.indexOf(notificationStyle);
    setNotificationStyle(NOTIFICATION_CYCLE[(idx + 1) % NOTIFICATION_CYCLE.length]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      {/* Profile row */}
      <TouchableOpacity onPress={() => setProfileOpen(true)} style={styles.profileRow}>
        <View style={styles.avatar}>
          {avatarUrl
            ? <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            : <Text style={styles.initials}>{initials}</Text>}
        </View>
        <View>
          <Text style={styles.profileName}>{firstName}</Text>
          <Text style={styles.profileEdit}>Edit Profile →</Text>
        </View>
      </TouchableOpacity>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />

      {/* Preferences */}
      <Text style={styles.sectionLabel}>Preferences</Text>

      <GlassCard style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Dark Mode</Text>
          <Switch
            value={theme === 'dark'}
            onValueChange={(v) => setTheme(v ? 'dark' : 'light')}
            trackColor={{ true: dark.primary }}
          />
        </View>
        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.rowLabel}>Ghost Mode</Text>
          <Switch
            value={ghostMode}
            onValueChange={setGhostMode}
            trackColor={{ true: dark.primary }}
          />
        </View>
        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.rowLabel}>Shield Mode</Text>
          <Switch
            value={shieldMode}
            onValueChange={setShieldMode}
            trackColor={{ true: dark.primary }}
          />
        </View>
        <View style={[styles.row, styles.rowBorder]}>
          <Text style={styles.rowLabel}>Notifications</Text>
          <TouchableOpacity onPress={cycleNotification} style={styles.chip}>
            <Text style={styles.chipText}>{notificationStyle}</Text>
          </TouchableOpacity>
        </View>
      </GlassCard>

      <Text style={styles.sectionLabel}>Sensitivity</Text>
      <GlassCard style={styles.card}>
        <Text style={styles.sensitivityHint}>How sensitive are scan readings?</Text>
        <View style={styles.dotsRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity key={n} onPress={() => setSensitivity(n as 1|2|3|4|5)}>
              <View style={[styles.sensitivityDot, sensitivity >= n && styles.sensitivityDotActive]} />
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      {/* Navigation rows */}
      <Text style={styles.sectionLabel}>Resources</Text>
      <GlassCard style={styles.card}>
        {[
          { label: '🛡️  Safety Resources', route: '/safety' },
          { label: '⌚  Wearable Setup', route: '/wearable' },
        ].map((item, i) => (
          <TouchableOpacity key={item.route} onPress={() => router.push(item.route as any)}
            style={[styles.row, i > 0 && styles.rowBorder]}>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        ))}
      </GlassCard>

      {/* Danger zone */}
      <GlassCard style={styles.card}>
        <TouchableOpacity style={styles.row} onPress={() => { setOnboarded(false); }}>
          <Text style={[styles.rowLabel, { color: dark.mutedForeground }]}>Reset Onboarding</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.row, styles.rowBorder]} onPress={handleSignOut}>
          <Text style={[styles.rowLabel, { color: dark.destructive }]}>Sign Out</Text>
        </TouchableOpacity>
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: dark.background },
  scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40, gap: 12 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: dark.primary + '22', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 56, height: 56, borderRadius: 28 },
  initials: { fontSize: 20, fontWeight: '700', color: dark.primary },
  profileName: { fontSize: 17, fontWeight: '700', color: dark.foreground },
  profileEdit: { fontSize: 12, color: dark.primary, marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: dark.mutedForeground, letterSpacing: 1, textTransform: 'uppercase', marginTop: 8 },
  card: { padding: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16 },
  rowBorder: { borderTopWidth: 1, borderTopColor: dark.border },
  rowLabel: { fontSize: 14, color: dark.foreground, fontWeight: '500' },
  chevron: { fontSize: 20, color: dark.mutedForeground },
  chip: { backgroundColor: dark.muted, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5 },
  chipText: { fontSize: 12, color: dark.mutedForeground, fontWeight: '600' },
  sensitivityHint: { fontSize: 12, color: dark.mutedForeground, paddingHorizontal: 16, paddingTop: 12 },
  dotsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  sensitivityDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: dark.muted, borderWidth: 1, borderColor: dark.border },
  sensitivityDotActive: { backgroundColor: dark.primary, borderColor: dark.primary },
});
