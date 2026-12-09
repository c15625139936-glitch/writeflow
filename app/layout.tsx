import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'WriteFlow — 小红书爆款笔记生成工具',
    template: '%s · WriteFlow',
  },
  description: '品类内容引擎驱动的 AI 营销 SaaS，让小红书商家一键产出爆款笔记。',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
