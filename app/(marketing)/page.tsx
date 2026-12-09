import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Target, Zap } from 'lucide-react';

export const metadata = { title: '小红书爆款笔记生成工具' };

export default function LandingPage() {
  return (
    <div className="container py-16">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          品类内容引擎 · SaaS 化 Demo
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-6xl">
          小红书爆款笔记
          <br />
          <span className="text-primary">一句话搞定</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          WriteFlow 是品类内容引擎驱动的 AI 营销 SaaS。
          输入商品和卖点，30 秒产出小红书级别的图文笔记，
          带效果归因，帮商家和代运营团队持续产出爆款内容。
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">免费开始 →</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/pricing">查看定价</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="mt-20 grid gap-6 md:grid-cols-3">
        {[
          { icon: Sparkles, title: '品类级提示词引擎', desc: '从羽绒被等垂直品类起步，逐品类深耕爆款结构与语气' },
          { icon: Target, title: '效果归因', desc: '自动分析标题 hook、标签权重、发布时机，给出下一轮优化建议' },
          { icon: Zap, title: '每日配额 + 订阅', desc: 'Free ¥0 / Basic ¥39 / Pro ¥99，按量付费，随时升级' },
        ].map(({ icon: Icon, title, desc }) => (
          <Card key={title} className="border-border/60">
            <CardContent className="p-6">
              <Icon className="mb-3 h-6 w-6 text-primary" />
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
