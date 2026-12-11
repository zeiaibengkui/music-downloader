import {
  createAccessToken,
  redeemAccessCode,
  writeAccessCookie
} from '../../utils/access'

const attempts = new Map<string, { count: number, resetAt: number }>()

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const now = Date.now()
  const rate = attempts.get(ip)
  if (rate && rate.resetAt > now && rate.count >= 8) {
    throw createError({ statusCode: 429, statusMessage: '尝试次数过多，请稍后再试' })
  }

  const body = await readBody<{ code?: string }>(event)
  const code = String(body?.code || '').trim()
  if (code.length < 8) {
    throw createError({ statusCode: 400, statusMessage: '请输入完整激活码' })
  }

  const record = await redeemAccessCode(code)
  attempts.set(ip, {
    count: rate && rate.resetAt > now ? rate.count + 1 : 1,
    resetAt: rate && rate.resetAt > now ? rate.resetAt : now + 60_000
  })

  if (!record) {
    throw createError({
      statusCode: 401,
      statusMessage: '激活码无效、已使用或已过期'
    })
  }

  const token = await createAccessToken(record.expiresAt)
  writeAccessCookie(event, token, record.expiresAt)
  return { granted: true, expiresAt: record.expiresAt }
})
