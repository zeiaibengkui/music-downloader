#!/usr/bin/env node

import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const args = process.argv.slice(2)
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}

const days = Math.max(1, Number(option('days', 365)))
const note = String(option('note', `order-${Date.now()}`)).slice(0, 80)
const dataDir = process.env.SHIYIN_DATA_DIR || join(process.cwd(), '.data')
const target = join(dataDir, 'access', 'codes.json')
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const size = 12
const bytes = randomBytes(size)
const body = Array.from(bytes)
  .map(byte => alphabet[byte % alphabet.length])
  .join('')
const code = `SY-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`
const hash = createHash('sha256')
  .update(code.replace(/[^a-z0-9]/gi, '').toUpperCase())
  .digest('hex')

let codes = []
try {
  codes = JSON.parse(await readFile(target, 'utf8'))
} catch {
  // The first generated code creates the store.
}

const now = new Date()
const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
codes.push({
  id: randomBytes(8).toString('hex'),
  hash,
  note,
  createdAt: now.toISOString(),
  expiresAt: expiresAt.toISOString(),
  redeemedAt: null
})

await mkdir(dirname(target), { recursive: true })
await writeFile(`${target}.tmp`, JSON.stringify(codes, null, 2), 'utf8')
await rename(`${target}.tmp`, target)

console.log(`激活码: ${code}`)
console.log(`备注: ${note}`)
console.log(`有效期至: ${expiresAt.toLocaleString('zh-CN')}`)
