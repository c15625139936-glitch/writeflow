/**
 * GET /api/analytics/funnel
 *
 * 按 session_id 去重统计四环节漏斗：landing → pricing → checkout → generate。
 * 数据来源：/api/events 进程内存 store。
 * Demo 阶段无持久化，进程重启即丢失 —— Day 4 接入真实存储后替换 readAllEvents 实现。
 */

import { NextResponse } from 'next/server';
import { readAllEvents, type TrackEvent } from '@/app/api/events/route';

export const runtime = 'nodejs';

export interface FunnelStep {
  name: string;
  event: TrackEvent['event'];
  uniqueSessions: number;
  rate: number; // 相对上一步的转化率，第一步为 1.0
}

export interface FunnelResponse {
  generatedAt: string;
  steps: FunnelStep[];
  topSessionIds: string[];
}

const FUNNEL_ORDER: { name: string; event: TrackEvent['event'] }[] = [
  { name: '着陆页浏览', event: 'landing_view' },
  { name: '定价页浏览', event: 'pricing_view' },
  { name: '结账点击', event: 'checkout_click' },
  { name: '笔记生成', event: 'note_generate' },
];

export async function GET() {
  const all = readAllEvents();

  // 每个 step 统计 session_id 去重数量
  const stepUniqueSessions = FUNNEL_ORDER.map(({ event }) => {
    const sids = new Set(all.filter((e) => e.event === event).map((e) => e.sessionId));
    return sids.size;
  });

  const maxSession = stepUniqueSessions[0] || 1;

  const steps: FunnelStep[] = FUNNEL_ORDER.map((s, i) => ({
    name: s.name,
    event: s.event,
    uniqueSessions: stepUniqueSessions[i],
    rate: i === 0 ? 1 : +(stepUniqueSessions[i] / Math.max(stepUniqueSessions[i - 1], 1)).toFixed(3),
  }));

  // 取 top 活跃 session_id（按事件数降序）
  const sessionCounts = new Map<string, number>();
  for (const ev of all) {
    sessionCounts.set(ev.sessionId, (sessionCounts.get(ev.sessionId) ?? 0) + 1);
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
