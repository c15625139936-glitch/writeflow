# legacy-prototype

Python 原项目存放目录。包含羽绒被等垂直品类的小红书笔记生成引擎原型代码。

## 目录结构（预期）

```
legacy-prototype/
├── backend/
│   ├── prompts/
│   │   └── down_comforter.py      ← 品类提示词（已迁移至 libs/ai/prompts/xhs-note.ts）
│   └── diagnosis.py               ← 效果归因（已迁移至 libs/ai/diagnosis.ts）
└── README.md
```

## 演进关系

- `down_comforter.py` 的提示词模板已改写为 TypeScript 并迁入 `libs/ai/prompts/xhs-note.ts`，
  保留了原有的结构约束（emoji 驱动、四段式、300-500 字）与语气设定（闺蜜分享感）。
- `diagnosis.py` 的归因逻辑已迁入 `libs/ai/diagnosis.ts`，当前为占位实现，
  Day 3-4 迭代将把 Python 统计模型直接移植过来。
- 本目录不参与 Next.js 构建（已在 tsconfig.json exclude 列表内），
  仅作为演进背景保留，方便后续对照参考。

## 约束

- **不删除**：所有原始 `.py` 文件请原样保留。
- **不参与构建**：`tsconfig.json` 已 exclude `legacy-prototype`，不要移除此条。
- **不迁移**：尚未迁移的其他原型代码保持 Python 版本，后续迁移请在 PRD 中单独立项。
