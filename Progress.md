# Progress

| 階段 | 內容 | 狀態 |
|---|---|---|
| P0 | git init、網站骨架、GitHub Actions、Cloudflare 連線 | 🟡 已 push `main`、CI 綠燈；待 Cloudflare Pages 連接 |
| P1 | Content pipeline、Menu / MegaMenu、分類頁 | ✅ 已 push `f8a414d`、CI 綠燈 |
| P2 | 筆記頁（Markdown、Obsidian 語法、Shiki、TOC、backlinks、dark mode） | ⬜ |
| P3 | ⌘K 全文搜尋 | ⬜ |
| P4 | 首頁 3D Hero、anime.js 轉場 | ⬜ |
| P5 | `flow` / `demo` fence、知識圖譜 | ⬜ |
| P6 | 筆記產製規範定稿 | 🟡 初版 CLAUDE.md 完成 |

## 待確認
- [ ] 初始大分類 / 中分類（目前為範例 `AI/LLM`、`AI/RAG` 各一篇）
- [ ] 網站名稱、網域
- [ ] 視覺風格（背景色已定為 `#12242A`，預設 dark，見 History/2026-12-15）

## 下一步
1. 使用者在 Cloudflare Dashboard 連接 repo（Root `1-WebSite`、Build `pnpm build`、Output `dist`、`NODE_VERSION=22`），確認空殼網站上線 → P0 完成
2. （選做）CI actions 升級：checkout@v7、setup-node@v7、pnpm/action-setup@v6，消除 Node 20 deprecated 警告（尚未執行）
3. ~~Commit + push P1~~ 已完成
4. P2：筆記頁（Markdown → HTML、Obsidian 語法、Shiki、TOC、backlinks、dark mode 持久化）
