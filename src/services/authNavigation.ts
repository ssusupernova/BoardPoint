import type { Href } from 'expo-router';
import { dashboardForRole, routes } from '@/routes';
import type { AuthSession } from '@/services/auth';
import { loadChecklist } from '@/services/checklist';
import { getLandlordVerification } from '@/services/landlordVerification';

/** New Google renters have no username until they finish the profile step. */
export function needsRenterProfileCompletion(session: AuthSession): boolean {
  return session.user.role === 'renter' && !session.user.username.trim();
}

/**
 * Decide where a freshly authenticated session should land. Shared by the
 * email/password flow, Google sign-in, and the OAuth callback screen so every
 * entry point applies the same onboarding rules.
 */
export async function resolvePostAuthRoute(session: AuthSession): Promise<Href> {
  const { id, role, username } = session.user;

  if (role === 'renter') {
    if (!username.trim()) return routes.completeProfile;
    const checklist = await loadChecklist(id);
    return checklist ? dashboardForRole('renter') : routes.preferences;
  }

  if (role === 'landlord') {
    const verification = await getLandlordVerification(id);
    if (verification.status === 'approved') return dashboardForRole('landlord');
    if (verification.status === 'pending' || verification.status === 'under_review') {
      return routes.landlordVerificationPending;
    }
    return routes.landlordVerification;
  }

  if (role === 'super_admin') return routes.admin;
  return routes.home;
}
