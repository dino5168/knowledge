import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import MiniSearch from 'minisearch'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { SEARCH_OPTIONS, type SearchDoc, type SearchHitFields } from '../../src/features/search/options.ts'
import { compileContent } from '../build-content.ts'

const note = (title: string, tags: string, body: string) =>
  `---\ntitle: ${title}\ndescription: ${title} 摘要\ntags: [${tags}]\ncreated: 2026-12-15\nupdated: 2026-12-15\n---\n${body}`

const files: Record<string, string> = {
  'AI/LLM/Prompt.md': note('提示工程入門', 'prompt', '## 少樣本學習\n使用 **Few-shot** 範例引導 LLM 輸出。'),
  'AI/RAG/RAG.md': note('RAG 概述', 'rag, 檢索', '向量資料庫負責 embedding 檢索。\n\n```python\nretriever = build_retriever()\n```'),
  'Web/React/Hooks.md': note('React Hooks', 'react', 'useEffect 與 useState 的工程實務。'),
}

describe('search index', () => {
  let root: string
  let index: MiniSearch<SearchDoc>
  const titles = (q: string) => index.search(q).map((r) => (r as unknown as SearchHitFields).title)

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vault-search-'))
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(root, rel)
      await mkdir(path.dirname(abs), { recursive: true })
      await writeFile(abs, content)
    }
    const build = await compileContent(root, new Date('2026-12-15T00:00:00Z'))
    // Round-trip through JSON exactly like the client does.
    index = MiniSearch.loadJSON<SearchDoc>(build.searchIndex, SEARCH_OPTIONS)
  }, 30_000)

  afterAll(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('matches Chinese keywords in titles, headings and body', () => {
    expect(titles('提示工程')).toEqual(['提示工程入門'])
    expect(titles('少樣本')).toEqual(['提示工程入門'])
    expect(titles('向量資料庫')).toEqual(['RAG 概述'])
  })

  it('matches English keywords case-insensitively, including code and prefixes', () => {
    expect(titles('few-shot')).toEqual(['提示工程入門'])
    expect(titles('USESTATE')).toEqual(['React Hooks'])
    expect(titles('retriev')).toEqual(['RAG 概述'])
  })

  it('matches mixed-language queries with AND semantics', () => {
    expect(titles('RAG 檢索')).toEqual(['RAG 概述'])
    expect(titles('react 檢索')).toEqual([])
  })

  it('ranks title hits above body hits', () => {
    // `工程` is in one title and in another note's body.
    expect(titles('工程')).toEqual(['提示工程入門', 'React Hooks'])
  })

  it('supports single CJK char queries via bigram prefix', () => {
    expect(titles('向')).toContain('RAG 概述')
  })

  it('tolerates typos in longer Latin words', () => {
    expect(titles('embeding')).toEqual(['RAG 概述'])
  })

  it('stores fields needed to render a hit', () => {
    const [hit] = index.search('hooks')
    expect(hit).toMatchObject({ path: '/Web/React/Hooks', crumb: 'Web / React', description: 'React Hooks 摘要' })
  })
})
