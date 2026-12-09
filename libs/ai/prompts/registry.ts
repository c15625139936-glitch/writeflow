import {
  xhsDownComforterPrompt,
  xhsGenericNotePrompt,
  type XhsNotePromptInput,
} from './xhs-note';

/** 场景类型 */
export type PromptScenario = 'note' | 'title' | 'comment';

/** 提示词模板签名 */
export type PromptTemplate = (input: XhsNotePromptInput) => string;

export interface PromptRegistration {
  scenario: PromptScenario;
  category?: string; // 品类标识，undefined 表示通用 fallback
  template: PromptTemplate;
  description: string;
}

/**
 * 场景 → 模板 注册表。
 *
 * 查询策略：先精确匹配 scenario + category，匹配不到则退回 scenario 通用模板。
 */
export const promptRegistry: PromptRegistration[] = [
  {
    scenario: 'note',
    category: 'down-comforter',
    template: xhsDownComforterPrompt,
    description: '羽绒被品类专用小红书笔记提示词（从 legacy-prototype 迁移）',
  },
  {
    scenario: 'note',
    template: xhsGenericNotePrompt,
    description: '通用小红书笔记提示词（非羽绒被品类 fallback）',
  },
  {
    scenario: 'title',
    description: '小红书标题生成（将由 AI 层根据场景自动构造）',
    template: () => '',
  },
  {
    scenario: 'comment',
    description: '小红书评论生成（将由 AI 层根据场景自动构造）',
    template: () => '',
  },
];

export function resolveTemplate(
  scenario: PromptScenario,
  category?: string
): PromptTemplate {
  // 1. 精确匹配 scenario + category
  if (category) {
    const exact = promptRegistry.find(
      (r) => r.scenario === scenario && r.category === category
    );
    if (exact) return exact.template;
  }
  // 2. scenario 级 fallback
  const fallback = promptRegistry.find((r) => r.scenario === scenario);
  if (fallback) return fallback.template;
  // 3. 兜底返回空字符串模板
  return () => '';
}
