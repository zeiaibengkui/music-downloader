import { getPlugin, readPlugins } from '../../utils/plugin-store'
import { callPlugin } from '../../utils/plugin-runtime'
import type {
  MediaSource,
  PluginCallResult,
  StoredPlugin
} from '../../utils/musicfree-types'
import {
  sourceAlias,
  sourceGroupByName
} from '../../../shared/utils/sourceAliases'
import { neteaseOuterSource } from '../../utils/netease'
import { lxCodeForGroup, resolveLxMediaSource } from '../../utils/lx-resolver'

function encodeTrack(track: Record<string, unknown>) {
  return Buffer.from(JSON.stringify(track)).toString('base64url')
}

async function resolveSource(
  plugin: StoredPlugin,
  track: Record<string, unknown>,
  quality: string
) {
  const source = await callPlugin(
    plugin,
    'getMediaSource',
    [track, quality]
  ) as MediaSource
  if (!source.url) throw new Error('音源没有返回下载地址')
  const url = new URL(source.url)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('音源返回了无效地址')
  }
  return source
}

function normalize(value: unknown) {
  return String(value || '').toLowerCase().replace(/\s+/g, '')
}

async function findFallback(
  original: Record<string, unknown>,
  excludedId: string,
  quality: string,
  originalPluginName: string
) {
  const originalGroup = sourceGroupByName(originalPluginName)
  const plugins = (await readPlugins())
    .filter(plugin =>
      plugin.id !== excludedId &&
      plugin.methods.includes('search') &&
      plugin.methods.includes('getMediaSource')
    )
    .sort((a, b) => {
      const aSame = sourceGroupByName(a.name)?.key === originalGroup?.key
      const bSame = sourceGroupByName(b.name)?.key === originalGroup?.key
      return Number(bSame) - Number(aSame)
    })
  const targetTitle = normalize(original.title)
  const targetArtist = normalize(original.artist)
  const primaryArtist = targetArtist.split(/[,&、]/)[0] || ''

  const results = await Promise.allSettled(plugins.map(async plugin => {
    const search = await callPlugin(
      plugin,
      'search',
      [`${original.title || ''} ${original.artist || ''}`.trim(), 1, 'music']
    ) as PluginCallResult
    const match = (search.data || [])
      .filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object')
      )
      .find(item => {
        const title = normalize(item.title)
        const artist = normalize(item.artist)
        const titleMatches = title.includes(targetTitle) || targetTitle.includes(title)
        const artistMatches = !targetArtist || artist.includes(primaryArtist)
        return titleMatches && artistMatches
      })
    if (!match) throw new Error('没有匹配曲目')
    const source = await resolveSource(plugin, match, quality)
    return { source, plugin, track: match }
  }))

  return results
    .filter((item): item is PromiseFulfilledResult<{
      source: MediaSource
      plugin: StoredPlugin
      track: Record<string, unknown>
    }> => item.status === 'fulfilled')
    .at(0)
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const pluginId = String(body?.pluginId || '')
  const track = body?.track as Record<string, unknown> | undefined
  if (!pluginId || !track?.id) {
    throw createError({ statusCode: 400, statusMessage: '缺少曲目信息' })
  }

  const plugin = await getPlugin(pluginId)
  if (!plugin) throw createError({ statusCode: 404, statusMessage: '音源不存在' })
  const groupKey = sourceGroupByName(plugin.name)?.key || ''
  const lxSource = lxCodeForGroup(groupKey)

  const quality = String(body.quality || 'standard')
  let resolved: {
    source: MediaSource
    plugin: StoredPlugin
    track: Record<string, unknown>
  }

  try {
    resolved = {
      source: await resolveSource(plugin, track, quality),
      plugin,
      track
    }
  } catch {
    const neteaseSource = groupKey === 'netemo'
      ? neteaseOuterSource(track)
      : null
    if (neteaseSource) {
      resolved = { source: neteaseSource, plugin, track }
    } else {
      const fallback = await findFallback(track, pluginId, quality, plugin.name)
      if (fallback) {
        resolved = fallback.value
      } else {
        const lxMedia = lxSource
          ? await resolveLxMediaSource(track, lxSource, quality)
          : null
        if (!lxMedia) {
          throw createError({
            statusCode: 502,
            statusMessage: '全部音源都没有取得可用的下载地址'
          })
        }
        resolved = { source: lxMedia, plugin, track }
      }
    }
  }

  const protocol = new URL(resolved.source.url).protocol
  const params = new URLSearchParams({
    pluginId: resolved.plugin.id,
    track: encodeTrack(resolved.track),
    quality,
    download: '1'
  })
  return {
    url: resolved.source.url,
    proxyUrl: `/api/music/stream?${params.toString()}`,
    requiresProxy:
      Object.keys(resolved.source.headers || {}).length > 0 || protocol !== 'https:',
    maxAge: resolved.source.maxAge,
    sourceName: sourceAlias(resolved.plugin.name),
    fallback: resolved.plugin.id !== pluginId
  }
})
