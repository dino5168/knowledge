import { parse as parseYaml, YAMLParseError } from 'yaml'

export interface Frontmatter {
  title: string
  description: string
  tags: string[]
  order: number | null
  created: string | null
  updated: string | null
}

export interface ParsedNote {
  frontmatter: Frontmatter
  body: string
  warnings: string[]
}

// `---` must be the very first line; tolerate BOM and CRLF from Windows editors.
const FRONTMATTER_RE = /^﻿?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Split a markdown file into validated frontmatter and body.
 *
 * Frontmatter is untrusted author input: every field is type-checked, invalid
 * values fall back to safe defaults and are reported as warnings instead of
 * failing the build.
 *
 * Args:
 *   raw: Full file contents.
 *   fallbackTitle: Title used when frontmatter has no valid `title`.
 *
 * Returns:
 *   Normalised frontmatter, the markdown body, and human-readable warnings.
 */
export function parseNote(raw: string, fallbackTitle: string): ParsedNote {
  const warnings: string[] = []
  const match = FRONTMATTER_RE.exec(raw)
  const body = match ? raw.slice(match[0].length) : raw.replace(/^﻿/, '')

  let data: Record<string, unknown> = {}
  if (!match) {
    warnings.push('missing frontmatter')
  } else {
    try {
      const parsed: unknown = parseYaml(match[1] ?? '')
      if (isRecord(parsed)) data = parsed
      else if (parsed != null) warnings.push('frontmatter is not a mapping')
    } catch (err) {
      if (!(err instanceof YAMLParseError)) throw err
      warnings.push(`invalid YAML: ${err.message.split('\n')[0]}`)
    }
  }

  const title = readString(data.title)
  if (!title) warnings.push('missing title')

  return {
    frontmatter: {
      title: title || fallbackTitle,
      description: readString(data.description),
      tags: readTags(data.tags),
      order: readOrder(data.order, warnings),
      created: readDate(data.created, 'created', warnings),
      updated: readDate(data.updated, 'updated', warnings),
    },
    body,
    warnings,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []
  const tags = list
    .filter((t): t is string | number => typeof t === 'string' || typeof t === 'number')
    .map((t) => String(t).trim())
    .filter(Boolean)
  return [...new Set(tags)]
}

function readOrder(value: unknown, warnings: string[]): number | null {
  if (value == null || value === '') return null
  if (typeof value === 'number' && Number.isFinite(value)) return value
  warnings.push(`invalid order: ${String(value)}`)
  return null
}

function readDate(value: unknown, field: string, warnings: string[]): string | null {
  if (value == null || value === '') return null
  // YAML 1.1 parsers may yield Date objects; normalise to the date part.
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10)
  if (typeof value === 'string' && DATE_RE.test(value.trim())) return value.trim()
  warnings.push(`invalid ${field}: ${String(value)}`)
  return null
}
