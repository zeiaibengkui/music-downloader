import { callPlugin } from './plugin-runtime'
import { neteaseOuterSource } from './netease'
import type { MediaSource, StoredPlugin } from './musicfree-types'

const healthyUntil = new Map<string, number>()

export function isRecentlyPlayable(pluginId: string) {
  return (healthyUntil.get(pluginId) || 0) > Date.now()
}

export function markPlayable(pluginId: string) {
  healthyUntil.set(pluginId, Date.now() + 2 * 60 * 1000)
}

export async function probeTrack(
  plugin: StoredPlugin,
  track: Record<string, unknown>,
  groupKey: string
) {
  try {
    let source: MediaSource | null = groupKey === 'netemo'
      ? neteaseOuterSource(track)
      : null
    if (!source) {
      source = await callPlugin(
        plugin,
        'getMediaSource',
        [track, 'standard']
      ) as MediaSource
    }
    if (!source.url) return false

    const headers = new Headers(source.headers || {})
    headers.set('range', 'bytes=0-1')
    const response = await fetch(source.url, {
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000)
    })
    await response.body?.cancel()
    const playable = response.ok || response.status === 206
    if (playable) markPlayable(plugin.id)
    return playable
  } catch {
    return false
  }
}
