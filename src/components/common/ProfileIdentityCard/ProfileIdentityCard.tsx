import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { colors } from '@/theme';
import { styles } from './ProfileIdentityCard.styles';

type Props = {
  fullName: string;
  username?: string | null;
  avatarUri?: string | null;
  fallbackAvatarUrl?: string | null;
  coverUrl?: string | null;
  coverBusy?: boolean;
  onPressCoverCamera: () => void;
  onPressAvatarCamera: () => void;
  onPressEditProfile: () => void;
  badge?: ReactNode;
};

/**
 * Shared profile identity card used by both Renter and Landlord Profile screens.
 */
export function ProfileIdentityCard({
  fullName,
  username,
  avatarUri,
  fallbackAvatarUrl = null,
  coverUrl,
  coverBusy = false,
  onPressCoverCamera,
  onPressAvatarCamera,
  onPressEditProfile,
  badge,
}: Props) {
  const cleanUsername = (username ?? '').trim();

  return (
    <View style={styles.card}>
      <View style={styles.cover}>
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
              size={120}
              color="rgba(255, 253, 249, 0.08)"
              style={styles.coverWatermark}
            />
          </LinearGradient>
        )}
        <Pressable
          onPress={onPressCoverCamera}
          disabled={coverBusy}
          accessibilityRole="button"
          accessibilityLabel="Change cover photo"
          style={({ pressed }) => [styles.coverCamera, pressed && styles.controlPressed]}
        >
          {coverBusy ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="camera-outline" size={16} color={colors.primary} />
          )}
        </Pressable>
      </View>

      <View style={styles.avatarRow}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarRing}>
            <ProfileAvatar
              name={fullName}
              uri={avatarUri}
              avatarUrl={fallbackAvatarUrl}
              size={78}
            />
          </View>
          <Pressable
            onPress={onPressAvatarCamera}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            style={({ pressed }) => [styles.avatarCamera, pressed && styles.controlPressed]}
          >
            <Ionicons name="camera" size={14} color={colors.ivory} />
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {fullName}
        </Text>
        {cleanUsername ? (
          <Text style={styles.username} numberOfLines={1}>
            @{cleanUsername}
          </Text>
        ) : null}
        {badge ? <View style={styles.badgeWrap}>{badge}</View> : null}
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
