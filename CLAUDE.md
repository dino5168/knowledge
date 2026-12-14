# 知識庫學習網站

個人學習網站。此 vault 即 repo（github.com/dino5168/knowledge），push `main` → Cloudflare Pages 部署。
完整設計見 `系統實作V1.md`。

## 結構
- `1-WebSite/`：網站程式（Vite + React + TS、Tailwind v4、shadcn、three.js、anime.js、React Flow）
- 其餘第 1 層資料夾 = 大分類 (menu)，第 2 層 = 中分類 (megamenu)，其下 `.md` = 筆記
- 根目錄 `.md` 與 `History/` 為系統文件，不上網站

## 產製筆記規範
- 路徑：`<大分類>/<中分類>/<標題>.md`，圖片放同層 `assets/`
- 資料夾可加 `01-` 前綴排序
- 必備 frontmatter：
  ```yaml
  title:
  description:   # 一句話摘要
  tags: []
  order:
  created: YYYY-MM-DD
  updated: YYYY-MM-DD
  ```
- 可用 Obsidian 語法：`[[筆記]]`、`![[assets/x.png]]`、`> [!note]`
- 流程圖：` ```flow ` 內放 React Flow JSON `{ nodes, edges }`
- 互動 Demo：` ```demo ` 內寫 `name: <元件名>`，並在 `1-WebSite/src/demos/` 新增與註冊元件

## 工作流程
- 開工前讀 `Progress.md`
- 完成任務後：更新 `Progress.md` 狀態；在 `History/YYYY-MM-DD.md` 追加紀錄（一天一檔，同日追加於檔案上方；內容：做了什麼、決策原因）
- 工作告一段落（階段完成或紀錄已更新）時，提醒使用者執行 `/clear` 以節省 token
