import { View, StyleSheet } from 'react-native';
import { useColorScheme } from 'nativewind';
import { dark, light } from '../../theme/colors';

export function AmbientOrbs() {
  const { colorScheme } = useColorScheme();
  const colors = colorScheme === 'dark' ? dark : light;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View
        style={[
          styles.orb,
          {
            width: 320,
            height: 320,
            top: -80,
            left: -80,
            backgroundColor: colors.orbPrimary,
            borderRadius: 160,
          },
        ]}
      />
      <View
        style={[
          styles.orb,
          {
            width: 240,
            height: 240,
            bottom: 80,
            right: -60,
            backgroundColor: colors.orbAccent,
            borderRadius: 120,
          },
        ]}
      />
      <View
        style={[
          styles.orb,
          {
            width: 180,
            height: 180,
            top: '40%',
            left: '30%',
            backgroundColor: colors.orbAmber,
            borderRadius: 90,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
  },
});
