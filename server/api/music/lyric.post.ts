import { getPlugin } from '../../utils/plugin-store'
import { callPlugin } from '../../utils/plugin-runtime'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const pluginId = String(body?.pluginId || '')
  const track = body?.track as Record<string, unknown> | undefined
  if (!pluginId || !track?.id) {
    throw createError({ statusCode: 400, statusMessage: '缺少曲目信息' })
  }

  if (typeof track.rawLrc === 'string' && track.rawLrc.trim()) {
    return {
      rawLrc: track.rawLrc,
      translation: typeof track.translation === 'string' ? track.translation : ''
    }
  }

  const plugin = await getPlugin(pluginId)
  if (!plugin || !plugin.methods.includes('getLyric')) {
    return { rawLrc: '', translation: '' }
  }

  const result = await callPlugin(plugin, 'getLyric', [track]) as Record<string, unknown>
  return {
    rawLrc: String(result.rawLrc || result.lyric || ''),
    translation: String(result.translation || result.transLrc || '')
  }
})
