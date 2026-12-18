import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AccessDenied,
  ErrorState,
  LoadingState,
  Screen,
  SectionCard,
} from '@/components/admin/containers';
import { FilterChips, InlineNote, StatusPill } from '@/components/admin/primitives';
import { useAdminToast } from '@/components/admin/toast';
import {
  retryAdminStore,
  updatePreferences,
  useAdminStore,
} from '@/services/admin';
import { useAdminActor } from '@/services/admin/actor';
import { adminColors, adminRadii, adminType } from '@/theme/admin';
import type { AdminPreferences, DateRange } from '@/services/admin/types';
import { PERMISSION_LABELS } from '@/services/admin/types';

const AUTO_LOCK_OPTIONS = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: '120', label: '2 hours' },
];

const RANGE_OPTIONS: { value: DateRange; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
];

const TOGGLES: {
  key: 'notifyVerification' | 'notifyReports' | 'notifyUnresolved' | 'dailyDigest';
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    key: 'notifyVerification',
    label: 'Verification submissions',
    description: 'Notify when a landlord submits or resubmits an application.',
    icon: 'document-text-outline',
  },
  {
    key: 'notifyReports',
    label: 'New reports',
    description: 'Notify when a renter files a report or complaint.',
    icon: 'alert-circle-outline',
  },
  {
    key: 'notifyUnresolved',
    label: 'Unresolved cases',
    description: 'Notify about escalated and overdue cases.',
    icon: 'alarm-outline',
  },
  {
    key: 'dailyDigest',
    label: 'Daily digest',
    description: 'Bundle the day’s activity into one summary notification.',
    icon: 'mail-outline',
  },
];

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

/** Builds a typed patch for a boolean preference toggle. */
function togglePatch(
  key: 'notifyVerification' | 'notifyReports' | 'notifyUnresolved' | 'dailyDigest',
  value: boolean
): Partial<AdminPreferences> {
  switch (key) {
    case 'notifyVerification':
      return { notifyVerification: value };
    case 'notifyReports':
      return { notifyReports: value };
    case 'notifyUnresolved':
      return { notifyUnresolved: value };
    default:
      return { dailyDigest: value };
  }
}

export default function AdminSettingsScreen() {
  const { status, db, error } = useAdminStore();
  const actor = useAdminActor();
  const toast = useAdminToast();

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (status === 'loading' || (status === 'idle' && !db)) {
    return (
      <Screen>
        <LoadingState label="Loading settings…" />
      </Screen>
    );
  }

  if (status === 'error' || !db) {
    return (
      <Screen>
        <ErrorState
          message={error ?? 'Settings could not be loaded.'}
          onRetry={() => void retryAdminStore()}
        />
      </Screen>
    );
  }

  if (!actor) {
    return (
      <Screen>
        <AccessDenied message="Sign in with an administrator account to open admin settings." />
      </Screen>
    );
  }

  const canEditSettings = actor.permissions.includes('settings.manage');
  const prefs = db.preferences;

  const savePreferences = async (patch: Partial<AdminPreferences>) => {
    setBusy(true);
    setActionError(null);
    try {
      await updatePreferences(actor, patch);
      toast.success('Settings saved.');
    } catch (err) {
      const message = toMessage(err);
      setActionError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.intro}>
        <Text style={styles.introTitle}>Admin settings</Text>
        <Text style={styles.introText}>
          Preferences and data controls for this panel. Restricted actions are logged in the
          audit trail.
        </Text>
      </View>

      {/* profile */}
      <SectionCard title="Your administrator account">
        <View style={styles.profileRow}>
          <View style={styles.flex}>
            <Text style={styles.profileName}>{actor.fullName}</Text>
            <Text style={styles.profileMeta}>
              {actor.title} · {actor.email}
            </Text>
          </View>
          <StatusPill
            label="Super admin"
            tone="primary"
            icon="shield-checkmark-outline"
          />
        </View>
        <View style={styles.permissionWrap}>
          {actor.permissions.map((permission) => (
            <StatusPill key={permission} label={PERMISSION_LABELS[permission]} tone="success" subtle />
          ))}
        </View>
        <InlineNote tone="info" icon="lock-closed-outline">
          The panel has a single administrator role — super admin — which includes every module.
        </InlineNote>
      </SectionCard>

      {/* preferences */}
      <SectionCard
        title="Notification preferences"
        subtitle="Controls which events push a notification to this panel's inbox."
      >
        {!canEditSettings ? (
          <AccessDenied message="Your administrator role does not include changing admin settings." />
        ) : (
          <>
            {TOGGLES.map((toggle) => {
              const value = prefs[toggle.key] as boolean;
              return (
                <View key={toggle.key} style={styles.toggleRow}>
                  <View style={styles.toggleIcon}>
                    <Ionicons name={toggle.icon as keyof typeof Ionicons.glyphMap} size={16} color={adminColors.darkBrown} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.toggleLabel}>{toggle.label}</Text>
                    <Text style={styles.toggleDescription}>{toggle.description}</Text>
                  </View>
                  <Switch
                    value={value}
                    onValueChange={(next) => void savePreferences(togglePatch(toggle.key, next))}
                    disabled={busy}
                    trackColor={{ false: adminColors.borderStrong, true: adminColors.lightBlue }}
                    thumbColor={value ? adminColors.primary : adminColors.surface}
                    accessibilityLabel={`${toggle.label} notifications`}
                  />
                </View>
              );
            })}

            <View style={styles.divider} />

            <FilterChips
              label="Auto-lock session after inactivity"
              options={AUTO_LOCK_OPTIONS}
              value={String(prefs.autoLockMinutes)}
              onChange={(value) => void savePreferences({ autoLockMinutes: Number(value) })}
            />
            <FilterChips
              label="Default date range on module screens"
              options={RANGE_OPTIONS}
              value={prefs.defaultDateRange}
              onChange={(value) => void savePreferences({ defaultDateRange: value })}
            />

            {actionError ? <InlineNote tone="danger" icon="alert-circle-outline">{actionError}</InlineNote> : null}
          </>
        )}
      </SectionCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  profileName: {
    fontSize: adminType.heading,
    fontWeight: '800',
    color: adminColors.darkBrown,
  },
  profileMeta: {
    marginTop: 2,
    fontSize: adminType.tiny,
    color: adminColors.textSecondary,
    fontWeight: '600',
  },
  permissionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  toggleIcon: {
    width: 32,
    height: 32,
    borderRadius: adminRadii.sm,
    backgroundColor: adminColors.cream,
    borderWidth: 1,
    borderColor: '#EBCBA8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    fontSize: adminType.body,
    fontWeight: '800',
    color: adminColors.textPrimary,
  },
  toggleDescription: {
    marginTop: 2,
    fontSize: adminType.tiny,
    color: adminColors.textSecondary,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: adminColors.border,
  },
});
