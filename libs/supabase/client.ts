'use client';

import { createBrowserClient } from '@supabase/ssr';

/**
 * 浏览器端 Supabase Client。仅在 Client Component 中使用。
 * Server Component / Route Handler 请用 libs/supabase/server.ts。
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
