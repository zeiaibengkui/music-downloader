import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectPlugin } from './plugin-runtime'
import type { StoredPlugin } from './musicfree-types'

async function builtinScript() {
  const here = dirname(fileURLToPath(import.meta.url))
  const candidates = [
    join(process.cwd(), 'plugins', 'netease.plugin.js'),
    join(process.cwd(), '..', 'plugins', 'netease.plugin.js'),
    join(here, '..', '..', 'plugins', 'netease.plugin.js')
  ]
  for (const path of candidates) {
    try {
      return await readFile(path, 'utf8')
    } catch {
      // Try the next deployment layout.
    }
  }
  throw new Error('内置网易云音源文件不存在')
}

export async function builtinPlugins(): Promise<StoredPlugin[]> {
  const scriptUrl = 'builtin://netease'
  const script = await builtinScript()
  const inspected = inspectPlugin(script, scriptUrl)
  return [{
    id: createHash('sha1')
      .update(inspected.metadata.platform)
      .digest('hex')
      .slice(0, 12),
    name: inspected.metadata.name,
    platform: inspected.metadata.platform,
    author: inspected.metadata.author || 'built-in',
    version: inspected.metadata.version || '1.0.0',
    scriptUrl,
    script,
    methods: inspected.metadata.methods,
    installedAt: new Date().toISOString(),
    builtIn: true
  }]
}
