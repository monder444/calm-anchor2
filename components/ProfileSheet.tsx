import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal,
  StyleSheet, Image, ActivityIndicator, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { dark } from '../theme/colors';
import { GlassCard } from './ui/GlassCard';
import { useProfile } from '../hooks/use-profile';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/use-auth';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function ProfileSheet({ visible, onClose }: Props) {
  const { session } = useAuth();
  const { displayName, avatarUrl, initials, refetch } = useProfile();
  const [name, setName] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSaveName = async () => {
    if (!session?.user || !name.trim()) return;
    setSaving(true);
    await supabase.from('profiles').update({ display_name: name.trim() }).eq('user_id', session.user.id);
    await refetch();
    setSaving(false);
    onClose();
  };

  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow photo library access to change your avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });

    if (result.canceled || !result.assets[0]?.base64 || !session?.user) return;

    setUploading(true);
    try {
      const ext = result.assets[0].uri.split('.').pop() ?? 'jpg';
      const path = `${session.user.id}/avatar.${ext}`;
      const base64Data = result.assets[0].base64;
      const byteArray = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, byteArray.buffer, {
          contentType: `image/${ext}`,
          upsert: true,
        });
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('user_id', session.user.id);
      await refetch();
    } catch {
      Alert.alert('Upload failed', 'Could not save your avatar. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <GlassCard style={styles.sheet}>
          <Text style={styles.title}>Edit Profile</Text>

          <TouchableOpacity style={styles.avatarWrapper} onPress={handlePickAvatar}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.initials}>{initials}</Text>
              </View>
            )}
            {uploading && <ActivityIndicator style={styles.uploadIndicator} color={dark.primary} />}
            <Text style={styles.changeText}>Tap to change</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={dark.mutedForeground}
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveName} disabled={saving}>
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.saveBtnText}>Save Changes</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </GlassCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { margin: 12, padding: 28, borderRadius: 28, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: dark.foreground, fontFamily: 'PlayfairDisplay_700Bold', marginBottom: 4 },
  avatarWrapper: { alignItems: 'center', gap: 6 },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: dark.primary + '33', alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 28, fontWeight: '700', color: dark.primary },
  uploadIndicator: { position: 'absolute' },
  changeText: { fontSize: 12, color: dark.primary },
  label: { fontSize: 12, fontWeight: '700', color: dark.mutedForeground, letterSpacing: 0.8 },
  input: { backgroundColor: dark.muted, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: dark.foreground, fontSize: 15, borderWidth: 1, borderColor: dark.border },
  saveBtn: { backgroundColor: dark.primary, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: { alignItems: 'center', paddingVertical: 8 },
  cancelText: { color: dark.mutedForeground, fontSize: 14 },
});
