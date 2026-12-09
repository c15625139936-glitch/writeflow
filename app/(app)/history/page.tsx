import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function HistoryPage() {
  // Demo 阶段：静态占位。生产接入：从 Supabase user_notes 表读
  const mockNotes = [
    { id: 'n_001', title: '羽绒被测评｜这三点一定要看', category: '羽绒被', createdAt: '2026-12-08' },
    { id: 'n_002', title: '✨保温杯真的绝了！', category: '保温杯', createdAt: '2026-12-07' },
    { id: 'n_003', title: '咖啡机选购避坑指南', category: '咖啡机', createdAt: '2026-12-05' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">历史作品</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">+ 新建</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockNotes.map((n) => (
          <Card key={n.id}>
            <CardHeader>
              <CardTitle className="text-base">{n.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>品类：{n.category}</p>
              <p>生成：{n.createdAt}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
