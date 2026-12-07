import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import {
  BottomNavigation,
  type RenterTab,
} from '@/components/navigation/BottomNavigation/BottomNavigation';
import { colors, fonts, spacing } from '@/theme';

type Props = {
  active: RenterTab;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

/**
 * Renter tab shell: renders the layered glass background, room for the floating
 * glass capsule bottom navigation, and optional page heading.
 */
export function RenterScreen({
  active,
  title,
  subtitle,
  children,
  scroll = true,
  contentContainerStyle,
}: Props) {
  const insets = useSafeAreaInsets();
  const bottomClearance = Math.max(insets.bottom, 12) + 86;

  return (
    <View style={styles.root}>
      <ScreenContainer
        scroll={scroll}
        contentContainerStyle={[
          { paddingBottom: bottomClearance },
          contentContainerStyle,
        ]}
      >
        {title ? (
          <View style={styles.titleBlock}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        ) : null}

        {children}
      </ScreenContainer>

      <BottomNavigation active={active} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  titleBlock: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 25,
    color: colors.textPrimary,
    letterSpacing: -0.3,
    textTransform: 'capitalize',
  },
  subtitle: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textSecondary,
  },
});
