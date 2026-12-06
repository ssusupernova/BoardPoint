import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '@/theme';
import { styles } from './FieldFeedback.styles';

type Props = {
  error?: string;
  successText?: string;
  helperText?: string;
};

/**
 * Small message shown under a form field: an error takes priority, then a
 * success note, then neutral helper copy. Keeps every auth field consistent.
 */
export function FieldFeedback({ error, successText, helperText }: Props) {
  if (error) {
    return (
      <View style={styles.row} accessibilityRole="alert">
        <Ionicons
          name="alert-circle"
          size={14}
          color={colors.error}
          style={styles.icon}
        />
        <Text style={[styles.text, styles.error]}>{error}</Text>
      </View>
    );
  }

  if (successText) {
    return (
      <View style={styles.row}>
        <Ionicons
          name="checkmark-circle"
          size={14}
          color={colors.successText}
          style={styles.icon}
        />
        <Text style={[styles.text, styles.success]}>{successText}</Text>
      </View>
    );
  }

  if (helperText) {
    return (
      <View style={styles.row}>
        <Text style={[styles.text, styles.helper]}>{helperText}</Text>
      </View>
    );
  }

  return null;
}
