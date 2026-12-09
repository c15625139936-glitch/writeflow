'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Demo 注册：不真实发送邮件，直接跳 login。真实接入：Supabase auth.signUp
    console.log('[signup demo]', { email });
    router.push('/login');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>创建 WriteFlow 账号</CardTitle>
        <CardDescription>免费开始，无需信用卡</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">邮箱</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">密码（至少 6 位）</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>
          <Button type="submit" className="w-full">创建账号</Button>
          <p className="text-center text-sm text-muted-foreground">
            已有账号？<Link href="/login" className="text-primary hover:underline">登录</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
