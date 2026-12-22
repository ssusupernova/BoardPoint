/**
 * BoardPoint domain types shared by mock data and, later, the real API layer.
 */

export type RoomPrivacy = 'Private' | 'Shared';

/** Marketplace accommodation category shown as a carousel heading. */
export type RoomCategory = 'Village House' | 'Condo' | 'Apartment' | 'Boarding House';

export interface RenterRoom {
  id: string;
  title: string;
  area: string;
  roomType: 'Private room' | 'Shared room';
  /** Monthly rent in PHP. Matches the linked landlord room's rent. */
  price: number;
  distanceKm: number;
  /** True when the distance was computed from a saved origin + property pin. */
  distanceKnown?: boolean;
  /** 0-100 match against the renter's checklist. */
  matchPercent: number;
  /** Short unit label, e.g. "Room 5". */
  roomLabel?: string;
  privacy?: RoomPrivacy;
  /** Occupancy summary, e.g. "1 person". */
  occupancy?: string;
  /** Small highlight pills, e.g. ["Wi-Fi", "Private bathroom"]. */
  featureBadges?: string[];
  /** Dot-separated amenity line, e.g. ["Furnished", "Laundry", "Non-smoking"]. */
  amenities?: string[];
  /** Availability pill text, e.g. "Available by 15 Oct". */
  availabilityLabel?: string;
  /** Landmark the distance is measured from, e.g. "Sta. Cruz". */
  distanceFromLabel?: string;
  /** Optional cover photo; a token-based placeholder renders when omitted. */
  imageUri?: string;
  /** Full gallery URIs (room photos followed by property photos). */
  galleryUris?: string[];
  /** Every room/property photo, cover first, for the full-screen gallery. */
  photoUris?: string[];
  /** Property-level photos, used for the gallery and property previews. */
  propertyPhotoUris?: string[];
  /** Listing/property description. */
  description?: string;
  /** Property house rules (from Supabase `house_rules`). */
  houseRules?: string[];
  /** Property street/barangay address line. */
  addressLine?: string;
  /** Short barangay/city label for compact browsing cards. */
  barangayLabel?: string;
  /** Property latitude/longitude when pinned by landlord. */
  latitude?: number | null;
  longitude?: number | null;
  /** Public landlord/contact display name when provided on the property. */
  landlordName?: string;
  /** Whether the renter has bookmarked this room. */
  isFavorite?: boolean;
  /** Marketplace category used to group recommendation carousels. */
  category: RoomCategory;
  /** Owner of the property in the landlord book (`landlordData`). */
  landlordId: string;
  /** Property in the landlord book that contains this room. */
  propertyId: string;
  /** Room inside the landlord property; its status is authoritative. */
  landlordRoomId: string;
  /** Whether the listing can currently be requested. */
  available: boolean;
  /**
   * Genuinely promoted listing. Renders the red "SPECIAL" badge and the gold
   * outline on recommendation cards. Set sparingly in seed data.
   */
  featured?: boolean;
}

export interface LandlordListing {
  id: string;
  propertyName: string;
  address: string;
  totalUnits: number;
  occupiedUnits: number;
  /** Monthly rent per unit in PHP. */
  monthlyRent: number;
  status: 'Pending verification' | 'Listed' | 'Rented';
}

/** Shared status vocabulary for tenancy, payments, reminders and tickets. */
export type TenantStatus = 'Active' | 'Unpaid' | 'Scheduled' | 'Completed' | 'In progress' | 'Rejected';

export interface Tenancy {
  id: string;
  propertyName: string;
  unitLabel: string;
  address: string;
  /** Monthly rent in PHP. */
  monthlyRent: number;
  leaseStartedAt: string;
  leaseEndsAt: string;
  status: 'Active' | 'Reserved';
  /** Security deposit held, in PHP. */
  depositHeld?: number;
  /** Day of the month rent is due, e.g. 20 -> "20th of each month". */
  rentDueDay?: number;
}

export interface PaymentOverview {
  period: string;
  amountDue: number;
  dueDate: string;
  status: 'Unpaid' | 'Paid' | 'Due soon';
}

export interface PaymentRecord {
  id: string;
  period: string;
  amount: number;
  paidAt: string;
  method: string;
  status: 'Paid';
}

export interface Reminder {
  id: string;
  title: string;
  detail: string;
  date: string;
  status: TenantStatus;
}

export interface MaintenanceTicket {
  id: string;
  title: string;
  detail: string;
  /** Issue area the renter picked, e.g. "Plumbing". */
  category?: string;
  updatedAt: string;
  status: TenantStatus;
  /** Optional photo attached to the report (local file/blob URI). */
  photoUri?: string;
}

/* --------------------------------------------------------------- profile */

export interface RenterProfile {
  fullName: string;
  email: string;
  mobile: string;
  emergencyContact: string;
  memberSince: string;
}

/* --------------------------------------------------------- notifications */

export type NotificationCategory = 'bills' | 'maintenance' | 'rent' | 'request';

export type NotificationAction =
  | { kind: 'maintenance' }
  | { kind: 'bills' }
  | { kind: 'request'; requestId?: string }
  | { kind: 'receipt'; receiptId: string };

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  /** Grouping bucket in the timeline. */
  day: 'today' | 'earlier';
  /** ISO creation timestamp used for Today / Yesterday / Earlier grouping. */
  createdAt?: string;
  /** Display timestamp, e.g. "11 Oct • 8:30 AM". */
  timestampLabel: string;
  title: string;
  description: string;
  /** Optional status pill text, e.g. "Scheduled". */
  statusLabel?: string;
  /** Optional contextual action shown on the card. */
  actionLabel?: string;
  action?: NotificationAction;
  read: boolean;
}

/* ------------------------------------------------------------- payments */

export interface BillLine {
  id: string;
  label: string;
  amount: number;
  /** Supporting line, e.g. "October • Due 20 Oct 2026". */
  meta: string;
}

export interface CurrentBill {
  /** Period heading, e.g. "October 2026 bills". */
  periodLabel: string;
  total: number;
  status: PaymentOverview['status'];
  /** Supporting line under the total. */
  note: string;
  /** Next due line, e.g. "Next due: 15 Oct 2026 • Utilities". */
  nextDueLabel: string;
}

export interface PaymentTransaction {
  id: string;
  period: string;
  amount: number;
  /** Breakdown line, e.g. "Rent ₱4,500 + utilities ₱800". */
  breakdown: string;
  /** Display timestamp, e.g. "20 Sep 2026 • 10:42 AM". */
  timestampLabel: string;
  /** Reference line, e.g. "GCash • Ref: 2P0B6D20-1842". */
  reference: string;
  method: string;
  status: 'Paid';
}

export interface PaymentMethod {
  id: string;
  provider: string;
  /** Account label, e.g. "Magellan Ferdinand • •••• 2810". */
  accountLabel: string;
  /** Ionicons name for the provider mark. */
  icon: string;
}
