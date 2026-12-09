/**
 * GET /api/analytics/funnel
 * 按 session_id 去重统计付费转化漏斗，数据源为 events 表。
 */

import { NextResponse } from 'next/server';
import { readAllEvents } from '@/libs/events/store';
import type { TrackEventName } from '@/libs/events/types';

export const runtime = 'nodejs';

export interface FunnelStep {
  name: string;
  event: TrackEventName;
  uniqueSessions: number;
  rate: number;
}

export interface FunnelResponse {
  generatedAt: string;
  steps: FunnelStep[];
  topSessionIds: string[];
}

const FUNNEL_ORDER: { name: string; event: TrackEventName }[] = [
  { name: '定价页浏览', event: 'pricing_view' },
  { name: '点击升级', event: 'plan_click' },
  { name: '进入结账', event: 'checkout_start' },
  { name: '支付成功', event: 'purchase' },
];

export async function GET() {
  const all = await readAllEvents();

  const stepUniqueSessions = FUNNEL_ORDER.map(({ event }) => {
    const sids = new Set(
      all.filter((e) => e.name === event && e.session_id).map((e) => e.session_id as string)
    );
    return sids.size;
  });

  const steps: FunnelStep[] = FUNNEL_ORDER.map((s, i) => ({
    name: s.name,
    event: s.event,
    uniqueSessions: stepUniqueSessions[i],
    rate:
      i === 0
        ? 1
        : +(stepUniqueSessions[i] / Math.max(stepUniqueSessions[i - 1], 1)).toFixed(3),
  }));

  const sessionCounts = new Map<string, number>();
  for (const ev of all) {
    if (!ev.session_id) continue;
    sessionCounts.set(ev.session_id, (sessionCounts.get(ev.session_id) ?? 0) + 1);
  }
  const topSessionIds = Array.from(sessionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([sid]) => sid);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    steps,
    topSessionIds,
  } satisfies FunnelResponse);
}
