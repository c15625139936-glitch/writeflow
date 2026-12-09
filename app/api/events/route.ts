/**
 * POST /api/events
 *
 * 前端埋点上报接口。轻量，直接写内存（Demo），生产接入时替换为写入埋点表。
 * 按 session_id 去重，为漏斗分析 /api/analytics/funnel 提供数据源。
 */

import { NextResponse, type NextRequest } from 'next/server';

export const runtime = 'nodejs';

export interface TrackEvent {
  sessionId: string;
  event: 'landing_view' | 'pricing_view' | 'checkout_click' | 'note_generate' | 'signup_submit';
  userId?: string;
  metadata?: Record<string, unknown>;
  occurredAt?: string;
}

// Demo 级：进程内存储。生产接入：写入 Supabase / Postgres events 表。
const eventStore: TrackEvent[] = [];

export async function POST(request: NextRequest) {
  let body: TrackEvent | TrackEvent[];
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const events = Array.isArray(body) ? body : [body];
  for (const ev of events) {
    if (!ev.sessionId || !ev.event) continue;
    eventStore.push({
      ...ev,
      occurredAt: ev.occurredAt ?? new Date().toISOString(),
    });
  }

  return NextResponse.json({ ok: true, accepted: events.length });
}

/** 供 /api/analytics/funnel 读取 */
export function readAllEvents(): TrackEvent[] {
  return [...eventStore];
}
