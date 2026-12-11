'use strict'

const axios = require('axios')

const pageSize = 20
const headers = {
  referer: 'https://music.163.com/',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  cookie: 'os=pc; appver=9.1.0; osver=Microsoft-Windows-10-Professional-build-19045-64bit'
}

function songId(track) {
  return String(track?._src?.netease?.id || track?.id || '').replace(/^netease_/, '')
}

function formatTrack(song) {
  const artists = song.ar || song.artists || []
  const album = song.al || song.album || {}
  const id = String(song.id)
  return {
    id,
    title: song.name || '未知歌曲',
    artist: artists.map(item => item.name).filter(Boolean).join(' / ') || '未知歌手',
    album: album.name,
    artwork: String(album.picUrl || '').replace(/^http:/, 'https:'),
    duration: Math.round((song.dt || song.duration || 0) / 1000),
    _src: { netease: { id } },
    _srcOrder: ['netease']
  }
}

module.exports = {
  platform: '网易云音乐',
  author: 'built-in',
  version: '1.0.0',
  supportedSearchType: ['music'],

  async search(query, page, type) {
    if (type !== 'music') return { isEnd: true, data: [] }
    const offset = (Math.max(1, page) - 1) * pageSize
    const body = new URLSearchParams({
      s: query,
      type: '1',
      limit: String(pageSize),
      offset: String(offset)
    }).toString()
    const response = await axios.post(
      'https://music.163.com/api/cloudsearch/pc',
      body,
      {
        headers: {
          ...headers,
          'content-type': 'application/x-www-form-urlencoded'
        },
        timeout: 9000
      }
    )
    const result = response.data?.result || {}
    const songs = result.songs || []
    return {
      isEnd: offset + songs.length >= Number(result.songCount || 0),
      data: songs.map(formatTrack)
    }
  },

  async getMediaSource(track) {
    const id = songId(track)
    if (!/^\d+$/.test(id)) throw new Error('无效的网易云歌曲 ID')
    return {
      url: `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
      headers: { referer: 'https://music.163.com/' },
      maxAge: 0
    }
  },

  async getLyric(track) {
    const id = songId(track)
    if (!/^\d+$/.test(id)) throw new Error('无效的网易云歌曲 ID')
    const response = await axios.get('https://music.163.com/api/song/lyric', {
      params: { id, lv: 1, kv: 1, tv: -1 },
      headers,
      timeout: 9000
    })
    return {
      rawLrc: String(response.data?.lrc?.lyric || ''),
      translation: String(response.data?.tlyric?.lyric || '')
    }
  }
}
