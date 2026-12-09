import type {
  BillingInterval,
  CheckoutSession,
  PaymentEvent,
  PaymentProvider,
  PlanId,
} from './types';
import { PLANS } from './types';

/**
 * Mock 支付提供者 —— Demo 阶段的支付层。
 *
 * 行为：
 * - createCheckout：返回指向 /checkout/mock?session_id=... 的仿真结账页 URL；
 * - handleWebhook：mock 不验签，直接解析 body 返回事件，支持前端"确认支付"按钮调用；
 * - getSession：内存查询，进程重启即丢失（Demo 预期行为）。
 */

const sessions = new Map<string, CheckoutSession>();
const events: PaymentEvent[] = [];

function genId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function computeAmount(plan: PlanId, interval: BillingInterval): number {
  const cfg = PLANS[plan];
  return interval === 'monthly' ? cfg.priceMonthly : cfg.priceYearly;
}

export const mockPaymentProvider: PaymentProvider = {
  async createCheckout(input) {
    const amount = computeAmount(input.plan, input.interval);
    const session: CheckoutSession = {
      id: genId('cs'),
      url: `${input.successUrl.split('?')[0]}/checkout/mock?session_id=__SESSION_ID__`
        .replace('__SESSION_ID__', ''), // 用下面构造的 URL
      plan: input.plan,
      interval: input.interval,
      amount,
      currency: 'CNY',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    // 重新生成正确的 URL
    session.url = `/checkout/mock?session_id=${session.id}&plan=${input.plan}&interval=${input.interval}`;
    sessions.set(session.id, session);

    events.push({
      type: 'checkout.created',
      sessionId: session.id,
      userId: input.userId,
      plan: input.plan,
      interval: input.interval,
      amount,
      occurredAt: session.createdAt,
    });

    return session;
  },

  async handleWebhook(rawBody, _headers) {
    // Mock webhook 不做签名校验，直接从 body 读 sessionId + action
    const body = rawBody as {
      session_id?: string;
      action?: 'mark_paid' | 'mark_failed';
      user_id?: string;
    };

    if (!body?.session_id) return null;
    const session = sessions.get(body.session_id);
    if (!session) return null;

    const action = body.action ?? 'mark_paid';
    session.status = action === 'mark_failed' ? 'failed' : 'paid';

    const ev: PaymentEvent = {
      type: session.status === 'paid' ? 'checkout.paid' : 'checkout.failed',
      sessionId: session.id,
      userId: body.user_id ?? 'anonymous',
      plan: session.plan,
      interval: session.interval,
      amount: session.amount,
      occurredAt: new Date().toISOString(),
    };
    events.push(ev);
    return ev;
  },

  async getSession(sessionId) {
    return sessions.get(sessionId) ?? null;
  },
};

/** 暴露只读的事件历史，便于 /api/analytics/funnel 消费 */
export function getMockPaymentEvents(): PaymentEvent[] {
  return [...events];
}
