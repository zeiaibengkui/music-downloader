import { installCatalogEntry } from '../../utils/catalog'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body?.url || !body?.name) {
    throw createError({ statusCode: 400, statusMessage: '缺少音源信息' })
  }

  const plugin = await installCatalogEntry({
    name: String(body.name),
    url: String(body.url),
    version: body.version ? String(body.version) : undefined
  })

  return {
    id: plugin.id,
    name: plugin.name,
    platform: plugin.platform,
    version: plugin.version,
    methods: plugin.methods
  }
})
