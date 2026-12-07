/**
 * Verified geographic data and boundary validation for Dapitan City,
 * Zamboanga del Norte.
 *
 * Source: OpenStreetMap via Nominatim & Overpass API
 *   - Administrative boundary: OSM Relation 20703461
 *   - Barangays & landmarks: OSM Area 3620703461 (159 verified entries)
 * License: Open Database License (ODbL 1.0) — © OpenStreetMap contributors
 * Retrieved: 2026-12-08
 */

import boundaryData from '@/data/geography/dapitan-boundary.json';
import locationsData from '@/data/geography/dapitan-locations.json';
import type { GeoPoint } from '@/services/geocode';
import { distanceBetweenKm } from '@/utils/distance';

export const DAPITAN_CITY_LABEL = 'Dapitan City, Zamboanga del Norte';
export const DAPITAN_OUTSIDE_MESSAGE =
  'BoardPoint currently supports accommodation searches within Dapitan City only.';

export const DAPITAN_CENTER: GeoPoint = {
  latitude: 8.654945,
  longitude: 123.424375,
};

export interface VerifiedDapitanLocation {
  id: string;
  name: string;
  category: string;
  label: string;
  latitude: number;
  longitude: number;
}

const POLYGON_RINGS = boundaryData.features[0].geometry.coordinates as number[][][];

export const VERIFIED_DAPITAN_LOCATIONS: VerifiedDapitanLocation[] =
  locationsData.locations as VerifiedDapitanLocation[];

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks whether a coordinate falls inside the verified OpenStreetMap
 * administrative boundary polygon for Dapitan City (OSM Relation 20703461).
 */
export function isWithinDapitanBoundary(point: GeoPoint): boolean {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) {
    return false;
  }
  if (POLYGON_RINGS.length === 0) return false;
  if (!pointInRing(point.longitude, point.latitude, POLYGON_RINGS[0])) {
    return false;
  }
  for (let i = 1; i < POLYGON_RINGS.length; i++) {
    if (pointInRing(point.longitude, point.latitude, POLYGON_RINGS[i])) {
      return false;
    }
  }
  return true;
}

/** Search verified Dapitan City barangays and landmarks locally. */
export function searchDapitanLocations(query: string, limit = 8): VerifiedDapitanLocation[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    // Surface recognizable anchor spots when the user focuses an empty search field.
    return VERIFIED_DAPITAN_LOCATIONS.slice(0, limit);
  }

  const startsWith: VerifiedDapitanLocation[] = [];
  const includes: VerifiedDapitanLocation[] = [];
  for (const item of VERIFIED_DAPITAN_LOCATIONS) {
    const hay = `${item.name} ${item.category} ${item.label}`.toLowerCase();
    if (item.name.toLowerCase().startsWith(normalized)) {
      startsWith.push(item);
    } else if (hay.includes(normalized)) {
      includes.push(item);
    }
  }
  return [...startsWith, ...includes].slice(0, limit);
}

/**
 * Find the closest verified Dapitan City barangay or landmark to a point inside
 * Dapitan City. Used as a local reverse-lookup when an external geocoder is
 * unavailable or offline.
 */
export function findNearestDapitanLocation(point: GeoPoint): {
  location: VerifiedDapitanLocation;
  distanceKm: number;
} | null {
  if (!isWithinDapitanBoundary(point)) return null;
  let best: VerifiedDapitanLocation | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const item of VERIFIED_DAPITAN_LOCATIONS) {
    const dist = distanceBetweenKm(point, {
      latitude: item.latitude,
      longitude: item.longitude,
    });
    if (dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  if (!best) return null;
  return { location: best, distanceKm: bestDist };
}

/** Match an origin label against verified Dapitan City place names. */
export function findVerifiedDapitanLocationByLabel(label: string): VerifiedDapitanLocation | null {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return null;
  return (
    VERIFIED_DAPITAN_LOCATIONS.find(
      (item) =>
        item.label.toLowerCase() === normalized || item.name.toLowerCase() === normalized,
    ) ?? null
  );
}
