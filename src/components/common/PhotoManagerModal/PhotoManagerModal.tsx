import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { styles } from './PhotoManagerModal.styles';

type Props = {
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
  visible,
  title,
  description,
  busy = false,
  hasPhoto,
  onChoose,
  onRemove,
  onClose,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="image-outline" size={26} color={colors.primary} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>

          <Pressable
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
          </Pressable>

          {hasPhoto ? (
            <Pressable
              onPress={onRemove}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${title}`}
              style={({ pressed }) => [
                styles.removeButton,
                busy && styles.buttonDisabled,
                pressed && !busy && styles.buttonPressed,
              ]}
            >
              <Text style={styles.removeButtonText}>Remove Photo</Text>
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
        </View>
      </View>
    </Modal>
  );
}
