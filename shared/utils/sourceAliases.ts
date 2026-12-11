export interface SourceGroup {
  key: string
  name: string
  sources: string[]
}

export const SOURCE_GROUPS: SourceGroup[] = [
  {
    key: 'doggie',
    name: 'Doggie',
    sources: ['酷狗音乐', '小枸音乐', 'one-酷狗', '卍-酷狗']
  },
  {
    key: 'coolself',
    name: 'Coolself',
    sources: ['酷我音乐', '小蜗音乐', 'one-酷我', '卍-酷我']
  },
  {
    key: 'migerate',
    name: 'Migerate',
    sources: ['咪咕音乐', '小蜜音乐', 'one-咪咕', '卍-咪咕']
  },
  {
    key: 'dotdotdotgas',
    name: 'dotdotdotgas',
    sources: ['汽水音乐', 'one-汽水', '卍-汽水']
  },
  {
    key: 'netemo',
    name: 'NetEmo',
    sources: ['网易云音乐', '小芸音乐', 'one-网易', '卍-网易']
  },
  {
    key: 'pear-music',
    name: 'Pear Music',
    sources: ['Apple Music']
  },
  { key: 'pilipala', name: 'Pilipala', sources: ['B站', '卍-B站'] },
  {
    key: 'qq',
    name: '\\O/\\O/',
    sources: ['QQ音乐', '小秋音乐', 'one-QQ', '卍-QQ']
  }
]

export const ALLOWED_SOURCE_NAMES = SOURCE_GROUPS.flatMap(group => group.sources)

export function sourceGroupByName(name: string) {
  return SOURCE_GROUPS.find(group => group.sources.includes(name))
}

export function sourceGroupByKey(key: string) {
  return SOURCE_GROUPS.find(group => group.key === key)
}

export function sourceGroupId(key: string) {
  return `group:${key}`
}

export function sourceAlias(name: string) {
  return sourceGroupByName(name)?.name || name
}
