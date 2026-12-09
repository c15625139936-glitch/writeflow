/**
 * POST /api/ai/generate
 *
 * 流式 AI 生成接口。显式 Node.js Runtime（fetch + 流处理在 Node 下更稳定）。
 *
 * 请求体：{ scenario, category, audience, keywords[], extraContext }
 * 响应：text/event-stream（mock 阶段逐字流出）
 */

import { NextResponse, type NextRequest } from 'next/server';
import { generateStream, type GenerateInput } from '@/libs/ai/openrouter';
import { hasQuota } from '@/libs/usage/quota';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let body: GenerateInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  if (!body.scenario || !['note', 'title', 'comment'].includes(body.scenario)) {
    return NextResponse.json({ error: 'scenario required (note|title|comment)' }, { status: 400 });
  }

  if (!hasQuota(undefined)) {
    return NextResponse.json({ error: 'quota exhausted' }, { status: 429 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of generateStream(body)) {
          // SSE 格式：data: <json>\n\n
          controller.enqueue(
            new TextEncoder().encode(`data: ${JSON.stringify({ text: chunk })}\n\n`)
          );
        }
        controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
      } catch (err) {
        controller.enqueue(
          new TextEncoder().encode(
            `data: ${JSON.stringify({ error: (err as Error).message })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
