import { getPlugin, readPlugins } from '../../utils/plugin-store'
import { callPlugin } from '../../utils/plugin-runtime'
import type { PluginCallResult, StoredPlugin } from '../../utils/musicfree-types'

const preferredOrder = [
  'QQ音乐',
  '酷我音乐',
  '酷狗音乐',
  '咪咕音乐',
  '网易云音乐',
  '汽水音乐',
  'B站',
  '番茄畅听'
]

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
    pluginName: plugin.name
  }
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const pluginId = String(body?.pluginId || '')
  const query = String(body?.query || '').trim()
  if (!query) {
    throw createError({ statusCode: 400, statusMessage: '请输入搜索关键词' })
  }

  const allPlugins = await readPlugins()
  const plugins = pluginId
    ? [await getPlugin(pluginId)].filter((item): item is StoredPlugin => Boolean(item))
    : allPlugins.filter(plugin => plugin.methods.includes('search'))
  if (!plugins.length) {
    throw createError({ statusCode: 404, statusMessage: '没有可用的搜索音源' })
  }

  const page = Math.max(1, Number(body.page) || 1)
  const type = ['music', 'album', 'artist', 'playlist'].includes(body.type)
    ? body.type
    : 'music'
  const settled = await Promise.allSettled(plugins.map(async plugin => {
    const result = await callPlugin(plugin, 'search', [query, page, type]) as PluginCallResult
    if (!Array.isArray(result.data)) throw new Error('返回格式无效')
    return {
      plugin,
      isEnd: result.isEnd !== false,
      data: result.data.filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object')
      )
    }
  }))

  const successful = settled
    .filter((item): item is PromiseFulfilledResult<{
      plugin: StoredPlugin
      isEnd: boolean
      data: Record<string, unknown>[]
    }> => item.status === 'fulfilled')
  if (!successful.length) {
    throw createError({ statusCode: 502, statusMessage: '全部音源搜索失败，请稍后重试' })
  }

  const groups = successful
    .map(item => item.value)
    .sort((a, b) => {
      const aRank = preferredOrder.indexOf(a.plugin.name)
      const bRank = preferredOrder.indexOf(b.plugin.name)
      return (aRank < 0 ? 999 : aRank) - (bRank < 0 ? 999 : bRank)
    })
  const data: ReturnType<typeof normalizeTrack>[] = []
  let index = 0
  while (data.length < 120) {
    let added = false
    for (const group of groups) {
      const track = group.data[index]
      if (track) {
        data.push(normalizeTrack(track, group.plugin))
        added = true
        if (data.length >= 120) break
      }
    }
    if (!added) break
    index += 1
  }

  return {
    isEnd: groups.every(item => item.isEnd),
    data,
    sourceErrors: settled.length - successful.length
  }
})
