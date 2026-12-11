export interface MusicItem {
  id: string
  title: string
  artist: string
  album?: string
  artwork?: string
  duration?: number
  [key: string]: unknown
}

export interface PluginSummary {
  id: string
  name: string
  platform: string
  author?: string
  version?: string
  methods: string[]
  installedAt: string
  apiCount?: number
}

export interface SearchResponse {
  isEnd: boolean
  data: MusicItem[]
}

export interface DownloadRecord {
  id: string
  track: Track
  pluginId: string
  pluginName: string
  createdAt: string
}

export interface Track extends MusicItem {
  pluginId: string
  pluginName: string
}

export type SearchType = 'music' | 'album' | 'artist' | 'playlist'
export type Quality = 'low' | 'standard' | 'high' | 'super'
