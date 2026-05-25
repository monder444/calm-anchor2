import { useColorScheme } from 'nativewind';
import { dark, light, type ColorScheme } from '../theme/colors';

export function useColors(): ColorScheme {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? dark : light;
}
