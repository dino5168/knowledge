import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  allNotes,
  countNotes,
  findCategory,
  findNote,
  findSub,
  loadManifest,
  recentNotes,
} from './manifest'
import type { Manifest, NoteMeta } from './types'

const note = (slug: string, updated: string | null, created: string | null = null): NoteMeta => ({
  id: slug,
  slug,
  path: `/AI/LLM/${slug}`,
  title: slug,
  description: '',
  tags: [],
  order: null,
  created,
  updated,
  breadcrumb: [],
  source: `AI/LLM/${slug}.md`,
})

const manifest: Manifest = {
  generatedAt: '2026-12-14T00:00:00Z',
  categories: [
    {
      slug: 'AI',
      name: 'AI',
      path: '/AI',
      subs: [
        { slug: 'LLM', name: 'LLM', path: '/AI/LLM', notes: [note('a', '2026-01-01'), note('b', null, '2026-03-01')] },
        { slug: 'RAG', name: 'RAG', path: '/AI/RAG', notes: [note('c', null)] },
      ],
    },
  ],
}

describe('lookups', () => {
  it('resolves category → sub → note', () => {
    const cat = findCategory(manifest, 'AI')
    const sub = findSub(cat, 'LLM')
    expect(findNote(sub, 'b')?.slug).toBe('b')
    expect(findSub(cat, 'nope')).toBeUndefined()
    expect(findNote(undefined, 'a')).toBeUndefined()
  })

  it('counts and flattens notes', () => {
    const cat = findCategory(manifest, 'AI')
    expect(cat && countNotes(cat)).toBe(3)
    expect(allNotes(manifest).map((n) => n.slug)).toEqual(['a', 'b', 'c'])
  })

  it('ranks recent notes by updated then created, undated last', () => {
    expect(recentNotes(allNotes(manifest), 2).map((n) => n.slug)).toEqual(['b', 'a'])
  })
})

describe('loadManifest', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('returns parsed manifest', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(manifest))))
    await expect(loadManifest()).resolves.toEqual(manifest)
  })

  it('throws on HTTP error and malformed payload', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    await expect(loadManifest()).rejects.toThrow('HTTP 404')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"x":1}')))
    await expect(loadManifest()).rejects.toThrow('格式錯誤')
  })
})
