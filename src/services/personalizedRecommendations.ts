/**
 * BoardPoint personalized "Top Picks" ranking.
 *
 * Blends three transparent, explainable signals:
 *  - the renter's room-viewing history (weighted by recency and frequency),
 *  - the renter's saved preference checklist, and
 *  - a small listing-quality prior (promoted/featured listings with photos).
 *
 * It is deliberately rules-based, not a trained model. Weights live in
 * `DEFAULT_RECOMMENDATION_WEIGHTS` so they can be tuned in one place. With no
 * viewing history it falls back to the checklist ranking, then to the catalogue
 * order, so new renters always see something useful.
 */

import type { RenterListing } from '@/data/renter';
import type { RenterChecklist } from '@/services/checklist';
import type { RoomInteraction } from '@/services/roomInteractions';
import {
  recommendRooms,
  scoreListing,
  type RecommendedRoom,
} from '@/services/recommendations';

export interface RecommendationWeights {
  /** Relative weight of the renter's behaviour profile. */
  behavior: number;
  /** Relative weight of the saved preference checklist. */
  checklist: number;
  /** Relative weight of the listing-quality prior. */
  quality: number;
  /** Days after which a view's influence halves. */
  halfLifeDays: number;
  /** Multiplier applied to rooms the renter favorited. */
  favoriteBoost: number;
}

export const DEFAULT_RECOMMENDATION_WEIGHTS: RecommendationWeights = {
  behavior: 0.6,
  checklist: 0.3,
  quality: 0.1,
  halfLifeDays: 21,
  favoriteBoost: 2.5,
};

export interface BehaviorProfile {
  categoryWeights: Map<string, number>;
  roomTypeWeights: Map<string, number>;
  averagePrice: number;
  amenities: Set<string>;
  totalWeight: number;
  topCategory: string | null;
}

export interface PersonalizedRecommendationResult {
  rooms: RecommendedRoom[];
  /** False when there was no viewing history and the checklist fallback ran. */
  hasHistory: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function listingAmenities(listing: RenterListing): Set<string> {
  return new Set(
    [...(listing.featureBadges ?? []), ...(listing.amenities ?? [])]
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Jaccard similarity of two amenity sets: |A ∩ B| / |A ∪ B|. */
function jaccard(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const value of left) {
    if (right.has(value)) intersection += 1;
  }
  const union = left.size + right.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Summarize viewing behaviour into weighted category, room-type, price and
 * amenity signals. Views decay with a configurable half-life; favorited rooms
 * count more; repeated views count logarithmically so a single room cannot
 * dominate the profile.
 */
export function buildBehaviorProfile(
  listings: RenterListing[],
  interactions: RoomInteraction[],
  favoriteIds: string[] = [],
  weights: RecommendationWeights = DEFAULT_RECOMMENDATION_WEIGHTS,
): BehaviorProfile | null {
  if (interactions.length === 0 || listings.length === 0) return null;

  const listingById = new Map(listings.map((listing) => [listing.id, listing]));
  const favorites = new Set(favoriteIds);
  const now = Date.now();
  const categoryWeights = new Map<string, number>();
  const roomTypeWeights = new Map<string, number>();
  const amenityWeights = new Map<string, number>();
  let totalWeight = 0;
  let priceTotal = 0;

  for (const interaction of interactions) {
    const listing = listingById.get(interaction.roomId);
    if (!listing) continue;

    const viewedAt = new Date(interaction.lastViewedAt).getTime();
    const ageDays = Number.isFinite(viewedAt)
      ? Math.max(0, (now - viewedAt) / DAY_MS)
      : weights.halfLifeDays;
    const recency = 0.5 ** (ageDays / Math.max(weights.halfLifeDays, 1));
    const frequency = 1 + Math.log1p(Math.max(interaction.viewCount, 0));
    const favorite = favorites.has(interaction.roomId) ? weights.favoriteBoost : 1;
    const weight = Math.max(0.0001, frequency * recency * favorite);

    totalWeight += weight;
    priceTotal += listing.price * weight;
    categoryWeights.set(
      listing.category,
      (categoryWeights.get(listing.category) ?? 0) + weight,
    );
    roomTypeWeights.set(
      listing.roomType,
      (roomTypeWeights.get(listing.roomType) ?? 0) + weight,
    );
    for (const amenity of listingAmenities(listing)) {
      amenityWeights.set(amenity, (amenityWeights.get(amenity) ?? 0) + weight);
    }
  }

  if (totalWeight <= 0) return null;

  let topCategory: string | null = null;
  let topWeight = 0;
  for (const [category, weight] of categoryWeights) {
    if (weight > topWeight) {
      topWeight = weight;
      topCategory = category;
    }
  }

  return {
    categoryWeights,
    roomTypeWeights,
    averagePrice: priceTotal / totalWeight,
    amenities: new Set(amenityWeights.keys()),
    totalWeight,
    topCategory,
  };
}

/** 0–100 similarity between a listing and the renter's behaviour profile. */
function behaviorSimilarity(listing: RenterListing, profile: BehaviorProfile): number {
  const category = (profile.categoryWeights.get(listing.category) ?? 0) / profile.totalWeight;
  const roomType = (profile.roomTypeWeights.get(listing.roomType) ?? 0) / profile.totalWeight;
  const priceDistance = Math.abs(listing.price - profile.averagePrice);
  const price = Math.max(0, 1 - priceDistance / Math.max(profile.averagePrice, 1));
  const amenities = jaccard(listingAmenities(listing), profile.amenities);

  return clampScore(
    (category * 0.35 + roomType * 0.2 + price * 0.25 + amenities * 0.2) * 100,
  );
}

function qualityScore(listing: RenterListing): number {
  if (listing.featured) return 100;
  if (listing.imageUri) return 75;
  return 60;
}

function behaviorHighlights(listing: RenterListing, profile: BehaviorProfile): string[] {
  const highlights: string[] = [];
  if (profile.topCategory && listing.category === profile.topCategory) {
    highlights.push(`More ${listing.category.toLowerCase()} rooms like ones you explored`);
  }
  const shared = [...listingAmenities(listing)].find((amenity) => profile.amenities.has(amenity));
  if (shared) {
    const label = [...(listing.featureBadges ?? []), ...(listing.amenities ?? [])].find(
      (value) => value.trim().toLowerCase() === shared,
    );
    if (label) highlights.push(label);
  }
  return highlights;
}

/**
 * Rank listings for the "Top Picks" surface. Behaviour blends with the saved
 * checklist, then a listing-quality prior. Without history this is exactly the
 * checklist ranking (`recommendRooms`), never an arbitrary or empty list.
 */
export function personalizedRecommendations(
  listings: RenterListing[],
  checklist: RenterChecklist,
  interactions: RoomInteraction[],
  favoriteIds: string[] = [],
  limit = 24,
  weights: RecommendationWeights = DEFAULT_RECOMMENDATION_WEIGHTS,
): PersonalizedRecommendationResult {
  const profile = buildBehaviorProfile(listings, interactions, favoriteIds, weights);
  if (!profile) {
    return { rooms: recommendRooms(listings, checklist, 40, limit), hasHistory: false };
  }

  const denominator = Math.max(
    weights.behavior + weights.checklist + weights.quality,
    0.0001,
  );

  const ranked = listings
    .map((listing) => {
      const base = scoreListing(listing, checklist);
      const behavior = behaviorSimilarity(listing, profile);
      const blended =
        (behavior * weights.behavior +
          base.matchPercent * weights.checklist +
          qualityScore(listing) * weights.quality) /
        denominator;

      const highlights = [
        ...behaviorHighlights(listing, profile),
        ...base.highlights,
      ].filter((value, index, all) => all.indexOf(value) === index);

      return { ...base, matchPercent: clampScore(blended), highlights: highlights.slice(0, 3) };
    })
    .sort(
      (a, b) => b.matchPercent - a.matchPercent || a.distanceKm - b.distanceKm,
    );

  return { rooms: ranked.slice(0, limit), hasHistory: true };
}
