/**
 * OpenRouter 流式调用占位。
 *
 * 修订说明：
 * - 保留 SSE 流式封装结构；
 * - Demo 阶段不接真实 API Key，直接返回 mock 流，确保零配置可跑；
 * - 后续填入 OPENROUTER_API_KEY 后，将 mockFetch 替换为真实 fetch 即可。
 */

const MOCK_DELAY_MS = 40;

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function* splitIntoChunks(text: string, chunkSize = 3) {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
  }
}

export interface GenerateInput {
  scenario: 'note' | 'title' | 'comment';
  category: string;
  audience?: string;
  keywords?: string[];
  extraContext?: string;
}

export interface OpenRouterOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

/**
 * 流式生成，返回 AsyncIterable<string>。
 *
 * Demo 阶段：拼接一段基于输入的 mock 回复，模拟逐字流出。
 * 生产接入时，把内部改成真实 fetch OpenRouter /api/v1/chat/completions 流即可，
 * 对外签名保持不变，上层 Route Handler 无需改动。
 */
export async function* generateStream(
  input: GenerateInput,
  options: OpenRouterOptions = {}
): AsyncIterable<string> {
  const model = options.model ?? process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini';

  // ── 真实接入占位：拿到 API Key 后替换本段 ──────────────────
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (apiKey) {
    // TODO: 真实 OpenRouter 流式请求
    // const res = await fetch('https://openrouter.ai/api/v1/chat/completions', { ... });
    // for await (const chunk of parseSSE(res.body!)) { yield chunk; }
  }
  // ── 以下为 mock 实现 ────────────────────────────────────────

  const keywordStr = input.keywords?.length
    ? input.keywords.join('、')
    : input.category;

  const template = buildMockOutput(input);

  // 逐字流出
  for (const chunk of splitIntoChunks(template)) {
    yield chunk;
    await delay(MOCK_DELAY_MS);
  }
}

function buildMockOutput(input: GenerateInput): string {
  const keywordStr = input.keywords?.length
    ? input.keywords.join('、')
    : input.category;

  switch (input.scenario) {

    case 'title':
      return [
        `✨${input.category}｜${input.keywords?.[0] ?? keywordStr}真的绝了！`,
        `${input.category}测评｜${keywordStr}这三点一定要看`,
        `${input.category}避坑｜我替你踩过的${keywordStr}`,
      ][Math.floor(Math.random() * 3)];
    case 'comment':
      return `感谢姐妹分享！请问${input.category}在哪里买的呀～看起来真的好棒！`;
    case 'note':
    default:
      return `# ${input.category}｜${keywordStr}保姆级攻略\n\n` +
        `姐妹们！今天给大家分享一下我最近挖到的宝藏${input.category}～\n\n` +
        `🌟 **核心优势**\n` +
        `1. ${keywordStr}品质真的在线，摸起来手感完全不一样\n` +
        `2. 性价比超高，对比了三家最终选了这款\n` +
        `3. 颜值在线，放在家里也是一道风景\n\n` +
        `💡 **选购 Tips**\n` +
        `· 认准 ${keywordStr} 标识\n` +
        `· 一定要看实物图，不要只看宣传照\n` +
        `· 多对比几家价格，现在有活动\n\n` +
        `❤️ 希望这篇笔记对大家有帮助～有问题评论区问我！`;
  }
}
