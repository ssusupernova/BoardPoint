import type { PropertyFormInput, RoomFormInput } from './landlordData';
import { isWithinDapitanBoundary } from './dapitanGeography';
import { formatPhPhoneForDisplay, isValidPhPhone, PH_PHONE_ERROR } from '@/utils/phone';
import { parseCount, parseMoney } from '@/utils/numeric';

export const REGION = 'Region IX — Zamboanga Peninsula';
export const CITY = 'Dapitan City';
export const PROVINCE = 'Zamboanga del Norte';
// PSA census barangays (not the OSM landmarks/settlements in search results).
// https://www.philatlas.com/mindanao/r09/zamboanga-del-norte/dapitan.html
export const BARANGAYS = [
  'Aliguay', 'Antipolo', 'Aseniero', 'Ba-ao', 'Bagting', 'Banbanan', 'Banonong', 'Barcelona',
  'Baylimango', 'Burgos', 'Canlucani', 'Carang', 'Cawa-cawa', 'Dampalan', 'Daro', 'Dawo',
  'Diwa-an', 'Guimputlan', 'Hilltop', 'Ilaya', 'Kauswagan', 'Larayan', 'Linabo', 'Liyang',
  'Maria Cristina', 'Maria Uray', 'Masidlakon', 'Matagobtob Poblacion', 'Napo', 'Opao', 'Oro',
  'Owaon', 'Oyan', 'Polo', 'Potol', 'Potungan', 'San Francisco', 'San Nicolas', 'San Pedro',
  'San Vicente', 'Santa Cruz', 'Santo Niño', 'Sicayab-Bucana', 'Sigayan', 'Selinog', 'Sinonoc',
  'Sulangon', 'Tag-ulo', 'Taguilon', 'Tamion',
];

export function barangayName(name: string) {
  const normalized = name.trim().replace(/^sta\.? /i, 'Santa ').replace(/^sto\.? /i, 'Santo ');
  return BARANGAYS.find(item => item.toLowerCase() === normalized.toLowerCase());
}

/** Properties have no separate province column in the listing contract. */
export function fullAddress(address: string) {
  const street = address.trim();
  return !street || street.toLowerCase().includes(PROVINCE.toLowerCase()) ? street : `${street}, ${CITY}, ${PROVINCE}`;
}

export function moderationAllowsDiscovery(status?: string | null) {
  return ['clear','flagged','correction_requested'].includes(status?.toLowerCase() ?? '');
}

export type PublishField = keyof PropertyFormInput | 'rooms';
type Listing = PropertyFormInput & { rooms: RoomFormInput[] };

export function publishValidationErrors(p: Listing): Partial<Record<PublishField, string>> {
  const errors: Partial<Record<PublishField, string>> = {};
  if (!p.name.trim()) errors.name = 'Property name is required.';
  if (p.description.trim().length < 10) errors.description = 'Add a description of at least 10 characters.';
  if (!p.address.replace(/Dapitan City|Zamboanga del Norte|[,\s]/gi, '')) errors.address = 'Enter a street or landmark.';
  if (!p.region.trim()) errors.region = 'Save the property address in Region IX.';
  if (p.city.trim().toLowerCase() !== CITY.toLowerCase()) errors.city = 'Save the property address in Dapitan City.';
  if (!barangayName(p.barangay)) errors.barangay = 'Select a Dapitan City barangay.';
  if (!p.mapLocationSet || !isWithinDapitanBoundary(p)) errors.mapLocationSet = 'Confirm a pin inside Dapitan City.';
  if (!p.photos.some(path => path.trim())) errors.photos = 'Add at least one property photo.';
  if (!p.contactName.trim()) errors.contactName = 'Contact name is required.';
  if (!isValidPhPhone(formatPhPhoneForDisplay(p.contactPhone))) errors.contactPhone = PH_PHONE_ERROR;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.contactEmail.trim())) errors.contactEmail = 'Enter a valid contact email.';
  if (!p.rooms.some(room => room.label.trim() && room.roomType &&
      (room.availability ?? room.status) === 'Available' && parseMoney(String(room.rent)) > 0 &&
      parseCount(String(room.maxCapacity)) > 0)) {
    errors.rooms = 'Add an available room with a name, type, rent and maximum occupants.';
  }
  return errors;
}

export function isPublishReady(property: Listing) {
  return Object.keys(publishValidationErrors(property)).length === 0;
}

export function assertPublishable(property: Listing) {
  const errors = Object.values(publishValidationErrors(property));
  if (errors.length) throw new Error(errors.join(' '));
}
