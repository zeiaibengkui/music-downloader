import { getPlugin } from '../../utils/plugin-store'
import { callPlugin } from '../../utils/plugin-runtime'
import type { MediaSource } from '../../utils/musicfree-types'
import { neteaseOuterSource } from '../../utils/netease'
import { sourceGroupByName } from '../../../shared/utils/sourceAliases'
import { lxCodeForGroup, resolveLxMediaSource } from '../../utils/lx-resolver'

const forwardHeaders = [
  'content-type',
  'content-length',
  'content-range',
  'accept-ranges',
  'etag',
  'last-modified'
]

function safeFilename(title: string, artist: string) {
  const base = `${artist || '未知歌手'} - ${title || '未命名曲目'}`
  return `${base.replace(/[\\/:*?"<>|]/g, '_').slice(0, 120)}.mp3`
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const pluginId = String(query.pluginId || '')
  const encodedTrack = String(query.track || '')

  if (!pluginId || !encodedTrack) {
    throw createError({ statusCode: 400, statusMessage: '缺少曲目信息' })
  }

  const plugin = await getPlugin(pluginId)
  if (!plugin) throw createError({ statusCode: 404, statusMessage: '音源不存在' })
  const groupKey = sourceGroupByName(plugin.name)?.key || ''
  const lxSource = lxCodeForGroup(groupKey)

  let track: Record<string, unknown>
  try {
    track = JSON.parse(Buffer.from(encodedTrack, 'base64url').toString('utf8'))
  } catch {
    throw createError({ statusCode: 400, statusMessage: '曲目参数无效' })
  }

  let source: MediaSource
  try {
    source = await callPlugin(
      plugin,
      'getMediaSource',
      [track, String(query.quality || 'standard')]
    ) as MediaSource
  } catch (error) {
    const fallback = groupKey === 'netemo'
      ? neteaseOuterSource(track)
      : lxSource
        ? await resolveLxMediaSource(track, lxSource, String(query.quality || 'standard'))
        : null
    if (!fallback) throw error
    source = fallback
  }
  if (!source.url) {
    throw createError({ statusCode: 502, statusMessage: '音源没有返回播放地址' })
  }

  const headers = new Headers(source.headers || {})
  const range = getHeader(event, 'range')
  if (range) headers.set('range', range)

  let upstream = await fetch(source.url, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000)
  })
  if (
    (!upstream.ok && upstream.status !== 206) &&
    groupKey === 'netemo'
  ) {
    const retry = neteaseOuterSource(track)
    if (retry && retry.url !== source.url) {
      upstream = await fetch(retry.url, {
        headers: new Headers(retry.headers || {}),
        redirect: 'follow',
        signal: AbortSignal.timeout(20_000)
      })
    }
  }
  if (!upstream.ok && upstream.status !== 206 && lxSource) {
    const lxMedia = await resolveLxMediaSource(
      track,
      lxSource,
      String(query.quality || 'standard')
    )
    if (lxMedia) {
      source = lxMedia
      upstream = await fetch(lxMedia.url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(20_000)
      })
    }
  }
  if (!upstream.ok && upstream.status !== 206) {
    throw createError({
      statusCode: 502,
      statusMessage: `媒体地址不可用 (${upstream.status})`
    })
  }

  const responseHeaders = new Headers()
  for (const name of forwardHeaders) {
    const value = upstream.headers.get(name)
    if (value) responseHeaders.set(name, value)
  }

  const filename = safeFilename(
    String(track.title || ''),
    String(track.artist || '')
  )
  const disposition = query.download === '1' ? 'attachment' : 'inline'
  responseHeaders.set(
    'content-disposition',
    `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`
  )
  responseHeaders.set('cache-control', 'private, max-age=120')

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders
  })
})
