export interface StoredPlugin {
  id: string
  name: string
  platform: string
  author?: string
  version?: string
  scriptUrl?: string
  script: string
  methods: string[]
  installedAt: string
  builtIn?: boolean
}

export interface PluginCatalogEntry {
  name: string
  url: string
  version?: string
}

export interface PluginCallResult {
  isEnd?: boolean
  data?: unknown[]
  [key: string]: unknown
}

export interface MediaSource {
  url: string
  headers?: Record<string, string>
  maxAge?: number
}
