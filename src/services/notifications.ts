/**
 * BoardPoint renter notifications.
 *
 * Reads the signed-in renter's rows from `public.renter_notifications` and
 * persists read state there. Nothing is seeded: a new account starts with an
 * empty notification centre until a bill, request, or maintenance event
 * creates one.
 */

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { supabase } from '@/backend/config/supabase';
import type { AppNotification, NotificationAction, NotificationCategory } from '@/data/types';
import { useAuthSession } from '@/services/auth';
import { formatDisplayDate, MONTH_ABBRS } from '@/utils/date';

interface DbNotificationRow {
  id: string;
  category: string;
  day: string;
  timestamp_label: string;
  title: string;
  description: string;
  status_label: string | null;
  is_read: boolean;
  created_at: string;
}

function categoryOf(value: string): NotificationCategory {
  if (value === 'maintenance' || value === 'rent' || value === 'request') return value;
  return 'bills';
}

function actionFor(category: NotificationCategory): NotificationAction {
  if (category === 'maintenance') return { kind: 'maintenance' };
  if (category === 'request' || category === 'rent') return { kind: 'request' };
  return { kind: 'bills' };
}

function actionLabelFor(category: NotificationCategory): string {
  if (category === 'maintenance') return 'View maintenance request';
  if (category === 'request' || category === 'rent') return 'View request';
  return 'View bills';
}

function dayOf(createdAt: string): 'today' | 'earlier' {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return 'earlier';
  return date.toDateString() === new Date().toDateString() ? 'today' : 'earlier';
}

function timestampOf(row: DbNotificationRow): string {
  if (row.timestamp_label?.trim()) return row.timestamp_label;
  const date = new Date(row.created_at);
  if (Number.isNaN(date.getTime())) return formatDisplayDate(row.created_at);
  const clock = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date.getDate()} ${MONTH_ABBRS[date.getMonth()]} · ${clock}`;
}

function mapRow(row: DbNotificationRow): AppNotification {
  const category = categoryOf(row.category);
  return {
    id: row.id,
    category,
    day: dayOf(row.created_at),
    createdAt: row.created_at,
    timestampLabel: timestampOf(row),
    title: row.title,
    description: row.description,
    statusLabel: row.status_label ?? undefined,
    actionLabel: actionLabelFor(category),
    action: category === 'request'
      ? { kind: 'request', requestId: /^request-([\da-f-]{36})-(?:approved|rejected|submitted)$/i.exec(row.id)?.[1] }
      : actionFor(category),
    read: row.is_read,
  };
}

async function loadNotifications(renterId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('renter_notifications')
    .select('*')
    .eq('renter_id', renterId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message || 'Could not load your notifications.');
  return ((data ?? []) as DbNotificationRow[]).map(mapRow);
}

export function useNotificationsState(): {
  notifications: AppNotification[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    ownerId: string | null;
    revision: number;
    notifications: AppNotification[];
    error: string | null;
  }>({ ownerId: null, revision: -1, notifications: [], error: null });

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useFocusEffect(useCallback(() => {
    if (!renterId) return;
    reload();
    const timer = setInterval(reload, 30000);
    return () => clearInterval(timer);
  }, [reload, renterId]));

  useEffect(() => {
    let active = true;
    if (!renterId) {
      return () => {
        active = false;
      };
    }
    void loadNotifications(renterId)
      .then((rows) => {
        if (!active) return;
        setResult({ ownerId: renterId, revision, notifications: rows, error: null });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setResult({
          ownerId: renterId,
          revision,
          notifications: [],
          error: cause instanceof Error ? cause.message : 'Could not load your notifications.',
        });
      });
    return () => {
      active = false;
    };
  }, [renterId, revision]);

  const fresh = result.ownerId === renterId && result.revision === revision;

  return {
    notifications: renterId && result.ownerId === renterId ? result.notifications : [],
    loading: renterId ? !fresh : false,
    error: renterId && fresh ? result.error : null,
    reload,
  };
}

export function useNotifications(): AppNotification[] {
  return useNotificationsState().notifications;
}

export function useUnreadCount(): number {
  const items = useNotifications();
  return items.reduce((count, item) => (item.read ? count : count + 1), 0);
}

export async function markNotificationRead(id: string): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { error } = await supabase
    .from('renter_notifications')
    .update({ is_read: true })
    .eq('renter_id', session.user.id)
    .eq('id', id);
  if (error) throw new Error(error.message || 'Could not update that notification.');
}

export async function markAllNotificationsRead(): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { error } = await supabase
    .from('renter_notifications')
    .update({ is_read: true })
    .eq('renter_id', session.user.id);
  if (error) throw new Error(error.message || 'Could not update your notifications.');
}

export interface PushNotificationInput {
  category: NotificationCategory;
  title: string;
  description: string;
  statusLabel?: string;
}

export async function addNotification(notification: AppNotification): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { error } = await supabase.from('renter_notifications').upsert(
    {
      id: notification.id,
      renter_id: session.user.id,
      category: notification.category,
      day: notification.day,
      timestamp_label: notification.timestampLabel,
      title: notification.title,
      description: notification.description,
      status_label: notification.statusLabel ?? null,
      is_read: notification.read ?? false,
      created_at: new Date().toISOString(),
    },
    { onConflict: 'renter_id,id', ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message || 'Could not save that notification.');
}

/**
 * Creates a notification for the signed-in renter. Used by renter actions
 * (requests, payments, reports) so the centre reflects real events.
 */
export async function pushNotification(input: PushNotificationInput): Promise<void> {
  const now = new Date();
  const clock = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  await addNotification({
    id: Crypto.randomUUID(),
    category: input.category,
    day: 'today',
    timestampLabel: `${now.getDate()} ${MONTH_ABBRS[now.getMonth()]} · ${clock}`,
    title: input.title,
    description: input.description,
    statusLabel: input.statusLabel,
    read: false,
  });
}
