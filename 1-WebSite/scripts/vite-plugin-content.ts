import { watch } from 'node:fs'
import type { Plugin } from 'vite'
import { buildContent, VAULT_ROOT } from './build-content.ts'

// Top-level vault entries whose changes never affect site content.
const IGNORED_ROOTS = new Set(['1-WebSite', 'History', '.git', '.obsidian', '.claude', '.trash'])

/**
 * Dev-only plugin: rebuild content when vault notes/folders change, then reload the page.
 *
 * The vault lives outside Vite's root, so Vite's own watcher never sees it;
 * a recursive `fs.watch` on the vault is the lightest option (native on Windows / Linux / macOS).
 *
 * Returns:
 *   A Vite plugin applied only to `vite serve`.
 */
export function contentPlugin(): Plugin {
  return {
    name: 'knowledge-content',
    // Vitest also boots a Vite server; a vault watcher there would keep the test process alive.
    apply: (_config, env) => env.command === 'serve' && !process.env.VITEST,
    configureServer(server) {
      let timer: NodeJS.Timeout | undefined
      const watcher = watch(VAULT_ROOT, { recursive: true }, (_event, filename) => {
        if (!filename) return
        const top = filename.split(/[\\/]/)[0] ?? ''
        // Root-level files (system docs) never reach the site.
        const isRootFile = top === filename
        if (IGNORED_ROOTS.has(top) || isRootFile) return
        // Obsidian writes files in bursts (temp file + rename); debounce to one rebuild.
        clearTimeout(timer)
        timer = setTimeout(() => {
          buildContent()
            .then(() => server.ws.send({ type: 'full-reload' }))
            .catch((err: unknown) => server.config.logger.error(`[content] rebuild failed: ${String(err)}`))
        }, 200)
      })
      server.httpServer?.on('close', () => watcher.close())
    },
  }
}
