/**
 * 支付抽象层 —— Demo 阶段用 MockProvider 承担结账与状态流转演示。
 *
 * 修订说明：
 * - 不引入真实收款 SDK（Stripe / 支付易 / 微信支付）；
 * - types.ts 定义 PaymentProvider 接口，后续接入真实渠道时只需新增一个实现类；
 * - checkout 返回的是仿真结账页 URL，webhook 直接改本地状态。
 */

export type PlanId = 'free' | 'basic' | 'pro';

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceMonthly: number; // 人民币 / 月
  priceYearly: number;  // 人民币 / 年（标注省 20%，即月价 × 12 × 0.8）
  dailyQuota: number;   // 每日生成配额
  features: string[];
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    priceYearly: 0,
    dailyQuota: 3,
    features: ['每日 3 篇生成', '基础品类模板', '社区支持'],
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    priceMonthly: 39,
    priceYearly: Math.round(39 * 12 * 0.8), // 374 ≈ 省 20%
    dailyQuota: 30,
    features: ['每日 30 篇生成', '全品类模板', '效果归因分析', '邮件支持'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 99,
    priceYearly: Math.round(99 * 12 * 0.8), // 950 ≈ 省 20%
    dailyQuota: 200,
    features: ['每日 200 篇生成', '自定义品类引擎', 'API 访问', '专属客服', '团队协作（占位）'],
  },
};

export type BillingInterval = 'monthly' | 'yearly';

export interface CheckoutSession {
  id: string;
  url: string;           // 支付跳转 URL
  plan: PlanId;
  interval: BillingInterval;
  amount: number;       // 人民币
  currency: 'CNY';
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
}

export interface PaymentEvent {
  type: 'checkout.created' | 'checkout.paid' | 'checkout.failed';
  sessionId: string;
  userId: string;
  plan: PlanId;
  interval: BillingInterval;
  amount: number;
  occurredAt: string;
}

/**
 * 抽象支付提供者接口。
 * 真实渠道（Stripe / 微信支付 / 支付宝）实现此接口即可。
 */
export interface PaymentProvider {
  /** 创建结账会话，返回前端跳转 URL */
  createCheckout(input: {
    userId: string;
    plan: PlanId;
    interval: BillingInterval;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession>;

  /** 处理第三方 webhook 事件 */
  handleWebhook(rawBody: unknown, headers: Record<string, string>): Promise<PaymentEvent | null>;

  /** 查询会话状态 */
  getSession(sessionId: string): Promise<CheckoutSession | null>;
}
