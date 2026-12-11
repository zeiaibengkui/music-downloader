import type { MediaSource } from './musicfree-types'
import { inspectLxSource } from './lx-runtime'

const defaultSources = [
  'https://cdn.jsdelivr.net/gh/wzh15802/lxmusic@main/Huibq.js',
  'https://cdn.jsdelivr.net/gh/wzh15802/lxmusic@main/%E8%81%9A%E5%90%88API%E6%8E%A5%E5%8F%A3.js'
]
const cache = new Map<string, ReturnType<typeof inspectLxSource>>()
const lxCodes: Record<string, string> = {
  qq: 'tx',
  coolself: 'kw',
  migerate: 'mg',
  doggie: 'kg',
  netemo: 'wy'
}
const originKeys: Record<string, string> = {
  tx: 'qq',
  kw: 'kuwo',
  kg: 'kugou',
  mg: 'migu',
  wy: 'netease'
}

export function lxCodeForGroup(groupKey: string) {
  return lxCodes[groupKey]
}

function sourceUrls() {
  const configured = process.env.SHIYIN_LX_SOURCES
  return configured
    ? configured.split(',').map(url => url.trim()).filter(Boolean)
    : defaultSources
}

async function loadRuntime(url: string) {
  const cached = cache.get(url)
  if (cached) return cached
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20_000)
  })
  if (!response.ok) throw new Error(`LX 音源加载失败 (${response.status})`)
  const runtime = inspectLxSource(await response.text())
  cache.set(url, runtime)
  return runtime
}

function musicInfo(track: Record<string, unknown>, source: string) {
  const origin = track._src as Record<string, Record<string, unknown>> | undefined
  const originData = origin?.[originKeys[source] || source]
  const id = String(originData?.id || track.id || '')
    .replace(/^netease_/, '')
  return {
    ...track,
    id,
    songId: id,
    songmid: String(
      track.songmid ||
      originData?.mid ||
      originData?.rid ||
      id
    ),
    hash: String(
      track.hash ||
      track['320hash'] ||
      track.ResFileHash ||
      originData?.hash ||
      ''
    ),
    copyrightId: track.copyrightId,
    name: track.title,
    title: track.title,
    singer: track.artist,
    artist: track.artist,
    albumName: track.album,
    album: track.album,
    interval: track.duration
  }
}

export async function resolveLxMediaSource(
  track: Record<string, unknown>,
  source: string,
  quality: string
): Promise<MediaSource | null> {
  const lxQuality = ['high', 'super'].includes(quality) ? '320k' : '128k'
  for (const url of sourceUrls()) {
    try {
      const runtime = await loadRuntime(url)
      if (!runtime.sources[source]?.actions?.includes('musicUrl')) continue
      const result = await runtime.request({
        source,
        action: 'musicUrl',
        info: { type: lxQuality, musicInfo: musicInfo(track, source) }
      })
      if (typeof result === 'string' && /^https?:\/\//.test(result)) {
        return { url: result, maxAge: 0 }
      }
    } catch {
      // Continue with the next configured LX source.
    }
  }
  return null
}
