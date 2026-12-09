import { getQuota } from '@/libs/usage/quota';
import { Badge } from '@/components/ui/badge';

export function Topbar({ userId }: { userId?: string }) {
  const q = getQuota(userId);
  return (
    <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur">
      <h1 className="text-sm font-medium">写作台</h1>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Badge variant="outline" className="font-normal">
          {q.plan.toUpperCase()} 计划 · 今日 {q.used}/{q.limit}
        </Badge>
      </div>
    </div>
  );
}
