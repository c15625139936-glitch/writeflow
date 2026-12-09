/**
 * 效果归因逻辑占位 —— 从 legacy-prototype/backend/diagnosis.py 迁移。
 *
 * 修订：当前只导出类型签名，真实归因算法（CTR 预估、选题分、标签权重）
 * 将在 Day 3-4 迭代中迁入；保持模块占位避免后续大改导入路径。
 */

export interface DiagnosisInput {
  noteId: string;
  views: number;
  likes: number;
  comments: number;
  collects: number;
  publishDate: string;
  category: string;
  tags: string[];
}

export interface DiagnosisResult {
  id: string;
  overallScore: number; // 0-100
  ctrEstimate: number;
  hookScore: number;
  contentScore: number;
  tagPerformance: { tag: string; weight: number }[];
  suggestions: string[];
}

/**
 * 归因分析占位实现。
 * 真实版本将基于 legacy-prototype 中的统计模型替换此函数体。
 */
export function diagnose(input: DiagnosisInput): DiagnosisResult {
  const engagement = input.views > 0
    ? (input.likes + input.comments * 2 + input.collects * 3) / input.views
    : 0;

  const overallScore = Math.min(100, Math.round(engagement * 1000));

  return {
    id: `diag_${input.noteId}`,
    overallScore,
    ctrEstimate: +(engagement * 0.8).toFixed(3),
    hookScore: Math.round(overallScore * 0.7 + Math.random() * 30),
    contentScore: Math.round(overallScore * 0.6 + Math.random() * 40),
    tagPerformance: input.tags.map((tag) => ({
      tag,
      weight: +(0.3 + Math.random() * 0.7).toFixed(2),
    })),
    suggestions: [
      '考虑在标题加入品类关键词提升搜索曝光',
      '首图可以更突出产品使用场景',
      '增加互动型 CTA（如"姐妹们觉得呢？"）',
    ],
  };
}
