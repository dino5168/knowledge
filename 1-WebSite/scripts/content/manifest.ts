import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Category, Manifest, NoteMeta, SubCategory } from '../../src/content/types.ts'
import { parseNote } from './frontmatter.ts'
import { compareNames, displayName, toSlug } from './naming.ts'

/** Level-1 folders that are system folders, not categories. */
const ROOT_EXCLUDES = new Set(['1-WebSite', 'History'])
/** Folders skipped at any depth. */
const ANY_EXCLUDES = new Set(['assets', 'node_modules'])

export interface BuildResult {
  manifest: Manifest
  warnings: string[]
}

/**
 * Scan the vault and build the category tree.
 *
 * Level-1 folders become categories, level-2 folders sub-categories, and every
 * `.md` beneath a sub-category (any depth) becomes a note of that sub-category.
 * Markdown files outside that structure are ignored with a warning.
 *
 * Args:
 *   vaultRoot: Absolute path of the vault (repo root).
 *   now: Clock injection for deterministic tests.
 *
 * Returns:
 *   The manifest plus non-fatal warnings (bad frontmatter, slug collisions…).
 */
export async function buildManifest(vaultRoot: string, now: Date = new Date()): Promise<BuildResult> {
  const warnings: string[] = []
  const categories: Category[] = []

  for (const catDir of await listDirs(vaultRoot, true)) {
    const catName = displayName(catDir)
    const cat: Category = { slug: toSlug(catName), name: catName, path: `/${toSlug(catName)}`, subs: [] }
    const catAbs = path.join(vaultRoot, catDir)

    for (const stray of await listMarkdown(catAbs)) {
      warnings.push(`${catDir}/${stray}: notes must live inside a sub-category folder; skipped`)
    }

    for (const subDir of await listDirs(catAbs, false)) {
      const subName = displayName(subDir)
      const sub: SubCategory = {
        slug: toSlug(subName),
        name: subName,
        path: `${cat.path}/${toSlug(subName)}`,
        notes: [],
      }
      await collectNotes(vaultRoot, path.join(catAbs, subDir), [], sub, warnings)
      sub.notes.sort(compareNotes)
      if (sub.notes.length > 0) cat.subs.push(sub)
    }

    if (cat.subs.length > 0) categories.push(cat)
  }

  reportDuplicates(categories, (c) => c.slug, '/', warnings)
  for (const c of categories) reportDuplicates(c.subs, (s) => s.slug, c.path, warnings)

  return { manifest: { generatedAt: now.toISOString(), categories }, warnings }
}

async function collectNotes(
  vaultRoot: string,
  dirAbs: string,
  breadcrumb: string[],
  sub: SubCategory,
  warnings: string[],
): Promise<void> {
  const taken = new Set(sub.notes.map((n) => n.slug))

  for (const file of await listMarkdown(dirAbs)) {
    const fileAbs = path.join(dirAbs, file)
    const source = path.relative(vaultRoot, fileAbs).split(path.sep).join('/')
    const baseName = displayName(file.slice(0, -'.md'.length))
    const { frontmatter, warnings: noteWarnings } = parseNote(await readFile(fileAbs, 'utf8'), baseName)
    for (const w of noteWarnings) warnings.push(`${source}: ${w}`)

    // Same filename in different nested folders would collide on the flat sub-category URL.
    let slug = toSlug(baseName)
    if (taken.has(slug)) {
      let n = 2
      while (taken.has(`${slug}-${n}`)) n++
      warnings.push(`${source}: slug "${slug}" already used, renamed to "${slug}-${n}"`)
      slug = `${slug}-${n}`
    }
    taken.add(slug)

    const note: NoteMeta = {
      id: createHash('sha1').update(source).digest('hex').slice(0, 10),
      slug,
      path: `${sub.path}/${slug}`,
      ...frontmatter,
      breadcrumb,
      source,
    }
    sub.notes.push(note)
  }

  for (const child of await listDirs(dirAbs, false)) {
    await collectNotes(vaultRoot, path.join(dirAbs, child), [...breadcrumb, displayName(child)], sub, warnings)
  }
}

async function listDirs(dirAbs: string, isRoot: boolean): Promise<string[]> {
  const entries = await readdir(dirAbs, { withFileTypes: true })
  return entries
    .filter((e) => e.isDirectory() && !isHidden(e.name) && !ANY_EXCLUDES.has(e.name))
    .filter((e) => !isRoot || !ROOT_EXCLUDES.has(e.name))
    .map((e) => e.name)
    .sort(compareNames)
}

async function listMarkdown(dirAbs: string): Promise<string[]> {
  const entries = await readdir(dirAbs, { withFileTypes: true })
  return entries
    .filter((e) => e.isFile() && !isHidden(e.name) && e.name.toLowerCase().endsWith('.md'))
    .map((e) => e.name)
    .sort(compareNames)
}

function isHidden(name: string): boolean {
  return name.startsWith('.') || name.startsWith('_')
}

function compareNotes(a: NoteMeta, b: NoteMeta): number {
  if (a.order !== b.order) {
    if (a.order === null) return 1
    if (b.order === null) return -1
    return a.order - b.order
  }
  return compareNames(a.title, b.title)
}

function reportDuplicates<T>(items: T[], key: (item: T) => string, scope: string, warnings: string[]): void {
  const seen = new Set<string>()
  for (const item of items) {
    const k = key(item)
    if (seen.has(k)) warnings.push(`${scope}: duplicate folder slug "${k}" (folders differ only by prefix?)`)
    seen.add(k)
  }
}
