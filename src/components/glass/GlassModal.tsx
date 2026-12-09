import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassCard } from './GlassCard';
import { radii, spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  cardStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Frosted translucent modal sheet wrapper with backdrop dismissal. */
export function GlassModal({
  visible,
  onClose,
  children,
  cardStyle,
  accessibilityLabel = 'Close dialog',
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={accessibilityLabel}>
        <Pressable onPress={() => {}} style={styles.cardWrap}>
          <GlassCard blur intensity={34} tone="strong" radius={radii.xxl} style={[styles.card, cardStyle]}>
            <View accessibilityViewIsModal>{children}</View>
          </GlassCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 52, 37, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 400,
  },
  card: {
    padding: spacing.lg,
  },
});
