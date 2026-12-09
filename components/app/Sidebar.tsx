'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Route } from 'next';
import { PenLine, History, Settings, BarChart3, LayoutDashboard } from 'lucide-react';
import { cn } from '@/libs/utils';

const items: { href: Route; label: string; icon: typeof LayoutDashboard }[] = [
  { href: '/dashboard', label: '写作台', icon: PenLine },
  { href: '/history', label: '历史', icon: History },
  { href: '/analytics', label: '漏斗分析', icon: BarChart3 },
  { href: '/settings', label: '账户', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 border-r bg-muted/30 md:block">
      <div className="sticky top-14 flex h-[calc(100vh-3.5rem)] flex-col gap-1 p-4">
        <Link href="/dashboard" className="mb-4 flex items-center gap-2 px-2 py-1 font-bold">
          <LayoutDashboard className="h-4 w-4 text-primary" />
          WriteFlow
        </Link>
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === '/dashboard'
            ? pathname === href
            : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
