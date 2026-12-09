/**
 * POST /api/payment/webhook
 *
 * 支付回调入口。显式 Node.js Runtime。
 * Demo 阶段由 MockProvider 处理（无签名校验），真实接入时替换为 Stripe/微信验签。
 */

import { NextResponse, type NextRequest } from 'next/server';
import { mockPaymentProvider } from '@/libs/payment/mock';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const rawBody = await request.json();
  const headers = Object.fromEntries(request.headers.entries());

  const event = await mockPaymentProvider.handleWebhook(rawBody, headers);
  if (!event) {
    return NextResponse.json({ ok: false, error: 'unrecognized event' }, { status: 400 });
  }

  // ── 此处处理支付成功后的业务副作用 ─────────────────────────────
  // Demo 阶段只打印日志；生产接入：激活用户订阅计划、通知前端刷新配额
  console.log('[payment webhook]', event);

  return NextResponse.json({ ok: true, event });
}
