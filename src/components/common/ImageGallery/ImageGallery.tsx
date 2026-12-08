import { useState, type ReactNode } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { styles } from './ImageGallery.styles';

type Props = {
  photos: string[];
  style?: StyleProp<ViewStyle>;
  imageStyle?: ImageProps['style'];
  accessibilityLabel?: string;
  emptyLabel?: string;
  children?: ReactNode;
};

/**
 * Listing media with a tap-to-expand full-screen gallery.
 *
 * The cover image fills the caller's `style` box (so existing overlay badges can
 * sit on top as `children`). Tapping it opens a swipeable, paged viewer with a
 * close button and photo counter. Works on native and Expo Web.
 */
export function ImageGallery({
  photos,
  style,
  imageStyle,
  accessibilityLabel,
  emptyLabel = 'No photos yet',
  children,
}: Props) {
  const sources = photos.filter((uri) => Boolean(uri));
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const openGallery = () => {
    if (sources.length === 0) return;
    setIndex(0);
    setOpen(true);
  };

  return (
    <View style={style}>
      <Pressable
        onPress={openGallery}
        disabled={sources.length === 0}
        accessibilityRole={sources.length > 0 ? 'button' : 'image'}
        accessibilityLabel={
          sources.length > 0
            ? accessibilityLabel ?? `View ${sources.length} photos`
            : emptyLabel
        }
        style={styles.cover}
      >
        {sources[0] ? (
          <Image
            source={{ uri: sources[0] }}
            style={[styles.coverImage, imageStyle]}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="images-outline" size={42} color={colors.primary} />
            <Text style={styles.placeholderText}>{emptyLabel}</Text>
          </View>
        )}

        {sources.length > 1 ? (
          <View style={styles.countPill}>
            <Ionicons name="images-outline" size={12} color={colors.primary} />
            <Text style={styles.countText}>{sources.length} photos</Text>
          </View>
        ) : null}
      </Pressable>

      {children}

      <Modal
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
      >
        <View style={styles.modalRoot}>
          <FlatList
            data={sources}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(uri, photoIndex) => `${photoIndex}:${uri}`}
            initialScrollIndex={sources.length > 0 ? Math.min(index, sources.length - 1) : 0}
            getItemLayout={(_, photoIndex) => ({
              length: width,
              offset: width * photoIndex,
              index: photoIndex,
            })}
            onMomentumScrollEnd={(event) => {
              const next = Math.round(
                event.nativeEvent.contentOffset.x / Math.max(width, 1),
              );
              setIndex(Math.max(0, Math.min(next, sources.length - 1)));
            }}
            renderItem={({ item }) => (
              <View style={[styles.slide, { width }]}>
                <Image source={{ uri: item }} style={styles.fullImage} contentFit="contain" />
              </View>
            )}
          />

          <Pressable
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close photo gallery"
            hitSlop={10}
            style={({ pressed }) => [
              styles.close,
              { top: insets.top + 12 },
              pressed && styles.closePressed,
            ]}
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </Pressable>

          {sources.length > 1 ? (
            <View style={[styles.counter, { bottom: insets.bottom + 20 }]}>
              <Text style={styles.counterText}>
                {index + 1} / {sources.length}
              </Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
