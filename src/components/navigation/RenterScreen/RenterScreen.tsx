
import { BrandHeader } from '@/components/common/BrandHeader/BrandHeader';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import {
  BottomNavigation,
  type RenterTab,
} from '@/components/navigation/BottomNavigation/BottomNavigation';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { colors, fonts, spacing } from '@/theme';
import { usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type Props = {
  active: RenterTab;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function RenterScreen({
  active,
  title,
  subtitle,
  children,
  scroll = true,
  contentContainerStyle,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useAuthSession();

  const isDashboard =
    active === 'home' &&
    (pathname === '/renter' || pathname === '/renter/');

  return (
    <View style={styles.root}>
      <ScreenContainer
        scroll={scroll}
        contentContainerStyle={[
          { paddingBottom: spacing.xl },
          contentContainerStyle,
        ]}
      >
        <BrandHeader
          subtitle="RENTAL ACCOUNT"
          trailing={
            session && isDashboard ? (
              <Pressable
                style={styles.profileContainer}
                onPress={() => router.push(routes.renterProfile)}
                accessibilityRole="button"
                accessibilityLabel="Open your profile"
                hitSlop={8}
              >
                <Text
                  style={styles.username}
                  numberOfLines={1}
                >
                  {session.user.username || session.user.fullName}
                </Text>

                <ProfileAvatar
                  name={session.user.fullName}
                  size={38}
                />
              </Pressable>
            ) : undefined
          }
        />

        {title ? (
          <View style={styles.titleBlock}>
            <Text style={styles.title}>{title}</Text>

            {subtitle ? (
              <Text style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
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

  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },

  username: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textPrimary,
    maxWidth: 100,
  },

  titleBlock: {
    marginTop: spacing.xl,
  },

  title: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },

  subtitle: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
});
