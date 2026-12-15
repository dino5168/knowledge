import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { NoteContent } from '../../src/content/types.ts'
import { compileContent, type ContentBuild } from '../build-content.ts'

const fm = (title: string) =>
  `---\ntitle: ${title}\ndescription: ${title} desc\ntags: []\ncreated: 2026-12-15\nupdated: 2026-12-15\n---\n`

const files: Record<string, string> = {
  'AI/LLM/Prompt.md': [
    fm('Prompt 基礎'),
    '# Prompt 基礎',
    '',
    '> [!tip] 小技巧',
    '> 內容第一行',
    '',
    '> [!warning]',
    '> 沒有標題',
    '',
    '> 一般引用',
    '',
    '## 核心原則',
    '### 子 標題',
    '## 核心原則',
    '',
    '見 [[RAG 概述]]、[[RAG 概述#流程 步驟|RAG 流程]]、[[不存在]]、[[#核心原則]]。',
    '',
    '![[diagram.png|300]] ![[missing.png]] ![logo](assets/diagram.png)',
    '',
    '[相對連結](../RAG/RAG%20概述.md) [外部](https://example.com) [越界](../../../x.md)',
    '',
    '```ts',
    'const x: number = 1',
    '```',
    '',
    '```flow',
    '{}',
    '```',
    '',
    '`[[not a link]]`',
    '',
    '<script>alert(1)</script>',
  ].join('\n'),
  'AI/LLM/assets/diagram.png': 'png',
  'AI/RAG/RAG 概述.md': `${fm('RAG 概述')}## 流程 步驟\n回到 [[Prompt]]，再一次 [[Prompt]]，自己 [[RAG 概述]]`,
  'Web/React/Prompt.md': `${fm('同名筆記')}[[RAG 概述]]`,
}

describe('compileContent', () => {
  let root: string
  let build: ContentBuild
  let prompt: NoteContent
  let rag: NoteContent

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vault-md-'))
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(root, rel)
      await mkdir(path.dirname(abs), { recursive: true })
      await writeFile(abs, content)
    }
    build = await compileContent(root, new Date('2026-12-15T00:00:00Z'))
    const find = (source: string) => {
      const n = build.notes.find((x) => x.meta.source === source)
      if (!n) throw new Error(`missing ${source}`)
      return n
    }
    prompt = find('AI/LLM/Prompt.md')
    rag = find('AI/RAG/RAG 概述.md')
  }, 30_000)

  afterAll(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('drops the leading h1 that duplicates the page title', () => {
    expect(prompt.html).not.toContain('<h1')
  })

  it('renders Obsidian callouts with optional titles', () => {
    expect(prompt.html.replaceAll('\n', '')).toContain(
      '<div class="callout" data-callout="tip"><div class="callout-title">小技巧</div><div class="callout-content"><p>內容第一行</p></div></div>',
    )
    expect(prompt.html).toContain('<div class="callout-title">Warning</div>')
    expect(prompt.html).toContain('<blockquote>\n<p>一般引用</p>')
  })

  it('builds an h2/h3 TOC with unique CJK slugs', () => {
    expect(prompt.toc).toEqual([
      { depth: 2, id: '核心原則', text: '核心原則' },
      { depth: 3, id: '子-標題', text: '子 標題' },
      { depth: 2, id: '核心原則-1', text: '核心原則' },
    ])
  })

  it('resolves wikilinks, aliases, heading anchors and same-note anchors', () => {
    expect(prompt.html).toContain(`<a href="${encodeURI('/AI/RAG/RAG-概述')}" class="wikilink">RAG 概述</a>`)
    // Non-ASCII fragments are percent-encoded by mdast; browsers decode them when matching ids.
    expect(prompt.html).toContain(`<a href="${encodeURI('/AI/RAG/RAG-概述#流程-步驟')}" class="wikilink">RAG 流程</a>`)
    expect(prompt.html).toContain(`<a href="${encodeURI('#核心原則')}" class="wikilink">核心原則</a>`)
    expect(prompt.html).toContain('<span class="wikilink-broken" title="找不到此筆記">不存在</span>')
  })

  it('prefers the note in the same folder when names collide', () => {
    expect(rag.html).toContain(`href="${encodeURI('/AI/LLM/Prompt')}"`)
  })

  it('resolves relative .md links and blocks vault escapes', () => {
    expect(prompt.html).toContain(`<a href="${encodeURI('/AI/RAG/RAG-概述')}" class="wikilink">相對連結</a>`)
    expect(prompt.html).toContain('<span class="wikilink-broken" title="找不到此筆記">越界</span>')
    expect(prompt.html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">外部</a>')
  })

  it('resolves images from the sibling assets folder and records them for copying', () => {
    expect(prompt.html).toContain('<img src="/content/assets/AI/LLM/assets/diagram.png" alt="diagram.png" width="300">')
    expect(prompt.html).toContain('<img src="/content/assets/AI/LLM/assets/diagram.png" alt="logo">')
    expect(build.assets).toEqual(['AI/LLM/assets/diagram.png'])
  })

  it('highlights code with dual-theme Shiki and falls back to text for unknown languages', () => {
    expect(prompt.html).toMatch(/<pre class="shiki shiki-themes github-light github-dark"[^>]*><code><span class="line">/)
    expect(prompt.html).toContain('--shiki-dark:')
    expect(prompt.html).toContain('{}')
  })

  it('leaves wikilink syntax inside inline code alone and drops raw HTML', () => {
    expect(prompt.html).toContain('<code>[[not a link]]</code>')
    expect(prompt.html).not.toContain('<script')
  })

  it('collects deduplicated links and backlinks, ignoring self links', () => {
    expect(prompt.links.map((l) => l.title)).toEqual(['RAG 概述'])
    expect(rag.links.map((l) => l.title)).toEqual(['Prompt 基礎'])
    expect(rag.backlinks.map((l) => l.title).sort()).toEqual(['Prompt 基礎', '同名筆記'])
    expect(rag.backlinks[0]).toMatchObject({ description: expect.stringContaining('desc') })
  })

  it('reports unresolved links and images as warnings', () => {
    expect(build.warnings).toEqual(
      expect.arrayContaining([
        'AI/LLM/Prompt.md: unresolved link: [[不存在]]',
        'AI/LLM/Prompt.md: unresolved link: ../../../x.md',
      ]),
    )
    expect(build.warnings.some((w) => w.includes('missing.png'))).toBe(true)
  })
})
