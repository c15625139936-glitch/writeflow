import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Middleware 内的 Supabase Client（Edge Runtime 兼容）。
 * 在同一个函数作用域内管理 supabaseResponse，
 * 这样 setAll 里重建的 response 才能被 return 出去。
 */
export async function updateSession(request: NextRequest) {
    // /logout 必须跳过 session 刷新，否则 middleware 会重新下发有效 token，
  // 覆盖 route handler 的 Max-Age=0 删除，导致登出后在 JWT 有效期内仍能进 /dashboard
  if (request.nextUrl.pathname === '/logout') {
    return NextResponse.next({ request })
  }
  let supabaseResponse = NextResponse.next({ request })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // 环境变量为空时直接放行，保证骨架在没配置 Supabase 时也能跑
  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // 注意：路由组 (app) 不进入 URL，实际路径是 /dashboard 而不是 /app/dashboard
  const protectedPaths = ['/dashboard', '/history', '/settings', '/analytics']

  const isProtected = protectedPaths.some(
    (p) => request.nextUrl.pathname === p || request.nextUrl.pathname.startsWith(p + '/')
  )

  if (!user && isProtected) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/login'
    redirectUrl.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return supabaseResponse
}
