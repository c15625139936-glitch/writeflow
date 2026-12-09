import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { createClient } from '@/libs/supabase/server';
import Link from 'next/link';

type GenerationRow = {
  id: string;
  scenario: string;
  category: string | null;
  output: string;
  created_at: string;
};

const SCENARIO_LABEL: Record<string, string> = {
  note: '完整笔记',
  title: '标题',
  comment: '评论',
};

/** 取正文第一个非空行作为标题 */
function titleOf(output: string): string {
  const first =
    output
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? '（无标题）';
  return first.replace(/^[#*\->\s]+/, '').slice(0, 42);
}

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">历史作品</h1>
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            请先{' '}
            <Link href="/login" className="text-primary hover:underline">
              登录
            </Link>{' '}
            后再查看历史作品。
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data, error } = await supabase
    .from('generations')
    .select('id, scenario, category, output, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);

  const rows = (data ?? []) as GenerationRow[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">历史作品</h1>
          <Badge variant="outline" className="font-normal">
            共 {rows.length} 篇
          </Badge>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">+ 新建</Link>
        </Button>
      </div>

      {error && (
        <Card>
          <CardContent className="py-4 text-sm text-destructive">
            读取失败：{error.message}
          </CardContent>
        </Card>
      )}

      {!error && rows.length === 0 && (
        <Card>
          <CardContent className="space-y-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">还没有作品，去写作台生成第一篇吧。</p>
            <Button asChild size="sm">
              <Link href="/dashboard">去写作 →</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <Card key={row.id} className="flex flex-col">
            <CardHeader className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-normal">
                  {SCENARIO_LABEL[row.scenario] ?? row.scenario}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {row.category ?? '未指定品类'}
                </span>
              </div>
              <CardTitle className="text-base leading-snug">
                {titleOf(row.output)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {new Date(row.created_at).toLocaleString('zh-CN')}
              </p>
            </CardHeader>
            <CardContent>
              <details className="group">
                <summary className="cursor-pointer list-none">
                  <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {row.output}
                  </p>
                  <span className="mt-2 inline-block text-xs text-primary">
                    展开全文 →
                  </span>
                </summary>
                <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-sm leading-relaxed">
                  {row.output}
                </pre>
              </details>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
