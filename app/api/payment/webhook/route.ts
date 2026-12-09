/**
 * POST /api/payment/webhook
 *
 * Mock 支付回调。真实渠道会带签名校验（Stripe-Signature 等），
 * 这里退化为"必须是已登录用户 + 合法 plan"。
 *
 * 幂等性：把 plan 写成某个值本身是幂等操作，重复投递不会产生副作用。
 * 这一点跟真实 webhook 的要求一致（第三方会重投）。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/libs/supabase/server';
import { createAdminClient } from '@/libs/supabase/admin';
import { PLANS, type PlanId } from '@/libs/payment/types';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body: { order?: string; plan?: string; interval?: string; action?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const plan = body.plan as PlanId;
  if (!plan || !PLANS[plan] || plan === 'free') {
    return NextResponse.json({ error: 'invalid plan' }, { status: 400 });
  }

  // 提权写入：profiles 对普通用户角色不可写
  const admin = createAdminClient();
  const { error } = await admin.from('profiles').update({ plan }).eq('id', user.id);

  if (error) {
    console.error('[payment/webhook]', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    plan,
    order: body.order ?? null,
    paidAt: new Date().toISOString(),
  });
}
