/**
 * POST /api/ai/generate
 * 鉴权 → 配额检查 → 原子扣减 → SSE 流式生成 → 落库 generations
 */

import { NextResponse, type NextRequest } from 'next/server'
import { generateStream, type GenerateInput } from '@/libs/ai/openrouter'
import { createClient } from '@/libs/supabase/server'
import { getQuota, consumeQuota } from '@/libs/usage/quota'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  // 1. 鉴权
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  // 2. 参数校验
  let body: GenerateInput
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 })
  }

  if (!body.scenario || !['note', 'title', 'comment'].includes(body.scenario)) {
    return NextResponse.json({ error: 'scenario required (note|title|comment)' }, { status: 400 })
  }

  // 3. 配额检查
  const quota = await getQuota(user.id)
  if (!quota) {
    return NextResponse.json({ error: 'profile_not_found' }, { status: 404 })
  }

  if (quota.remaining <= 0) {
    return NextResponse.json(
      { error: 'quota_exhausted', plan: quota.plan, used: quota.used, limit: quota.limit },
      { status: 429 }
    )
  }

  // 4. 原子扣减（并发下可能被别人抢先扣完）
  const newUsed = await consumeQuota(user.id, quota.limit)
  if (newUsed === null) {
    return NextResponse.json(
      { error: 'quota_exhausted', plan: quota.plan, used: quota.limit, limit: quota.limit },
      { status: 429 }
    )
  }

  // 5. 流式生成 → 边吐边攒 → 结束时落库
  const encoder = new TextEncoder()
  let fullText = ''

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of generateStream(body)) {
          fullText += chunk
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`)
          )
        }

        // 生成完成，写入 generations
        const { error: insertError } = await supabase.from('generations').insert({
          user_id: user.id,
          scenario: body.scenario,
          category: body.category ?? null,
          keywords: body.keywords ?? null,
          output: fullText,
        })

        if (insertError) {
          console.error('[generations insert]', insertError.message)
        }

        // 告诉前端最新配额
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ used: newUsed, limit: quota.limit })}\n\n`
          )
        )
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      } catch (err) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: (err as Error).message })}\n\n`
          )
        )
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
