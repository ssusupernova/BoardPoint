import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { getAuthState } from '@/services/auth';
import { type PhotoKind, refreshPhoto, removeAvatar, removeCover, uploadAvatar, uploadCover, useAvatarUrl, useCoverUrl } from '@/services/avatar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { styles } from './PhotoManagerModal.styles';

type Props = {
  error?: string | null;
  confirming?: boolean;
  visible: boolean;
  title: string;
  description: string;
  busy?: boolean;
  hasPhoto: boolean;
  onChoose: () => void;
  onRemove: () => void;
  onClose: () => void;
};

/** Shared photo-selection sheet for profile photos and cover photos. */
export function PhotoManagerModal({
  error,
  confirming,
  visible,
  title,
  description,
  busy = false,
  hasPhoto,
  onChoose,
  onRemove,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => { if (!busy) onClose(); }}
    >
      <View style={[styles.backdrop, { paddingTop: 24 + insets.top, paddingBottom: 24 + insets.bottom }]}>
        <Pressable disabled={busy} style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Dismiss photo options" />
        <ScrollView style={styles.card} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.iconCircle}>
            <Ionicons name="image-outline" size={26} color={colors.primary} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{confirming ? `Remove your ${title.toLowerCase()}?` : description}</Text>
          {error && <Text accessibilityRole="alert" style={styles.removeButtonText}>{error}</Text>}

          {!confirming && <Pressable
            onPress={onChoose}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={hasPhoto ? `Replace ${title}` : `Choose ${title}`}
            style={({ pressed }) => [
              styles.primaryButton,
              busy && styles.buttonDisabled,
              pressed && !busy && styles.buttonPressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {hasPhoto ? 'Replace Photo' : 'Choose Photo'}
              </Text>
            )}
          </Pressable>}

          {hasPhoto ? (
            <Pressable
              onPress={onRemove}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={`${confirming ? 'Confirm removal of' : 'Remove'} ${title}`}
              style={({ pressed }) => [
                styles.removeButton,
                busy && styles.buttonDisabled,
                pressed && !busy && styles.buttonPressed,
              ]}
            >
              <Text style={styles.removeButtonText}>{confirming ? 'Confirm removal' : 'Remove Photo'}</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onClose}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

export function usePhotoManager(owner: string | null) {
  const avatar = useAvatarUrl(owner);
  const cover = useCoverUrl(owner);
  const [target, setTarget] = useState<PhotoKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const current = target === 'avatar' ? avatar : cover;
  function open(kind: PhotoKind | null) {
    if (lock.current) return;
    Keyboard.dismiss();
    setConfirming(false);
    setError(null);
    setTarget(kind);
    if (kind && owner && (kind === 'avatar' ? avatar : cover).error) void refreshPhoto(kind,owner);
  }
  async function run(remove: boolean) {
    if (!target || !owner || lock.current || owner !== getAuthState().session?.user.id) return;
    if (remove && !confirming) { setConfirming(true); return; }
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      if (remove) {
        await (target === 'avatar' ? removeAvatar(owner) : removeCover(owner));
      } else {
        // Web must invoke the picker during the original user gesture.
        if (Platform.OS !== 'web' && !(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted) {
          throw new Error('Allow access to your photos and try again.');
        }
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true,
          aspect: target === 'avatar' ? [1,1] : [2,1], quality: 0.8, base64: true });
        if (result.canceled) return;
        const asset = result.assets[0];
        if (!asset?.base64) throw new Error('Could not read that image. Choose another photo.');
        const upload = target === 'avatar' ? uploadAvatar : uploadCover;
        await upload({ base64: asset.base64, mimeType: asset.mimeType },owner);
      }
      setTarget(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this photo. Please retry.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const modal = target && <PhotoManagerModal visible title={target === 'avatar' ? 'Profile Photo' : 'Cover Photo'}
    description={target === 'avatar' ? 'Choose a clear square photo for your profile.' : 'Choose a landscape photo for your cover.'}
    confirming={confirming} error={error || current.error} busy={busy || current.loading} hasPhoto={!!current.path}
    onChoose={() => void run(false)} onRemove={() => void run(true)} onClose={() => open(null)} />;
  return { avatar, cover, open, modal, busy };
}
