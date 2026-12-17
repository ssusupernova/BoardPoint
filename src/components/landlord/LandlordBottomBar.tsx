import type { Href } from 'expo-router';
import { routes } from '@/routes';
import {
  FloatingBottomNavigation,
  type NavTab,
} from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation';

export type LandlordTab = 'home' | 'properties' | 'tenants' | 'finances' | 'profile';

type LegacyTab = 'overview' | 'maintenance' | 'leases';
type Config = Omit<NavTab<LandlordTab>, 'badgeCount'> & { route: Href };

const TABS: Config[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.landlordDashboard },
  {
    key: 'properties',
    label: 'Properties',
    icon: 'business-outline',
    route: routes.landlordProperties,
  },
  { key: 'tenants', label: 'Tenants', icon: 'people-outline', route: routes.landlordTenants },
  {
    key: 'finances',
    label: 'Finances',
    icon: 'wallet-outline',
    route: routes.landlordBills,
  },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.landlordProfile },
];

function normalizeTab(active: LandlordTab | LegacyTab): LandlordTab {
  if (active === 'overview' || active === 'maintenance') return 'home';
  if (active === 'leases') return 'tenants';
  return active;
}

type Props = { active: LandlordTab | LegacyTab };

/** Landlord destination bar built on the shared floating navigation. */
export function LandlordBottomBar({ active }: Props) {
  return <FloatingBottomNavigation landlord tabs={TABS} active={normalizeTab(active)} />;
}
