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
import type { RenterTab } from '@/components/navigation/BottomNavigation/BottomNavigation';
import { colors, fonts, spacing } from '@/theme';
import { tabClearance } from '../FloatingBottomNavigation/FloatingBottomNavigation.styles';

type Props = {
  active: RenterTab;
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

/**
 * Renter tab shell: renders the layered glass background, room for the floating
 * glass capsule bottom navigation, and optional page heading.
 */
export function RenterScreen({
  title,
  subtitle,
  headerRight,
  children,
  scroll = true,
  contentContainerStyle,
}: Props) {
  const insets = useSafeAreaInsets();
  const requestedBottom = StyleSheet.flatten(contentContainerStyle)?.paddingBottom;
  const bottomClearance = Math.max(tabClearance(insets.bottom), typeof requestedBottom === 'number' ? requestedBottom : 0);

  return (
    <View style={styles.root}>
      <ScreenContainer
        scroll={scroll}
        contentContainerStyle={[
          contentContainerStyle,
          { paddingBottom: bottomClearance },
        ]}
      >
        {title ? (
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {headerRight ? <View style={styles.titleAction}>{headerRight}</View> : null}
          </View>
        ) : null}

        {children}
      </ScreenContainer>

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
  titleRow: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleCopy: {
    flex: 1,
  },
  titleAction: {
    paddingTop: 2,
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
