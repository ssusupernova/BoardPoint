import { useRef, useState } from 'react';
import { Image, Text, View, type ViewProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MapOverlay } from '@/components/common/MapOverlay/MapOverlay';
import { GlassIconButton } from '@/components/glass';
import type { GeoPoint } from '@/services/geocode';
import { colors } from '@/theme';
import {
  MAP_TILE_SIZE,
  latToTileY,
  lonToTileX,
  tileXToLon,
  tileYToLat,
  tilesInViewport,
} from '@/utils/webMercator';
import { styles } from './LocationPickerMap.styles';

type Props = {
  point: GeoPoint;
  radiusKm: number;
  onRegionSettled: (point: GeoPoint) => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
  onRecenter?: () => void;
};

type Size = { width: number; height: number };

const MIN_ZOOM = 11;
const MAX_ZOOM = 17;

function zoomForRadius(radiusKm: number): number {
  if (radiusKm <= 1) return 14;
  if (radiusKm <= 2) return 13;
  if (radiusKm <= 3) return 13;
  if (radiusKm <= 5) return 12;
  return 11;
}

function metersPerPixel(latitude: number, zoom: number): number {
  return (156543.03392 * Math.cos((latitude * Math.PI) / 180)) / 2 ** zoom;
}

function samePoint(a: GeoPoint, b: GeoPoint): boolean {
  return Math.abs(a.latitude - b.latitude) < 1e-6 && Math.abs(a.longitude - b.longitude) < 1e-6;
}

/**
 * Web OpenStreetMap tile map: the map pans underneath a stationary center pin,
 * supports mouse/touch drag, mouse-wheel zoom, zoom/GPS glass controls, and a
 * scaled translucent sky-blue search radius circle.
 */
export function LocationPickerMap({
  point,
  radiusKm,
  onRegionSettled,
  onUseCurrentLocation,
  locating = false,
  onRecenter,
}: Props) {
  const [size, setSize] = useState<Size | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failedKeys, setFailedKeys] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [zoomOverride, setZoomOverride] = useState<{ forRadius: number; zoom: number } | null>(null);
  const [dragState, setDragState] = useState<{ base: GeoPoint; center: GeoPoint } | null>(null);

  const draggingRef = useRef(false);
  const startCenterRef = useRef(point);
  const startClientRef = useRef({ x: 0, y: 0 });
  const latestCenterRef = useRef(point);

  const zoom = zoomOverride?.forRadius === radiusKm ? zoomOverride.zoom : zoomForRadius(radiusKm);
  const viewCenter =
    dragState && samePoint(dragState.base, point) ? dragState.center : point;

  const beginDrag = (pageX: number, pageY: number) => {
    draggingRef.current = true;
    const base = viewCenter;
    startCenterRef.current = base;
    latestCenterRef.current = base;
    startClientRef.current = { x: pageX, y: pageY };
  };

  const moveDrag = (pageX: number, pageY: number) => {
    if (!draggingRef.current) return;
    const dx = pageX - startClientRef.current.x;
    const dy = pageY - startClientRef.current.y;
    const start = startCenterRef.current;
    const tileX = lonToTileX(start.longitude, zoom) - dx / MAP_TILE_SIZE;
    const tileY = latToTileY(start.latitude, zoom) - dy / MAP_TILE_SIZE;
    const next = {
      longitude: tileXToLon(tileX, zoom),
      latitude: tileYToLat(tileY, zoom),
    };
    latestCenterRef.current = next;
    setDragState({ base: point, center: next });
  };

  const endDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const settled = latestCenterRef.current;
    setDragState(null);
    onRegionSettled(settled);
  };

  const stepZoom = (delta: number) => {
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    setZoomOverride({ forRadius: radiusKm, zoom: next });
  };

  const tiles = size
    ? tilesInViewport(viewCenter, zoom, size).map((tile) => ({
        key: `${zoom}-${tile.x}-${tile.y}-${attempt}`,
        x: tile.x,
        y: tile.y,
        left: tile.left,
        top: tile.top,
      }))
    : [];

  const mpp = metersPerPixel(viewCenter.latitude, zoom);
  const radiusPx = Math.max(18, Math.round((radiusKm * 1000) / mpp));

  const retry = () => {
    setFailedKeys([]);
    setLoaded(false);
    setAttempt((value) => value + 1);
  };

  const tilesFailed = tiles.length > 0 && tiles.every((tile) => failedKeys.includes(tile.key));

  const webWheelProps = {
    onWheel: (event: { deltaY?: number; preventDefault?: () => void }) => {
      event.preventDefault?.();
      if (typeof event.deltaY !== 'number' || event.deltaY === 0) return;
      stepZoom(event.deltaY < 0 ? 1 : -1);
    },
  } as unknown as Partial<ViewProps>;

  return (
    <View
      style={styles.container}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
      onPointerDown={(event) => {
        if (event.nativeEvent.button !== 0) return;
        beginDrag(event.nativeEvent.pageX, event.nativeEvent.pageY);
      }}
      onPointerMove={(event) => moveDrag(event.nativeEvent.pageX, event.nativeEvent.pageY)}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      accessibilityLabel="Interactive map. Move the map to position your preferred search location."
      {...webWheelProps}
    >
      {tiles.map((tile) => (
        <Image
          key={tile.key}
          source={{
            uri: `https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png?v=${attempt}`,
          }}
          style={[styles.tile, { left: tile.left, top: tile.top }]}
          resizeMode="cover"
          onLoad={() => setLoaded(true)}
          onError={() =>
            setFailedKeys((prev) => (prev.includes(tile.key) ? prev : [...prev, tile.key]))
          }
        />
      ))}

      <View style={styles.radiusLayer} pointerEvents="none">
        <View
          style={[
            styles.radiusCircle,
            {
              width: radiusPx * 2,
              height: radiusPx * 2,
              borderRadius: radiusPx,
            },
          ]}
        />
      </View>

      <View style={styles.centerPinWrap} pointerEvents="none">
        <View style={styles.centerPinBadge}>
          <Ionicons name="location" size={38} color={colors.primary} />
          <View style={styles.centerPinDot} />
        </View>
      </View>

      <View
        style={styles.controlsColumn}
        onPointerDown={(event) => event.stopPropagation()}
      >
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
          onPress={() => stepZoom(1)}
          size={40}
          iconSize={19}
          accessibilityLabel="Zoom in map"
        />
        <GlassIconButton
          icon="remove"
          onPress={() => stepZoom(-1)}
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

      <Text style={styles.attribution}>© OpenStreetMap contributors</Text>

      {tilesFailed ? (
        <MapOverlay
          status="error"
          onRetry={retry}
          message="Map tiles are unavailable. Check your connection and try again."
        />
      ) : !loaded ? (
        <MapOverlay status="loading" onRetry={retry} />
      ) : null}
    </View>
  );
}
