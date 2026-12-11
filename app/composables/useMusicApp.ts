import type {
  PluginSummary,
  SearchResponse,
  Track
} from '~~/shared/types/music'

export function useMusicApp() {
  const plugins = useState<PluginSummary[]>('sources', () => [])
  const activeSourceId = useState('active-source', () => 'all')
  const query = useState('search-query', () => '')
  const tracks = useState<Track[]>('search-results', () => [])
  const hasSearched = useState('has-searched', () => false)
  const searching = useState('searching', () => false)
  const hasMore = useState('search-has-more', () => false)
  const isEnd = useState('search-is-end', () => false)
  const page = useState('search-page', () => 1)
  const sourcesLoading = useState('sources-loading', () => false)
  const sourcesInstalling = useState('sources-installing', () => false)
  const installProgress = useState('sources-install-progress', () => ({
    done: 0,
    failed: 0,
    total: 0,
    installed: 0
  }))
  const currentTrack = useState<Track | null>('current-track', () => null)
  const playRequest = useState('play-request', () => 0)
  const downloadActions = useDownloadActions()
  const toast = useToast()

  const activeSource = computed<PluginSummary | undefined>(() => {
    if (activeSourceId.value === 'all') {
      return {
        id: 'all',
        name: `全部音源（${plugins.value.length}）`,
        platform: 'all',
        methods: [],
        installedAt: ''
      }
    }
    return plugins.value.find(plugin => plugin.id === activeSourceId.value)
  })

  function errorMessage(error: unknown) {
    const value = error as {
      data?: { statusMessage?: string }
      statusMessage?: string
      message?: string
    }
    return value?.data?.statusMessage || value?.statusMessage ||
      value?.message || '操作失败，请稍后重试'
  }

  async function loadSources(force = false) {
    if ((sourcesLoading.value && !force) || (!force && plugins.value.length)) return
    sourcesLoading.value = true
    try {
      const data = await $fetch<{
        plugins: PluginSummary[]
        installing: boolean
        installProgress: {
          done: number
          failed: number
          total: number
          installed: number
        }
      }>('/api/plugins')
      sourcesInstalling.value = data.installing
      installProgress.value = data.installProgress
      plugins.value = data.plugins
      const saved = import.meta.client
        ? localStorage.getItem('shiyin-active-source')
        : ''
      const savedPlugin = plugins.value.find(item => item.id === saved)
      if (savedPlugin) activeSourceId.value = savedPlugin.id
      if (
        activeSourceId.value !== 'all' &&
        !plugins.value.some(item => item.id === activeSourceId.value)
      ) {
        activeSourceId.value = 'all'
      }
      if (data.installing && import.meta.client) {
        setTimeout(() => loadSources(true), 2_000)
      }
    } catch (error) {
      toast.add({
        title: '音源加载失败',
        description: errorMessage(error),
        color: 'error'
      })
    } finally {
      sourcesLoading.value = false
    }
  }

  function selectSource(id: string) {
    activeSourceId.value = id
    tracks.value = []
    hasSearched.value = false
    if (import.meta.client) localStorage.setItem('shiyin-active-source', id)
  }

  async function runSearch(nextPage = 1) {
    if (!query.value.trim() || !plugins.value.length || searching.value) return
    searching.value = true
    try {
      const data = await $fetch<SearchResponse>('/api/music/search', {
        method: 'POST',
        body: {
          pluginId: activeSourceId.value === 'all' ? undefined : activeSourceId.value,
          query: query.value.trim(),
          page: nextPage,
          type: 'music'
        }
      })
      const source = activeSource.value
      const next = data.data.map(item => ({
        ...item,
        pluginId: String(item.pluginId || ''),
        pluginName: String(item.pluginName || source?.name || 'MusicFree')
      }))
      tracks.value = nextPage === 1 ? next : [...tracks.value, ...next]
      page.value = nextPage
      isEnd.value = data.isEnd
      hasMore.value = !data.isEnd && next.length > 0
      hasSearched.value = true
    } catch (error) {
      toast.add({
        title: '搜索没有完成',
        description: errorMessage(error),
        color: 'error'
      })
    } finally {
      searching.value = false
    }
  }

  function playTrack(track: Track) {
    currentTrack.value = track
    playRequest.value += 1
  }

  function playRelative(offset: number) {
    if (!tracks.value.length) return
    const currentIndex = currentTrack.value
      ? tracks.value.findIndex(item =>
        item.id === currentTrack.value?.id &&
        item.pluginId === currentTrack.value?.pluginId
      )
      : -1
    const target = currentIndex < 0
      ? 0
      : (currentIndex + offset + tracks.value.length) % tracks.value.length
    const track = tracks.value[target]
    if (track) playTrack(track)
  }

  return {
    plugins,
    activeSourceId,
    activeSource,
    query,
    tracks,
    hasSearched,
    searching,
    hasMore,
    isEnd,
    page,
    sourcesLoading,
    sourcesInstalling,
    installProgress,
    quality: downloadActions.quality,
    currentTrack,
    playRequest,
    paymentOpen: downloadActions.paymentOpen,
    pendingDownload: downloadActions.pendingDownload,
    downloads: downloadActions.downloads,
    loadSources,
    selectSource,
    runSearch,
    playTrack,
    previousTrack: () => playRelative(-1),
    nextTrack: () => playRelative(1),
    downloadTrack: downloadActions.downloadTrack,
    resumePaidDownload: downloadActions.resumePaidDownload,
    clearDownloads: downloadActions.clearDownloads,
    errorMessage
  }
}
