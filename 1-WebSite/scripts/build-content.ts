import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildManifest } from './content/manifest.ts'

const WEBSITE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const VAULT_ROOT = path.resolve(WEBSITE_ROOT, '..')
export const CONTENT_OUT = path.join(WEBSITE_ROOT, 'public', 'content')

/**
 * Scan the vault and write `public/content/manifest.json`.
 *
 * Returns:
 *   Number of warnings emitted (warnings never fail the build).
 */
export async function buildContent(): Promise<number> {
  const { manifest, warnings } = await buildManifest(VAULT_ROOT)
  await mkdir(CONTENT_OUT, { recursive: true })
  await writeFile(path.join(CONTENT_OUT, 'manifest.json'), JSON.stringify(manifest))

  const noteCount = manifest.categories.reduce(
    (sum, c) => sum + c.subs.reduce((s, sub) => s + sub.notes.length, 0),
    0,
  )
  for (const w of warnings) console.warn(`[content] warn ${w}`)
  console.log(`[content] ${manifest.categories.length} categories, ${noteCount} notes`)
  return warnings.length
}

// Run only when executed directly, not when imported by the Vite plugin.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await buildContent()
}
