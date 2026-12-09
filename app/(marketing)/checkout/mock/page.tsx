'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PLANS, type PlanId, type BillingInterval } from '@/libs/payment/types';
import { track } from '@/libs/events/client';

export const dynamic = 'force-dynamic';

function CheckoutInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plan = (sp.get('plan') as PlanId) ?? 'basic';
  const interval = (sp.get('interval') as BillingInterval) ?? 'monthly';
  const order = sp.get('order') ?? '';

  const cfg = PLANS[plan];
  const amount = interval === 'monthly' ? cfg.priceMonthly : cfg.priceYearly;

  // 漏斗第 3 格
  useEffect(() => {
    track('checkout_start', { plan, interval });
  }, [plan, interval]);

  async function handlePay() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/payment/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order, plan, interval, action: 'mark_paid' }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(
          data?.error === 'unauthorized'
            ? '登录状态已失效，请重新登录后再支付'
            : data?.error ?? '支付处理失败'
        );
        return;
      }

      track('purchase', { plan, order });
      setPaid(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container py-16">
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
              <p>
                订单号：<code className="rounded bg-muted px-2 py-0.5">{order || '—'}</code>
              </p>
              <Badge variant="outline">人民币 CNY</Badge>
            </div>

            {!paid && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="card">卡号</Label>
                  <Input id="card" defaultValue="4242 4242 4242 4242" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="exp">有效期</Label>
                    <Input id="exp" defaultValue="12 / 27" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cvc">CVC</Label>
                    <Input id="cvc" defaultValue="123" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  以上为演示数据，不做任何校验也不会真实扣款。
                </p>
              </div>
            )}

            {error && (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            {paid ? (
              <div className="rounded-lg bg-green-50 p-4 text-center text-sm text-green-700 dark:bg-green-950/30 dark:text-green-300">
                ✓ 支付成功！当前计划已升级为 {cfg.name}，即将跳转写作台…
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

export default function CheckoutMockPage() {
  return (
    <Suspense
      fallback={
        <div className="container py-16 text-sm text-muted-foreground">加载中…</div>
      }
    >
      <CheckoutInner />
    </Suspense>
  );
}
