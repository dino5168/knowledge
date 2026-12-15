import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allNotes,
  countNotes,
  findCategory,
  findNote,
  findSub,
  isNoteContent,
  type loadManifest,
  loadNoteContent,
  recentNotes,
} from './manifest'
import type { Manifest, NoteContent, NoteMeta } from './types'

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
  // The request is memoised per module instance; reload the module for isolation.
  let load: typeof loadManifest
  beforeEach(async () => {
    vi.resetModules()
    ;({ loadManifest: load } = await import('./manifest'))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('returns parsed manifest and shares one request between callers', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(manifest)))
    vi.stubGlobal('fetch', fetchMock)
    const [a, b] = await Promise.all([load(), load()])
    expect(a).toEqual(manifest)
    expect(b).toBe(a)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('throws on HTTP error and malformed payload without caching failures', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    await expect(load()).rejects.toThrow('HTTP 404')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"x":1}')))
    await expect(load()).rejects.toThrow('格式錯誤')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(manifest))))
    await expect(load()).resolves.toEqual(manifest)
  })
})

describe('loadNoteContent', () => {
  afterEach(() => vi.unstubAllGlobals())

  const content: NoteContent = { meta: note('a', null), html: '<p>x</p>', toc: [], links: [], backlinks: [] }

  it('fetches the note json by id', async () => {
    const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(content)))
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadNoteContent('abc123')).resolves.toEqual(content)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/content/notes/abc123.json')
  })

  it('rejects malformed payloads', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"html":1}')))
    await expect(loadNoteContent('x')).rejects.toThrow('格式錯誤')
    expect(isNoteContent(null)).toBe(false)
  })
})
