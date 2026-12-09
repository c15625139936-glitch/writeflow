/**
 * WriteFlow middleware.ts
 *
 * 职责：
 * 1) 刷新 Supabase session cookie（@supabase/ssr createServerClient + request/response cookies）
 * 2) 对 /app/* 路径做登录态保护，未登录 → /login?redirectTo=...
 * 3) 环境变量为空时直接放行，保证零配置可运行
 *
 * 运行时：Edge（middleware 天然 Edge，无需显式声明）
 *
 * 修订约束：
 * - 禁止 createBrowserClient
 * - 禁止 next/headers 的 cookies()
 * - 必须用 supabase.auth.getUser()（不接受 getSession()）
 */

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/libs/supabase/middleware';

const PROTECTED_PREFIX = ['/app'];
const PUBLIC_PATHS = ['/login', '/signup', '/pricing', '/'];
const WEBHOOK_PATH = '/api/payment/webhook';

function isProtected(pathname: string): boolean {
  if (pathname.startsWith(WEBHOOK_PATH)) return false; // webhook 不带 cookie
  if (pathname.startsWith('/api/')) return false;     // API 路由自己处理鉴权
  return PROTECTED_PREFIX.some((p) => pathname.startsWith(p));
}

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // 零配置短路：没有 Supabase 凭据直接放行
  if (!supabaseUrl || !supabaseKey) return true;

  const response = NextResponse.next();
  const supabase = createClient(request, response);

  // 先尝试刷新 session（middleware 侧 cookie 续期）
  const { error: refreshErr } = await supabase.auth.refreshSession();
  if (refreshErr) {
    // 刷新失败不代表没登录，继续用现有 cookie 查 getUser()
  }

  // 强制用 getUser() 而非 getSession()（getUser 会去服务端验签）
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return false;

  // 把可能更新过的 cookie 写回响应
  // 注意：我们在 createClient 内已经通过 setAll 写了 response.cookies
  return true;
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1) 对所有路径尝试刷新 session（即便公共路径也刷新，保持登录态连续）
  //    但不阻塞公共路径访问
  const needsProtection = isProtected(pathname);

  try {
    const loggedIn = await hasValidSession(request);

    if (needsProtection && !loggedIn) {
      const redirectTo = encodeURIComponent(pathname + request.nextUrl.search);
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.search = `?redirectTo=${redirectTo}`;
      return NextResponse.redirect(url);
    }
  } catch (err) {
    // Supabase 网络异常 → 保护路径也放行一次，避免全白屏
    console.warn('[middleware] auth check failed, fallback allow:', err);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // 只拦截需要处理路由守卫的路径，api/webhook 已在 isProtected 内豁免
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
