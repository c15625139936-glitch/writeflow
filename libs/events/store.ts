import { createAdminClient } from '@/libs/supabase/admin';
import type { TrackEvent } from './types';

/** 批量写入 events 表，返回写入条数 */
export async function addEvents(events: TrackEvent[]): Promise<number> {
  const rows = events
    .filter((e) => e.sessionId && e.event)
    .map((e) => ({
      name: e.event,
      session_id: e.sessionId,
      user_id: e.userId ?? null,
      props: e.metadata ?? {},
      created_at: e.occurredAt ?? new Date().toISOString(),
    }));

  if (rows.length === 0) return 0;

  const admin = createAdminClient();
  const { error } = await admin.from('events').insert(rows);

  if (error) {
    console.error('[events insert]', error.message);
    throw new Error(error.message);
  }
  return rows.length;
}

export interface StoredEvent {
  name: string;
  session_id: string | null;
  user_id: string | null;
  props: Record<string, unknown> | null;
  created_at: string;
}

/** 读取 events 表（保留最近 5000 条，够 Demo 用） */
export async function readAllEvents(): Promise<StoredEvent[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('events')
    .select('name, session_id, user_id, props, created_at')
    .order('created_at', { ascending: false })
    .limit(5000);

  if (error) {
    console.error('[events select]', error.message);
    return [];
  }
  return (data ?? []) as StoredEvent[];
}
