import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Home, Anchor, MessageCircle, Grid2X2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from 'nativewind';
import { dark, light } from '../theme/colors';
import { useAppState } from '../lib/app-state';

const TABS = [
  { name: 'index',     label: 'Home',      ghostLabel: 'Home',     Icon: Home },
  { name: 'anchor',    label: 'Anchor',    ghostLabel: 'Tasks',    Icon: Anchor },
  { name: 'tools',     label: 'Tools',     ghostLabel: 'Wellness', Icon: Grid2X2 },
  { name: 'therapist', label: 'Therapist', ghostLabel: 'Chat',     Icon: MessageCircle },
];

export function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = colorScheme === 'dark' ? dark : light;
  const { ghostMode } = useAppState();

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 8, backgroundColor: colors.card, borderTopColor: colors.border }]}>
      {TABS.map((tab, index) => {
        const isActive = state.index === index;
        const { Icon } = tab;

        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.tab}
            onPress={() => navigation.navigate(tab.name)}
            activeOpacity={0.7}
          >
            <Icon
              size={22}
              color={isActive ? colors.primary : colors.mutedForeground}
              strokeWidth={isActive ? 2.5 : 1.8}
            />
            <Text style={[styles.label, { color: isActive ? colors.primary : colors.mutedForeground }]}>
              {ghostMode ? tab.ghostLabel : tab.label}
            </Text>
            {isActive && <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 10,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    position: 'relative',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
});
