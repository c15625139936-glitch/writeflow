import { PricingCards } from './PricingCards'

export const metadata = { title: '定价' }

export default function PricingPage() {
  return (
    <div className="container py-16">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight">简单透明的定价</h1>
        <p className="mt-3 text-muted-foreground">年付省 20% · 随时升级 · 不绑信用卡</p>
      </div>
      <PricingCards />
    </div>
  )
}
