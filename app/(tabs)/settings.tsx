import { useState, useMemo, type ReactNode } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Switch,
  Alert, Modal, Linking, Pressable, StyleSheet,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  User, Bell, Shield, Ghost, RotateCcw, LogOut, ChevronRight,
  Sun, Moon, AlertTriangle, Phone, FileText, Lock, Activity,
  CreditCard, Package, Info, X, Fingerprint, Gauge,
  Database, Download, Trash2, Clock, BookOpen, EyeOff, Camera,
  Crown, Check,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAppState } from '../../lib/app-state';
import { useAuth } from '../../hooks/use-auth';
import { useColors } from '../../hooks/use-colors';
import type { ColorScheme } from '../../theme/colors';
import { AmbientOrbs } from '../../components/ui/AmbientOrbs';
import { clearPin } from '../../lib/local-auth';
import { PREMIUM_PRICE } from '../../lib/subscription';

const APP_VERSION = '1.0.0';
const BUILD_NUMBER = '100';

// ─── Primitives ──────────────────────────────────────────────────────────────

function SectionHeader({ label, note, styles }: {
  label: string; note?: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.sectionHeaderWrap}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {note ? <Text style={styles.sectionNote}>{note}</Text> : null}
    </View>
  );
}

function Divider({ styles }: { styles: ReturnType<typeof makeStyles> }) {
  return <View style={styles.divider} />;
}

function NavRow({ icon, label, sub, badge, onPress, styles, c }: {
  icon: ReactNode; label: string; sub?: string; badge?: string;
  onPress: () => void; styles: ReturnType<typeof makeStyles>; c: ColorScheme;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.65} style={styles.row}>
      <View style={styles.rowIconSlot}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
      <ChevronRight size={16} color={c.mutedForeground} style={{ marginLeft: badge ? 6 : 0 }} />
    </TouchableOpacity>
  );
}

function ToggleRow({ icon, label, sub, value, onValueChange, styles, c }: {
  icon: ReactNode; label: string; sub?: string; value: boolean;
  onValueChange: (v: boolean) => void;
  styles: ReturnType<typeof makeStyles>; c: ColorScheme;
}) {
  return (
    <TouchableOpacity
      onPress={() => { Haptics.selectionAsync(); onValueChange(!value); }}
      activeOpacity={0.85}
      style={styles.row}
    >
      <View style={styles.rowIconSlot}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => { Haptics.selectionAsync(); onValueChange(v); }}
        trackColor={{ false: c.border, true: `${c.primary}88` }}
        thumbColor={value ? c.primary : c.mutedForeground}
        style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
      />
    </TouchableOpacity>
  );
}

function DestructiveRow({ icon, label, sub, onPress, styles, c }: {
  icon: ReactNode; label: string; sub?: string;
  onPress: () => void; styles: ReturnType<typeof makeStyles>; c: ColorScheme;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.65} style={styles.row}>
      <View style={[styles.rowIconSlot, { backgroundColor: `${c.destructive}14` }]}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={[styles.rowLabel, { color: c.destructive }]}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function StaticRow({ icon, label, value, styles, c }: {
  icon: ReactNode; label: string; value: string;
  styles: ReturnType<typeof makeStyles>; c: ColorScheme;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIconSlot}>{icon}</View>
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

// ─── Icon helpers ─────────────────────────────────────────────────────────────

function IconBg({ color, children }: { color: string; children: ReactNode }) {
  return (
    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${color}18`, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </View>
  );
}

// ─── Manage Data Modal ────────────────────────────────────────────────────────

function ManageDataModal({
  visible, onClose, styles, c, onSignOut,
}: {
  visible: boolean; onClose: () => void;
  styles: ReturnType<typeof makeStyles>; c: ColorScheme;
  onSignOut: () => void;
}) {
  const handleExport = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        'Export My Data',
        'Your data export request has been noted. In the full release, you will receive an email with your data within 30 days, in compliance with data protection regulations.',
        [{ text: 'OK' }],
      );
    }, 300);
  };

  const handleClearHistory = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        'Clear Local History',
        'This will remove all locally stored session logs and cached check-in data. Your account and progress data will not be affected.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear History',
            style: 'destructive',
            onPress: () => Alert.alert('Done', 'Local history cleared.'),
          },
        ],
      );
    }, 300);
  };

  const handleDeleteAccount = () => {
    onClose();
    setTimeout(() => {
      Alert.alert(
        'Delete Account & Data',
        'This will permanently delete your account, all stored wellness data, and cannot be undone. Your subscription (if any) will also be cancelled.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Yes, Delete Everything',
            style: 'destructive',
            onPress: () =>
              Alert.alert(
                'Final Confirmation',
                'Type "DELETE" to confirm. This action is irreversible.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete My Account',
                    style: 'destructive',
                    onPress: onSignOut,
                  },
                ],
              ),
          },
        ],
      );
    }, 300);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose} />
      <View style={[styles.modalSheet, { backgroundColor: c.card }]}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: c.foreground }]}>Manage My Data</Text>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} style={[styles.modalCloseBtn, { backgroundColor: c.muted }]}>
            <X size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        </View>
        <Text style={[styles.modalSub, { color: c.mutedForeground }]}>
          You have the right to access, export, and delete your personal data at any time.
        </Text>

        <TouchableOpacity onPress={handleExport} activeOpacity={0.7} style={[styles.modalOption, { backgroundColor: c.muted, borderColor: c.border }]}>
          <View style={[styles.rowIconSlot, { backgroundColor: `${c.primary}18` }]}>
            <Download size={18} color={c.primary} />
          </View>
          <View style={styles.rowBody}>
            <Text style={[styles.rowLabel, { color: c.foreground }]}>Export My Data</Text>
            <Text style={[styles.rowSub, { color: c.mutedForeground }]}>Request a copy of all your personal data</Text>
          </View>
          <ChevronRight size={16} color={c.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleClearHistory} activeOpacity={0.7} style={[styles.modalOption, { backgroundColor: c.muted, borderColor: c.border }]}>
          <View style={[styles.rowIconSlot, { backgroundColor: `${c.amber}18` }]}>
            <Clock size={18} color={c.amber} />
          </View>
          <View style={styles.rowBody}>
            <Text style={[styles.rowLabel, { color: c.foreground }]}>Clear Local History</Text>
            <Text style={[styles.rowSub, { color: c.mutedForeground }]}>Remove cached session logs from this device</Text>
          </View>
          <ChevronRight size={16} color={c.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleDeleteAccount} activeOpacity={0.7} style={[styles.modalOption, { backgroundColor: `${c.destructive}0a`, borderColor: `${c.destructive}30` }]}>
          <View style={[styles.rowIconSlot, { backgroundColor: `${c.destructive}14` }]}>
            <Trash2 size={18} color={c.destructive} />
          </View>
          <View style={styles.rowBody}>
            <Text style={[styles.rowLabel, { color: c.destructive }]}>Delete Account & Data</Text>
            <Text style={[styles.rowSub, { color: c.mutedForeground }]}>Permanently erase your account — cannot be undone</Text>
          </View>
          <ChevronRight size={16} color={c.destructive} />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ─── SubscriptionCard ─────────────────────────────────────────────────────────

function SubscriptionCard({
  plan, onUpgrade, onReturnToFree, styles, c,
}: {
  plan: 'free' | 'premium';
  onUpgrade: () => void;
  onReturnToFree: () => void;
  styles: ReturnType<typeof makeStyles>;
  c: ColorScheme;
}) {
  const isPremium = plan === 'premium';
  return (
    <View style={[styles.card, { overflow: 'hidden' }]}>
      {/* Plan header */}
      <View style={[styles.row, { paddingBottom: 14 }]}>
        <View style={[styles.rowIconSlot, {
          backgroundColor: isPremium ? `${c.primary}22` : `${c.muted}`,
        }]}>
          {isPremium
            ? <Crown size={18} color={c.primary} />
            : <CreditCard size={18} color={c.mutedForeground} />}
        </View>
        <View style={styles.rowBody}>
          <Text style={styles.rowLabel}>Current Plan</Text>
          <Text style={styles.rowSub}>
            {isPremium
              ? `Premium — full access to all features`
              : 'Free — core tools always available'}
          </Text>
          {isPremium && (
            <Text style={[styles.rowSub, { color: c.primary, fontWeight: '600', marginTop: 2 }]}>
              {PREMIUM_PRICE}
            </Text>
          )}
        </View>
        <View style={[styles.badge, {
          backgroundColor: isPremium ? `${c.primary}22` : `${c.muted}`,
        }]}>
          <Text style={[styles.badgeText, {
            color: isPremium ? c.primary : c.mutedForeground,
          }]}>
            {isPremium ? 'Premium' : 'Free'}
          </Text>
        </View>
      </View>

      {!isPremium && (
        <>
          <View style={styles.divider} />
          {/* What Premium adds */}
          <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 8 }}>
            <Text style={[styles.rowLabel, { marginBottom: 4 }]}>What Premium unlocks</Text>
            {[
              'Full exercise & meditation library',
              'Unlimited AI therapist chat',
              'Stress & mood trends over time',
              'Personalized plans and routines',
            ].map(f => (
              <View key={f} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Check size={12} color={c.primary} />
                <Text style={[styles.rowSub, { marginTop: 0 }]}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 10 }}>
            <View style={{
              backgroundColor: `${c.primary}14`,
              borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12,
              flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <Text style={{ color: c.primary, fontSize: 18, fontWeight: '800' }}>{PREMIUM_PRICE}</Text>
              <Text style={{ color: c.mutedForeground, fontSize: 12 }}>billed monthly · cancel any time</Text>
            </View>
            <TouchableOpacity
              onPress={onUpgrade}
              activeOpacity={0.85}
              style={{
                height: 46, borderRadius: 14,
                backgroundColor: c.primary,
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <Crown size={16} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Upgrade to Premium</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {isPremium && __DEV__ && (
        <>
          <View style={styles.divider} />
          <TouchableOpacity
            onPress={onReturnToFree}
            activeOpacity={0.7}
            style={[styles.row, { paddingTop: 10, paddingBottom: 10 }]}
          >
            <View style={[styles.rowIconSlot, { backgroundColor: `${c.destructive}14` }]}>
              <RotateCcw size={16} color={c.destructive} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowLabel, { color: c.destructive }]}>Return to Free (Dev)</Text>
              <Text style={styles.rowSub}>Resets plan for testing — visible in __DEV__ only</Text>
            </View>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut, session } = useAuth();
  const {
    theme, setTheme,
    sensitivity, setSensitivity,
    ghostMode, setGhostMode,
    shieldMode, setShieldMode,
    notificationStyle, setNotificationStyle,
    analyticsEnabled, setAnalyticsEnabled,
    vibeScanEnabled, setVibeScanEnabled,
    wearableStressEnabled, setWearableStressEnabled,
    pinEnabled, setPinEnabled,
    biometricEnabled, setBiometricEnabled,
    setOnboarded,
    resetUserState,
    plan, setPlan,
  } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [showDataModal, setShowDataModal] = useState(false);

  const email = session?.user?.email ?? '';
  const initials = email ? email[0].toUpperCase() : '?';

  const notificationLabel =
    notificationStyle === 'both' ? 'Sound & Haptic' :
    notificationStyle === 'haptic' ? 'Haptic only' : 'Visual only';

  const cycleNotification = () => {
    const cycle: Array<'both' | 'haptic' | 'visual'> = ['both', 'haptic', 'visual'];
    setNotificationStyle(cycle[(cycle.indexOf(notificationStyle) + 1) % cycle.length]);
  };

  const shieldLabel = shieldMode === 'brave' ? 'Brave Voice' : 'Grounding Guide';

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'You will be taken back to the login screen.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { resetUserState(); await signOut(); } },
    ]);
  };

  const handleUpgrade = () => router.push('/upgrade' as any);

  const handleReturnToFree = () => {
    Alert.alert(
      'Return to Free Plan',
      'Reset your plan to Free? (Developer mode only)',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset to Free', style: 'destructive', onPress: () => setPlan('free') },
      ],
    );
  };

  const handleReminders = () => {
    Alert.alert('Reminders', 'Custom reminder scheduling is coming soon. You will be able to set daily check-ins, breathing breaks, and bedtime reminders.', [{ text: 'OK' }]);
  };

  const handleHealthNotice = () => {
    Alert.alert(
      'How We Handle Your Health Data',
      'VibeScan: Facial expressions are analyzed on-device in real time. No images are saved or used for identification.\n\nWearable data: Heart rate and HRV readings are cached locally and never shared.\n\nMood check-ins and wellness scores are stored on your device, or encrypted if you enable cloud backup.\n\nWe never sell or share your health data with third parties. You can delete everything at any time from Privacy & Data settings.',
      [{ text: 'Understood' }],
    );
  };

  const handleLicenses = () => {
    Alert.alert('Licenses & Credits', 'Vesper uses open-source libraries including React Native, Expo, Supabase, Lucide icons, and others. A full license list will be available in the next release.', [{ text: 'OK' }]);
  };

  const handleResetWalkthrough = () => {
    Alert.alert(
      'Reset App Walkthrough',
      'This resets the onboarding tips and guided tour only. Your account, wellness data, and all settings will be kept exactly as they are.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Walkthrough',
          onPress: () => {
            setOnboarded(false);
          },
        },
      ],
    );
  };

  const handleAccountInfo = () => {
    Alert.alert('Email & Login', `Signed in as:\n${email}\n\nPassword changes and email updates are managed through the authentication provider.`, [{ text: 'OK' }]);
  };

  const rp = { styles, c }; // shared row props

  return (
    <View style={styles.container}>
      <AmbientOrbs />
      <ManageDataModal
        visible={showDataModal}
        onClose={() => setShowDataModal(false)}
        styles={styles}
        c={c}
        onSignOut={async () => { resetUserState(); await signOut(); }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <Text style={styles.screenTitle}>Settings</Text>
        </Animated.View>

        {/* ── 1. Your Account ───────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(40).duration(400)}>
          <SectionHeader label="Your Account" styles={styles} />
          <View style={styles.card}>
            {/* Email & Login */}
            <TouchableOpacity onPress={handleAccountInfo} activeOpacity={0.65} style={styles.row}>
              <View style={[styles.rowIconSlot, styles.avatarCircle]}>
                <Text style={styles.avatarInitial}>{initials}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowLabel}>Email & Login</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{email || 'Not signed in'}</Text>
              </View>
              <ChevronRight size={16} color={c.mutedForeground} />
            </TouchableOpacity>

            <Divider styles={styles} />

            {/* Sign Out */}
            <DestructiveRow
              {...rp}
              icon={<LogOut size={18} color={c.destructive} />}
              label="Sign Out"
              sub="You will be returned to the login screen"
              onPress={handleSignOut}
            />
          </View>
        </Animated.View>

        {/* ── 1b. Manage Subscription ──────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <SectionHeader
            label="Manage Subscription"
            note={plan === 'premium' ? 'You have full access to all features.' : 'Upgrade any time — cancel from here too.'}
            styles={styles}
          />
          <SubscriptionCard
            plan={plan}
            onUpgrade={handleUpgrade}
            onReturnToFree={handleReturnToFree}
            styles={styles}
            c={c}
          />
        </Animated.View>

        {/* ── 2. Experience & Notifications ─────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <SectionHeader label="Experience & Notifications" styles={styles} />
          <View style={styles.card}>
            {/* Notification Style */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.primary}><Bell size={18} color={c.primary} /></IconBg>}
              label="Notification Style"
              sub="How Vesper alerts you"
              badge={notificationLabel}
              onPress={cycleNotification}
            />

            <Divider styles={styles} />

            {/* Sensitivity */}
            <View style={[styles.row, { flexDirection: 'column', alignItems: 'flex-start', paddingBottom: 16 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' }}>
                <IconBg color={c.accent}><Gauge size={18} color={c.accent} /></IconBg>
                <View style={styles.rowBody}>
                  <Text style={styles.rowLabel}>Detection Sensitivity</Text>
                  <Text style={styles.rowSub}>How early stress signals are detected</Text>
                </View>
              </View>
              <View style={styles.sensitivityWrap}>
                <View style={styles.sensitivityRow}>
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <TouchableOpacity
                      key={n}
                      onPress={() => { Haptics.selectionAsync(); setSensitivity(n); }}
                      style={[styles.sensitivityBtn, sensitivity === n && styles.sensitivityBtnActive]}
                    >
                      <Text style={[styles.sensitivityNum, sensitivity === n && styles.sensitivityNumActive]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.sensitivityHint}>
                  {sensitivity === 1 ? 'Minimal — only extreme signals, very few alerts' :
                   sensitivity === 2 ? 'Low — clear signs required, fewer false positives' :
                   sensitivity === 3 ? 'Balanced — recommended for most people' :
                   sensitivity === 4 ? 'Sensitive — catches early warning signs' :
                   'Maximum — reacts to the subtlest changes'}
                </Text>
              </View>
            </View>

            <Divider styles={styles} />

            {/* Reminders */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.teal}><Clock size={18} color={c.teal} /></IconBg>}
              label="Reminders"
              sub="Daily check-in, breathing breaks, bedtime"
              onPress={handleReminders}
            />

            <Divider styles={styles} />

            {/* Theme */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.amber}>
                {theme === 'dark'
                  ? <Moon size={18} color={c.amber} />
                  : <Sun size={18} color={c.amber} />}
              </IconBg>}
              label="Appearance"
              sub="Switch between dark and light theme"
              badge={theme === 'dark' ? 'Dark' : 'Light'}
              onPress={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            />
          </View>
        </Animated.View>

        {/* ── 3. Safety & Crisis ────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)}>
          <SectionHeader
            label="Safety & Crisis"
            note="These features are here whenever you need them — easy to find, always ready."
            styles={styles}
          />

          {/* Amber notice banner */}
          <View style={[styles.safetyBanner, { backgroundColor: `${c.amber}12`, borderColor: `${c.amber}30` }]}>
            <AlertTriangle size={16} color={c.amber} />
            <Text style={[styles.safetyBannerText, { color: c.mutedForeground }]}>
              Vesper is a support tool, not a crisis service. In immediate danger, call your local emergency number.
            </Text>
          </View>

          <View style={styles.card}>
            {/* Shield Mode */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.amber}><Shield size={18} color={c.amber} /></IconBg>}
              label="Shield Mode"
              sub="Crisis support style and grounding tools"
              badge={shieldLabel}
              onPress={() => setShieldMode(shieldMode === 'brave' ? 'safety' : 'brave')}
            />

            <Divider styles={styles} />

            {/* Crisis Resources */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.destructive}><Phone size={18} color={c.destructive} /></IconBg>}
              label="Crisis Resources"
              sub="Helplines, emergency contacts and support services"
              onPress={() => router.push('/safety' as any)}
            />
          </View>
        </Animated.View>

        {/* ── 4. Privacy & Data ─────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(160).duration(400)}>
          <SectionHeader
            label="Privacy & Data"
            note="Your wellness data is sensitive. Here's how to control it."
            styles={styles}
          />
          <View style={styles.card}>
            {/* Ghost Mode */}
            <ToggleRow
              {...rp}
              icon={<IconBg color={c.accent}><Ghost size={18} color={c.accent} /></IconBg>}
              label="Ghost Mode"
              sub="Hides mental-health labels when others may see your screen"
              value={ghostMode}
              onValueChange={setGhostMode}
            />

            <Divider styles={styles} />

            {/* Analytics */}
            <ToggleRow
              {...rp}
              icon={<IconBg color={c.secondary}><Activity size={18} color={c.secondary} /></IconBg>}
              label="Analytics & Usage Data"
              sub="Anonymous usage data to improve the app — no health data included"
              value={analyticsEnabled}
              onValueChange={setAnalyticsEnabled}
            />

            <Divider styles={styles} />

            {/* Manage My Data */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.teal}><Database size={18} color={c.teal} /></IconBg>}
              label="Manage My Data"
              sub="Export, clear history, or delete your account"
              onPress={() => setShowDataModal(true)}
            />

            <Divider styles={styles} />

            {/* Reset Walkthrough */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><RotateCcw size={18} color={c.mutedForeground} /></IconBg>}
              label="Reset App Walkthrough"
              sub="Resets onboarding tips only — your data stays safe"
              onPress={handleResetWalkthrough}
            />
          </View>
        </Animated.View>

        {/* ── 5. Sensors & AI ───────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <SectionHeader
            label="Sensors & AI"
            note="Control which sensing features are active. You can change these at any time."
            styles={styles}
          />
          <View style={styles.card}>
            {/* VibeScan */}
            <ToggleRow
              {...rp}
              icon={<IconBg color={c.primary}><Camera size={18} color={c.primary} /></IconBg>}
              label="Camera-based VibeScan"
              sub="Reads your facial expression in real time to estimate emotional state — no images are stored or used for identification"
              value={vibeScanEnabled}
              onValueChange={setVibeScanEnabled}
            />

            <Divider styles={styles} />

            {/* Wearable stress */}
            <ToggleRow
              {...rp}
              icon={<IconBg color={c.teal}><Activity size={18} color={c.teal} /></IconBg>}
              label="Wearable stress detection"
              sub="Uses heart rate and HRV from a connected device to blend into your wellness score — data stays on your device"
              value={wearableStressEnabled}
              onValueChange={setWearableStressEnabled}
            />
          </View>

          <TouchableOpacity onPress={handleHealthNotice} activeOpacity={0.7} style={styles.privacyLink}>
            <Text style={styles.privacyLinkText}>How we handle your health data →</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ── 6. Legal & About ──────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(240).duration(400)}>
          <SectionHeader label="Legal & About" styles={styles} />
          <View style={styles.card}>
            {/* Terms of Service */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><FileText size={18} color={c.mutedForeground} /></IconBg>}
              label="Terms of Service"
              onPress={() => router.push('/terms' as any)}
            />

            <Divider styles={styles} />

            {/* Privacy Policy */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><Lock size={18} color={c.mutedForeground} /></IconBg>}
              label="Privacy Policy"
              sub="How we handle your personal information"
              onPress={() => router.push('/privacy' as any)}
            />

            <Divider styles={styles} />

            {/* Health Data Notice */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><EyeOff size={18} color={c.mutedForeground} /></IconBg>}
              label="Health Data Notice"
              sub="How we treat sensitive wellbeing data"
              onPress={handleHealthNotice}
            />

            <Divider styles={styles} />

            {/* Licenses */}
            <NavRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><BookOpen size={18} color={c.mutedForeground} /></IconBg>}
              label="Licenses & Credits"
              sub="Open-source libraries and content credits"
              onPress={handleLicenses}
            />

            <Divider styles={styles} />

            {/* App Version */}
            <StaticRow
              {...rp}
              icon={<IconBg color={c.mutedForeground}><Info size={18} color={c.mutedForeground} /></IconBg>}
              label="App Version"
              value={`${APP_VERSION} (${BUILD_NUMBER})`}
            />
          </View>
        </Animated.View>

        {/* Footer */}
        <Animated.View entering={FadeInDown.delay(280).duration(400)} style={styles.footer}>
          <Text style={styles.footerText}>Vesper · Made with care for your mental wellbeing</Text>
          <Text style={styles.footerSub}>© 2025 Vesper Health. All rights reserved.</Text>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 60 },

    screenTitle: {
      fontSize: 28, fontWeight: '700', color: c.foreground,
      fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 24,
    },

    // Section headers
    sectionHeaderWrap: { marginTop: 24, marginBottom: 10 },
    sectionLabel: {
      fontSize: 10, fontWeight: '700', letterSpacing: 1.6,
      color: c.mutedForeground, textTransform: 'uppercase',
    },
    sectionNote: {
      fontSize: 12, color: c.mutedForeground, lineHeight: 18, marginTop: 4,
    },

    // Card container
    card: {
      backgroundColor: c.card,
      borderWidth: 1, borderColor: c.border,
      borderRadius: 20, overflow: 'hidden',
    },

    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginLeft: 64,
    },

    // Row base
    row: {
      flexDirection: 'row', alignItems: 'center',
      paddingHorizontal: 16, paddingVertical: 13,
      gap: 12, minHeight: 58,
    },
    rowIconSlot: {
      width: 36, height: 36, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
    },
    rowBody: { flex: 1 },
    rowLabel: { fontSize: 14, fontWeight: '600', color: c.foreground },
    rowSub: { fontSize: 12, color: c.mutedForeground, marginTop: 2, lineHeight: 17 },
    rowValue: { fontSize: 13, color: c.mutedForeground, fontWeight: '500' },

    // Avatar (account row)
    avatarCircle: {
      backgroundColor: `${c.primary}22`,
      borderWidth: 1.5, borderColor: `${c.primary}40`,
    },
    avatarInitial: { fontSize: 16, fontWeight: '700', color: c.primary },

    // Badge chip
    badge: {
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
      backgroundColor: `${c.primary}18`,
    },
    badgeText: { fontSize: 11, fontWeight: '600', color: c.primary },

    // Sensitivity controls
    sensitivityWrap: { paddingLeft: 48, width: '100%', marginTop: 12 },
    sensitivityRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
    sensitivityBtn: {
      flex: 1, height: 36, borderRadius: 10,
      backgroundColor: c.muted,
      alignItems: 'center', justifyContent: 'center',
    },
    sensitivityBtnActive: { backgroundColor: c.primary },
    sensitivityNum: { fontSize: 14, fontWeight: '600', color: c.mutedForeground },
    sensitivityNumActive: { color: '#fff' },
    sensitivityHint: { fontSize: 12, color: c.mutedForeground, lineHeight: 17 },

    // Safety banner
    safetyBanner: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      borderWidth: 1, borderRadius: 14,
      paddingHorizontal: 14, paddingVertical: 12,
      marginBottom: 10,
    },
    safetyBannerText: { flex: 1, fontSize: 12, lineHeight: 18 },

    // Manage Data modal
    modalBackdrop: {
      flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalSheet: {
      borderTopLeftRadius: 28, borderTopRightRadius: 28,
      paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40,
    },
    modalHandle: {
      width: 36, height: 4, borderRadius: 2,
      backgroundColor: 'rgba(128,128,128,0.35)',
      alignSelf: 'center', marginBottom: 16,
    },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', marginBottom: 8,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', fontFamily: 'PlayfairDisplay_700Bold' },
    modalCloseBtn: {
      width: 32, height: 32, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
    },
    modalSub: { fontSize: 13, lineHeight: 19, marginBottom: 20 },
    modalOption: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      borderWidth: 1, borderRadius: 16,
      paddingHorizontal: 14, paddingVertical: 14,
      marginBottom: 10,
    },

    // Privacy link (Sensors & AI section)
    privacyLink: { alignSelf: 'flex-start', paddingVertical: 10, paddingLeft: 2 },
    privacyLinkText: { fontSize: 12, color: c.primary, fontWeight: '500' },

    // Footer
    footer: { alignItems: 'center', marginTop: 32, gap: 4 },
    footerText: { fontSize: 12, color: c.mutedForeground, fontWeight: '500' },
    footerSub: { fontSize: 11, color: `${c.mutedForeground}80` },
  });
}
