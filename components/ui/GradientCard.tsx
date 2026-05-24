import { ViewProps, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { shadows } from '../../theme/shadows';

interface Props extends ViewProps {
  colors?: readonly [string, string, ...string[]];
}

export function GradientCard({ style, children, colors: gradientColors, ...props }: Props) {
  return (
    <LinearGradient
      colors={gradientColors ?? ['#8b5cf6', '#7c3aed', '#9d4edd']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 24, overflow: 'hidden' }, shadows.button, style]}
      {...(props as any)}
    >
      {children}
    </LinearGradient>
  );
}
