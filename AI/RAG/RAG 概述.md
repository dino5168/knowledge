---
title: RAG 概述
description: Retrieval-Augmented Generation 的架構：切塊、向量化、檢索與生成。
tags: [llm, rag]
order: 10
created: 2026-12-14
updated: 2026-12-14
---

# RAG 概述

> [!note] 範例筆記
> 用於驗證 P1 選單與分類頁，可自行改寫或刪除。

## 流程
1. 文件切塊（chunking）
2. Embedding 向量化並寫入向量資料庫
3. 查詢時以相似度檢索 top-k 片段
4. 將片段放入 prompt，交由 LLM 生成答案

相關：[[Prompt Engineering 基礎]]
