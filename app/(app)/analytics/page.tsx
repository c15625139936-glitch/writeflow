'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FunnelStep {
  name: string;
  event: string;
  uniqueSessions: number;
  rate: number;
}

interface FunnelData {
  generatedAt: string;
  steps: FunnelStep[];
  topSessionIds: string[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/analytics/funnel')
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch((e) => setError((e as Error).message));
  }, []);

  if (error) return <div className="text-sm text-destructive">加载失败：{error}</div>;
  if (!data) return <div className="text-sm text-muted-foreground">加载中…</div>;

  const max = Math.max(...data.steps.map((s) => s.uniqueSessions), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">转化漏斗</h1>
        <p className="text-sm text-muted-foreground">
          按 session_id 去重 · 数据自上次服务启动起累计 · {new Date(data.generatedAt).toLocaleString('zh-CN')}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>四段漏斗</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.steps.map((step, i) => (
            <div key={step.event} className="space-y-1">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">
                  {i + 1}. {step.name}
                </span>
                <span className="text-muted-foreground">
                  {step.uniqueSessions} sessions
                  {i > 0 && (
                    <span className="ml-2 text-primary">
                      ↑ {Math.round(step.rate * 100)}%
                    </span>
                  )}
                </span>
              </div>
              <div className="h-8 w-full overflow-hidden rounded-md bg-muted">
                <div
                  className="h-full bg-primary/80 transition-all"
                  style={{ width: `${(step.uniqueSessions / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
          {data.steps.every((s) => s.uniqueSessions === 0) && (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              暂无数据 · 打开几个页面并点击定价页 / 生成按钮后回来刷新
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top 活跃 Session</CardTitle>
        </CardHeader>
        <CardContent>
          {data.topSessionIds.length === 0 ? (
            <p className="text-sm text-muted-foreground">暂无 session 数据</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {data.topSessionIds.map((sid) => (
                <li key={sid} className="font-mono text-muted-foreground">{sid}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
