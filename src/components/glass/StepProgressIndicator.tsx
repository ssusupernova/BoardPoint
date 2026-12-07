import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, fonts } from '@/theme';

type Props = {
  steps: readonly string[];
  /** Zero-based index of the active step. */
  currentStep: number;
};

/**
 * Compact 4-step horizontal progress indicator:
 * Circle — Line — Circle — Line — Circle — Line — Circle
 */
export function StepProgressIndicator({ steps, currentStep }: Props) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityValue={{ now: currentStep + 1, min: 1, max: steps.length }}>
      <View style={styles.trackRow}>
        {steps.map((label, index) => {
          const isCompleted = index < currentStep;
          const isActive = index === currentStep;
          return (
            <View key={label} style={styles.stepSegment}>
              {index > 0 ? (
                <View
                  style={[
                    styles.line,
                    index <= currentStep ? styles.lineActive : styles.lineInactive,
                  ]}
                />
              ) : null}
              <View
                style={[
                  styles.circle,
                  isCompleted && styles.circleCompleted,
                  isActive && styles.circleActive,
                  !isCompleted && !isActive && styles.circleUpcoming,
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={13} color={colors.ivory} />
                ) : (
                  <View style={[styles.dot, isActive ? styles.dotActive : styles.dotUpcoming]} />
                )}
              </View>
              {index < steps.length - 1 ? (
                <View
                  style={[
                    styles.line,
                    index < currentStep ? styles.lineActive : styles.lineInactive,
                  ]}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      <View style={styles.labelRow}>
        {steps.map((label, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          return (
            <Text
              key={label}
              numberOfLines={1}
              style={[
                styles.label,
                (isActive || isCompleted) && styles.labelActive,
              ]}
            >
              {label}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepSegment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    flex: 1,
    height: 1.5,
  },
  lineActive: {
    backgroundColor: colors.primary,
  },
  lineInactive: {
    backgroundColor: 'rgba(74, 52, 37, 0.14)',
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: {
    backgroundColor: colors.primary,
    boxShadow: '0 0 0 4px rgba(191, 126, 70, 0.18)',
  },
  circleCompleted: {
    backgroundColor: colors.primary,
  },
  circleUpcoming: {
    backgroundColor: colors.glassStrong,
    borderWidth: 1.5,
    borderColor: 'rgba(74, 52, 37, 0.22)',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: colors.ivory,
  },
  dotUpcoming: {
    backgroundColor: 'transparent',
  },
  labelRow: {
    marginTop: 6,
    flexDirection: 'row',
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  labelActive: {
    fontFamily: fonts.medium,
    color: colors.textPrimary,
  },
});
