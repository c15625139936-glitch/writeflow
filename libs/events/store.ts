/**
 * 埋点事件的共享存储层。
 *
 * Demo 级：进程内内存，dev 热更新或重启会清空。
 * Day 4 接入真实存储时，只改这个文件的实现（换成 Supabase events 表读写），
 * 两个调用方（/api/events 与 /api/analytics/funnel）都不需要动。
 */

export type TrackEventName =
  | 'landing_view'
  | 'pricing_view'
  | 'checkout_click'
  | 'note_generate'
  | 'signup_submit';

export interface TrackEvent {
  sessionId: string;
  event: TrackEventName;
  userId?: string;
  metadata?: Record<string, unknown>;
  occurredAt?: string;
}

const eventStore: TrackEvent[] = [];

/** 追加事件，返回真正接收的条数（缺 sessionId/event 的会被丢弃） */
export function addEvents(events: TrackEvent[]): number {
  let accepted = 0;
  for (const ev of events) {
    if (!ev.sessionId || !ev.event) continue;
    eventStore.push({
      ...ev,
      occurredAt: ev.occurredAt ?? new Date().toISOString(),
    });
    accepted++;
  }
  return accepted;
}

/** 读取全部事件（返回副本，防止调用方改到内部数组） */
export function readAllEvents(): TrackEvent[] {
  return [...eventStore];
}
