import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { StoredPlugin } from './musicfree-types'

let writeQueue = Promise.resolve()

function pluginFile() {
  return join(useRuntimeConfig().dataDir, 'musicfree', 'plugins.json')
}

async function readFileSafe(): Promise<StoredPlugin[]> {
  try {
    const raw = await readFile(pluginFile(), 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function writeFileSafe(plugins: StoredPlugin[]) {
  const target = pluginFile()
  await mkdir(dirname(target), { recursive: true })
  const temporaryFile = `${target}.tmp`
  await writeFile(temporaryFile, JSON.stringify(plugins, null, 2), 'utf8')
  await rename(temporaryFile, target)
}

export async function readPlugins() {
  await writeQueue
  return readFileSafe()
}

export async function getPlugin(id: string) {
  const plugins = await readPlugins()
  return plugins.find(plugin => plugin.id === id)
}

export async function savePlugin(plugin: StoredPlugin) {
  const job = writeQueue.then(async () => {
    const plugins = await readFileSafe()
    const next = [
      ...plugins.filter(item => item.id !== plugin.id),
      plugin
    ].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    await writeFileSafe(next)
    return plugin
  })

  writeQueue = job.then(() => undefined, () => undefined)
  return job
}

export async function removePlugin(id: string) {
  const job = writeQueue.then(async () => {
    const plugins = await readFileSafe()
    const next = plugins.filter(item => item.id !== id)
    await writeFileSafe(next)
    return next.length !== plugins.length
  })

  writeQueue = job.then(() => undefined, () => undefined)
  return job
}

export async function prunePlugins(allowedNames: string[]) {
  const allowed = new Set(allowedNames)
  const job = writeQueue.then(async () => {
    const plugins = await readFileSafe()
    const next = plugins.filter(plugin => allowed.has(plugin.name))
    if (next.length !== plugins.length) await writeFileSafe(next)
    return next
  })

  writeQueue = job.then(() => undefined, () => undefined)
  return job
}

export async function removePluginsByPlatform(platform: string) {
  const job = writeQueue.then(async () => {
    const plugins = await readFileSafe()
    const next = plugins.filter(plugin => plugin.platform !== platform)
    if (next.length !== plugins.length) await writeFileSafe(next)
  })

  writeQueue = job.then(() => undefined, () => undefined)
  return job
}
