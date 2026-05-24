import { View, ViewProps, StyleSheet } from 'react-native';
import { useColorScheme } from 'nativewind';
import { dark, light } from '../../theme/colors';
import { shadows } from '../../theme/shadows';

export function GlassCard({ style, children, ...props }: ViewProps) {
  const { colorScheme } = useColorScheme();
  const colors = colorScheme === 'dark' ? dark : light;

  return (
    <View
      style={[
        {
          backgroundColor: colors.primary + '14',
          borderRadius: 24,
          borderWidth: 1,
          borderColor: colorScheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(139,92,246,0.2)',
        },
        shadows.card,
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
