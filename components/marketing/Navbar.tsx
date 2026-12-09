import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="inline-block h-6 w-6 rounded-md bg-primary" />
          WriteFlow
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          <Link href="/pricing" className="text-muted-foreground hover:text-foreground">定价</Link>
          <Link href="/login" className="text-muted-foreground hover:text-foreground">登录</Link>
        </nav>
        <Button asChild size="sm">
          <Link href="/signup">免费开始</Link>
        </Button>
      </div>
    </header>
  );
}
