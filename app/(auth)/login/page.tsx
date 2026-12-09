'use client';

// 页面依赖 URL 上的 ?next= 参数，必须动态渲染，跳过静态预渲染
export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Route } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { createClient } from '@/libs/supabase/client';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('demo@writeflow.ai');
  const [password, setPassword] = useState('demo1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const next = new URLSearchParams(window.location.search).get('next');
    router.push((next ?? '/dashboard') as Route);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>登录 WriteFlow</CardTitle>
        <CardDescription>Demo 账号已预填，直接点登录即可</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">邮箱</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">密码</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? '登录中…' : '登录'}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            还没有账号？<Link href="/signup" className="text-primary hover:underline">注册</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
