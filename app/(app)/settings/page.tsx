import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PLANS } from '@/libs/payment/types';
import { getQuota } from '@/libs/usage/quota';
import Link from 'next/link';

export default function SettingsPage() {
  const q = getQuota('demo_user');
  const plan = PLANS[q.plan];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">账户设置</h1>

      <Card>
        <CardHeader>
          <CardTitle>当前计划</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold">{plan.name}</span>
            <Badge>{q.plan.toUpperCase()}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            每日配额：{q.used}/{q.limit}，剩余 {q.remaining}
          </p>
          <p className="text-xs text-muted-foreground">重置时间：{new Date(q.resetAt).toLocaleString('zh-CN')}</p>
          {q.plan !== 'pro' && (
            <Link href="/pricing" className="inline-block text-sm text-primary hover:underline">
              升级计划 →
            </Link>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>账号信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>邮箱：demo@writeflow.ai（占位）</p>
          <p>用户 ID：demo_user</p>
        </CardContent>
      </Card>
    </div>
  );
}
