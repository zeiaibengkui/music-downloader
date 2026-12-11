import { parseCatalog, fetchText } from '../../utils/catalog'
import { readPlugins } from '../../utils/plugin-store'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ url?: string }>(event)
  if (!body.url) throw createError({ statusCode: 400, statusMessage: '缺少订阅地址' })

  const catalog = parseCatalog(await fetchText(body.url))
  const installed = await readPlugins()
  const installedNames = new Set(installed.map(plugin => plugin.name))

  return {
    title: catalog.title,
    entries: catalog.entries.map(entry => ({
      ...entry,
      installed: installedNames.has(entry.name)
    }))
  }
})
