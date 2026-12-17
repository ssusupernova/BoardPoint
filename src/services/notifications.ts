/**
 * BoardPoint renter notifications.
 *
 * Official notices use notifications. Keep legacy IDs in a separate namespace
 * until their provenance and links have been reconciled by the owner.
 */

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { bookingError } from './ownerRequests';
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

function timestampOf(row: Pick<DbNotificationRow, 'created_at' | 'timestamp_label'>): string {
  if (row.timestamp_label?.trim()) return row.timestamp_label;
  const date = new Date(row.created_at);
  if (Number.isNaN(date.getTime())) return formatDisplayDate(row.created_at);
  const clock = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date.getDate()} ${MONTH_ABBRS[date.getMonth()]} · ${clock}`;
}

function mapRow(row: DbNotificationRow): AppNotification {
  const category = categoryOf(row.category);
  return {
    id: `legacy:${row.id}`,
    category,
    day: dayOf(row.created_at),
    createdAt: row.created_at,
    timestampLabel: timestampOf(row),
    title: row.title,
    description: row.description,
    statusLabel: row.status_label ?? undefined,
    actionLabel: actionLabelFor(category),
    action: actionFor(category),
    read: row.is_read,
  };
}

async function loadNotifications(renterId: string): Promise<AppNotification[]> {
  const [official, legacy] = await Promise.all([
    supabase.from('notifications').select('id,category,title,body,related_table,related_id,is_read,created_at')
      .eq('user_id', renterId).order('created_at', { ascending: false }),
    supabase.from('renter_notifications').select('*').eq('renter_id', renterId).order('created_at', { ascending: false }),
  ]);
  if (official.error || legacy.error) throw new Error(official.error?.message || legacy.error?.message);
  const items = (legacy.data as DbNotificationRow[]).map(mapRow);
  for (const row of official.data) {
    const request = row.related_table === 'rental_requests';
    const category = request ? 'request' : categoryOf(row.category);
    items.push({ id: row.id, title: row.title, description: row.body, category, read: row.is_read,
      createdAt: row.created_at, day: dayOf(row.created_at), timestampLabel: timestampOf({ ...row, timestamp_label: '' }),
      actionLabel: actionLabelFor(category), action: request ? { kind: 'request', requestId: row.related_id } : actionFor(category) });
  }
  return items.sort((a,b) => Date.parse(b.createdAt!) - Date.parse(a.createdAt!));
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
  const { error } = await supabase.rpc('boardpoint_read_notices', id.startsWith('legacy:')
    ? { p_legacy_ids: [id.slice(7)] } : { p_ids: [id] });
  if (error) throw bookingError(error);
}

export async function markAllNotificationsRead(): Promise<void> {
  const { error } = await supabase.rpc('boardpoint_read_notices', {});
  if (error) throw bookingError(error);
}
