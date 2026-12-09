'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function LoginPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const redirectTo = sp.get('redirectTo') ?? '/dashboard';
  const [email, setEmail] = useState('demo@writeflow.ai');
  const [password, setPassword] = useState('demo1234');

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Demo 登录：不校验，直接跳。真实接入时调 Supabase auth.signInWithPassword
    console.log('[login demo]', { email });
    router.push(redirectTo);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>登录 WriteFlow</CardTitle>
        <CardDescription>Demo 模式下直接点击登录即可</CardDescription>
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
          <Button type="submit" className="w-full">登录</Button>
          <p className="text-center text-sm text-muted-foreground">
            还没有账号？<Link href="/signup" className="text-primary hover:underline">注册</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
