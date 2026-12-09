/**
 * POST /api/events
 *
 * 前端埋点上报接口。存储实现见 libs/events/store.ts。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { addEvents, type TrackEvent } from '@/libs/events/store';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: TrackEvent | TrackEvent[];
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const events = Array.isArray(body) ? body : [body];
  const accepted = addEvents(events);

  return NextResponse.json({ ok: true, accepted });
}
