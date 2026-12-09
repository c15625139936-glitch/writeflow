import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/libs/supabase/server';

/**
 * 登出（Demo 便捷路由）。
 *
 * 实现要点：
 * 1. 先调用 supabase.auth.signOut() 让服务端吊销会话；
 * 2. 再显式把请求里所有 Supabase 相关 cookie 过期（含分片 .0 / .1），
 *    因为 signOut 改的是 client 内部的 cookie store，
 *    与本函数返回的 NextResponse 不是同一个对象，可能写不进去；
 * 3. GET / POST 都支持，浏览器直接访问 /logout 即可。
 *
 * 说明：GET 登出在真实产品里应加 CSRF 防护或只留 POST，
 * 这里保留 GET 是为了演示与录屏省一步操作。
 */
export async function GET(request: NextRequest) {
  return handleSignOut(request);
}

export async function POST(request: NextRequest) {
  return handleSignOut(request);
}

async function handleSignOut(request: NextRequest) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (err) {
    console.warn('[auth] signOut 出错，仍继续清理 cookie：', String(err));
  }

  const response = NextResponse.redirect(new URL('/login', request.url));

  const rawCookie = request.headers.get('cookie') ?? '';
  for (const part of rawCookie.split(';')) {
    const name = part.split('=')[0]?.trim();
    if (!name) continue;
    const lowered = name.toLowerCase();
    if (name.startsWith('sb-') || lowered.includes('supabase')) {
      response.cookies.set(name, '', { path: '/', maxAge: 0 });
    }
  }

  return response;
}
