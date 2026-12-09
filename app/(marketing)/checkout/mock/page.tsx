'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PLANS, type PlanId, type BillingInterval } from '@/libs/payment/types';

export const dynamic = 'force-dynamic';

export default function CheckoutMockPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [paid, setPaid] = useState(false);

  const plan = (sp.get('plan') as PlanId) ?? 'basic';
  const interval = (sp.get('interval') as BillingInterval) ?? 'monthly';
  const sessionId = sp.get('session_id') ?? '';
  const cfg = PLANS[plan];
  const amount = interval === 'monthly' ? cfg.priceMonthly : cfg.priceYearly;

  useEffect(() => {
    if (!sessionId) {
      router.replace('/pricing');
    }
  }, [sessionId, router]);

  async function handlePay() {
    setLoading(true);
    try {
      await fetch('/api/payment/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, action: 'mark_paid', user_id: 'demo_user' }),
      });
      setPaid(true);
      setTimeout(() => router.push('/dashboard'), 1200);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container py-16">
      {/* Demo 横幅 */}
      <div className="mb-8 rounded-lg border border-primary/30 bg-primary/5 p-4 text-center text-sm">
        ⚠️ Demo 仿真结账页 · 不会真的扣款 · 点击「确认支付」演示完整闭环
      </div>

      <div className="mx-auto max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>确认订单</CardTitle>
            <p className="text-sm text-muted-foreground">
              {cfg.name} · {interval === 'monthly' ? '月付' : '年付'}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <p className="font-medium">{cfg.name} 计划</p>
                <p className="text-xs text-muted-foreground">
                  每日 {cfg.dailyQuota} 篇生成 · {interval === 'monthly' ? '按月计费' : '按年计费'}
                </p>
              </div>
              <span className="text-2xl font-bold">¥{amount}</span>
            </div>

            <div className="space-y-2 text-sm">
              <p>订单号：<code className="rounded bg-muted px-2 py-0.5">{sessionId}</code></p>
              <Badge variant="outline">人民币 CNY</Badge>
            </div>

            {paid ? (
              <div className="rounded-lg bg-green-50 p-4 text-center text-sm text-green-700 dark:bg-green-950/30 dark:text-green-300">
                ✓ 支付成功！即将跳转工作台…
              </div>
            ) : (
              <div className="space-y-2">
                <Button className="w-full" onClick={handlePay} disabled={loading}>
                  {loading ? '处理中…' : `确认支付 ¥${amount}`}
                </Button>
                <Button asChild variant="ghost" className="w-full" size="sm">
                  <Link href="/pricing">返回定价</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
