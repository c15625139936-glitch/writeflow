export function Footer() {
  return (
    <footer className="border-t py-10 text-sm text-muted-foreground">
      <div className="container flex flex-col items-center justify-between gap-4 md:flex-row">
        <p>© {new Date().getFullYear()} WriteFlow · AI 营销 SaaS Demo</p>
        <div className="flex gap-4">
          <span>小红书爆款笔记生成</span>
          <span>·</span>
          <span>品类内容引擎</span>
        </div>
      </div>
    </footer>
  );
}
