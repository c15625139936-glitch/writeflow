/**
 * POST /api/payment/checkout
 *
 * 创建结账会话（MockProvider 实现）。
 * 运行时：Edge 可用，但 Node.js 更稳。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { mockPaymentProvider } from '@/libs/payment/mock';
import { PLANS, type PlanId } from '@/libs/payment/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: { plan: PlanId; interval: 'monthly' | 'yearly'; userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  if (!body.plan || !PLANS[body.plan]) {
    return NextResponse.json({ error: 'valid plan required' }, { status: 400 });
  }
  if (!body.interval || !['monthly', 'yearly'].includes(body.interval)) {
    return NextResponse.json({ error: 'interval must be monthly|yearly' }, { status: 400 });
  }

  const session = await mockPaymentProvider.createCheckout({
    userId: body.userId ?? 'anonymous',
    plan: body.plan,
    interval: body.interval,
    successUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard`,
    cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/pricing`,
  });

  return NextResponse.json({ ok: true, session });
}
