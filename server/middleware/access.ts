import { hasValidAccess } from '../utils/access'

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  const isDownload =
    path === '/api/music/source' ||
    (path === '/api/music/stream' && getQuery(event).download === '1')
  if (!isDownload) return
  if (await hasValidAccess(event)) return

  throw createError({
    statusCode: 401,
    statusMessage: '下载需要激活，请先完成付费'
  })
})
