import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { HelpSupportScreen } from '@/components/common/HelpSupportScreen/HelpSupportScreen';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { BoardPointSwitch } from '@/components/ui/BoardPointSwitch/BoardPointSwitch';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { storageGet, storageSet } from '@/services/storage';
import { colors } from '@/theme';
import { goBackOr } from '@/utils/navigation';
import { styles } from './SettingsDetailScreen.styles';

type Prefs = { rentReminders: boolean; maintenanceUpdates: boolean; billingReceipts: boolean; };
const DEFAULT_PREFS: Prefs = { rentReminders: true, maintenanceUpdates: true, billingReceipts: true };
const STORAGE_KEY = 'prefs.notifications';

const TITLES: Record<string, { title: string; subtitle: string }> = {
  password: { title: 'Password & Security', subtitle: 'Manage how your account is protected' },
  notifications: { title: 'Notification Preferences', subtitle: 'Choose the updates you want to receive' },
  help: { title: 'Help & Support', subtitle: "We're here when you need us" },
  privacy: { title: 'Privacy Policy', subtitle: 'How BoardPoint handles your account data' },
  terms: { title: 'Terms & Conditions', subtitle: 'Guidelines for using BoardPoint' },
};

function ToggleRow({ icon, label, helper, value, onChange }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; helper: string; value: boolean; onChange: (next: boolean) => void; }) {
  return (
    <View style={styles.toggleCard}>
      <View style={styles.rowIcon}><Ionicons name={icon} size={18} color={colors.primary} /></View>
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleHelper}>{helper}</Text>
      </View>
      <BoardPointSwitch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

export default function SettingsDetailScreen() {
  const { session } = useAuthSession();
  const preferenceKey = session ? `${STORAGE_KEY}.${session.user.id}` : null;
  const { section: rawSection } = useLocalSearchParams<{ section: string }>();
  const section = TITLES[rawSection] ? rawSection : 'help';
  const meta = TITLES[section];
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!preferenceKey) return;
    void storageGet(preferenceKey).then((raw) => {
      if (cancelled || !raw) return;
      try {
        const parsed = JSON.parse(raw) as Partial<Prefs>;
        setPrefs({ ...DEFAULT_PREFS, ...parsed });
      } catch {
        // Keep defaults on malformed cache.
      }
    });
    return () => { cancelled = true; };
  }, [preferenceKey]);

  const updatePref = (key: keyof Prefs) => (next: boolean) => {
    if (!preferenceKey) return;
    const previous = prefs;
    const updated = { ...prefs, [key]: next };
    setPrefs(updated);
    setSaveError(null);
    void storageSet(preferenceKey, JSON.stringify(updated)).catch(() => {
      setPrefs(previous);
      setSaveError('Could not save your preference. Please try again.');
    });
  };

  const email = session?.user.email ?? 'Not available';

  if (section === 'help') {
    return (
      <HelpSupportScreen
        role="renter"
        onBack={() => goBackOr(routes.renterProfile)}
      />
    );
  }

  return (
    <ScreenContainer>
      <PageHeader title={meta.title} subtitle={meta.subtitle} onBack={() => goBackOr(routes.renterProfile)} />

      {section === 'password' ? (
        <>
          <View style={styles.noteCard}>
            <View style={styles.noteIcon}><Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} /></View>
            <View style={styles.noteCopy}>
              <Text style={styles.noteTitle}>Account security</Text>
              <Text style={styles.noteText}>Your BoardPoint account uses Supabase sign-in. We only show security details this app can confirm.</Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Account</Text>
            <View style={styles.row}>
              <View style={styles.rowLeft}><View style={styles.rowIcon}><Ionicons name="mail-outline" size={18} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={styles.rowLabel}>Email</Text><Text style={styles.rowValue}>{email}</Text></View></View>
            </View>
            <View style={[styles.row, styles.rowDivider]}>
              <View style={styles.rowLeft}><View style={styles.rowIcon}><Ionicons name="log-in-outline" size={18} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={styles.rowLabel}>Sign-in method</Text><Text style={styles.rowValue}>Email/username and password, or Google (if linked)</Text></View></View>
            </View>
            <View style={[styles.row, styles.rowDivider]}>
              <View style={styles.rowLeft}><View style={styles.rowIcon}><Ionicons name="key-outline" size={18} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={styles.rowLabel}>Password</Text><Text style={styles.rowValue}>Managed by your BoardPoint account. Use Forgot password on sign-in to reset it.</Text></View></View>
            </View>
            <View style={[styles.row, styles.rowDivider]}>
              <View style={styles.rowLeft}><View style={styles.rowIcon}><Ionicons name="phone-portrait-outline" size={18} color={colors.primary} /></View><View style={styles.rowCopy}><Text style={styles.rowLabel}>This session</Text><Text style={styles.rowValue}>Signed in on this device. Sign out from Profile if you need to end access.</Text></View></View>
            </View>
          </View>

          <Text style={styles.footnote}>Password change inside the app is not enabled for this account flow yet. For a reset, use “Forgot password” on the sign-in screen.</Text>
        </>
      ) : null}

      {section === 'notifications' ? (
        <>
          <View style={{ marginTop: 8 }}>
            <ToggleRow icon="calendar-outline" label="Rent reminders" helper="A nudge before your rent is due" value={prefs.rentReminders} onChange={updatePref('rentReminders')} />
            <ToggleRow icon="construct-outline" label="Maintenance updates" helper="Changes to your reported issues" value={prefs.maintenanceUpdates} onChange={updatePref('maintenanceUpdates')} />
            <ToggleRow icon="receipt-outline" label="Billing & receipts" helper="When bills are ready and payments clear" value={prefs.billingReceipts} onChange={updatePref('billingReceipts')} />
          </View>
          {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
          <Text style={styles.footnote}>Preferences are saved on this device. Some notifications may still appear when required for your account.</Text>
        </>
      ) : null}

      {section === 'privacy' ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Your privacy</Text>
          <Text style={styles.rowValue}>BoardPoint stores your profile, contact details, and saved preferences securely in Supabase so only authorized parties in your rental workflow can view what is required.</Text>
        </View>
      ) : null}

      {section === 'terms' ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Terms of use</Text>
          <Text style={styles.rowValue}>Keep listing, rental request, and contact information accurate. BoardPoint administrators may moderate listings or accounts that violate platform guidelines.</Text>
        </View>
      ) : null}
    </ScreenContainer>
  );
}
