/**
 * Live Supabase → admin workspace hydration.
 *
 * The saved admin workspace only carries preferences, administrators and
 * notifications. The landlord-facing sections — accounts, verification
 * applications, listings, reports and the audit trail — are mirrored from the
 * relational tables the landlord flow writes to (`profiles`,
 * `landlord_verification_applications`, `verification_documents`,
 * `properties`, `listing_moderation_events`, `content_reports`,
 * `admin_audit_logs`) so the panel always reflects real data.
 *
 * Every section is fetched independently: a failed query keeps whatever the
 * saved workspace already had instead of failing the whole load.
 */
import { supabase } from '@/backend/config/supabase';
import type {
  AdminDatabase,
  AuditAction,
  AuditLogEntry,
  AuditTargetType,
  ContentReport,
  DocumentKind,
  DocumentStatus,
  LandlordAccount,
  LandlordVerificationState,
  ListingFlag,
  ListingStatus,
  ModerationEvent,
  PropertyListing,
  ReportCategory,
  ReportEvent,
  ReportStatus,
  ReportTargetType,
  ReviewEvent,
  VerificationApplication,
  VerificationDocument,
  VerificationStatus,
} from './types';

export type LiveAdminSections = Pick<
  AdminDatabase,
  'landlords' | 'applications' | 'listings' | 'reports' | 'auditLogs'
>;

/* ------------------------------------------------------------------ rows */

interface ProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  account_status: string;
  created_at: string;
}

interface ApplicationRow {
  id: string;
  landlord_id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  status: string;
  reviewer_id: string | null;
  reviewer_notes: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  updated_at: string;
}

interface DocumentRow {
  id: string;
  application_id: string;
  document_kind: string;
  storage_path: string;
  status: string;
  reviewer_note: string | null;
  uploaded_at: string;
}

interface PropertyRow {
  id: string;
  landlord_id: string;
  name: string;
  address: string;
  city: string | null;
  description: string | null;
  listing_status: string | null;
  moderation_status: string | null;
  photo_paths: string[] | null;
  created_at: string;
  updated_at: string;
  rooms: { monthly_rent: number }[] | null;
}

interface ModerationEventRow {
  id: string;
  property_id: string;
  actor_id: string | null;
  action: string;
  reason: string | null;
  created_at: string;
}

interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: string;
  property_id: string | null;
  category: string;
  description: string;
  status: string;
  assigned_to: string | null;
  findings: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
}

interface AuditRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

/* --------------------------------------------------------- status maps */

const LIVE_VERIFICATION_TO_ADMIN: Record<string, VerificationStatus> = {
  pending: 'pending',
  under_review: 'pending',
  more_information_requested: 'info_requested',
  approved: 'approved',
  rejected: 'rejected',
};

const LIVE_VERIFICATION_TO_ACCOUNT: Record<string, LandlordVerificationState> = {
  pending: 'pending',
  under_review: 'pending',
  more_information_requested: 'info_requested',
  approved: 'verified',
  rejected: 'rejected',
};

const DOCUMENT_LABELS: Record<string, string> = {
  id_front: 'Government ID (front)',
  id_back: 'Government ID (back)',
  selfie: 'Selfie with ID',
  proof_of_address: 'Proof of address',
  ownership_proof: 'Proof of ownership',
  tax_record: 'Tax record',
};

const REQUIRED_DOCUMENT_KINDS = new Set<string>([
  'id_front',
  'id_back',
  'selfie',
  'proof_of_address',
]);

const LIVE_DOCUMENT_STATUS: Record<string, DocumentStatus> = {
  accepted: 'uploaded',
  pending: 'uploaded',
  rejected: 'rejected',
  resubmission_required: 'missing',
};

const REPORT_CATEGORIES: string[] = [
  'fake_listing',
  'scam_or_fraud',
  'duplicate_listing',
  'wrong_information',
  'inappropriate_content',
];

const REPORT_STATUSES: string[] = ['open', 'investigating', 'escalated', 'resolved'];

const MODERATION_STATUSES: string[] = ['flagged', 'correction_requested', 'hidden'];

const AUDIT_TARGET_TYPES: string[] = [
  'landlord',
  'application',
  'listing',
  'report',
  'document',
  'admin',
  'system',
];

/**
 * Actions written by the database RPCs (`admin_review_landlord_verification`,
 * `admin_log_verification_document_view`). Unknown actions are skipped so the
 * audit screens never render an unlabelled row — keep in sync with
 * `AUDIT_ACTION_LABELS` in `./audit.ts`.
 */
function normalizeAuditAction(action: string): AuditAction | null {
  switch (action) {
    case 'verification.more_information_requested':
      return 'verification.info_requested';
    case 'verification.approved':
      return 'verification.approved';
    case 'verification.rejected':
      return 'verification.rejected';
    case 'document.viewed':
      return 'document.viewed';
    default:
      return null;
  }
}

function normalizeAuditTargetType(targetType: string | null): AuditTargetType {
  if (targetType === 'verification_application') return 'application';
  if (targetType === 'verification_document') return 'document';
  if (targetType && AUDIT_TARGET_TYPES.includes(targetType)) {
    return targetType as AuditTargetType;
  }
  return 'system';
}

function shortReference(prefix: string, id: string): string {
  return `${prefix}-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

/* ------------------------------------------------------- label lookups */

/** Display names for profiles. Never throws — labels degrade gracefully. */
async function fetchProfileNames(ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return new Map();
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', unique);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as { id: string; full_name: string }[];
    return new Map(rows.map((row) => [row.id, row.full_name] as const));
  } catch (error) {
    console.warn('Profile display names unavailable:', error);
    return new Map();
  }
}

/** Property titles for report labels. Never throws. */
async function fetchPropertyNames(ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map();
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('id, name')
      .in('id', unique);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as { id: string; name: string }[];
    return new Map(rows.map((row) => [row.id, row.name] as const));
  } catch (error) {
    console.warn('Property titles unavailable:', error);
    return new Map();
  }
}

/* ------------------------------------------------------- verifications */

async function fetchVerificationCore(): Promise<{
  applications: ApplicationRow[];
  documents: DocumentRow[];
}> {
  const { data, error } = await supabase
    .from('landlord_verification_applications')
    .select(
      'id, landlord_id, full_name, email, phone, city, address, status, reviewer_id, reviewer_notes, submitted_at, reviewed_at, updated_at'
    )
    .order('submitted_at', { ascending: false });
  if (error) {
    throw new Error(`Could not load verification applications: ${error.message}`);
  }
  const applications = (data ?? []) as ApplicationRow[];
  if (!applications.length) return { applications, documents: [] };

  const { data: documents, error: documentsError } = await supabase
    .from('verification_documents')
    .select('id, application_id, document_kind, storage_path, status, reviewer_note, uploaded_at')
    .in(
      'application_id',
      applications.map((application) => application.id)
    );
  if (documentsError) {
    throw new Error(`Could not load verification documents: ${documentsError.message}`);
  }
  return { applications, documents: (documents ?? []) as DocumentRow[] };
}

function mapVerificationDocument(row: DocumentRow): VerificationDocument {
  return {
    id: row.id,
    label: DOCUMENT_LABELS[row.document_kind] ?? row.document_kind.replace(/_/g, ' '),
    kind: row.document_kind as DocumentKind,
    required: REQUIRED_DOCUMENT_KINDS.has(row.document_kind),
    status: LIVE_DOCUMENT_STATUS[row.status] ?? 'uploaded',
    uploadedAt: row.uploaded_at,
    mimeType: '',
    sizeBytes: 0,
    storageKey: row.storage_path,
    note: row.reviewer_note,
  };
}

function mapVerificationApplication(
  row: ApplicationRow,
  documents: DocumentRow[],
  reviewerNames: Map<string, string>
): VerificationApplication {
  const reviewerName = (row.reviewer_id && reviewerNames.get(row.reviewer_id)) || null;
  const decided = row.status === 'approved' || row.status === 'rejected';
  const status = LIVE_VERIFICATION_TO_ADMIN[row.status] ?? 'pending';

  const reviewHistory: ReviewEvent[] = [
    {
      id: `${row.id}-submitted`,
      at: row.submitted_at,
      actorId: null,
      actorName: row.full_name,
      action: 'submitted',
      reason: null,
      note: null,
    },
  ];
  if (row.reviewed_at) {
    const action =
      row.status === 'approved' ? 'approved' : row.status === 'rejected' ? 'rejected' : 'info_requested';
    reviewHistory.push({
      id: `${row.id}-reviewed`,
      at: row.reviewed_at,
      actorId: row.reviewer_id,
      actorName: reviewerName ?? 'Administrator',
      action,
      reason: row.reviewer_notes,
      note: null,
    });
  }

  return {
    id: row.id,
    reference: shortReference('VER', row.id),
    landlordId: row.landlord_id,
    status,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
    resubmittedAt: null,
    decidedAt: decided ? row.reviewed_at ?? row.updated_at : null,
    decidedBy: decided ? row.reviewer_id : null,
    decidedByName: decided ? reviewerName ?? 'Administrator' : null,
    assignedTo: row.reviewer_id,
    assignedToName: reviewerName,
    documents: documents
      .filter((document) => document.application_id === row.id)
      .map(mapVerificationDocument),
    reviewHistory,
    lastReason:
      row.status === 'more_information_requested' || row.status === 'rejected'
        ? row.reviewer_notes
        : null,
    internalNote: null,
  };
}

/* ------------------------------------------------------------ accounts */

async function fetchLandlordAccounts(applications: ApplicationRow[]): Promise<LandlordAccount[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, account_status, created_at')
    .eq('role', 'landlord')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load landlord accounts: ${error.message}`);

  // Applications arrive newest-first, so the first hit per landlord is its
  // latest submission — the source for contact details and verification state.
  const latestByLandlord = new Map<string, ApplicationRow>();
  for (const application of applications) {
    if (!latestByLandlord.has(application.landlord_id)) {
      latestByLandlord.set(application.landlord_id, application);
    }
  }

  const rows = (data ?? []) as ProfileRow[];
  return rows.map((profile) => {
    const application = latestByLandlord.get(profile.id);
    return {
      id: profile.id,
      fullName: profile.full_name,
      email: application?.email ?? '',
      phone: profile.phone ?? application?.phone ?? '',
      city: application?.city ?? '',
      address: application?.address ?? '',
      idNumberMasked: '—',
      joinedAt: profile.created_at,
      verificationStatus: application
        ? LIVE_VERIFICATION_TO_ACCOUNT[application.status] ?? 'pending'
        : 'unverified',
      accountStatus: profile.account_status === 'suspended' ? 'suspended' : 'active',
      suspensionReason: null,
      suspendedAt: null,
      suspendedBy: null,
      reactivatedAt: null,
    } satisfies LandlordAccount;
  });
}

/* ------------------------------------------------------------ listings */

function mapListing(
  row: PropertyRow,
  events: ModerationEventRow[],
  actorNames: Map<string, string>
): PropertyListing {
  const moderation = row.moderation_status;
  const status: ListingStatus =
    moderation && MODERATION_STATUSES.includes(moderation)
      ? (moderation as ListingStatus)
      : row.listing_status === 'published'
        ? 'active'
        : 'hidden';

  const actorName = (actorId: string | null) =>
    (actorId && actorNames.get(actorId)) || 'System';

  const moderationHistory: ModerationEvent[] = events.map((event) => ({
    id: event.id,
    at: event.created_at,
    actorName: actorName(event.actor_id),
    action: event.action as ModerationEvent['action'],
    reason: event.reason,
  }));
  if (!moderationHistory.length && row.listing_status === 'published') {
    moderationHistory.push({
      id: `${row.id}-published`,
      at: row.created_at,
      actorName: 'System',
      action: 'published',
      reason: null,
    });
  }

  const flags: ListingFlag[] = events
    .filter((event) => event.action === 'flagged')
    .map((event) => ({
      id: event.id,
      kind: 'suspicious',
      reason: event.reason ?? 'Flagged during moderation.',
      duplicateOfId: null,
      at: event.created_at,
      byName: actorName(event.actor_id),
    }));

  const rents = (row.rooms ?? []).map((room) => Number(room.monthly_rent) || 0);

  return {
    id: row.id,
    landlordId: row.landlord_id,
    title: row.name,
    address: row.address,
    city: row.city ?? '',
    price: rents.length ? Math.min(...rents) : 0,
    bedrooms: rents.length,
    bathrooms: 0,
    areaSqft: 0,
    description: row.description ?? '',
    status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    imageCount: (row.photo_paths ?? []).length,
    flags,
    moderationHistory,
  };
}

async function fetchLiveListings(): Promise<PropertyListing[]> {
  const { data, error } = await supabase
    .from('properties')
    .select(
      'id, landlord_id, name, address, city, description, listing_status, moderation_status, photo_paths, created_at, updated_at, rooms(monthly_rent)'
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load property listings: ${error.message}`);
  const rows = (data ?? []) as PropertyRow[];
  if (!rows.length) return [];

  let events: ModerationEventRow[] = [];
  try {
    const { data: eventRows, error: eventsError } = await supabase
      .from('listing_moderation_events')
      .select('id, property_id, actor_id, action, reason, created_at')
      .in(
        'property_id',
        rows.map((row) => row.id)
      )
      .order('created_at', { ascending: true });
    if (eventsError) throw new Error(eventsError.message);
    events = (eventRows ?? []) as ModerationEventRow[];
  } catch (errorEvent) {
    console.warn('Moderation history unavailable:', errorEvent);
  }

  const actorNames = await fetchProfileNames(events.map((event) => event.actor_id));
  return rows.map((row) =>
    mapListing(
      row,
      events.filter((event) => event.property_id === row.id),
      actorNames
    )
  );
}

/* ------------------------------------------------------------- reports */

function mapReport(
  row: ReportRow,
  reporterName: string,
  assigneeName: string | null,
  propertyTitle: string | null
): ContentReport {
  const category = REPORT_CATEGORIES.includes(row.category)
    ? (row.category as ReportCategory)
    : 'other';
  const status = REPORT_STATUSES.includes(row.status) ? (row.status as ReportStatus) : 'open';
  const targetType: ReportTargetType = row.target_type === 'profile' ? 'account' : 'listing';
  const targetLabel =
    targetId(row) && propertyTitle
      ? propertyTitle
      : row.target_type === 'profile'
        ? 'Landlord profile'
        : 'Reported content';

  const history: ReportEvent[] = [
    {
      id: `${row.id}-filed`,
      at: row.created_at,
      actorName: reporterName,
      action: 'filed',
      note: null,
    },
  ];
  if (row.resolved_at) {
    history.push({
      id: `${row.id}-resolved`,
      at: row.resolved_at,
      actorName: assigneeName ?? 'Administrator',
      action: 'resolved',
      note: row.resolution_notes,
    });
  }

  return {
    id: row.id,
    reference: shortReference('RPT', row.id),
    category,
    targetType,
    targetId: targetId(row),
    targetLabel,
    description: row.description,
    reportedBy: reporterName,
    submittedAt: row.created_at,
    status,
    assignedTo: row.assigned_to,
    assignedToName: assigneeName,
    findings: row.findings,
    resolutionNotes: row.resolution_notes,
    resolvedAt: row.resolved_at,
    resolvedBy: null,
    escalatedAt: null,
    escalationReason: null,
    history,
  };
}

function targetId(row: ReportRow): string {
  return row.property_id ?? '';
}

async function fetchLiveReports(): Promise<ContentReport[]> {
  const { data, error } = await supabase
    .from('content_reports')
    .select(
      'id, reporter_id, target_type, property_id, category, description, status, assigned_to, findings, resolution_notes, resolved_at, created_at'
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Could not load content reports: ${error.message}`);
  const rows = (data ?? []) as ReportRow[];
  if (!rows.length) return [];

  const people = await fetchProfileNames([
    ...rows.map((row) => row.reporter_id),
    ...rows.map((row) => row.assigned_to),
  ]);
  const propertyNames = await fetchPropertyNames(
    rows.map((row) => row.property_id).filter((id): id is string => Boolean(id))
  );

  return rows.map((row) =>
    mapReport(
      row,
      people.get(row.reporter_id) ?? 'Unknown reporter',
      row.assigned_to ? people.get(row.assigned_to) ?? null : null,
      row.property_id ? propertyNames.get(row.property_id) ?? null : null
    )
  );
}

/* --------------------------------------------------------- audit logs */

async function fetchLiveAuditLogs(): Promise<AuditLogEntry[]> {
  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('id, actor_id, action, target_type, target_id, target_label, reason, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(`Could not load the audit trail: ${error.message}`);
  const rows = (data ?? []) as AuditRow[];
  if (!rows.length) return [];

  const actorNames = await fetchProfileNames(rows.map((row) => row.actor_id));

  const entries: AuditLogEntry[] = [];
  for (const row of rows) {
    const action = normalizeAuditAction(row.action);
    if (!action) {
      console.warn(`Ignoring unknown admin audit action "${row.action}".`);
      continue;
    }
    entries.push({
      id: row.id,
      at: row.created_at,
      actorId: row.actor_id ?? '',
      actorName: (row.actor_id && actorNames.get(row.actor_id)) || 'Administrator',
      actorRole: 'super_admin',
      action,
      targetType: normalizeAuditTargetType(row.target_type),
      targetId: row.target_id ?? '',
      targetLabel: row.target_label ?? '',
      reason: row.reason,
      metadata: row.metadata as AuditLogEntry['metadata'],
    });
  }
  return entries;
}

/* ---------------------------------------------------------- orchestrator */

/**
 * Fetches every landlord-backed section of the admin workspace. Sections that
 * fail are omitted so the caller keeps the saved workspace value for them.
 */
export async function fetchLiveAdminSections(): Promise<Partial<LiveAdminSections>> {
  const sections: Partial<LiveAdminSections> = {};

  // Verification applications come first: the accounts section needs the
  // latest application per landlord for contact details and status.
  let applications: ApplicationRow[] = [];
  try {
    const core = await fetchVerificationCore();
    applications = core.applications;
    const reviewerNames = await fetchProfileNames(applications.map((row) => row.reviewer_id));
    sections.applications = applications.map((row) =>
      mapVerificationApplication(row, core.documents, reviewerNames)
    );
  } catch (error) {
    console.warn('Live verification data unavailable:', error);
  }

  const [landlords, listings, reports, auditLogs] = await Promise.allSettled([
    fetchLandlordAccounts(applications),
    fetchLiveListings(),
    fetchLiveReports(),
    fetchLiveAuditLogs(),
  ]);

  if (landlords.status === 'fulfilled') sections.landlords = landlords.value;
  else console.warn('Live landlord accounts unavailable:', landlords.reason);

  if (listings.status === 'fulfilled') sections.listings = listings.value;
  else console.warn('Live listings unavailable:', listings.reason);

  if (reports.status === 'fulfilled') sections.reports = reports.value;
  else console.warn('Live reports unavailable:', reports.reason);

  if (auditLogs.status === 'fulfilled') sections.auditLogs = auditLogs.value;
  else console.warn('Live audit trail unavailable:', auditLogs.reason);

  return sections;
}
