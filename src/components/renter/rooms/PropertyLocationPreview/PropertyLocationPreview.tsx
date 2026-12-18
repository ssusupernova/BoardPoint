import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import type { GeoPoint } from '@/services/geocode';
import { colors, radii, shadows } from '@/theme';

type Props = {
  point: GeoPoint;
  title: string;
};

/** Rounded interactive native map preview for Property/Room Details. */
export function PropertyLocationPreview({ point, title }: Props) {
  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: point.latitude,
          longitude: point.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        }}
        scrollEnabled
        zoomEnabled
      >
        <Marker
          coordinate={{ latitude: point.latitude, longitude: point.longitude }}
          pinColor={colors.primary}
          title={title}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 196,
    borderRadius: radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.cream,
    ...shadows.subtle,
  },
});
