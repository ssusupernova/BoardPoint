/**
 * BoardPoint renter room-interaction service.
 *
 * Records which listings a signed-in renter opened and exposes that history to
 * the personalized "Top Picks" ranking. Writes go through the
 * `record_room_view` database function, which increments the counter atomically
 * and always uses `auth.uid()` — callers can never attribute a view to another
 * account. Reads are limited by row-level security to the renter's own rows.
 */

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/backend/config/supabase';
import { useAuthSession } from '@/services/auth';

export interface RoomInteraction {
  roomId: string;
  /** How many times this renter has opened the room. */
  viewCount: number;
  /** ISO timestamp of the most recent view. */
  lastViewedAt: string;
}

export interface RoomInteractionsState {
  interactions: RoomInteraction[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Record one view of a room for the signed-in renter. Best-effort: a failure
 * (for example, the RPC migration has not been applied yet) is logged and never
 * surfaces to the room screen.
 */
export async function recordRoomView(roomId: string): Promise<void> {
  if (!roomId) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  const { error } = await supabase.rpc('record_room_view', { p_room_id: roomId });
  if (error) {
    // The function ships in a reviewed migration. Until it is applied, viewing
    // still works — only the recommendation signal is unavailable.
    console.warn('Room view was not recorded:', error.message);
  }
}

/** Load the signed-in renter's interaction history, newest first. */
export function useRoomInteractions(): RoomInteractionsState {
  const { session } = useAuthSession();
  const renterId = session?.user.id ?? null;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    renterId: string | null;
    revision: number;
    interactions: RoomInteraction[];
    error: string | null;
  }>({ renterId: null, revision: -1, interactions: [], error: null });

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    if (!renterId) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      const { data, error } = await supabase
        .from('renter_room_interactions')
        .select('room_id, view_count, last_viewed_at')
        .eq('renter_id', renterId)
        .order('last_viewed_at', { ascending: false });

      if (!active) return;
      if (error) {
        setResult({
          renterId,
          revision,
          interactions: [],
          error: error.message || 'Could not load your viewing history.',
        });
        return;
      }

      setResult({
        renterId,
        revision,
        interactions: (data ?? []).map((row) => ({
          roomId: String(row.room_id),
          viewCount: Number(row.view_count) || 0,
          lastViewedAt: row.last_viewed_at ?? new Date(0).toISOString(),
        })),
        error: null,
      });
    })();

    return () => {
      active = false;
    };
  }, [renterId, revision]);

  const fresh = result.renterId === renterId && result.revision === revision;

  return {
    interactions: renterId && fresh ? result.interactions : [],
    loading: renterId ? !fresh : false,
    error: renterId && fresh ? result.error : null,
    reload,
  };
}
