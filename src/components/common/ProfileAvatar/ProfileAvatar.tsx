import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { styles } from './ProfileAvatar.styles';

type Props = {
  name: string;
  /** Optional remote avatar URL (for example from Google sign-in). */
  avatarUrl?: string | null;
  /** Signed URL for an uploaded avatar. Falls back to initials when absent. */
  uri?: string | null;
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

/** Circular avatar used in dashboard headers and profile heroes. */
export function ProfileAvatar({
  name,
  avatarUrl,
  uri,
  size = 44,
  onPress,
  accessibilityLabel,
}: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const sourceUri = uri ?? avatarUrl ?? null;
  const showImage = Boolean(sourceUri) && failedUrl !== sourceUri;
  const label = initials(name);
  const content = (
    <View
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? `${name} profile`}
    >
      {showImage ? (
        <Image
          source={{ uri: sourceUri as string }}
          style={styles.image}
          contentFit="cover"
          transition={150}
          onError={() => setFailedUrl(sourceUri)}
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
