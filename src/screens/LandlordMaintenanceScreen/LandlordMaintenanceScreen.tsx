import { useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { CompactSelectField } from '@/components/common/CompactSelectField/CompactSelectField';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { propertyFormStyles as form } from '@/components/landlord/property/propertyFormStyles';
import { routes } from '@/routes';
import { goBackOr } from '@/utils/navigation';
import { useLandlordData } from '@/services/landlordData';
import { type LandlordMaintenanceStatus, useLandlordMaintenanceState, updateMaintenanceTicketStatus } from '@/services/maintenance';
import { formatDisplayDate, manilaDate } from '@/utils/date';

const statuses: {value: LandlordMaintenanceStatus; label: string}[] = [
  {value:'submitted',label:'Submitted'}, {value:'scheduled',label:'Scheduled'},
  {value:'in_progress',label:'In progress'}, {value:'completed',label:'Completed'}, {value:'rejected',label:'Rejected'},
];

export default function LandlordMaintenanceScreen() {
  const { ticketId } = useLocalSearchParams<{ticketId?: string}>();
  const { properties } = useLandlordData();
  const { tickets, loading, error, reload } = useLandlordMaintenanceState();
  const [filter,setFilter] = useState('all');
  const [busy,setBusy] = useState(false);
  const [failure,setFailure] = useState('');
  const lock = useRef(false);
  const rows = tickets.filter(t => ticketId ? t.id === ticketId : filter === 'all' || filter === t.status);
  async function change(id: string, status: LandlordMaintenanceStatus) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure('');
    try { await updateMaintenanceTicketStatus(id,status); reload(); }
    catch (cause) { setFailure(cause instanceof Error ? cause.message : 'Could not update ticket.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <ScreenContainer>
    <PageHeader title="Maintenance" onBack={() => goBackOr(routes.landlordDashboard)} />
    <View style={{gap:12}}>
      {!ticketId && <CompactSelectField fullWidth label="Status" value={filter} onSelect={setFilter}
        options={[{value:'all',label:'All tickets'},...statuses]} />}
      {failure ? <Text accessibilityRole="alert">{failure}</Text> : null}
      {loading ? <ActivityIndicator /> : error ? <><Text accessibilityRole="alert">{error}</Text><OutlineButton label="Retry" onPress={reload} /></>
        : !rows.length ? <Text style={form.sectionHint}>{ticketId ? 'Ticket unavailable.' : 'No matching maintenance tickets.'}</Text>
        : rows.map(t => {
          const property = properties.find(p => p.id === t.propertyId);
          return <View key={t.id} style={[form.sectionCard,{gap:10}]}>
            <Text style={form.sectionTitle}>{t.category}</Text>
            <Text style={form.sectionHint}>{[property?.name,property?.rooms.find(r => r.id === t.roomId)?.label,formatDisplayDate(manilaDate(t.createdAt))].filter(Boolean).join(' · ')}</Text>
            <Text>{t.details}</Text>
            <CompactSelectField fullWidth label="Ticket status" value={t.status} disabled={busy || ['completed','rejected'].includes(t.status)}
              options={statuses} onSelect={value => { if (value !== t.status) void change(t.id,value as LandlordMaintenanceStatus); }} />
          </View>;
        })}
    </View>
  </ScreenContainer>;
}
