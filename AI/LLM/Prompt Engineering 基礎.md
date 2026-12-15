---
title: Prompt Engineering 基礎
description: 撰寫有效 prompt 的核心原則：角色、脈絡、範例與輸出格式。
tags: [llm, prompt]
order: 10
created: 2026-12-14
updated: 2026-12-14
---

# Prompt Engineering 基礎

> [!note] 範例筆記
> 用於驗證 P1 選單與分類頁，可自行改寫或刪除。

## 核心原則
- **明確任務**：說清楚要做什麼、不做什麼。
- **提供脈絡**：背景資料、讀者、限制條件。
- **Few-shot 範例**：用 1–3 個範例固定輸出風格。
- **指定格式**：JSON schema、Markdown 標題結構等。

## 範例
### System prompt
```python
messages = [
    {"role": "system", "content": "你是資深技術編輯，回答使用繁體中文。"},
    {"role": "user", "content": "用三點說明 RAG 的優點。"},
]
```

> [!tip] 迭代
> 先固定輸出格式，再調整語氣與細節，見 [[RAG 概述#流程|RAG 流程]]。

延伸閱讀：[[RAG 概述]]
