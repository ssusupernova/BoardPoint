import { useState, type ComponentProps } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileAvatar } from '@/components/common/ProfileAvatar/ProfileAvatar';
import { tabClearance } from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation.styles';
import { href, landlordPaymentDetails, landlordPropertyDetails, routes } from '@/routes';
import { useAuthSession } from '@/services/auth';
import { useAvatarUrl } from '@/services/avatar';
import { dashboardStats, monthAt, type Capacity } from '@/services/dashboardStats';
import { useDomainStatus, useLandlordData, useLandlordDataReady } from '@/services/landlordData';
import { useLandlordMaintenanceState } from '@/services/maintenance';
import { listingPhotoPublicUrl } from '@/services/propertyMedia';
import { colors } from '@/theme';
import { formatPeso } from '@/utils/currency';
import { formatDisplayDate, manilaDate } from '@/utils/date';
import { styles as s } from './LandlordDashboardScreen.styles';

type Icon = ComponentProps<typeof Ionicons>['name'];
type Event = { id:string; title:string; detail:string; at:string; icon:Icon; route:Href };
const sky = '#98C5E2';
const hold = '#B29A88';
const percent = (spaces: Capacity | null) => spaces?.total ? `${Math.round(spaces.occupied * 100 / spaces.total)}%` : '—';
const money = (value: number | null) => value === null ? 'Unavailable' : formatPeso(value);

// Two clipped semicircles form a clockwise arc on both native and web.
function Arc({ fraction, color }: { fraction:number; color:string }) {
  return <>{[0,1].map(side => {
    const degrees = Math.min(180, fraction * 360 - side * 180);
    if (degrees <= 0) return null;
    return <View key={side} style={{position:'absolute', top:0, left:side ? 0 : 59, width:59, height:118, overflow:'hidden'}}>
      <View style={{width:118,height:118,left:side ? 0 : -59,transform:[{rotate:`${degrees}deg`}]}}>
        <View style={{width:59,height:118,left:side ? 59 : 0,backgroundColor:color}} />
      </View>
    </View>;
  })}</>;
}

function Occupancy({ spaces }: { spaces:Capacity | null }) {
  const denominator = spaces?.total || 1;
  const rows = [
    {label:'Occupied', color:colors.primary, count:spaces?.occupied},
    {label:'Available', color:sky, count:spaces?.available},
    {label:'Reserved', color:hold, count:spaces?.reserved},
    {label:'Unavailable', color:colors.cream, count:spaces?.unavailable},
    {label:'Total capacity', color:'transparent', count:spaces?.total},
  ];
  return <View style={s.panel}>
    <View style={s.between}><Text style={s.heading}>Occupancy</Text><Text style={s.small}>Today · spaces</Text></View>
    <View style={s.donutRow}>
      <View style={s.donut}>
        {spaces && <>
          <Arc fraction={(spaces.total-spaces.unavailable)/denominator} color={hold} />
          <Arc fraction={(spaces.occupied+spaces.available)/denominator} color={sky} />
          <Arc fraction={spaces.occupied/denominator} color={colors.primary} />
        </>}
        <View style={s.hole}><Text style={s.statValue}>{percent(spaces)}</Text><Text style={s.small}>Occupied</Text></View>
      </View>
      <View style={s.legend}>
        {rows.map(({label,color,count},i) => (i===2 || i===3) && !count ? null : (
          <View key={label} style={[s.legendRow,i===4 && {borderBottomWidth:0}]}>
            <View style={[s.key,{backgroundColor:color}]} />
            <Text style={[s.copy,i===4 ? s.title : s.label]}>{label}</Text><Text style={s.title}>{count ?? '—'}</Text>
          </View>
        ))}
      </View>
    </View>
  </View>;
}

function Selector({label, value, options, onChange}: {
  label:string; value:string; options:{name:string; id:string}[]; onChange:(id:string)=>void;
}) {
  const [open,setOpen] = useState(false);
  return <>
    <Pressable style={s.picker} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={() => setOpen(true)} hitSlop={3}>
      {label === 'Overview month' && <Ionicons name="calendar-outline" size={16} color={colors.primary} />}
      <Text style={s.small}>{value}</Text><Ionicons name="chevron-down" size={14} color={colors.darkBrown} />
    </Pressable>
    <Modal visible={open} animationType="fade" transparent onRequestClose={() => setOpen(false)}>
      <SafeAreaView style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Dismiss" />
        <View style={s.menu}>
          <Text style={s.heading}>{label}</Text>
          <ScrollView>{options.map(o => <Pressable key={o.id} accessibilityRole="button" accessibilityState={{selected:value===o.name}}
            style={[s.option,value===o.name && {backgroundColor:colors.cream}]} onPress={() => {onChange(o.id);setOpen(false);}}>
            <Text style={s.title}>{o.name}</Text>
          </Pressable>)}</ScrollView>
          <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={s.option}><Text style={s.link}>Cancel</Text></Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  </>;
}

function tick(value:number) {
  const unit = value >= 1e9 ? 1e9 : value >= 1e6 ? 1e6 : value >= 1000 ? 1000 : 1;
  return `₱${Number((value/unit).toFixed(unit===1 ? 2 : 1))}${unit===1e9?'B':unit===1e6?'M':unit===1000?'k':''}`;
}

function Performance({stats, ready, setMonths}: {stats:ReturnType<typeof dashboardStats>; ready:boolean; setMonths:(n:number)=>void}) {
  const [focus,setFocus] = useState('');
  const {series} = stats;
  const max = Math.max(1,...series.map(m => Math.max(m.collected,m.outstanding ?? 0)));
  const unit = 10 ** Math.floor(Math.log10(max/4));
  const step = Math.ceil(max/4/unit)*unit;
  const point = series.find(m => m.start === focus);
  const description = (m: typeof series[number]) => `${m.title} · Collected ${money(m.collected)} · Outstanding ${money(m.outstanding)}`;
  return <View style={s.panel}>
    <View style={[s.between,{flexWrap:'wrap'}]}>
      <Text style={[s.heading,{fontSize:15}]}>Monthly Performance</Text>
      <Selector label="Performance period" value={`Last ${series.length} months`} options={[3,6].map(n => ({id:String(n),name:`Last ${n} months`}))}
        onChange={id => {setMonths(Number(id));setFocus('');}} />
    </View>
    {!ready || !stats.hasRent ? <Text style={[s.label,{textAlign:'center',paddingVertical:20}]}>
      {ready ? 'No rent bills or receipts recorded yet.' : 'Rent history unavailable.'}
    </Text> : <>
      <View style={s.plot}>
        {[0,1,2,3,4].map(i => <View key={i} style={[s.grid,{bottom:`${25*i}%`}]}>
          <Text style={s.axis} numberOfLines={1} adjustsFontSizeToFit>{tick(i*step)}</Text><View style={s.line} />
        </View>)}
        <View style={s.groups}>
          {series.map(m => <Pressable key={m.start} style={s.bars} accessibilityRole="button" accessibilityLabel={description(m)}
            onPress={() => setFocus(m.start)} onHoverIn={() => setFocus(m.start)} onFocus={() => setFocus(m.start)}>
            <View style={[s.bar,{backgroundColor:colors.primary,height:`${m.collected*25/step}%`}]} />
            {m.outstanding == null ? <Text style={[s.small,{width:'32%',textAlign:'center'}]}>–</Text> :
              <View style={[s.bar,{backgroundColor:sky,height:`${m.outstanding*25/step}%`}]} />}
            <Text style={s.month}>{m.label}</Text>
          </Pressable>)}
        </View>
      </View>
      <Text style={s.small} accessibilityLiveRegion="polite">{point ? description(point) : `Through ${stats.month.title} · Select a month for amounts.`}</Text>
      {series.some(m => m.outstanding == null) && <Text style={s.small}>– Incomplete balance history</Text>}
    </>}
    <View style={[s.row,{justifyContent:'center', flexWrap:'wrap'}]}>
      <View style={s.row}><View style={[s.key,{backgroundColor:colors.primary}]} /><Text style={s.small}>Rent collected</Text></View>
      <View style={s.row}><View style={[s.key,{backgroundColor:sky}]} /><Text style={s.small}>Outstanding rent</Text></View>
    </View>
  </View>;
}

export default function LandlordDashboardScreen() {
  const { session } = useAuthSession();
  const owner = session?.user.id ?? null;
  const avatar = useAvatarUrl(owner);
  const data = useLandlordData();
  const ready = useLandlordDataReady('properties');
  const tenants = useLandlordDataReady('tenancies');
  const rent = useLandlordDataReady('rent');
  const rentLoading = [useDomainStatus('properties'), useDomainStatus('tenancies'), useDomainStatus('rent')]
    .every(status => status !== 'error') && !rent;
  const requests = useLandlordDataReady('requests');
  const notices = useLandlordDataReady('notifications');
  const maintenance = useLandlordMaintenanceState();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selected,setSelected] = useState('');
  const [months,setMonths] = useState(6);
  const [expanded,setExpanded] = useState(false);
  if (!session || !owner) return null;
  const today = manilaDate();
  const stats = dashboardStats(data, owner, today, selected || today, months);
  const owned = new Map(stats.inventory.map(({property:p}) => [p.id,p]));
  const tickets = maintenance.tickets.filter(t => owned.has(t.propertyId));
  const maintenanceReady = ready && !maintenance.loading && !maintenance.error;
  const unread = notices ? data.notifications.filter(n => !n.read).length : 0;
  const operations: {icon:Icon; label:string; caption:string; value:number|null; route:Href}[] = [
    {icon:'business-outline', label:'Properties', caption:stats.month.title, value:ready ? stats.properties : null, route:routes.landlordProperties},
    {icon:'mail-unread-outline', label:'Rental Requests', caption:'Today ›', value:requests ? stats.requestsToday : null, route:routes.landlordRequests},
    {icon:'construct-outline', label:'Maintenance', caption:'Open now', value:maintenanceReady ? tickets.filter(t => ['submitted','scheduled','in_progress'].includes(t.status)).length : null, route:routes.landlordMaintenance},
  ];
  const events: Event[] = [];
  if (requests) for (const q of stats.requests) events.push({id:`request:${q.id}`,title:'Rental request',detail:`${q.renterName} · ${owned.get(q.propertyId)?.name}`,at:q.createdAt,route:routes.landlordRequest(q.id),icon:'mail-outline'});
  if (maintenanceReady) for (const t of tickets) events.push({id:`ticket:${t.id}`,title:`Maintenance · ${t.category}`,detail:`${owned.get(t.propertyId)?.name} · ${t.status.replace(/_/g,' ')}`,at:t.updatedAt || t.createdAt,route:href(`/landlord/maintenance?ticketId=${encodeURIComponent(t.id)}`),icon:'construct-outline'});
  if (rent) for (const p of stats.payments) events.push({id:`payment:${p.id}`,title:`Rent received · ${formatPeso(p.amount)}`,detail:owned.get(p.propertyId)!.name,at:p.createdAt,route:landlordPaymentDetails(p.billId),icon:'wallet-outline'});
  if (ready) for (const p of owned.values()) if (p.createdAt) events.push({id:`property:${p.id}`,title:'Property added',detail:p.name,at:p.createdAt,route:landlordPropertyDetails(p.id),icon:'business-outline'});
  const recent = [...new Map(events.map(event => [event.id,event])).values()].sort((a,b) => Date.parse(b.at)-Date.parse(a.at));
  const name = session.user.fullName.trim() || session.user.username;
  const hour = (new Date().getUTCHours() + 8) % 24;
  const loading = !ready || !tenants || !requests || !rent || !maintenanceReady;
  const monthOptions = Array.from({length:Math.max(24, ...stats.inventory.map(({property}) => {
    const first = property.createdAt && manilaDate(property.createdAt);
    return first ? (Number(today.slice(0,4))-Number(first.slice(0,4)))*12+Number(today.slice(5,7))-Number(first.slice(5,7))+1 : 0;
  }))},(_,i) => { const m=monthAt(today,-i); return {id:m.start,name:m.title}; });
  return <View style={s.root}>
    <StatusBar style="dark" />
    <ScrollView style={s.root} showsVerticalScrollIndicator={false} contentContainerStyle={[s.page,{paddingTop:insets.top+16,paddingBottom:tabClearance(insets.bottom)}]}>
      <View style={s.row}>
        <ProfileAvatar name={name} uri={avatar.url} size={44} onPress={() => router.push(routes.landlordProfile)} />
        <View style={s.copy}>
          <Text style={s.label} numberOfLines={1}>Good {hour<12?'morning':hour<18?'afternoon':'evening'}{session.user.username ? `, @${session.user.username}` : ''}</Text>
          <Text style={s.name} numberOfLines={1}>{name}</Text><Text style={s.small}>Property Manager</Text>
        </View>
        <Pressable style={s.bell} accessibilityRole="button" accessibilityLabel={`Notifications${unread ? `, ${unread} unread` : ''}`} onPress={() => router.push(routes.landlordNotifications)}>
          <Ionicons name="notifications-outline" size={22} color={colors.darkBrown} />{unread>0 && <View style={s.dot} />}
        </Pressable>
      </View>
      <View style={s.between}>
        <Text style={s.name}>Overview</Text>
        <Selector label="Overview month" value={stats.month.title} options={monthOptions} onChange={setSelected} />
      </View>
      <View style={s.hero}>
        <View pointerEvents="none" style={s.wave} /><View pointerEvents="none" style={[s.wave,{left:'-36%',bottom:-84,transform:[{rotate:'8deg'}]}]} />
        <View style={s.row}>
          <View style={s.copy}>
            <Text style={s.heroTitle}>Monthly Revenue ({stats.month.title})</Text>
            <Text style={s.amount} numberOfLines={1} adjustsFontSizeToFit>{rent ? formatPeso(stats.revenue) : rentLoading ? '…' : 'Unavailable'}</Text>
          </View>
          <Ionicons name="wallet-outline" size={40} color={colors.ivory} />
        </View>
      </View>
      <View style={s.stats}>{operations.map(o => <Pressable key={o.label} accessibilityLabel={o.label} accessibilityRole="button" style={s.stat} onPress={() => router.push(o.route)}>
        <Ionicons name={o.icon} size={20} color={colors.primary} />
        <Text style={s.statValue}>{o.value ?? '—'}</Text><Text style={s.statLabel}>{o.label}</Text><Text style={s.small}>{o.caption}</Text>
      </Pressable>)}</View>
      {maintenance.error && <Pressable accessibilityRole="button" onPress={maintenance.reload}><Text style={s.link}>Maintenance unavailable · Retry</Text></Pressable>}
      <Occupancy spaces={tenants ? stats.capacity : null} />
      <Performance stats={stats} ready={rent} setMonths={setMonths} />
      <View style={s.between}>
        <Text style={s.heading}>Recent Activity</Text>
        {recent.length>3 && <Pressable hitSlop={10} accessibilityRole="button" onPress={() => setExpanded(!expanded)}><Text style={s.link}>{expanded ? 'Show less' : 'View all'}</Text></Pressable>}
      </View>
      <View style={s.list}>
        {!recent.length && <Text style={[s.label,{paddingVertical:16}]}>{loading ? 'Activity is not fully loaded.' : 'No recent activity.'}</Text>}
        {recent.slice(0,expanded ? recent.length : 3).map((event,i) => <Pressable key={event.id} accessibilityRole="button" style={[s.item,i>0 && s.divider]} onPress={() => router.push(event.route)}>
          <View style={s.tile}><Ionicons name={event.icon} size={19} color={colors.primary} /></View>
          <View style={s.copy}><Text style={s.title} numberOfLines={2}>{event.title}</Text><Text style={s.small} numberOfLines={2}>{event.detail}</Text></View>
          <Text style={s.small}>{manilaDate(event.at)===today ? new Date(event.at).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'}) : formatDisplayDate(manilaDate(event.at))}</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.darkBrown} />
        </Pressable>)}
      </View>
      <View style={s.between}><Text style={s.heading}>My Properties</Text><Pressable hitSlop={10} accessibilityRole="button" onPress={() => router.push(routes.landlordProperties)}><Text style={s.link}>View all</Text></Pressable></View>
      <View style={s.list}>
        {!ready || !stats.inventory.length ? <Text style={[s.label,{paddingVertical:16}]}>{ready ? 'No properties yet.' : 'Properties unavailable.'}</Text> :
          stats.inventory.slice(0,3).map(({property:p,spaces},i) => {
            const picture = listingPhotoPublicUrl(p.photos[0] ?? p.imageUri);
            const live = tenants ? spaces : null;
            return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Open ${p.name}`} style={[s.item,i>0 && s.divider]} onPress={() => router.push(landlordPropertyDetails(p.id))}>
              {picture ? <Image source={{uri:picture}} style={s.tile} contentFit="cover" /> : <View style={s.tile}><Ionicons name="business-outline" color={colors.primary} size={20} /></View>}
              <View style={s.copy}>
                <View style={s.between}><Text style={[s.title,s.copy]} numberOfLines={1}>{p.name}</Text><Text style={s.title}>{percent(live)}</Text></View>
                <Text style={s.small}>{p.moderationStatus==='hidden'?'Hidden':p.listingStatus} · {live ? `${live.occupied}/${live.total} occupied today` : 'Occupancy unavailable'}</Text>
                <View style={s.track}>{live && live.total>0 && <View style={[s.track,{marginTop:0,backgroundColor:colors.primary,width:`${live.occupied*100/live.total}%`}]} />}</View>
              </View>
            </Pressable>;
          })}
      </View>
    </ScrollView>
  </View>;
}
