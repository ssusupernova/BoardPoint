import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  SectionCard,
} from '@/components/admin/containers';
import {
  Avatar,
  FilterChips,
  ProgressBar,
  SearchField,
  StatusPill,
} from '@/components/admin/primitives';
import { routes } from '@/routes';
import { relativeTime, formatDate, isWithinRange } from '@/services/admin/format';
import {
  listLiveVerificationApplications,
  matchesQuery,
  subscribeToLiveVerificationUpdates,
  type DateRange,
  type LiveVerificationApplication,
  type LiveVerificationStatus,
} from '@/services/admin';
import { adminColors, adminRadii, adminType } from '@/theme/admin';

type StatusFilter = 'all' | 'pending' | 'needs_action' | 'completed';

const REQUIRED_DOCUMENTS = ['id_front', 'id_back', 'selfie', 'proof_of_address'];

const RANGE_OPTIONS = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
] as const;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'needs_action', label: 'Needs action' },
  { value: 'completed', label: 'Completed' },
];

function statusLabel(status: LiveVerificationStatus): string {
  return status.replace(/_/g, ' ');
}

function statusTone(
  status: LiveVerificationStatus,
): 'success' | 'danger' | 'warning' | 'info' | 'primary' {
  switch (status) {
    case 'approved':
      return 'success';
    case 'rejected':
      return 'danger';
    case 'more_information_requested':
      return 'warning';
    case 'under_review':
      return 'info';
    default:
      return 'primary';
  }
}

function matchesFilter(status: LiveVerificationStatus, filter: StatusFilter): boolean {
  switch (filter) {
    case 'pending':
      return status === 'pending' || status === 'under_review';
    case 'needs_action':
      return status === 'more_information_requested';
    case 'completed':
      return status === 'approved' || status === 'rejected';
    default:
      return true;
  }
}

function statusRank(status: LiveVerificationStatus): number {
  return status === 'approved' || status === 'rejected' ? 1 : 0;
}

function documentCompleteness(application: LiveVerificationApplication) {
  const uploaded = new Set(application.documents.map((document) => document.document_kind));
  const missing = REQUIRED_DOCUMENTS.filter((kind) => !uploaded.has(kind));
  const percent = Math.round(
    ((REQUIRED_DOCUMENTS.length - missing.length) / REQUIRED_DOCUMENTS.length) * 100,
  );
  return {
    required: REQUIRED_DOCUMENTS.length,
    uploaded: REQUIRED_DOCUMENTS.length - missing.length,
    missing,
    percent,
  };
}

export default function VerificationQueueScreen() {
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<DateRange>('all');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [liveApplications, setLiveApplications] = useState<LiveVerificationApplication[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [liveError, setLiveError] = useState<string | null>(null);

  const refreshLiveApplications = useCallback(async () => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      setLiveApplications(await listLiveVerificationApplications());
    } catch (loadError) {
      setLiveError(loadError instanceof Error ? loadError.message : 'Could not load live applications.');
    } finally {
      setLiveLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void refreshLiveApplications(), 0);
    return () => clearTimeout(timer);
  }, [refreshLiveApplications]);

  useEffect(
    () => subscribeToLiveVerificationUpdates(() => void refreshLiveApplications()),
    [refreshLiveApplications],
  );

  const rows = useMemo(
    () =>
      liveApplications
        .filter((application) => {
          const haystack = `${application.full_name} ${application.email} ${application.phone} ${application.city}`;
          if (!matchesQuery(haystack, query)) return false;
          if (filter !== 'all' && !matchesFilter(application.status, filter)) return false;
          return isWithinRange(application.submitted_at, range);
        })
        .sort((a, b) => {
          if (statusRank(a.status) !== statusRank(b.status)) {
            return statusRank(a.status) - statusRank(b.status);
          }
          return b.submitted_at.localeCompare(a.submitted_at);
        }),
    [liveApplications, query, filter, range],
  );

  const counts = useMemo(
    () => ({
      pending: liveApplications.filter(
        (application) => application.status === 'pending' || application.status === 'under_review',
      ).length,
      needs_action: liveApplications.filter(
        (application) => application.status === 'more_information_requested',
      ).length,
      completed: liveApplications.filter(
        (application) => application.status === 'approved' || application.status === 'rejected',
      ).length,
    }),
    [liveApplications],
  );

  if (liveLoading && liveApplications.length === 0) {
    return (
      <Screen>
        <LoadingState label="Loading verification applications…" />
      </Screen>
    );
  }

  if (liveError && liveApplications.length === 0) {
    return (
      <Screen>
        <ErrorState
          message={liveError}
          onRetry={() => void refreshLiveApplications()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.intro}>
        <Text style={styles.introTitle}>Landlord verification</Text>
        <Text style={styles.introText}>
          Review identity documents before a landlord can publish listings. Decisions here update
          the real landlord account and are recorded in the admin audit log.
        </Text>
      </View>

      {liveError ? (
        <SectionCard tone="cream" padded>
          <Text style={styles.liveError}>{liveError}</Text>
          <Pressable onPress={() => void refreshLiveApplications()} style={styles.liveRefresh}>
            <Text style={styles.liveRefreshText}>Retry</Text>
          </Pressable>
        </SectionCard>
      ) : null}

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search name, email, phone or city…"
        accessibilityLabel="Search verification applications"
      />

      <SectionCard title="Filters" padded>
        <FilterChips
          label="Submission date"
          options={RANGE_OPTIONS.map((option) => ({ ...option }))}
          value={range}
          onChange={setRange}
        />
        <FilterChips
          label="Verification status"
          options={STATUS_OPTIONS.map((option) => ({
            ...option,
            count:
              option.value === 'all'
                ? liveApplications.length
                : option.value === 'pending'
                  ? counts.pending
                  : option.value === 'needs_action'
                    ? counts.needs_action
                    : counts.completed,
          }))}
          value={filter}
          onChange={setFilter}
        />
      </SectionCard>

      <View style={styles.resultHeader}>
        <Text style={styles.resultCount}>
          {rows.length} {rows.length === 1 ? 'application' : 'applications'} shown
        </Text>
        <Pressable
          onPress={() => void refreshLiveApplications()}
          disabled={liveLoading}
          style={styles.liveRefresh}
        >
          <Text style={styles.liveRefreshText}>
            {liveLoading ? 'Refreshing…' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      {rows.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon="search-outline"
            title="No applications match"
            message="Adjust the search text, status or date filter to see more applications."
            actionLabel="Clear filters"
            onAction={() => {
              setQuery('');
              setFilter('all');
              setRange('all');
            }}
          />
        </SectionCard>
      ) : (
        rows.map((application) => (
          <LiveApplicationRow key={application.id} application={application} />
        ))
      )}

      <Pressable
        onPress={() => router.push(routes.admin)}
        accessibilityRole="link"
        accessibilityLabel="Back to the admin dashboard"
        style={styles.backLink}
      >
        <Ionicons name="chevron-back" size={14} color={adminColors.primary} />
        <Text style={styles.backLinkLabel}>Back to dashboard</Text>
      </Pressable>
    </Screen>
  );
}

function LiveApplicationRow({ application }: { application: LiveVerificationApplication }) {
  const completeness = documentCompleteness(application);

  return (
    <Pressable
      onPress={() => router.push(routes.adminVerificationReview(application.id))}
      accessibilityRole="button"
      accessibilityLabel={`Review ${application.full_name}'s verification application. Status ${statusLabel(application.status)}. ${completeness.uploaded} of ${completeness.required} required documents uploaded.`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowTop}>
        <Avatar name={application.full_name} size={42} />
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {application.full_name}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={2}>
            {application.email} · submitted {formatDate(application.submitted_at)}
          </Text>
        </View>
        <StatusPill label={statusLabel(application.status)} tone={statusTone(application.status)} />
      </View>

      <View style={styles.rowProgress}>
        <ProgressBar
          percent={completeness.percent}
          tone={completeness.missing.length === 0 ? 'success' : 'warning'}
          label="Document completeness"
        />
        <View style={styles.rowProgressLabels}>
          <Text style={styles.rowProgressText}>
            {completeness.uploaded}/{completeness.required} required documents
          </Text>
          <Text style={styles.rowProgressText}>
            updated {relativeTime(application.submitted_at)}
          </Text>
        </View>
      </View>

      <View style={styles.rowAction}>
        <Text style={styles.rowActionLabel}>
          {application.status === 'approved' || application.status === 'rejected'
            ? 'View application'
            : 'Review application'}
        </Text>
        <Ionicons name="arrow-forward" size={15} color={adminColors.primary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  intro: {
    backgroundColor: adminColors.cream,
    borderRadius: adminRadii.lg,
    borderWidth: 1,
    borderColor: '#EBCBA8',
    padding: 16,
    gap: 6,
  },
  introTitle: {
    fontSize: adminType.title,
    fontWeight: '800',
    color: adminColors.darkBrown,
    letterSpacing: -0.3,
  },
  introText: {
    fontSize: adminType.small,
    color: adminColors.textSecondary,
    lineHeight: 18,
  },
  liveError: {
    color: adminColors.danger,
    fontSize: adminType.small,
    paddingVertical: 8,
  },
  liveRefresh: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  liveRefreshText: {
    color: adminColors.primary,
    fontSize: adminType.small,
    fontWeight: '700',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  resultCount: {
    fontSize: adminType.tiny,
    fontWeight: '700',
    letterSpacing: 1,
    color: adminColors.textSecondary,
    textTransform: 'uppercase',
  },
  row: {
    backgroundColor: adminColors.surface,
    borderRadius: adminRadii.lg,
    borderWidth: 1,
    borderColor: adminColors.border,
    padding: 16,
    gap: 14,
  },
  rowPressed: {
    backgroundColor: adminColors.surfacePressed,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: adminType.subheading,
    fontWeight: '800',
    color: adminColors.textPrimary,
  },
  rowMeta: {
    fontSize: adminType.tiny,
    color: adminColors.textSecondary,
    lineHeight: 16,
    fontWeight: '600',
  },
  rowProgress: {
    gap: 7,
  },
  rowProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowProgressText: {
    fontSize: adminType.tiny,
    color: adminColors.textMuted,
    fontWeight: '600',
    flexShrink: 1,
  },
  rowAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: adminColors.border,
    paddingTop: 12,
  },
  rowActionLabel: {
    fontSize: adminType.body,
    fontWeight: '800',
    color: adminColors.primary,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  backLinkLabel: {
    fontSize: adminType.small,
    fontWeight: '700',
    color: adminColors.primary,
  },
});
