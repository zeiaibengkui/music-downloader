import type { MusicItem, Quality, Track } from '~~/shared/types/music'

function encodeTrack(track: MusicItem) {
  const bytes = new TextEncoder().encode(JSON.stringify(track))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export function mediaUrl(
  track: Track,
  quality: Quality = 'standard',
  download = false
) {
  const params = new URLSearchParams({
    pluginId: track.pluginId,
    track: encodeTrack(track),
    quality
  })
  if (download) params.set('download', '1')
  return `/api/music/stream?${params.toString()}`
}

export function formatDuration(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) return '--:--'
  const minutes = Math.floor(seconds / 60)
  const remaining = Math.floor(seconds % 60)
  return `${minutes}:${String(remaining).padStart(2, '0')}`
}

export function fileName(track: MusicItem) {
  return `${track.artist || '未知歌手'} - ${track.title || '未命名曲目'}`
}
