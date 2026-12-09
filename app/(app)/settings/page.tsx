import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PLANS } from '@/libs/payment/types';
import { getQuota } from '@/libs/usage/quota';
import { createClient } from '@/libs/supabase/server';
import Link from 'next/link';

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">账户设置</h1>
        <Card>
          <CardHeader>
            <CardTitle>未登录</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            请先{' '}
            <Link href="/login" className="text-primary hover:underline">
              登录
            </Link>{' '}
            后再查看账户信息。
          </CardContent>
        </Card>
      </div>
    );
  }

  const q = await getQuota(user.id);

  if (!q) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">账户设置</h1>
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            账户档案尚未建立，请稍后刷新重试。
          </CardContent>
        </Card>
      </div>
    );
  }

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
          <p className="text-xs text-muted-foreground">
            下次重置：{new Date(q.resetAt).toLocaleString('zh-CN')}
          </p>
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
          <p>邮箱：{user.email}</p>
          <p className="break-all">用户 ID：{user.id}</p>
        </CardContent>
      </Card>
    </div>
  );
}
