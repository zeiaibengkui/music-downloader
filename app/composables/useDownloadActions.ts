import type { DownloadRecord, Quality, Track } from '~~/shared/types/music'
import { fileName } from '~/utils/media'

const HISTORY_KEY = 'shiyin-download-history'

function readHistory(): DownloadRecord[] {
  if (!import.meta.client) return []
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch {
    return []
  }
}

function errorMessage(error: unknown) {
  const value = error as {
    data?: { statusMessage?: string }
    statusMessage?: string
    message?: string
  }
  return value?.data?.statusMessage || value?.statusMessage ||
    value?.message || '下载失败，请稍后再试'
}

export function useDownloadActions() {
  const quality = useState<Quality>('audio-quality', () => 'standard')
  const downloads = useState<DownloadRecord[]>(
    'download-history',
    () => readHistory()
  )
  const paymentOpen = useState('download-payment-open', () => false)
  const pendingDownload = useState<Track | null>('pending-download', () => null)
  const toast = useToast()

  function saveDownload(track: Track) {
    const record: DownloadRecord = {
      id: `${track.pluginId}-${track.id}-${Date.now()}`,
      track,
      pluginId: track.pluginId,
      pluginName: track.pluginName,
      createdAt: new Date().toISOString()
    }
    downloads.value = [
      record,
      ...downloads.value.filter(item => item.track.id !== track.id)
    ].slice(0, 50)
    if (import.meta.client) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(downloads.value))
    }
  }

  async function startDownload(track: Track) {
    if (!import.meta.client) return
    try {
      const source = await $fetch<{
        url: string
        proxyUrl: string
        requiresProxy: boolean
        sourceName: string
        fallback: boolean
      }>('/api/music/source', {
        method: 'POST',
        body: { pluginId: track.pluginId, track, quality: quality.value }
      })
      saveDownload(track)
      const anchor = document.createElement('a')
      anchor.href = source.requiresProxy ? source.proxyUrl : source.url
      anchor.download = fileName(track)
      if (!source.requiresProxy) anchor.target = '_blank'
      anchor.rel = 'noopener'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      const sourceLabel = source.fallback
        ? `${source.sourceName}（备用音源）`
        : track.pluginName
      toast.add({
        title: '下载已开始',
        description: `${track.title} · ${sourceLabel}`,
        color: 'success'
      })
    } catch (error) {
      const status = (error as { statusCode?: number })?.statusCode
      if (status === 401) {
        pendingDownload.value = track
        paymentOpen.value = true
        return
      }
      toast.add({
        title: '下载地址获取失败',
        description: errorMessage(error),
        color: 'error'
      })
    }
  }

  async function downloadTrack(track: Track) {
    const access = useAccess()
    if (!(await access.checkAccess())) {
      pendingDownload.value = track
      paymentOpen.value = true
      return
    }
    await startDownload(track)
  }

  function resumePaidDownload() {
    paymentOpen.value = false
    const track = pendingDownload.value
    pendingDownload.value = null
    if (track) void startDownload(track)
  }

  function clearDownloads() {
    downloads.value = []
    if (import.meta.client) localStorage.removeItem(HISTORY_KEY)
  }

  return {
    quality,
    downloads,
    paymentOpen,
    pendingDownload,
    downloadTrack,
    resumePaidDownload,
    clearDownloads
  }
}
