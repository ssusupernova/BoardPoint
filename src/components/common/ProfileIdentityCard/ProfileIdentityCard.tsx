import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { colors } from '@/theme';
import { styles } from './ProfileIdentityCard.styles';

export type ProfileInfoItem = {
  label: string;
  value: string;
};

type Props = {
  fullName: string;
  username?: string | null;
  avatarUri?: string | null;
  fallbackAvatarUrl?: string | null;
  coverUrl?: string | null;
  coverBusy?: boolean;
  avatarBusy?: boolean;
  onPressCoverPhoto: () => void;
  onPressAvatar: () => void;
  onPressEditProfile: () => void;
  badge?: ReactNode;
  infoItems?: ProfileInfoItem[];
};

/**
 * Shared profile identity card used by both Renter and Landlord Profile screens.
 * Renders an inset rounded landscape cover with a single centered overlapping
 * circular avatar, centered identity text, compact info panel, and Edit Profile CTA.
 */
export function ProfileIdentityCard({
  fullName,
  username,
  avatarUri,
  fallbackAvatarUrl = null,
  coverUrl,
  coverBusy = false,
  avatarBusy = false,
  onPressCoverPhoto,
  onPressAvatar,
  onPressEditProfile,
  badge,
  infoItems,
}: Props) {
  const cleanUsername = (username ?? '').trim();
  const visibleInfo = (infoItems ?? []).filter((item) => item.value.trim()).slice(0, 3);

  return (
    <View style={styles.card}>
      <View style={styles.coverWrap}>
        <Pressable
          onPress={onPressCoverPhoto}
          disabled={coverBusy}
          accessibilityRole="button"
          accessibilityLabel="Change cover photo"
          style={({ pressed }) => [styles.cover, pressed && styles.controlPressed]}
        >
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <LinearGradient
              colors={['#BF7E46', '#9A5E30', '#6B4326']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.coverGradient}
            >
              <Ionicons
                name="home"
                size={112}
                color="rgba(255, 253, 249, 0.08)"
                style={styles.coverWatermark}
              />
            </LinearGradient>
          )}
          {coverBusy ? (
            <View style={styles.coverBusyOverlay} pointerEvents="none">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : <View pointerEvents="none" style={styles.coverCamera}>
            <Ionicons name="camera-outline" size={21} color={colors.darkBrown} />
          </View>}
        </Pressable>

        <Pressable
          onPress={onPressAvatar}
          disabled={avatarBusy}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          style={({ pressed }) => [styles.avatarOuter, pressed && styles.controlPressed]}
        >
          <View style={styles.avatarRing}>
            <View style={styles.avatarClip}>
              {avatarBusy ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <ProfileAvatar
                  name={fullName}
                  uri={avatarUri}
                  avatarUrl={fallbackAvatarUrl}
                  size={85}
                />
              )}
            </View>
          </View>
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.name}>
          {fullName}
        </Text>
        {cleanUsername ? (
          <Text style={styles.username} numberOfLines={1}>
            @{cleanUsername}
          </Text>
        ) : null}
        {badge ? <View style={styles.badgeWrap}>{badge}</View> : null}

        {visibleInfo.length > 0 ? (
          <View style={styles.infoPanel}>
            {visibleInfo.map((item, index) => (
              <View
                key={item.label}
                style={[
                  styles.infoCol,
                  index < visibleInfo.length - 1 && styles.infoColDivider,
                ]}
              >
                <Text style={styles.infoValue} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {item.value}
                </Text>
                <Text style={styles.infoLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.editWrap}>
          <OutlineButton
            label="Edit Profile"
            icon="create-outline"
            onPress={onPressEditProfile}
            accessibilityLabel="Edit profile"
          />
        </View>
      </View>
    </View>
  );
}
