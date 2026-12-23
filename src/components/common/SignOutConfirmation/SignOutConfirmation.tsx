import { useState } from 'react';
import { DialogBackdrop } from '@/components/common/DialogBackdrop';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { authService } from '@/services/auth';
import { colors } from '@/theme';
import { styles } from './SignOutConfirmation.styles';

type Props = {
  hasUnsavedDraft?: boolean;
  onContinueEditing?: () => void;
  onBeforeSignOut?: () => void | Promise<void>;
};

/**
 * Shared Sign Out button and confirmation dialog for Renter and Landlord Profile.
 */
export function SignOutConfirmation({
  hasUnsavedDraft = false,
  onContinueEditing,
  onBeforeSignOut,
}: Props) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (signingOut) return;
    setError(null);
    setSigningOut(true);
    try {
      if (onBeforeSignOut) await onBeforeSignOut();
      await authService.signOut();
      setOpen(false);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Could not sign out right now. Please try again.',
      );
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => {
          setError(null);
          setOpen(true);
        }}
        disabled={signingOut}
        accessibilityRole="button"
        accessibilityLabel="Sign out of your BoardPoint account"
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
          signingOut && styles.buttonDisabled,
        ]}
      >
        {signingOut ? (
          <ActivityIndicator size="small" color={colors.error} />
        ) : (
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
        )}
        <Text style={styles.buttonText}>{signingOut ? 'Signing out...' : 'Sign Out'}</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!signingOut) setOpen(false);
        }}
      >
        <DialogBackdrop style={styles.backdrop} onDismiss={signingOut ? undefined : () => setOpen(false)}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="log-out-outline" size={24} color={colors.error} />
            </View>
            <Text style={styles.title}>
              {hasUnsavedDraft ? 'Sign out with unsaved changes?' : 'Sign out?'}
            </Text>
            <Text style={styles.description}>
              {hasUnsavedDraft
                ? 'Your profile edits have not been saved yet and will be lost if you sign out.'
                : 'Are you sure you want to sign out of your BoardPoint account?'}
            </Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.actions}>
              {hasUnsavedDraft && onContinueEditing ? (
                <Pressable
                  disabled={signingOut}
                  onPress={() => {
                    setOpen(false);
                    onContinueEditing();
                  }}
                  style={({ pressed }) => [
                    styles.continueButton,
                    pressed && styles.buttonPressed,
                    signingOut && styles.buttonDisabled,
                  ]}
                >
                  <Text style={styles.continueText}>Continue Editing</Text>
                </Pressable>
              ) : null}

              <Pressable
                disabled={signingOut}
                onPress={() => void handleConfirm()}
                style={({ pressed }) => [
                  styles.confirmButton,
                  pressed && styles.buttonPressed,
                  signingOut && styles.buttonDisabled,
                ]}
              >
                {signingOut ? (
                  <ActivityIndicator size="small" color={colors.ivory} />
                ) : (
                  <Text style={styles.confirmText}>
                    {hasUnsavedDraft ? 'Discard & Sign Out' : 'Sign Out'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                disabled={signingOut}
                onPress={() => setOpen(false)}
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.buttonPressed,
                  signingOut && styles.buttonDisabled,
                ]}
              >
                <Text style={styles.cancelText}>
                  {hasUnsavedDraft ? 'Cancel' : 'Stay Signed In'}
                </Text>
              </Pressable>
            </View>
          </View>
        </DialogBackdrop>
      </Modal>
    </>
  );
}
