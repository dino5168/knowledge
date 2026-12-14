import { describe, expect, it } from 'vitest'
import { parseNote } from './frontmatter.ts'

describe('parseNote', () => {
  it('parses valid frontmatter and strips it from body', () => {
    const raw = [
      '---',
      'title: RAG 概述',
      'description: 一句話',
      'tags: [llm, rag, llm]',
      'order: 10',
      'created: 2026-12-14',
      'updated: 2026-12-15',
      '---',
      '# Hello',
    ].join('\r\n')

    const { frontmatter, body, warnings } = parseNote(raw, 'fallback')

    expect(warnings).toEqual([])
    expect(body).toBe('# Hello')
    expect(frontmatter).toEqual({
      title: 'RAG 概述',
      description: '一句話',
      tags: ['llm', 'rag'],
      order: 10,
      created: '2026-12-14',
      updated: '2026-12-15',
    })
  })

  it('falls back to filename title and warns when frontmatter is missing', () => {
    const { frontmatter, body, warnings } = parseNote('﻿# Only body', 'My Note')
    expect(frontmatter.title).toBe('My Note')
    expect(body).toBe('# Only body')
    expect(warnings).toContain('missing frontmatter')
  })

  it('rejects invalid field types with warnings instead of throwing', () => {
    const raw = '---\ntitle: 123\norder: abc\ncreated: yesterday\ntags: a, b\n---\n'
    const { frontmatter, warnings } = parseNote(raw, 'fb')
    expect(frontmatter.title).toBe('fb')
    expect(frontmatter.order).toBeNull()
    expect(frontmatter.created).toBeNull()
    expect(frontmatter.tags).toEqual(['a', 'b'])
    expect(warnings).toEqual(['missing title', 'invalid order: abc', 'invalid created: yesterday'])
  })

  it('reports malformed YAML', () => {
    const { warnings } = parseNote('---\ntitle: [unclosed\n---\n', 'fb')
    expect(warnings[0]).toMatch(/^invalid YAML/)
  })
})
