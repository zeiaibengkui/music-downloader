import { getPlugin, readPlugins } from '../../utils/plugin-store'
import { callPlugin } from '../../utils/plugin-runtime'
import type { PluginCallResult, StoredPlugin } from '../../utils/musicfree-types'
import {
  SOURCE_GROUPS,
  sourceGroupByKey,
  sourceGroupByName
} from '../../../shared/utils/sourceAliases'
import type { SourceGroup } from '../../../shared/utils/sourceAliases'
import { isRecentlyPlayable, probeTrack } from '../../utils/media-probe'

function normalizeTrack(value: Record<string, unknown>, plugin: StoredPlugin) {
  return {
    ...value,
    id: String(value.id ?? ''),
    title: String(value.title ?? value.name ?? '未知曲目'),
    artist: String(value.artist ?? value.singer ?? '未知歌手'),
    album: value.album ? String(value.album) : undefined,
    artwork: value.artwork ? String(value.artwork) : undefined,
    duration: Number(value.duration) || undefined,
    pluginId: plugin.id,
    pluginName: sourceGroupByName(plugin.name)?.name || plugin.name
  }
}

async function searchGroup(
  group: SourceGroup,
  plugins: StoredPlugin[],
  query: string,
  page: number,
  type: string
) {
  const candidates = plugins.filter(item =>
    item.methods.includes('search')
  )
  if (!candidates.length) throw new Error('没有可用的 API')
  const healthy = candidates.filter(plugin => isRecentlyPlayable(plugin.id))
  const racing = healthy.length ? healthy : candidates

  return Promise.any(racing.map(async plugin => {
    const result = await callPlugin(
      plugin,
      'search',
      [query, page, type]
    ) as PluginCallResult
    if (!Array.isArray(result.data)) throw new Error('返回格式无效')
    const tracks = result.data.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    if (!tracks.length) throw new Error('API 返回空结果')

    let playableIndex = -1
    for (let index = 0; index < Math.min(3, tracks.length); index += 1) {
      const track = tracks[index]
      if (track && await probeTrack(plugin, track, group.key)) {
        playableIndex = index
        break
      }
    }
    if (playableIndex < 0) {
      throw new Error('首个结果无法播放')
    }
    const playable = tracks[playableIndex]
    const ordered = playable
      ? [playable, ...tracks.filter((_, index) => index !== playableIndex)]
      : tracks
    return {
      plugin,
      isEnd: result.isEnd !== false,
      data: ordered
    }
  }))
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const requested = String(body?.pluginId || '')
  const query = String(body?.query || '').trim()
  if (!query) {
    throw createError({ statusCode: 400, statusMessage: '请输入搜索关键词' })
  }

  const allPlugins = await readPlugins()
  let groups = SOURCE_GROUPS
  if (requested.startsWith('group:')) {
    const group = sourceGroupByKey(requested.slice(6))
    groups = group ? [group] : []
  } else if (requested) {
    const plugin = await getPlugin(requested)
    const group = plugin ? sourceGroupByName(plugin.name) : undefined
    groups = group ? [group] : []
  }
  if (!groups.length) {
    throw createError({ statusCode: 404, statusMessage: '音源不存在' })
  }

  const page = Math.max(1, Number(body.page) || 1)
  const type = ['music', 'album', 'artist', 'playlist'].includes(body.type)
    ? body.type
    : 'music'
  const settled = await Promise.allSettled(groups.map(group => {
    const plugins = allPlugins.filter(plugin =>
      group.sources.includes(plugin.name)
    )
    return searchGroup(group, plugins, query, page, type)
  }))

  const successful = settled.filter((item): item is PromiseFulfilledResult<{
    plugin: StoredPlugin
    isEnd: boolean
    data: Record<string, unknown>[]
  }> => item.status === 'fulfilled')
  if (!successful.length) {
    throw createError({ statusCode: 502, statusMessage: '全部音源搜索失败，请稍后重试' })
  }

  const results = successful.map(item => item.value)
  const data: ReturnType<typeof normalizeTrack>[] = []
  let index = 0
  while (data.length < 120) {
    let added = false
    for (const result of results) {
      const track = result.data[index]
      if (track) {
        data.push(normalizeTrack(track, result.plugin))
        added = true
        if (data.length >= 120) break
      }
    }
    if (!added) break
    index += 1
  }

  return {
    isEnd: results.every(item => item.isEnd),
    data,
    sourceErrors: settled.length - successful.length
  }
})
