import { Redirect } from 'expo-router';
import { useAuthSession } from '@/services/auth';
import { routes, dashboardForRole } from '@/routes';
import { getLandlordVerification } from '@/services/landlordVerification';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/theme';

export default function HomeRoute() {
  const { session, hydrated } = useAuthSession();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function resolve() {
      if (!hydrated) return;
      if (!session) { setTarget(String(routes.signIn)); return; }
      const role = session.user.role;
      if (role === 'super_admin') { setTarget(String(routes.admin)); return; }
      if (role === 'landlord') {
        const v = await getLandlordVerification(session.user.id).catch(() => null);
        if (cancelled) return;
        if (v?.status === 'approved') setTarget(String(routes.landlordDashboard));
        else if (v?.status === 'pending' || v?.status === 'under_review') setTarget(String(routes.landlordVerificationPending));
        else setTarget(String(routes.landlordVerification));
        return;
      }
      if (role === 'renter') { setTarget(String(dashboardForRole('renter'))); return; }
      // fallback for legacy 'user' role
      setTarget(String(dashboardForRole('renter')));
    }
    void resolve();
    return () => { cancelled = true; };
  }, [session, hydrated]);

  if (!target) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /></View>;
  return <Redirect href={target as never} />;
}
