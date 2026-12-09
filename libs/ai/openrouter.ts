/**
 * AI 流式生成客户端（OpenAI 兼容）。
 *
 * 设计要点：
 * 1. 供应商可插拔：只读环境变量 AI_API_KEY / AI_BASE_URL / AI_MODEL，
 *    换模型供应商无需改代码（默认指向智谱 GLM 的 OpenAI 兼容端点）。
 * 2. 多模型降级：AI_MODEL 支持逗号分隔的模型列表，按顺序尝试。
 *    降级只在「尚未输出任何内容」时发生——首块一到就直通下游，
 *    避免用户看到两段拼接的文案。
 * 3. 真流式：不做整体缓冲，收到 chunk 立即 yield，前端能看到逐字冒字。
 * 4. 优雅兜底：全部模型失败时返回模板内容（每篇都有随机差异）。
 * 5. 对外签名保持不变（generateStream），上层 Route Handler 无需改动。
 */

const MOCK_DELAY_MS = 30;
const DEFAULT_BASE_URL = 'https://open.bigmodel.cn/api/paas/v4';
const DEFAULT_MODELS = ['glm-4-flash', 'glm-4-air'];
const REQUEST_TIMEOUT_MS = 90_000;

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function* splitIntoChunks(text: string, chunkSize = 3) {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield text.slice(i, i + chunkSize);
  }
}

function buildTimeoutSignal(ms: number): AbortSignal {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const maybeUnref = (timer as unknown as { unref?: () => void }).unref;
  if (typeof maybeUnref === 'function') {
    maybeUnref.call(timer);
  }
  return controller.signal;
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

interface AiConfig {
  apiKey: string;
  baseUrl: string;
  models: string[];
}

function resolveConfig(): AiConfig {
  const apiKey = process.env.AI_API_KEY ?? process.env.OPENROUTER_API_KEY ?? '';
  const baseUrl = (
    process.env.AI_BASE_URL ??
    process.env.OPENROUTER_BASE_URL ??
    DEFAULT_BASE_URL
  ).replace(/\/+$/, '');
  const rawModels = process.env.AI_MODEL ?? process.env.OPENROUTER_MODEL ?? '';
  const models = rawModels
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);

  return {
    apiKey,
    baseUrl,
    models: models.length ? models : DEFAULT_MODELS,
  };
}

const SYSTEM_PROMPT = [
  '你是资深小红书内容操盘手，擅长写让人忍不住点开、看完、还想收藏的种草笔记。',
  '写作要求：',
  '1. 只输出纯文本，禁止使用 Markdown 语法：不要 **加粗**、不要 # 井号标题、不要代码块、不要表格。',
  '2. 用 emoji 和换行来做层次感，每段之间空一行。',
  '3. 语气口语化，像真人在跟朋友分享，不要广告腔，不要"综上所述"这类书面语。',
  '4. 第一行是一个有点击欲的标题，20 字以内，不要用井号开头。',
  '5. 正文 400-600 字，包含具体的使用感受、对比理由、适用人群。',
  '6. 结尾用一句自然的互动引导（提问或求推荐），不要喊"快去买"。',
  '7. 必须自然带出用户给的关键词，不要生硬堆砌。',
].join('\n');

const SCENARIO_LABEL: Record<GenerateInput['scenario'], string> = {
  note: '完整笔记（标题 + 正文）',
  title: '只生成 3 个备选标题，每行一个，不要正文',
  comment: '生成一条评论区互动留言，30 字以内，口语化',
};

function buildUserPrompt(input: GenerateInput): string {
  const lines: string[] = [
    `生成场景：${SCENARIO_LABEL[input.scenario]}`,
    `商品品类：${input.category}`,
  ];

  if (input.keywords?.length) {
    lines.push(`必须自然带出的关键词：${input.keywords.join('、')}`);
  }
  if (input.audience) {
    lines.push(`目标人群：${input.audience}`);
  }
  if (input.extraContext) {
    lines.push(`补充信息（优先采用其中的具体卖点）：${input.extraContext}`);
  }

  lines.push('');
  lines.push('请直接输出内容，不要解释你在做什么，不要重复我的要求。');

  return lines.join('\n');
}

/** 解析 OpenAI 兼容的 SSE 流，逐块吐出正文。 */
async function* parseSSE(body: ReadableStream<Uint8Array>): AsyncIterable<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const step = await reader.read();
    if (step.done) break;

    buffer += decoder.decode(step.value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith('data:')) continue;

      const payload = line.slice(5).trim();
      if (!payload) continue;
      if (payload === '[DONE]') return;

      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string | null } }>;
        };
        const delta = json.choices?.[0]?.delta?.content;
        if (typeof delta === 'string' && delta.length > 0) {
          yield delta;
        }
      } catch {
        // 心跳或非 JSON 行，忽略
      }
    }
  }
}

/** 单模型流式生成：请求发出后按块 yield，不做整体缓冲。 */
async function* streamFromModel(
  cfg: AiConfig,
  model: string,
  input: GenerateInput,
  options: OpenRouterOptions
): AsyncIterable<string> {
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: options.temperature ?? 0.85,
      max_tokens: options.maxTokens ?? 1200,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(input) },
      ],
    }),
    signal: buildTimeoutSignal(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${detail.slice(0, 160)}`);
  }

  const iterator = parseSSE(res.body)[Symbol.asyncIterator]();
  while (true) {
    const step = await iterator.next();
    if (step.done) break;
    if (step.value) yield step.value;
  }
}

/**
 * 流式生成，返回 AsyncIterable<string>。
 *
 * 顺序：主模型 → 降级模型（AI_MODEL 逗号列表）→ 模板兜底。
 * 降级窗口只有「首块之前」：一旦已经开始向下游输出，就锁定当前模型。
 */
export async function* generateStream(
  input: GenerateInput,
  options: OpenRouterOptions = {}
): AsyncIterable<string> {
  const cfg = resolveConfig();
  const models = options.model
    ? [options.model, ...cfg.models.filter((m) => m !== options.model)]
    : cfg.models;

  if (cfg.apiKey) {
    for (const model of models) {
      let emitted = false;
      const iterator = streamFromModel(cfg, model, input, options)[Symbol.asyncIterator]();

      try {
        while (true) {
          const step = await iterator.next();
          if (step.done) break;
          if (!step.value) continue;

          emitted = true;
          yield step.value; // 直通下游，保住流式体验
        }

        if (emitted) return;
        console.warn(`[ai] 模型 ${model} 未返回内容，尝试降级`);
      } catch (err) {
        if (emitted) {
          // 已经开始输出，锁定当前模型，不再换（否则会出现两段拼接的文案）
          console.warn(`[ai] 模型 ${model} 中途中断：${String(err)}`);
          return;
        }
        console.warn(`[ai] 模型 ${model} 调用失败：${String(err)}`);
      }
    }

    console.warn('[ai] 所有模型均失败，回退到模板内容');
  }

  // ── 模板兜底（带随机差异，避免每次生成一模一样）────────────────
  const fallback = buildMockOutput(input);
  for (const chunk of splitIntoChunks(fallback)) {
    yield chunk;
    await delay(MOCK_DELAY_MS);
  }
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function pickSome<T>(list: readonly T[], count: number): T[] {
  const pool = [...list];
  const out: T[] = [];
  while (out.length < count && pool.length > 0) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

function buildMockOutput(input: GenerateInput): string {
  const kw = input.keywords?.length ? input.keywords.join('、') : input.category;
  const extra = input.extraContext ? `（${input.extraContext}）` : '';

  const noteTitles = [
    `${input.category}｜${kw}保姆级攻略`,
    `别乱买${input.category}！先看完这篇`,
    `${input.category}踩坑三次，终于买到对的`,
    `${input.category}怎么选？${kw}这几点最关键`,
    `用了两周${input.category}，说点真心话`,
  ];

  const hooks = ['姐妹们！', '宝子们！', '家人们！', '听我说！', '真的会谢！'];

  const openings = [
    `今天必须来分享我最近挖到的宝藏${input.category}${extra}～`,
    '纠结了半个月终于拿下，来交作业了！',
    `踩了三次坑之后，总算找到一款让我闭嘴的${input.category}。`,
    `本来只是随便刷刷，结果被这个${input.category}留住了，现在天天用。`,
  ];

  const benefits = [
    `1. 手感和质感完全不一样，${kw}这块是真的在线`,
    '2. 价格对比了三家，这家性价比最实在',
    '3. 颜值也在线，放在家里随手一拍就能出片',
    '4. 细节做工经得起翻来覆去看，缝线和边角都干净',
    '5. 用了一段时间没有变形、没有异味，耐用度超出预期',
    '6. 客服回复很快，售前售后都不用催',
  ];

  const tips = [
    `· 认准${kw}相关标识，别只看价格`,
    '· 一定要看实拍图和细节图，别被宣传图骗了',
    '· 多对比几家，大促前后价格差得挺多',
    '· 买之前先确认尺码和包装售后，退货成本高',
    '· 优先选支持七天无理由的店',
  ];

  const endings = [
    '有在用同款的姐妹吗？评论区交流一下～',
    `你们都是怎么挑${input.category}的？求推荐！`,
    '还有哪里想了解的，评论区问我，我都在～',
    '纠结的姐妹可以把你的预算发我，我帮你参谋～',
  ];

  switch (input.scenario) {
    case 'title':
      return pickSome(noteTitles, 3).join('\n');

    case 'comment':
      return pick([
        `感谢姐妹分享！${kw}这个真的可以，想问下在哪入的～`,
        `收藏了！刚好在挑${input.category}，这篇来得太及时`,
        '同款路过，确实好用，就是把预算花超了哈哈',
        `${input.category}这个价位能这样，属实没想到`,
      ]);

    case 'note':
    default:
      return [
        pick(noteTitles),
        '',
        `${pick(hooks)}${pick(openings)}`,
        '',
        '🌟 我最看重的几点',
        ...pickSome(benefits, 3),
        '',
        '💡 选购小提醒',
        ...pickSome(tips, 3),
        '',
        pick(endings),
      ].join('\n');
  }
}
