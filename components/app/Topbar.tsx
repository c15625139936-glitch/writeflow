import { createClient } from '@/libs/supabase/server';
import { getQuota } from '@/libs/usage/quota';
import { Badge } from '@/components/ui/badge';

export async function Topbar({ userId }: { userId?: string }) {
  let plan = 'free';
  let used = 0;
  let limit = 3;

  try {
    const supabase = await createClient();
    let uid = userId;
    if (!uid) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      uid = user?.id;
    }
    if (uid) {
      const q = await getQuota(uid);
      if (q) {
        plan = q.plan;
        used = q.used;
        limit = q.limit;
      }
    }
  } catch {
    // 读不到配额时退回默认值，不让顶部栏阻断整页渲染
  }

  const quotaLabel = Number.isFinite(limit) && limit < 1e6 ? `${used}/${limit}` : '不限';

  return (
    <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur">
      <h1 className="text-sm font-medium">写作台</h1>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Badge variant="outline" className="font-normal">
          {plan.toUpperCase()} 计划 · 今日 {quotaLabel}
        </Badge>
      </div>
    </div>
  );
}
