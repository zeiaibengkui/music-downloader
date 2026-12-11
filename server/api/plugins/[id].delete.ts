import { removePlugin } from '../../utils/plugin-store'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: '缺少音源 ID' })

  const removed = await removePlugin(id)
  if (!removed) throw createError({ statusCode: 404, statusMessage: '音源不存在' })
  return { ok: true }
})
