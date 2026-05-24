import { Stack } from 'expo-router';
import { dark } from '../../theme/colors';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: dark.background },
      }}
    />
  );
}
