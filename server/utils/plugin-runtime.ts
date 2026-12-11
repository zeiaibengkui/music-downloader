import { createRequire } from 'node:module'
import vm from 'node:vm'
import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import type {
  MediaSource,
  PluginCallResult,
  StoredPlugin
} from './musicfree-types'

const nodeRequire = createRequire(import.meta.url)
const responseLimit = 6 * 1024 * 1024
const executionLimit = 10_000
const methodNames = [
  'search',
  'getMediaSource',
  'getMusicInfo',
  'getLyric',
  'getAlbumInfo',
  'getPlaylistInfo',
  'getArtistWorks',
  'importMusicItem',
  'importPlaylist',
  'getTopLists',
  'getTopListDetail',
  'getRecommendPlaylistTags',
  'getRecommendPlaylistsByTag',
  'getMusicComments'
]

function createAxios() {
  const client = axios.create({ timeout: 9_000 })
  const callable = (config: AxiosRequestConfig) =>
    client({ ...config, timeout: config.timeout ?? 9_000 })

  return Object.assign(callable, client, { default: callable })
}

function allowedModules() {
  return {
    axios: createAxios(),
    cheerio: nodeRequire('cheerio'),
    'crypto-js': nodeRequire('crypto-js'),
    dayjs: nodeRequire('dayjs'),
    qs: nodeRequire('qs'),
    he: nodeRequire('he'),
    'big-integer': nodeRequire('big-integer'),
    webdav: nodeRequire('webdav')
  }
}

function cloneJson<T>(value: T): T {
  if (value === undefined) return value
  return JSON.parse(JSON.stringify(value))
}

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label} 超过 10 秒执行限制`)),
      executionLimit
    )
  })

  try {
    return await Promise.race([promise, timeout])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function inspectPlugin(script: string, scriptUrl?: string) {
  const modules = allowedModules()
  const module = { exports: {} as Record<string, unknown> }
  const safeConsole = {
    log: console.log,
    info: console.info,
    warn: console.warn,
    error: console.error
  }
  const context = vm.createContext({
    module,
    exports: module.exports,
    require: (name: string) => {
      if (!(name in modules)) throw new Error(`不允许加载模块: ${name}`)
      return modules[name as keyof typeof modules]
    },
    env: { getUserVariables: () => ({}) },
    console: safeConsole,
    setTimeout,
    clearTimeout,
    setImmediate: globalThis.setImmediate,
    queueMicrotask,
    Buffer,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    AbortController,
    structuredClone,
    atob,
    btoa
  })

  const wrapper = new vm.Script(
    `(function(module, exports, require, env, console) {\n${script}\n})`,
    { filename: scriptUrl || 'musicfree-plugin.js' }
  )
  const factory = wrapper.runInContext(context, { timeout: 3_000 })
  factory(module, module.exports, context.require, context.env, safeConsole)

  const plugin = module.exports as Record<string, unknown>
  if (!plugin.platform || plugin.platform === '本地') {
    throw new Error('插件缺少有效的 platform 声明')
  }

  return {
    plugin,
    context,
    metadata: {
      name: String(plugin.platform),
      platform: String(plugin.platform),
      author: plugin.author ? String(plugin.author) : undefined,
      version: plugin.version ? String(plugin.version) : undefined,
      methods: methodNames.filter(name => typeof plugin[name] === 'function')
    }
  }
}

function loadPlugin(plugin: StoredPlugin) {
  return inspectPlugin(plugin.script, plugin.scriptUrl)
}

export async function callPlugin(
  stored: StoredPlugin,
  method: string,
  args: unknown[] = []
): Promise<PluginCallResult | MediaSource> {
  const { plugin } = loadPlugin(stored)
  const handler = plugin[method]
  if (typeof handler !== 'function') {
    throw new Error(`音源未实现 ${method}`)
  }

  const call = Promise.resolve(
    handler.apply(plugin, cloneJson(args))
  ) as Promise<unknown>
  const result = await withTimeout(call, method)
  if (result === undefined || result === null) {
    throw new Error(`${method} 未返回有效数据`)
  }

  return cloneJson(result) as PluginCallResult | MediaSource
}

export function checkScriptSize(script: string) {
  if (Buffer.byteLength(script, 'utf8') > responseLimit) {
    throw new Error('插件脚本超过 6 MB 限制')
  }
}
