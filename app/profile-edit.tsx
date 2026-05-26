import { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Image, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, SlideInUp } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, X, Check } from 'lucide-react-native';
import { useAppState } from '../lib/app-state';
import { useColors } from '../hooks/use-colors';
import type { ColorScheme } from '../theme/colors';

export default function ProfileEditScreen() {
  const router = useRouter();
  const { firstName, profilePhotoUri, setFirstName, setProfilePhotoUri } = useAppState();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  const [name, setName] = useState(firstName);
  const [photoUri, setPhotoUri] = useState(profilePhotoUri);

  const initials = name.trim()
    ? name.trim().split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
    : '?';

  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow access to your photo library to set a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow camera access to take a profile photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const save = () => {
    setFirstName(name.trim() || firstName);
    setProfilePhotoUri(photoUri);
    router.back();
  };

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => router.back()} />

      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'android' ? 24 : 0}
      >
        <Animated.View entering={SlideInUp.springify().damping(22).stiffness(180)} style={styles.sheet}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
              <X size={18} color={c.mutedForeground} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Avatar preview */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarWrap}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitials}>{initials}</Text>
                  </View>
                )}
                {photoUri && (
                  <TouchableOpacity
                    style={styles.clearPhoto}
                    onPress={() => setPhotoUri('')}
                    activeOpacity={0.8}
                  >
                    <X size={12} color="#fff" />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.photoActions}>
                <TouchableOpacity onPress={pickFromLibrary} activeOpacity={0.8} style={styles.photoBtn}>
                  <ImageIcon size={18} color={c.primary} />
                  <Text style={styles.photoBtnText}>Library</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={takePhoto} activeOpacity={0.8} style={styles.photoBtn}>
                  <Camera size={18} color={c.primary} />
                  <Text style={styles.photoBtnText}>Camera</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Name input */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>What should we call you?</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Nickname, first name, anything you like"
                placeholderTextColor={c.mutedForeground}
                style={styles.input}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={save}
                autoFocus={false}
              />
            </View>

            {/* Save button */}
            <TouchableOpacity onPress={save} activeOpacity={0.85} style={styles.saveBtn}>
              <Check size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

function makeStyles(c: ColorScheme) {
  return StyleSheet.create({
    overlay: {
      flex: 1, justifyContent: 'flex-end',
      backgroundColor: 'transparent',
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.55)',
    },
    sheet: {
      backgroundColor: c.card,
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      paddingHorizontal: 24,
      borderTopWidth: 1,
      borderColor: c.border,
    },
    scrollContent: {
      paddingBottom: 40,
    },
    handle: {
      width: 40, height: 4, borderRadius: 2,
      backgroundColor: c.border,
      alignSelf: 'center', marginTop: 12, marginBottom: 20,
    },
    sheetHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 28,
    },
    sheetTitle: { fontSize: 18, fontWeight: '700', color: c.foreground, fontFamily: 'PlayfairDisplay_700Bold' },
    closeBtn: {
      width: 34, height: 34, borderRadius: 10,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      alignItems: 'center', justifyContent: 'center',
    },

    avatarSection: { alignItems: 'center', gap: 20, marginBottom: 28 },
    avatarWrap: { position: 'relative' },
    avatarImg: {
      width: 96, height: 96, borderRadius: 48,
      borderWidth: 3, borderColor: 'rgba(139,92,246,0.4)',
    },
    avatarPlaceholder: {
      width: 96, height: 96, borderRadius: 48,
      backgroundColor: 'rgba(139,92,246,0.15)',
      borderWidth: 3, borderColor: 'rgba(139,92,246,0.4)',
      alignItems: 'center', justifyContent: 'center',
    },
    avatarInitials: { fontSize: 32, fontWeight: '700', color: c.primary },
    clearPhoto: {
      position: 'absolute', top: 0, right: 0,
      width: 24, height: 24, borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center', justifyContent: 'center',
    },

    photoActions: { flexDirection: 'row', gap: 12 },
    photoBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingHorizontal: 20, paddingVertical: 10,
      backgroundColor: 'rgba(139,92,246,0.1)',
      borderRadius: 14, borderWidth: 1, borderColor: 'rgba(139,92,246,0.25)',
    },
    photoBtnText: { fontSize: 14, fontWeight: '600', color: c.primary },

    inputSection: { gap: 8, marginBottom: 24 },
    inputLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: c.mutedForeground, textTransform: 'uppercase' },
    input: {
      height: 52, borderRadius: 16,
      backgroundColor: c.muted,
      borderWidth: 1, borderColor: c.border,
      paddingHorizontal: 18,
      fontSize: 16, color: c.foreground,
    },

    saveBtn: {
      height: 54, borderRadius: 16,
      backgroundColor: c.primary,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  });
}
