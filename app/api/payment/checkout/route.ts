/**
 * POST /api/payment/checkout
 *
 * 创建一个仿真结账会话。真实渠道（Stripe 等）在这一步会向支付网关
 * 请求 session 并返回托管页 URL；Mock 模式直接用本地 /checkout/mock 承担。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/libs/supabase/server';
import { PLANS, type BillingInterval, type PlanId } from '@/libs/payment/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body: { plan?: string; interval?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const plan = body.plan as PlanId;
  const interval = (body.interval as BillingInterval) ?? 'monthly';

  if (!plan || !PLANS[plan] || plan === 'free') {
    return NextResponse.json({ error: 'invalid plan' }, { status: 400 });
  }

  const order =
    'ord_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const amount =
    interval === 'monthly' ? PLANS[plan].priceMonthly : PLANS[plan].priceYearly;

  return NextResponse.json({
    session: {
      id: order,
      url: `/checkout/mock?plan=${plan}&interval=${interval}&order=${order}`,
      plan,
      interval,
      amount,
      currency: 'CNY',
      status: 'pending',
    },
  });
}
