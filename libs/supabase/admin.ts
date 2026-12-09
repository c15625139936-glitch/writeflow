import { createClient } from '@supabase/supabase-js';

/**
 * Service Role 客户端 —— 绕过 RLS，仅限服务端使用。
 *
 * 为什么需要它：profiles 表对普通用户的 RLS 只能读自己那一行，
 * 而"支付成功后把 plan 改成 basic"是一次写操作，需要提权。
 *
 * 严禁在 client component 里 import 本文件（会泄露 service key）。
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY');
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
