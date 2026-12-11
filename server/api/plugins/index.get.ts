import {
  BACKUP_SUBSCRIPTION,
  DEFAULT_SUBSCRIPTION,
  MORO_SUBSCRIPTION,
  VSAA_SUBSCRIPTION,
  getDefaultInstallState,
  getInstallProgress,
  startDefaultPluginInstall
} from '../../utils/catalog'
import { readPlugins } from '../../utils/plugin-store'
import {
  SOURCE_GROUPS,
  sourceGroupId
} from '../../../shared/utils/sourceAliases'

export default defineEventHandler(async () => {
  let plugins = await readPlugins()
  if (getDefaultInstallState() === 'idle') {
    void startDefaultPluginInstall()
  }
  plugins = await readPlugins()
  const installing = getDefaultInstallState() === 'running'
  const groups = SOURCE_GROUPS.flatMap(group => {
    const apis = plugins.filter(plugin => group.sources.includes(plugin.name))
    if (!apis.length) return []
    const methods = [...new Set(apis.flatMap(plugin => plugin.methods))]
    return [{
      id: sourceGroupId(group.key),
      name: group.name,
      platform: group.key,
      author: 'merged',
      version: `${apis.length} API${apis.length > 1 ? 's' : ''}`,
      methods,
      installedAt: apis[0]?.installedAt || '',
      apiCount: apis.length
    }]
  })

  return {
    plugins: groups,
    installing,
    installProgress: getInstallProgress(),
    subscriptions: [
      { name: '勤劳更新源', url: DEFAULT_SUBSCRIPTION },
      { name: '备用聚合源', url: BACKUP_SUBSCRIPTION },
      { name: 'onemusic 音源', url: MORO_SUBSCRIPTION },
      { name: '卍 音源', url: VSAA_SUBSCRIPTION }
    ]
  }
})
