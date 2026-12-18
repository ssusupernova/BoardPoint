import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { CompactSelectField } from '@/components/common/CompactSelectField/CompactSelectField';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { propertyFormStyles as form } from '@/components/landlord/property/propertyFormStyles';
import { routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import {
  decideRentalRequest, hasRequestTerms, retryLandlordWorkspace, toRequestViews, useLandlordData,
  useLandlordDataReady, useLandlordDataError,
} from '@/services/landlordData';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate, manilaDate } from '@/utils/date';
import { toErrorMessage } from '@/utils/errors';
import { goBackOr } from '@/utils/navigation';
import { colors, fonts } from '@/theme';

const all = { label: 'All', value: '' };

export default function LandlordRequestsScreen() {
  const router = useRouter();
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const { session } = useAuthSession();
  const data = useLandlordData();
  const ready = useLandlordDataReady('requests');
  const error = useLandlordDataError(true, 'requests');
  const [property, setProperty] = useState('');
  const [room, setRoom] = useState('');
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useFocusEffect(useCallback(() => { void retryLandlordWorkspace(true); }, []));
  const properties = data.properties.filter(p => p.landlordId === session?.user.id);
  const rooms = properties.filter(p => !property || p.id === property).flatMap(p => p.rooms.map(r => ({
    label: property ? r.label : `${p.name} · ${r.label}`, value: r.id,
  })));
  const rows = toRequestViews(data).filter(r => properties.some(p => p.id === r.propertyId) &&
    (requestId ? requestId === r.id : (!property || property === r.propertyId) &&
      (!room || room === r.roomId) && (!status || status === r.status)));

  const decide = async (id: string, decision: 'approve' | 'decline') => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFailure('');
    try { await decideRentalRequest(id, decision); }
    catch (cause) { setFailure(toErrorMessage(cause)); }
    finally { setBusy(false); lock.current = false; }
  };

  return <ScreenContainer>
    <PageHeader title={requestId ? 'Rental request' : 'Rental requests'}
      onBack={() => goBackOr(requestId ? routes.landlordRequests : routes.landlordDashboard)} />
    {!requestId && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <CompactSelectField label="Property" value={property} options={[all, ...properties.map(p => ({ label: p.name, value: p.id }))]}
        onSelect={id => { setProperty(id); setRoom(''); }} />
      <CompactSelectField label="Room" value={room} options={[all, ...rooms]} onSelect={setRoom} />
      <CompactSelectField label="Status" value={status} onSelect={setStatus}
        options={[all, ...['Pending', 'Approved', 'Declined', 'Withdrawn'].map(value => ({ label: value, value }))]} />
    </View>}
    {!!failure && <Text accessibilityRole="alert" style={{ fontFamily: fonts.regular, color: colors.error }}>{failure}</Text>}
    {error ? null : !ready ? <ActivityIndicator /> : !rows.length ?
      <Text style={form.sectionHint}>{requestId ? 'Request not found or no longer accessible.' : 'No matching requests.'}</Text>
      : rows.map(r => <View style={[form.sectionCard, { gap: 8 }]} key={r.id}>
        <Text style={form.sectionTitle}>{r.renterName} · {r.status}</Text>
        <Text>{r.propertyName} · {r.roomLabel}</Text>
        <Text>Move-in: {r.moveInDate ? formatDisplayDate(r.moveInDate) : 'Not provided'}</Text>
        <Text>Occupants: {r.occupantCount ?? 'Not provided'}</Text>
        {r.status === 'Pending' && !hasRequestTerms(r) && <Text style={form.sectionHint}>Missing or outdated terms. Ask the renter to withdraw and resubmit.</Text>}
        <Text>{r.proposedRent != null ? 'Proposed rent' : 'Listed rent'}: {formatPeso(r.proposedRent ?? r.monthlyRent)}/mo</Text>
        <Text>Submitted: {formatDisplayDate(manilaDate(r.createdAt))}</Text>
        <Text numberOfLines={requestId ? undefined : 2}>{r.message || 'No message'}</Text>
        {!requestId ? <Pressable accessibilityRole="button" style={form.secondaryButton} onPress={() => router.push(routes.landlordRequest(r.id))}>
          <Text style={form.secondaryButtonText}>View Request</Text>
        </Pressable> : r.status === 'Pending' && <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable disabled={busy || !hasRequestTerms(r)} accessibilityRole="button" style={[form.primaryButton, { flex: 1, opacity: hasRequestTerms(r) ? 1 : 0.5 }]} onPress={() => void decide(r.id, 'approve')}>
            <Text style={form.primaryButtonText}>Accept</Text>
          </Pressable>
          <Pressable disabled={busy} accessibilityRole="button" style={[form.secondaryButton, { flex: 1 }]} onPress={() => void decide(r.id, 'decline')}>
            <Text style={form.secondaryButtonText}>Decline</Text>
          </Pressable>
        </View>}
      </View>)}
  </ScreenContainer>;
}
