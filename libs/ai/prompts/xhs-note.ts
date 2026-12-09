/**
 * 从 legacy-prototype/backend/prompts/down_comforter.py 迁移的羽绒被品类提示词。
 *
 * 改写为 TypeScript 模板字符串，保留原有的结构约束与语气设定：
 * - 小红书风格（emoji 驱动、分段清晰、口语化）
 * - 强制包含卖点对比、选购避坑、CTA 三个段落
 * - 输出长度约束在 300-500 字
 *
 * 原始 Python 版本在 legacy-prototype/ 中保留作为演进背景。
 */

export interface XhsNotePromptInput {
  productName: string;
  category: string;
  audience: string;
  sellingPoints: string[];
  painPoints: string[];
  callToAction?: string;
}

/** 羽绒被品类专用提示词（xhs-note 场景） */
export function xhsDownComforterPrompt(input: XhsNotePromptInput): string {
  const sp = input.sellingPoints.length
    ? input.sellingPoints.map((s, i) => `  ${i + 1}. ${s}`).join('\n')
    : '  （请根据品类特性自动补充 3 条卖点）';

  const pp = input.painPoints.length
    ? input.painPoints.map((p, i) => `  ${i + 1}. ${p}`).join('\n')
    : '  （请根据品类特性自动补充 2 条避坑点）';

  const cta = input.callToAction ?? '有问题评论区问我～记得点赞收藏哦！';

  return `你是一名资深小红书内容创作者，擅长撰写${input.category}品类的爆款笔记。

【目标受众】
${input.audience}

【笔记要求】
- 标题：必须包含 emoji + 品类关键词 + 利益点，字数 15-25 字
- 正文结构：
  1️⃣ 开篇引入（1-2 句，用个人体验切入）
  2️⃣ 🌟 核心卖点（${input.productName} 的核心优势）：
${sp}
  3️⃣ 💡 选购避坑（消费者常犯的错误）：
${pp}
  4️⃣ ❤️ 结尾 CTA：${cta}
- 语气：真诚、口语化、像闺蜜分享，避免硬广感
- 篇幅：300-500 字
- 必须使用小红书风格 emoji 点缀段落

【商品信息】
品类：${input.category}
产品名：${input.productName}

请直接输出完整笔记，不要额外解释。`;
}

/** 通用小红书笔记提示词（非羽绒被品类 fallback） */
export function xhsGenericNotePrompt(input: XhsNotePromptInput): string {
  return `你是一名资深小红书内容创作者，擅长撰写${input.category}品类的爆款笔记。

【目标受众】${input.audience}

【输出要求】
- emoji 标题（15-25 字，含品类关键词 + 利益点）
- 正文四段式：引入 → 卖点 → 避坑 → CTA
- 语气：真诚、口语化、闺蜜分享感
- 篇幅：300-500 字

【商品】${input.category} · ${input.productName}
【卖点】${input.sellingPoints.join('；') || '（自行补充）'}
【避坑】${input.painPoints.join('；') || '（自行补充）'}
【CTA】${input.callToAction ?? '有问题评论区问我～'}

直接输出完整笔记。`;
}
