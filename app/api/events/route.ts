/**
 * POST /api/events
 * 埋点上报接口。存储实现见 libs/events/store.ts（写 Supabase events 表）。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { addEvents } from '@/libs/events/store';
import type { TrackEvent } from '@/libs/events/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: TrackEvent | TrackEvent[];
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const events = Array.isArray(body) ? body : [body];

  try {
    const accepted = await addEvents(events);
    return NextResponse.json({ ok: true, accepted });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
