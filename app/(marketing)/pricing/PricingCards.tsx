'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PLANS } from '@/libs/payment/types'

async function startCheckout(planId: string) {
  const res = await fetch('/api/payment/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: planId, interval: 'monthly' }),
  })
  const data = await res.json()
  if (data?.session?.url) {
    window.location.href = data.session.url
  }
}

export function PricingCards() {
  const planList = [PLANS.free, PLANS.basic, PLANS.pro]

  return (
    <div className="mt-12 grid gap-6 md:grid-cols-3">
      {planList.map((plan) => {
        const yearlyDiscount =
          plan.priceMonthly > 0
            ? Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100)
            : 0

        return (
          <Card key={plan.id} className={plan.id === 'pro' ? 'border-primary shadow-md' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{plan.name}</CardTitle>
                {plan.id === 'pro' && <Badge>推荐</Badge>}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-4xl font-bold">¥{plan.priceMonthly}</span>
                <span className="text-muted-foreground">/月</span>
              </div>
              {plan.priceMonthly > 0 && (
                <p className="text-xs text-muted-foreground">
                  年付 ¥{plan.priceYearly}/年 · 省 {yearlyDiscount}%
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm font-medium">每日 {plan.dailyQuota} 篇生成</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              {plan.id === 'free' ? (
                <Button asChild variant="outline" className="w-full">
                  <Link href="/signup">免费开始</Link>
                </Button>
              ) : (
                <Button type="button" className="w-full" onClick={() => startCheckout(plan.id)}>
                  升级 {plan.name}
                </Button>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
