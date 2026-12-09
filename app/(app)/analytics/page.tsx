'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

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

const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function AnalyticsPage() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetch('/api/analytics/funnel')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: FunnelData) => setData(d))
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">加载失败：{error}</p>
        <Button size="sm" variant="outline" onClick={load}>
          重试
        </Button>
      </div>
    );
  }

  if (!data) return <div className="text-sm text-muted-foreground">加载中…</div>;

  const max = Math.max(...data.steps.map((s) => s.uniqueSessions), 1);
  const first = data.steps[0]?.uniqueSessions ?? 0;
  const last = data.steps[data.steps.length - 1]?.uniqueSessions ?? 0;
  const overall = first > 0 ? last / first : 0;
  const totalEvents = data.steps.reduce((acc, s) => acc + s.uniqueSessions, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">转化漏斗</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            定价页 → 点击升级 → 进入结账 → 支付成功 · 按访客 session 去重
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={load}>
          刷新数据
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-normal text-muted-foreground">
              进入定价页
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{first}</p>
            <p className="mt-1 text-xs text-muted-foreground">个独立访客</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-normal text-muted-foreground">
              整体转化率
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{pct(overall)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {last} / {first} 访客完成支付
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-normal text-muted-foreground">
              独立访客 / 累计事件
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{data.topSessionIds.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">累计 {totalEvents} 次关键行为</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>四段漏斗</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {data.steps.map((step, i) => (
            <div key={step.event} className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">
                  {i + 1}. {step.name}
                </span>
                <span className="text-muted-foreground">
                  <span className="font-semibold text-foreground">{step.uniqueSessions}</span> 访客
                  {i > 0 && (
                    <Badge variant="outline" className="ml-2 font-normal">
                      {pct(step.rate)} 转化
                    </Badge>
                  )}
                </span>
              </div>
              <div className="h-7 w-full overflow-hidden rounded-md bg-muted">
                <div
                  className="h-full rounded-md bg-primary/80 transition-all"
                  style={{
                    width: `${
                      step.uniqueSessions > 0
                        ? Math.max((step.uniqueSessions / max) * 100, 6)
                        : 0
                    }%`,
                  }}
                />
              </div>
              {i > 0 && step.uniqueSessions < data.steps[i - 1].uniqueSessions && (
                <p className="text-xs text-muted-foreground">
                  流失 {data.steps[i - 1].uniqueSessions - step.uniqueSessions} 人
                </p>
              )}
            </div>
          ))}

          {data.steps.every((s) => s.uniqueSessions === 0) && (
            <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
              暂无数据 · 打开定价页、点一次升级并完成支付，再回来刷新
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>活跃访客</CardTitle>
        </CardHeader>
        <CardContent>
          {data.topSessionIds.length === 0 ? (
            <p className="text-sm text-muted-foreground">暂无 session 数据</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {data.topSessionIds.map((sid) => (
                <li key={sid} className="font-mono text-muted-foreground">
                  {sid}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            埋点写入 Supabase events 表；匿名访客也会记录（定价页浏览是登录前行为）。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
