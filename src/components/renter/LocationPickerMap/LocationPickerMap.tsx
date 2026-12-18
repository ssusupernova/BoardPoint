import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle, type Region } from 'react-native-maps';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MapOverlay } from '@/components/common/MapOverlay/MapOverlay';
import { GlassIconButton } from '@/components/glass';
import type { GeoPoint } from '@/services/geocode';
import { colors } from '@/theme';
import { styles } from './LocationPickerMap.styles';

type Props = {
  point: GeoPoint;
  radiusKm: number;
  onRegionSettled: (point: GeoPoint) => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
  onRecenter?: () => void;
};

const LOAD_TIMEOUT_MS = 12000;

function deltaForRadius(radiusKm: number): number {
  if (radiusKm <= 1) return 0.024;
  if (radiusKm <= 2) return 0.044;
  if (radiusKm <= 3) return 0.064;
  if (radiusKm <= 5) return 0.105;
  return 0.205;
}

/**
 * Interactive movable native map with a stationary center pin, sky-blue search
 * radius circle, and floating glass map controls.
 */
export function LocationPickerMap({
  point,
  radiusKm,
  onRegionSettled,
  onUseCurrentLocation,
  locating = false,
  onRecenter,
}: Props) {
  const mapRef = useRef<MapView>(null);
  const lastMovedRef = useRef<GeoPoint | null>(null);
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [deltaOverride, setDeltaOverride] = useState<{ forRadius: number; delta: number } | null>(null);

  const regionDelta =
    deltaOverride?.forRadius === radiusKm ? deltaOverride.delta : deltaForRadius(radiusKm);

  useEffect(() => {
    const moved = lastMovedRef.current;
    if (
      moved &&
      Math.abs(moved.latitude - point.latitude) < 1e-6 &&
      Math.abs(moved.longitude - point.longitude) < 1e-6
    ) {
      return;
    }
    mapRef.current?.animateToRegion(
      {
        latitude: point.latitude,
        longitude: point.longitude,
        latitudeDelta: regionDelta,
        longitudeDelta: regionDelta,
      },
      320,
    );
  }, [point.latitude, point.longitude, regionDelta]);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [attempt]);

  const zoomBy = (factor: number) => {
    const next = Math.max(0.004, Math.min(0.6, regionDelta * factor));
    setDeltaOverride({ forRadius: radiusKm, delta: next });
    mapRef.current?.animateToRegion(
      {
        latitude: point.latitude,
        longitude: point.longitude,
        latitudeDelta: next,
        longitudeDelta: next,
      },
      220,
    );
  };

  const handleRegionComplete = (region: Region) => {
    setDeltaOverride({ forRadius: radiusKm, delta: region.latitudeDelta });
    const next = { latitude: region.latitude, longitude: region.longitude };
    lastMovedRef.current = next;
    onRegionSettled(next);
  };

  const retry = () => {
    setReady(false);
    setTimedOut(false);
    setAttempt((value) => value + 1);
  };

  const status = ready ? 'ready' : timedOut ? 'error' : 'loading';

  return (
    <View style={styles.container}>
      <MapView
        key={attempt}
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: point.latitude,
          longitude: point.longitude,
          latitudeDelta: regionDelta,
          longitudeDelta: regionDelta,
        }}
        showsUserLocation={false}
        onMapReady={() => setReady(true)}
        onRegionChangeComplete={handleRegionComplete}
      >
        <Circle
          center={{ latitude: point.latitude, longitude: point.longitude }}
          radius={radiusKm * 1000}
          fillColor="rgba(152, 197, 226, 0.22)"
          strokeColor="rgba(152, 197, 226, 0.90)"
          strokeWidth={2}
        />
      </MapView>

      <View style={styles.centerPinWrap} pointerEvents="none">
        <View style={styles.centerPinBadge}>
          <Ionicons name="location" size={38} color={colors.primary} />
          <View style={styles.centerPinDot} />
        </View>
      </View>

      <View style={styles.controlsColumn}>
        {onUseCurrentLocation ? (
          <GlassIconButton
            icon={locating ? 'refresh-outline' : 'locate-outline'}
            onPress={onUseCurrentLocation}
            disabled={locating}
            size={40}
            iconSize={18}
            iconColor={colors.primary}
            accessibilityLabel="Use my current location"
          />
        ) : null}
        <GlassIconButton
          icon="add"
          onPress={() => zoomBy(0.65)}
          size={40}
          iconSize={19}
          accessibilityLabel="Zoom in map"
        />
        <GlassIconButton
          icon="remove"
          onPress={() => zoomBy(1.5)}
          size={40}
          iconSize={19}
          accessibilityLabel="Zoom out map"
        />
        {onRecenter ? (
          <GlassIconButton
            icon="compass-outline"
            onPress={onRecenter}
            size={40}
            iconSize={18}
            iconColor={colors.darkBrown}
            accessibilityLabel="Recenter map to Dapitan City"
          />
        ) : null}
      </View>

      {status !== 'ready' ? (
        <MapOverlay
          status={status === 'error' ? 'error' : 'loading'}
          onRetry={retry}
          message="Check your connection, then try again."
        />
      ) : null}
    </View>
  );
}
