import type { Href } from 'expo-router';
import { routes } from '@/routes';
import { useUnreadCount } from '@/services/notifications';
import {
  FloatingBottomNavigation,
  type NavTab,
} from '@/components/navigation/FloatingBottomNavigation/FloatingBottomNavigation';

export type RenterTab = 'home' | 'saved' | 'alerts' | 'payments' | 'profile';

type RenterTabConfig = Omit<NavTab<RenterTab>, 'badgeCount'> & { route: Href };

const TABS: RenterTabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.renterDashboard },
  { key: 'saved', label: 'Saved', icon: 'heart-outline', route: routes.renterSaved },
  {
    key: 'alerts',
    label: 'Notifications',
    icon: 'notifications-outline',
    route: routes.renterAlerts,
  },
  {
    key: 'payments',
    label: 'Payments',
    icon: 'card-outline',
    route: routes.renterPayments,
  },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.renterProfile },
];

type Props = { active: RenterTab };

/** Renter destination bar built on the shared floating navigation. */
export function BottomNavigation({ active }: Props) {
  const unread = useUnreadCount();
  const tabs: NavTab<RenterTab>[] = TABS.map((tab) =>
    tab.key === 'alerts' ? { ...tab, badgeCount: unread } : tab,
  );
  return <FloatingBottomNavigation tabs={tabs} active={active} />;
}
