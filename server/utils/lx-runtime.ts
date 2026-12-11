import vm from 'node:vm'

interface LxSourceInfo {
  actions?: string[]
  qualitys?: string[]
}

interface LxRuntime {
  request: (payload: Record<string, unknown>) => Promise<unknown>
  sources: Record<string, LxSourceInfo>
}

async function lxRequest(
  url: string,
  options: {
    method?: string
    headers?: Record<string, string>
    body?: string
  } = {},
  callback: (error: unknown, response?: unknown) => void
) {
  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: options.headers,
      body: options.body,
      signal: AbortSignal.timeout(10_000)
    })
    const text = await response.text()
    let body: unknown = text
    try {
      body = JSON.parse(text)
    } catch {
      // Keep plain-text responses unchanged.
    }
    callback(null, {
      statusCode: response.status,
      headers: Object.fromEntries(response.headers),
      body
    })
  } catch (error) {
    callback(error)
  }
}

function scriptInfo(script: string) {
  const read = (name: string) =>
    script.match(new RegExp(`@${name}\\s+([^\\n*]+)`))?.[1]?.trim() || name
  return {
    name: read('name'),
    description: read('description'),
    version: read('version'),
    author: read('author'),
    homepage: read('homepage')
  }
}

export function inspectLxSource(script: string): LxRuntime {
  let requestHandler: ((payload: Record<string, unknown>) => unknown) | undefined
  let initialized: { sources?: Record<string, LxSourceInfo> } = {}
  const EVENT_NAMES = { request: 'request', inited: 'inited' }
  const context = vm.createContext({
    console,
    fetch,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    atob,
    btoa,
    setTimeout,
    clearTimeout,
    lx: {
      EVENT_NAMES,
      request: lxRequest,
      on: (event: string, handler: typeof requestHandler) => {
        if (event === EVENT_NAMES.request) requestHandler = handler
      },
      send: (event: string, data: typeof initialized) => {
        if (event === EVENT_NAMES.inited) initialized = data
      },
      utils: {},
      env: 'desktop',
      version: '2.0.0',
      currentScriptInfo: scriptInfo(script)
    }
  })

  new vm.Script(script, { filename: 'lx-source.js' })
    .runInContext(context, { timeout: 3_000 })
  if (!requestHandler) throw new Error('LX 音源没有注册 musicUrl 处理器')

  return {
    sources: initialized.sources || {},
    request: async payload => {
      const result = await Promise.resolve(requestHandler?.(payload))
      const value = result as { url?: string }
      return value?.url || result
    }
  }
}
