import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Manifest } from '../../src/content/types.ts'
import { buildManifest } from './manifest.ts'
import { compareNames, displayName, toSlug } from './naming.ts'

describe('naming', () => {
  it('strips ordering prefixes', () => {
    expect(displayName('01-AI')).toBe('AI')
    expect(displayName('2_Web 開發')).toBe('Web 開發')
    expect(displayName('2024')).toBe('2024')
  })

  it('builds URL-safe slugs keeping CJK', () => {
    expect(toSlug(' Prompt  Engineering ')).toBe('Prompt-Engineering')
    expect(toSlug('C# / .NET?')).toBe('C-.NET')
    expect(toSlug('向量 資料庫')).toBe('向量-資料庫')
  })

  it('sorts numerically', () => {
    expect(['10-b', '2-a', '1-c'].sort(compareNames)).toEqual(['1-c', '2-a', '10-b'])
  })
})

describe('buildManifest', () => {
  let root: string
  let manifest: Manifest
  let warnings: string[]

  const note = (title: string, order?: number) =>
    `---\ntitle: ${title}\ndescription: d\ntags: []\n${order === undefined ? '' : `order: ${order}\n`}created: 2026-12-14\nupdated: 2026-12-14\n---\nbody`

  const files: Record<string, string> = {
    'README.md': '# root doc',
    'History/2026-12-14.md': note('history'),
    '1-WebSite/src/x.md': note('site'),
    '.obsidian/a.md': note('hidden'),
    '02-Web/Front End/React.md': note('React'),
    '01-AI/LLM/B.md': note('B 筆記'),
    '01-AI/LLM/A.md': note('A 筆記'),
    '01-AI/LLM/First.md': note('First', 1),
    '01-AI/LLM/deep/02-nested/Deep Note.md': note('Deep'),
    '01-AI/LLM/assets/ignored.md': note('asset'),
    '01-AI/LLM/_draft.md': note('draft'),
    '01-AI/Stray.md': note('stray'),
    '01-AI/Empty/readme.txt': 'not markdown',
    '03-Empty/Sub/x.txt': 'x',
  }

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'vault-'))
    for (const [rel, content] of Object.entries(files)) {
      const abs = path.join(root, rel)
      await mkdir(path.dirname(abs), { recursive: true })
      await writeFile(abs, content)
    }
    ;({ manifest, warnings } = await buildManifest(root, new Date('2026-12-14T00:00:00Z')))
  })

  afterAll(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('maps level-1/level-2 folders to categories in prefix order, dropping empty ones', () => {
    expect(manifest.categories.map((c) => c.name)).toEqual(['AI', 'Web'])
    expect(manifest.categories[0]?.subs.map((s) => s.name)).toEqual(['LLM'])
    expect(manifest.categories[1]?.subs[0]?.path).toBe('/Web/Front-End')
  })

  it('collects nested notes, sorts by order then title, and excludes hidden/assets', () => {
    const notes = manifest.categories[0]?.subs[0]?.notes ?? []
    expect(notes.map((n) => n.title)).toEqual(['First', 'A 筆記', 'B 筆記', 'Deep'])
    const deep = notes.find((n) => n.title === 'Deep')
    expect(deep).toMatchObject({
      slug: 'Deep-Note',
      path: '/AI/LLM/Deep-Note',
      breadcrumb: ['deep', 'nested'],
      source: '01-AI/LLM/deep/02-nested/Deep Note.md',
    })
    expect(deep?.id).toMatch(/^[0-9a-f]{10}$/)
  })

  it('warns about notes outside a sub-category', () => {
    expect(warnings).toContain('01-AI/Stray.md: notes must live inside a sub-category folder; skipped')
  })

  it('is deterministic', async () => {
    const again = await buildManifest(root, new Date('2026-12-14T00:00:00Z'))
    expect(again.manifest).toEqual(manifest)
  })
})
