import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { styles } from './ProfileAvatar.styles';

type Props = {
  name: string;
  /** Optional remote avatar URL (for example from Google sign-in). */
  avatarUrl?: string | null;
  /** Diameter in px. Defaults to 44. */
  size?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Circular initials avatar (with optional photo) used in dashboard headers. */
export function ProfileAvatar({
  name,
  avatarUrl,
  size = 44,
  onPress,
  accessibilityLabel,
}: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;
  const label = initials(name);
  const content = (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? `${name} profile`}
    >
      {showImage ? (
        <Image
          source={{ uri: avatarUrl as string }}
          style={styles.image}
          contentFit="cover"
          onError={() => setFailedUrl(avatarUrl ?? null)}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{label}</Text>
      )}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `Open ${name} profile`}
      hitSlop={8}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      {content}
    </Pressable>
  );
}
