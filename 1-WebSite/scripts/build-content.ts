import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { Manifest, NoteContent, NoteMeta, NoteRef } from '../src/content/types.ts'
import { parseNote } from './content/frontmatter.ts'
import { createAssetResolver, createNoteResolver } from './content/links.ts'
import { buildManifest } from './content/manifest.ts'
import { renderMarkdown } from './content/markdown.ts'
import { buildSearchIndex } from './content/search.ts'

const WEBSITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const VAULT_ROOT = path.resolve(WEBSITE_ROOT, '..')
export const CONTENT_OUT = path.join(WEBSITE_ROOT, 'public', 'content')

export interface ContentBuild {
  manifest: Manifest
  notes: NoteContent[]
  /** Serialized MiniSearch index (`search-index.json`). */
  searchIndex: string
  /** Vault-relative paths of images referenced by notes. */
  assets: string[]
  warnings: string[]
}

/**
 * Render every note of the vault and compute links / backlinks.
 *
 * Pure with respect to the output directory, so tests can run it against a temp vault.
 *
 * Args:
 *   vaultRoot: Absolute vault path.
 *   now: Clock injection for deterministic tests.
 *
 * Returns:
 *   Manifest, rendered notes, search index, referenced assets and all warnings.
 */
export async function compileContent(vaultRoot: string, now: Date = new Date()): Promise<ContentBuild> {
  const { manifest, warnings } = await buildManifest(vaultRoot, now)
  const metas = manifest.categories.flatMap((c) => c.subs.flatMap((s) => s.notes))
  const noteResolver = createNoteResolver(metas)
  const assetResolver = createAssetResolver(vaultRoot)
  const byId = new Map(metas.map((m) => [m.id, m]))

  const rendered = []
  for (const meta of metas) {
    const { body } = parseNote(await readFile(path.join(vaultRoot, meta.source), 'utf8'), meta.title)
    const out = await renderMarkdown(body, { note: meta, notes: noteResolver, assets: assetResolver })
    for (const w of out.warnings) warnings.push(`${meta.source}: ${w}`)
    rendered.push({ meta, ...out })
  }

  const backlinks = new Map<string, NoteRef[]>()
  for (const r of rendered) {
    for (const target of r.linkIds) backlinks.set(target, [...(backlinks.get(target) ?? []), toRef(r.meta)])
  }

  const notes = rendered.map<NoteContent>((r) => ({
    meta: r.meta,
    html: r.html,
    toc: r.toc,
    links: r.linkIds.flatMap((id) => {
      const m = byId.get(id)
      return m ? [toRef(m)] : []
    }),
    backlinks: backlinks.get(r.meta.id) ?? [],
  }))

  const sources = rendered.map((r) => ({ id: r.meta.id, toc: r.toc, text: r.text }))
  const searchIndex = JSON.stringify(buildSearchIndex(manifest, sources))

  return { manifest, notes, searchIndex, assets: [...assetResolver.used].sort(), warnings }
}

/**
 * Build all content and write it to `public/content/`.
 *
 * Returns:
 *   Number of warnings emitted (warnings never fail the build).
 */
export async function buildContent(): Promise<number> {
  const { manifest, notes, searchIndex, assets, warnings } = await compileContent(VAULT_ROOT)

  // Start clean so deleted / renamed notes and images never linger in the deploy.
  await rm(CONTENT_OUT, { recursive: true, force: true })
  await mkdir(path.join(CONTENT_OUT, 'notes'), { recursive: true })
  await writeFile(path.join(CONTENT_OUT, 'manifest.json'), JSON.stringify(manifest))
  await writeFile(path.join(CONTENT_OUT, 'search-index.json'), searchIndex)
  await Promise.all(
    notes.map((n) => writeFile(path.join(CONTENT_OUT, 'notes', `${n.meta.id}.json`), JSON.stringify(n))),
  )
  for (const rel of assets) {
    const dest = path.join(CONTENT_OUT, 'assets', ...rel.split('/'))
    await mkdir(path.dirname(dest), { recursive: true })
    await copyFile(path.join(VAULT_ROOT, ...rel.split('/')), dest)
  }

  for (const w of warnings) console.warn(`[content] warn ${w}`)
  console.log(`[content] ${manifest.categories.length} categories, ${notes.length} notes, ${assets.length} assets`)
  return warnings.length
}

function toRef(m: NoteMeta): NoteRef {
  return { id: m.id, title: m.title, path: m.path, description: m.description }
}

// Run only when executed directly, not when imported by the Vite plugin.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await buildContent()
}
