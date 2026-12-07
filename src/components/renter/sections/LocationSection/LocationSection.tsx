import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassSearchBar } from '@/components/glass';
import { FieldError } from '@/components/renter/FieldError/FieldError';
import { LocationPickerMap } from '@/components/renter/LocationPickerMap/LocationPickerMap';
import { useCurrentLocation } from '@/hooks/useCurrentLocation';
import { RADIUS_OPTIONS, type ChecklistErrors, type ChecklistForm } from '@/services/checklist';
import {
  DAPITAN_CENTER,
  DAPITAN_CITY_LABEL,
  DAPITAN_OUTSIDE_MESSAGE,
  findNearestDapitanLocation,
  findVerifiedDapitanLocationByLabel,
  isWithinDapitanBoundary,
  searchDapitanLocations,
  type VerifiedDapitanLocation,
} from '@/services/dapitanGeography';
import { geocodeProvider, geocodingConfigured, type GeoPoint } from '@/services/geocode';
import { colors } from '@/theme';
import { styles } from './LocationSection.styles';

type Props = {
  form: ChecklistForm;
  errors: ChecklistErrors;
  onPatch: (patch: Partial<ChecklistForm>) => void;
  boundaryError?: string | null;
  onBoundaryError?: (message: string | null) => void;
};

type SuggestionItem = {
  key: string;
  name: string;
  category: string;
  label: string;
  point: GeoPoint;
};

export function LocationSection({
  form,
  errors,
  onPatch,
  boundaryError,
  onBoundaryError,
}: Props) {
  const { loading: locating, error: gpsError, getLocation } = useCurrentLocation();

  const initialPoint =
    form.originPoint && isWithinDapitanBoundary(form.originPoint)
      ? form.originPoint
      : DAPITAN_CENTER;

  const [mapPoint, setMapPoint] = useState<GeoPoint>(initialPoint);
  const [searchText, setSearchText] = useState(form.originLabel);
  const [searchFocused, setSearchFocused] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<SuggestionItem[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const lastValidPointRef = useRef<GeoPoint>(initialPoint);
  const reverseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reverseSeqRef = useRef(0);
  const searchSeqRef = useRef(0);

  const radiusKm = Number(form.radiusKm) || 3;

  useEffect(() => {
    return () => {
      if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);
    };
  }, []);

  // Optional remote autocomplete when EXPO_PUBLIC_GEOCODER_URL is configured;
  // results are filtered strictly against the verified Dapitan City polygon.
  const shouldFetchRemote = geocodingConfigured && searchText.trim().length >= 3;
  useEffect(() => {
    if (!shouldFetchRemote) return;
    const seq = ++searchSeqRef.current;
    const timer = setTimeout(() => {
      setSearchingRemote(true);
      void geocodeProvider
        .suggest(`${searchText.trim()}, Dapitan City`)
        .then((items) => {
          if (seq !== searchSeqRef.current) return;
          const verified = items
            .filter((item) => isWithinDapitanBoundary(item.point))
            .map((item, idx) => ({
              key: `remote-${idx}-${item.point.latitude}-${item.point.longitude}`,
              name: item.label,
              category: 'Dapitan City',
              label: item.label,
              point: item.point,
            }));
          setRemoteSuggestions(verified);
        })
        .catch(() => {
          if (seq === searchSeqRef.current) setRemoteSuggestions([]);
        })
        .finally(() => {
          if (seq === searchSeqRef.current) setSearchingRemote(false);
        });
    }, 320);
    return () => clearTimeout(timer);
  }, [searchText, shouldFetchRemote]);

  const activeRemoteSuggestions = shouldFetchRemote ? remoteSuggestions : [];
  const isSearchingRemote = shouldFetchRemote && searchingRemote;

  const localMatches: SuggestionItem[] = searchDapitanLocations(searchText, 6).map(
    (loc: VerifiedDapitanLocation) => ({
      key: loc.id,
      name: loc.name,
      category: loc.category,
      label: loc.label,
      point: { latitude: loc.latitude, longitude: loc.longitude },
    }),
  );

  const combinedSuggestions = (() => {
    const seen = new Set<string>();
    const out: SuggestionItem[] = [];
    for (const item of [...localMatches, ...activeRemoteSuggestions]) {
      const k = item.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(item);
      if (out.length >= 6) break;
    }
    return out;
  })();

  const applyVerifiedOrigin = (label: string, point: GeoPoint) => {
    lastValidPointRef.current = point;
    setMapPoint(point);
    setSearchText(label);
    setSearchFocused(false);
    setLocationNotice(null);
    onBoundaryError?.(null);
    onPatch({ originLabel: label, originPoint: point });
  };

  const handleSelectSuggestion = (item: SuggestionItem) => {
    if (!isWithinDapitanBoundary(item.point)) {
      onBoundaryError?.(DAPITAN_OUTSIDE_MESSAGE);
      return;
    }
    applyVerifiedOrigin(item.label, item.point);
  };

  const handleRegionSettled = (nextPoint: GeoPoint) => {
    setMapPoint(nextPoint);
    setLocationNotice(null);
    if (reverseTimerRef.current) clearTimeout(reverseTimerRef.current);

    if (!isWithinDapitanBoundary(nextPoint)) {
      reverseSeqRef.current += 1;
      setReversing(false);
      onBoundaryError?.(DAPITAN_OUTSIDE_MESSAGE);
      return;
    }

    onBoundaryError?.(null);
    lastValidPointRef.current = nextPoint;
    const seq = ++reverseSeqRef.current;

    if (geocodingConfigured) {
      setReversing(true);
      reverseTimerRef.current = setTimeout(() => {
        void geocodeProvider
          .reverse(nextPoint)
          .then((resolved) => {
            if (seq !== reverseSeqRef.current) return;
            const nearest = findNearestDapitanLocation(nextPoint);
            const fallbackLabel = nearest
              ? `Near ${nearest.location.name}, Dapitan City`
              : DAPITAN_CITY_LABEL;
            const finalLabel = resolved.trim() || fallbackLabel;
            setSearchText(finalLabel);
            onPatch({ originLabel: finalLabel, originPoint: nextPoint });
          })
          .catch(() => {
            if (seq !== reverseSeqRef.current) return;
            const nearest = findNearestDapitanLocation(nextPoint);
            const fallbackLabel = nearest
              ? `Near ${nearest.location.name}, Dapitan City`
              : DAPITAN_CITY_LABEL;
            setSearchText(fallbackLabel);
            onPatch({ originLabel: fallbackLabel, originPoint: nextPoint });
          })
          .finally(() => {
            if (seq === reverseSeqRef.current) setReversing(false);
          });
      }, 350);
      return;
    }

    // No external geocoder configured: resolve from the verified local dataset.
    reverseTimerRef.current = setTimeout(() => {
      if (seq !== reverseSeqRef.current) return;
      const nearest = findNearestDapitanLocation(nextPoint);
      const label = nearest
        ? nearest.distanceKm < 0.25
          ? nearest.location.label
          : `Near ${nearest.location.name}, Dapitan City`
        : DAPITAN_CITY_LABEL;
      setSearchText(label);
      onPatch({ originLabel: label, originPoint: nextPoint });
    }, 250);
  };

  const handleUseLocation = async () => {
    setLocationNotice(null);
    const point = await getLocation();
    if (!point) return;

    if (!isWithinDapitanBoundary(point)) {
      setMapPoint(lastValidPointRef.current);
      setLocationNotice(
        `${DAPITAN_OUTSIDE_MESSAGE} Your previous search origin was kept.`,
      );
      return;
    }

    handleRegionSettled(point);
  };

  const handleRecenterDapitan = () => {
    const target = findNearestDapitanLocation(DAPITAN_CENTER);
    const label = target ? target.location.label : DAPITAN_CITY_LABEL;
    applyVerifiedOrigin(label, DAPITAN_CENTER);
  };

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    setLocationNotice(null);
    setSearchFocused(true);
    if (!text.trim()) {
      onPatch({ originLabel: '' });
      return;
    }
    const exact = findVerifiedDapitanLocationByLabel(text);
    if (exact) {
      applyVerifiedOrigin(exact.label, {
        latitude: exact.latitude,
        longitude: exact.longitude,
      });
    } else {
      onPatch({ originLabel: text });
    }
  };

  const showSuggestions =
    searchFocused &&
    (searchText.trim().length > 0 || !form.originLabel.trim());

  const activePointInside = isWithinDapitanBoundary(mapPoint);

  return (
    <View>
      <View style={styles.cityCard}>
        <View style={styles.cityLeft}>
          <View style={styles.cityIconWrap}>
            <Ionicons name="business-outline" size={18} color={colors.infoText} />
          </View>
          <View style={styles.selectedCopy}>
            <Text style={styles.cityLabel}>City</Text>
            <Text style={styles.cityValue}>{DAPITAN_CITY_LABEL}</Text>
          </View>
        </View>
        <View style={styles.lockedPill}>
          <Ionicons name="lock-closed-outline" size={12} color={colors.textSecondary} />
          <Text style={styles.lockedText}>Supported area</Text>
        </View>
      </View>

      <View style={styles.searchBlock}>
        <Text style={styles.fieldLabel}>Barangay or landmark</Text>
        <GlassSearchBar
          value={searchText}
          onChangeText={handleSearchChange}
          onFocus={() => setSearchFocused(true)}
          placeholder="Search barangay or landmark"
          accessibilityLabel="Search barangay or landmark in Dapitan City"
        />
        <FieldError error={errors.originLabel} />

        {showSuggestions ? (
          <View style={styles.suggestionsCard}>
            {isSearchingRemote ? (
              <View style={styles.suggestionStatus}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.suggestionStatusText}>Searching Dapitan City places…</Text>
              </View>
            ) : combinedSuggestions.length === 0 ? (
              <View style={styles.suggestionStatus}>
                <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.suggestionStatusText}>
                  No verified barangays or landmarks in Dapitan City matched that search.
                </Text>
              </View>
            ) : (
              combinedSuggestions.map((item, idx) => (
                <View key={item.key}>
                  <Pressable
                    onPress={() => handleSelectSuggestion(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${item.label}`}
                    style={({ pressed }) => [
                      styles.suggestionRow,
                      pressed && styles.suggestionRowPressed,
                    ]}
                  >
                    <Ionicons name="location-outline" size={18} color={colors.primary} />
                    <View style={styles.suggestionCopy}>
                      <Text style={styles.suggestionName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.suggestionMeta} numberOfLines={1}>
                        {item.category} · Dapitan City
                      </Text>
                    </View>
                    <Ionicons name="arrow-up-outline" size={15} color={colors.textSecondary} />
                  </Pressable>
                  {idx < combinedSuggestions.length - 1 ? (
                    <View style={styles.suggestionDivider} />
                  ) : null}
                </View>
              ))
            )}
          </View>
        ) : null}
      </View>

      <View style={styles.radiusHeader}>
        <Text style={styles.fieldLabel}>Search radius</Text>
        <View style={styles.radiusValuePill}>
          <Text style={styles.radiusValueText}>Within {form.radiusKm} km</Text>
        </View>
      </View>
      <View style={styles.radiusRow}>
        {RADIUS_OPTIONS.map((option) => {
          const active = form.radiusKm === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onPatch({ radiusKm: option.value })}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={option.label}
              style={[styles.radiusChip, active && styles.radiusChipActive]}
            >
              <Text style={[styles.radiusChipText, active && styles.radiusChipTextActive]}>
                {option.value} km
              </Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError error={errors.radiusKm} />

      <View style={styles.mapWrap}>
        <LocationPickerMap
          point={mapPoint}
          radiusKm={radiusKm}
          onRegionSettled={handleRegionSettled}
          onUseCurrentLocation={() => void handleUseLocation()}
          locating={locating}
          onRecenter={handleRecenterDapitan}
        />
        <Text style={styles.mapHint}>
          Move the map to position your preferred search location.
        </Text>
      </View>

      <FieldError error={gpsError ?? locationNotice ?? undefined} />

      <View
        style={[
          styles.selectedCard,
          (!activePointInside || boundaryError) && styles.selectedCardError,
        ]}
      >
        <Ionicons
          name={activePointInside && !boundaryError ? 'checkmark-circle' : 'alert-circle'}
          size={20}
          color={activePointInside && !boundaryError ? colors.infoText : colors.error}
        />
        <View style={styles.selectedCopy}>
          <Text style={styles.selectedTitle} numberOfLines={2}>
            {!activePointInside || boundaryError
              ? boundaryError ?? DAPITAN_OUTSIDE_MESSAGE
              : reversing
                ? 'Updating selected location…'
                : form.originLabel.trim() || 'Move the map or pick a Dapitan City landmark'}
          </Text>
          <Text style={styles.selectedSub}>
            {activePointInside
              ? `${mapPoint.latitude.toFixed(5)}, ${mapPoint.longitude.toFixed(5)} · ${
                  geocodingConfigured ? 'Verified area' : 'Resolved via verified OSM Dapitan dataset'
                }`
              : 'Outside Dapitan City administrative boundary'}
          </Text>
        </View>
        {!activePointInside || boundaryError ? (
          <Pressable
            onPress={handleRecenterDapitan}
            accessibilityRole="button"
            accessibilityLabel="Return to Dapitan City"
            style={styles.returnButton}
          >
            <Text style={styles.returnButtonText}>Return</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
