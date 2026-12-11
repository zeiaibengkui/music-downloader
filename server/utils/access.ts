import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getCookie, getRequestProtocol, setCookie, type H3Event } from 'h3'

export const ACCESS_COOKIE = 'shiyin_access'

export interface AccessCodeRecord {
  id: string
  hash: string
  note: string
  createdAt: string
  expiresAt: string
  redeemedAt: string | null
}

let writeQueue = Promise.resolve()

function accessFile(name: string) {
  return join(useRuntimeConfig().dataDir, 'access', name)
}

export function normalizeAccessCode(code: string) {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase()
}

export function hashAccessCode(code: string) {
  return createHash('sha256')
    .update(normalizeAccessCode(code))
    .digest('hex')
}

async function readCodesSafe(): Promise<AccessCodeRecord[]> {
  try {
    return JSON.parse(await readFile(accessFile('codes.json'), 'utf8'))
  } catch {
    return []
  }
}

async function writeCodes(codes: AccessCodeRecord[]) {
  const target = accessFile('codes.json')
  await mkdir(dirname(target), { recursive: true })
  const temporary = `${target}.tmp`
  await writeFile(temporary, JSON.stringify(codes, null, 2), 'utf8')
  await rename(temporary, target)
}

async function getSecret() {
  const configured = useRuntimeConfig().accessSecret
  if (configured) return String(configured)

  const target = accessFile('secret')
  try {
    return (await readFile(target, 'utf8')).trim()
  } catch {
    const secret = randomBytes(32).toString('hex')
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, secret, { encoding: 'utf8', flag: 'wx' })
    return secret
  }
}

export async function redeemAccessCode(code: string) {
  const candidate = hashAccessCode(code)
  const job = writeQueue.then(async () => {
    const codes = await readCodesSafe()
    const record = codes.find(item => {
      const stored = Buffer.from(item.hash, 'hex')
      const supplied = Buffer.from(candidate, 'hex')
      return stored.length === supplied.length && timingSafeEqual(stored, supplied)
    })

    if (!record || record.redeemedAt) return null
    if (new Date(record.expiresAt).getTime() <= Date.now()) return null
    record.redeemedAt = new Date().toISOString()
    await writeCodes(codes)
    return record
  })

  writeQueue = job.then(() => undefined, () => undefined)
  return job
}

export async function createAccessToken(expiresAt: string) {
  const payload = Buffer.from(JSON.stringify({
    exp: Math.floor(new Date(expiresAt).getTime() / 1000)
  })).toString('base64url')
  const signature = createHmac('sha256', await getSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${signature}`
}

export async function hasValidAccess(event: H3Event) {
  const token = getCookie(event, ACCESS_COOKIE)
  if (!token) return false

  try {
    const [payload, signature] = token.split('.')
    if (!payload || !signature) return false
    const expected = createHmac('sha256', await getSecret())
      .update(payload)
      .digest('base64url')
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      return false
    }
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return Number(data.exp) > Math.floor(Date.now() / 1000)
  } catch {
    return false
  }
}

export function writeAccessCookie(
  event: H3Event,
  token: string,
  expiresAt: string
) {
  const maxAge = Math.max(
    60,
    Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
  )
  setCookie(event, ACCESS_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: getRequestProtocol(event) === 'https',
    path: '/',
    maxAge
  })
}
