import {
  BACKUP_SUBSCRIPTION,
  DEFAULT_SUBSCRIPTION,
  getDefaultInstallState,
  getInstallProgress,
  startDefaultPluginInstall
} from '../../utils/catalog'
import { readPlugins } from '../../utils/plugin-store'

export default defineEventHandler(async () => {
  let plugins = await readPlugins()
  if (getDefaultInstallState() === 'idle') {
    void startDefaultPluginInstall()
  }
  plugins = await readPlugins()
  const installing = getDefaultInstallState() === 'running'

  return {
    plugins: plugins.map(plugin => ({
      id: plugin.id,
      name: plugin.name,
      platform: plugin.platform,
      author: plugin.author,
      version: plugin.version,
      methods: plugin.methods,
      installedAt: plugin.installedAt
    })),
    installing,
    installProgress: getInstallProgress(),
    subscriptions: [
      { name: '勤劳更新源', url: DEFAULT_SUBSCRIPTION },
      { name: '备用聚合源', url: BACKUP_SUBSCRIPTION }
    ]
  }
})
