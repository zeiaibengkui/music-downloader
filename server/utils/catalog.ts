import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import {
  prunePlugins,
  readPlugins,
  removePluginsByPlatform,
  savePlugin
} from './plugin-store'
import { checkScriptSize, inspectPlugin } from './plugin-runtime'
import type { PluginCatalogEntry, StoredPlugin } from './musicfree-types'
import { builtinPlugins } from './builtin-plugins'
import { ALLOWED_SOURCE_NAMES } from '../../shared/utils/sourceAliases'

export const DEFAULT_SUBSCRIPTION =
  'https://cdn.jsdelivr.net/gh/hebijunge/musicfree-plugins@master/plugins.json'
export const BACKUP_SUBSCRIPTION =
  'https://fastly.jsdelivr.net/gh/Huibq/keep-alive/Music_Free/myPlugins.json'
export const MORO_SUBSCRIPTION = 'https://moro.cn.mt/plugins/index.json'
export const VSAA_SUBSCRIPTION = 'https://api2.vsaa.cn/api/music/index.json'
const maxTextSize = 6 * 1024 * 1024
let seedTask: Promise<void> | null = null
let seedState: 'idle' | 'running' | 'ready' | 'failed' = 'idle'
const installProgress = {
  done: 0,
  failed: 0,
  total: 0,
  installed: 0
}

function catalogStateFile() {
  return join(useRuntimeConfig().dataDir, 'musicfree', 'catalog-state.json')
}

async function readCatalogState() {
  try {
    return JSON.parse(await readFile(catalogStateFile(), 'utf8')) as {
      completedAt: string
      installed: number
      failed: string[]
    }
  } catch {
    return null
  }
}

async function writeCatalogState(installed: number, failed: string[]) {
  const target = catalogStateFile()
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, JSON.stringify({
    completedAt: new Date().toISOString(),
    installed,
    failed
  }, null, 2), 'utf8')
}

export function toGitHubProxy(url: string) {
  if (url.startsWith('https://hebijunge.github.io/musicfree-plugins/')) {
    return url.replace(
      'https://hebijunge.github.io/musicfree-plugins/',
      'https://cdn.jsdelivr.net/gh/hebijunge/musicfree-plugins@master/'
    )
  }

  const rawPrefix = 'https://raw.githubusercontent.com/'
  if (url.startsWith(rawPrefix)) {
    const [owner, repo, branch, ...path] = url
      .slice(rawPrefix.length)
      .split('/')
    if (owner && repo && branch && path.length) {
      return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${path.join('/')}`
    }
  }
  return url
}

async function fetchRemoteText(url: string, timeout: number) {
  const target = new URL(url)
  if (!['http:', 'https:'].includes(target.protocol)) {
    throw new Error('仅支持 HTTP 或 HTTPS 地址')
  }

  const response = await fetch(target, {
    headers: { 'user-agent': 'Shiyin/1.0 MusicFree client' },
    signal: AbortSignal.timeout(timeout)
  })
  if (!response.ok) {
    throw new Error(`下载失败 (${response.status})`)
  }

  const length = Number(response.headers.get('content-length') || 0)
  if (length > maxTextSize) throw new Error('远程文件超过 3 MB 限制')
  const text = await response.text()
  if (Buffer.byteLength(text, 'utf8') > maxTextSize) {
    throw new Error('远程文件超过 3 MB 限制')
  }
  return text
}

export function fetchText(url: string, timeout = 45_000) {
  return fetchRemoteText(toGitHubProxy(url), timeout)
}

function normalizeEntry(value: Record<string, unknown>): PluginCatalogEntry | null {
  const url = String(value.url || value.scriptUrl || value.srcUrl || '')
  if (!url) return null
  return {
    name: String(value.name || value.platform || value.title || '未命名音源'),
    url,
    version: value.version ? String(value.version) : undefined
  }
}

export function parseCatalog(text: string) {
  const parsed = JSON.parse(text) as Record<string, unknown>
  const source = Array.isArray(parsed)
    ? parsed
    : parsed.plugins || parsed.data || parsed.sources || []
  if (!Array.isArray(source)) throw new Error('订阅文件不含 plugins 列表')

  return {
    title: String(parsed.desc || parsed.name || 'MusicFree 音源订阅'),
    entries: source
      .map(item => normalizeEntry(item as Record<string, unknown>))
      .filter((item): item is PluginCatalogEntry => item !== null)
  }
}

export async function installCatalogEntry(entry: PluginCatalogEntry) {
  const proxiedUrl = toGitHubProxy(entry.url)
  const candidates = [...new Set([proxiedUrl, entry.url])]
  let script = ''
  let scriptUrl = proxiedUrl
  let lastError: unknown
  for (const candidate of candidates) {
    try {
      script = await fetchRemoteText(candidate, 60_000)
      scriptUrl = candidate
      break
    } catch (error) {
      lastError = error
    }
  }
  if (!script) throw lastError || new Error('插件脚本下载失败')
  checkScriptSize(script)
  const inspected = inspectPlugin(script, scriptUrl)
  if (!inspected.metadata.methods.includes('search')) {
    throw new Error('该插件未实现 search，不能用于当前应用')
  }

  const id = createHash('sha1')
    .update(inspected.metadata.platform)
    .digest('hex')
    .slice(0, 12)
  const plugin: StoredPlugin = {
    id,
    name: entry.name || inspected.metadata.name,
    platform: inspected.metadata.platform,
    author: inspected.metadata.author,
    version: entry.version || inspected.metadata.version,
    scriptUrl,
    script,
    methods: inspected.metadata.methods,
    installedAt: new Date().toISOString()
  }
  await savePlugin(plugin)
  return plugin
}

async function installAllSources() {
  installProgress.done = 0
  installProgress.failed = 0
  installProgress.installed = 0

  try {
    await prunePlugins(ALLOWED_SOURCE_NAMES)
    await removePluginsByPlatform('netease')
    for (const plugin of await builtinPlugins()) await savePlugin(plugin)
    const current = await readPlugins()
    const cached = await readCatalogState()
    if (
      cached &&
      current.length >= cached.installed &&
      cached.installed >= ALLOWED_SOURCE_NAMES.length &&
      Date.now() - new Date(cached.completedAt).getTime() < 6 * 60 * 60 * 1000
    ) {
      installProgress.installed = current.length
      installProgress.failed = cached.failed.length
      seedState = 'ready'
      return
    }

    const catalogs = await Promise.allSettled([
      fetchText(DEFAULT_SUBSCRIPTION),
      fetchText(BACKUP_SUBSCRIPTION),
      fetchText(MORO_SUBSCRIPTION),
      fetchText(VSAA_SUBSCRIPTION)
    ])
    const entries = catalogs.flatMap(result =>
      result.status === 'fulfilled'
        ? parseCatalog(result.value).entries
        : []
    )
    if (!entries.length) throw new Error('所有 MusicFree 订阅均不可用')

    const known = new Set(current.map(plugin => plugin.name))
    const allowed = new Set(ALLOWED_SOURCE_NAMES)
    const uniqueEntries = new Map(entries.map(entry => [entry.name, entry]))
    const missing = [...uniqueEntries.values()].filter(entry =>
      allowed.has(entry.name) && !known.has(entry.name)
    )
    installProgress.total = missing.length
    installProgress.installed = current.length
    let cursor = 0
    const failed: string[] = []

    async function worker() {
      while (cursor < missing.length) {
        const entry = missing[cursor++]
        if (!entry) return
        try {
          await installCatalogEntry(entry)
          installProgress.installed += 1
        } catch (error) {
          installProgress.failed += 1
          failed.push(entry.name)
          console.warn('MusicFree source failed:', entry.name, error)
        } finally {
          installProgress.done += 1
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(4, missing.length) }, () => worker())
    )
    await writeCatalogState(installProgress.installed, failed)
    seedState = installProgress.installed > 0 ? 'ready' : 'failed'
  } catch (error) {
    seedState = 'failed'
    console.warn('MusicFree catalog installation failed:', error)
  }
}

export function startDefaultPluginInstall() {
  if (seedTask || seedState !== 'idle') return seedTask
  seedState = 'running'
  seedTask = installAllSources().finally(() => {
    seedTask = null
  })
  return seedTask
}

export function getDefaultInstallState() {
  return seedState
}

export function getInstallProgress() {
  return { ...installProgress }
}

export async function ensureDefaultPlugins() {
  const current = await readPlugins()
  if (!current.length) {
    await startDefaultPluginInstall()
  }
  return readPlugins()
}
