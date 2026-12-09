import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container flex min-h-screen items-center justify-center py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-6 inline-flex items-center gap-2 font-bold">
            <span className="inline-block h-6 w-6 rounded-md bg-primary" />
            WriteFlow
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
