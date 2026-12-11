import type { MediaSource } from './musicfree-types'

export function neteaseOuterSource(track: Record<string, unknown>): MediaSource | null {
  const source = track._src as { netease?: { id?: string | number } } | undefined
  const id = String(
    source?.netease?.id ||
    String(track.id || '').replace(/^netease_/, '')
  )
  if (!/^\d+$/.test(id)) return null

  return {
    url: `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
    headers: { referer: 'https://music.163.com/' },
    maxAge: 0
  }
}
