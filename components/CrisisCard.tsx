import { useMemo } from 'react';
import { View, Text, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

interface Props {
  onGoHome: () => void;
}

export default function CrisisCard({ onGoHome }: Props) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>You Matter</Text>
        <Text style={styles.body}>
          It sounds like you might be going through something really difficult right now.
          Please reach out — help is available 24/7.
        </Text>

        <TouchableOpacity style={styles.primaryBtn} onPress={() => Linking.openURL('tel:988')}>
          <Text style={styles.primaryBtnText}>Call or Text 988</Text>
          <Text style={styles.primaryBtnSub}>Suicide & Crisis Lifeline</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryBtn} onPress={() => Linking.openURL('sms:741741?body=HOME')}>
          <Text style={styles.secondaryBtnText}>Text HOME to 741741</Text>
          <Text style={styles.secondaryBtnSub}>Crisis Text Line</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.homeBtn} onPress={onGoHome}>
          <Text style={styles.homeBtnText}>Go Home</Text>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          This card cannot be dismissed. Please use one of the options above.
        </Text>
      </View>
    </View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    overlay: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.92)',
      zIndex: 9999,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 24,
      padding: 28,
      borderWidth: 1,
      borderColor: c.amber,
      width: '100%',
      maxWidth: 360,
    },
    title: { fontSize: 26, fontWeight: '700', color: c.amber, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 12 },
    body: { fontSize: 14, color: c.foreground, lineHeight: 22, marginBottom: 24 },
    primaryBtn: {
      backgroundColor: c.amber, borderRadius: 14, paddingVertical: 14,
      paddingHorizontal: 20, marginBottom: 12, alignItems: 'center',
    },
    primaryBtnText: { color: '#000', fontWeight: '700', fontSize: 16 },
    primaryBtnSub: { color: 'rgba(0,0,0,0.6)', fontSize: 11, marginTop: 2 },
    secondaryBtn: {
      borderWidth: 1, borderColor: c.amber, borderRadius: 14,
      paddingVertical: 12, paddingHorizontal: 20, marginBottom: 12, alignItems: 'center',
    },
    secondaryBtnText: { color: c.amber, fontWeight: '600', fontSize: 14 },
    secondaryBtnSub: { color: c.mutedForeground, fontSize: 11, marginTop: 2 },
    homeBtn: {
      borderWidth: 1, borderColor: c.border, borderRadius: 14,
      paddingVertical: 12, paddingHorizontal: 20, marginBottom: 20, alignItems: 'center',
    },
    homeBtnText: { color: c.mutedForeground, fontSize: 14 },
    disclaimer: { fontSize: 10, color: c.mutedForeground, textAlign: 'center', lineHeight: 16 },
  });
}
