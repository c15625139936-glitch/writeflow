import { type NextRequest } from 'next/server'
import { updateSession } from '@/libs/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // 排除静态资源、图片、favicon，其余全部经过（含 /dashboard 等受保护页）
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
