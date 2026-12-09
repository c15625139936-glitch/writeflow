'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Route } from 'next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PLANS } from '@/libs/payment/types'
import { track } from '@/libs/events/client'

export function PricingCards() {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // 漏斗第 1 格
  useEffect(() => {
    track('pricing_view')
  }, [])

  const planList = [PLANS.free, PLANS.basic, PLANS.pro]

  async function startCheckout(planId: string) {
    setPending(planId)
    setError(null)
    track('plan_click', { plan: planId })
    try {
      const res = await fetch('/api/payment/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, interval: 'monthly' }),
      })

      // 未登录：先去登录，登录后回到定价页
      if (res.status === 401) {
        router.push('/login?next=/pricing' as Route)
        return
      }

      const data = await res.json().catch(() => null)
      if (res.ok && data?.session?.url) {
        router.push(data.session.url as Route)
      } else {
        setError(data?.error ?? '创建订单失败，请稍后重试')
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="mt-12">
      {error && (
        <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-3">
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
                  <Button
                    type="button"
                    className="w-full"
                    disabled={pending !== null}
                    onClick={() => startCheckout(plan.id)}
                  >
                    {pending === plan.id ? '创建订单中…' : `升级 ${plan.name}`}
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
