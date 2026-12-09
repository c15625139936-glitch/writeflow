'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sparkles } from 'lucide-react';

export default function DashboardPage() {
  const [scenario, setScenario] = useState<'note' | 'title' | 'comment'>('note');
  const [category, setCategory] = useState('羽绒被');
  const [prompt, setPrompt] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onGenerate() {
    setStreaming(true);
    setOutput('');
    setError(null);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario,
          category,
          audience: '年轻妈妈 / 品质生活追求者',
          keywords: [category],
          extraContext: prompt,
        }),
      });

      // 非 200 时服务端返回的是 JSON，不是 SSE
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.error === 'quota_exhausted') {
          setError('今日配额已用完（' + data.used + '/' + data.limit + '），升级后继续。');
        } else if (data?.error === 'unauthorized') {
          setError('登录状态失效，请重新登录。');
        } else {
          setError(data?.error ?? '请求失败（' + res.status + '）');
        }
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) return;

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          const line = part.split('\n').find((l) => l.startsWith('data:'));
          if (!line) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const data = JSON.parse(payload);
            if (typeof data.text === 'string') {
              setOutput((prev) => prev + data.text);
            } else if (data.error) {
              setError(data.error);
            }
          } catch {
            /* ignore */
          }
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStreaming(false);
      // 让服务端布局重新渲染，Topbar 才能读到扣减后的配额
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>✍️ 写作台</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">生成场景</label>
              <Select value={scenario} onValueChange={(v) => setScenario(v as typeof scenario)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="note">完整笔记</SelectItem>
                  <SelectItem value="title">标题</SelectItem>
                  <SelectItem value="comment">评论</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">品类</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="羽绒被">羽绒被（品类引擎）</SelectItem>
                  <SelectItem value="保温杯">保温杯</SelectItem>
                  <SelectItem value="咖啡机">咖啡机</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">补充信息（可选）</label>
            <Textarea
              placeholder="输入商品卖点、目标人群、需要强调的关键词…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
            />
          </div>

          <Button onClick={onGenerate} disabled={streaming} className="gap-2">
            <Sparkles className="h-4 w-4" />
            {streaming ? '生成中…' : '开始生成'}
          </Button>

          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>输出预览</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap rounded-md bg-muted p-4 text-sm leading-relaxed">
            {output || <span className="text-muted-foreground">点击上方按钮开始生成</span>}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
