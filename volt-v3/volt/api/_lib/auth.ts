import crypto from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { HttpError } from './db'

const COOKIE_NAME = 'volt_admin'
const PBKDF2_ITERATIONS = 120_000
const KEY_LENGTH = 32
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60 // 7 jours

// ── Hachage des mots de passe (PBKDF2 + sel unique) ──────────────────────────

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha256')
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${hash.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, iterations, saltHex, hashHex] = stored.split('$')
    if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false
    const salt = Buffer.from(saltHex, 'hex')
    const expected = Buffer.from(hashHex, 'hex')
    const actual = crypto.pbkdf2Sync(
      password,
      salt,
      Number(iterations),
      KEY_LENGTH,
      'sha256'
    )
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

// ── Jetons de session (JWT-like signé HMAC-SHA256) ───────────────────────────

function getSecret(): string {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 16) {
    throw new HttpError(
      500,
      'AUTH_SECRET manquant ou trop court (minimum 16 caractères) dans les variables Vercel.'
    )
  }
  return secret
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url')
}

export function signToken(payload: Record<string, unknown>): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const fullPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  }
  const body = base64Url(JSON.stringify(fullPayload))
  const data = `${header}.${body}`
  const signature = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
  return `${data}.${signature}`
}

export function verifyToken(token: string): { sub: string; email: string } | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, payload, signature] = parts
    const data = `${header}.${payload}`
    const expected = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
    const sigBuffer = Buffer.from(signature)
    const expBuffer = Buffer.from(expected)
    if (sigBuffer.length !== expBuffer.length || !crypto.timingSafeEqual(sigBuffer, expBuffer)) {
      return null
    }
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null
    return { sub: decoded.sub, email: decoded.email }
  } catch {
    return null
  }
}

// ── Cookie / garde d'accès ───────────────────────────────────────────────────

export function getTokenFromRequest(req: VercelRequest): string | null {
  const cookieHeader = req.headers.cookie
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const separator = part.indexOf('=')
      if (separator === -1) continue
      const name = part.slice(0, separator).trim()
      if (name === COOKIE_NAME) {
        return decodeURIComponent(part.slice(separator + 1).trim())
      }
    }
  }
  const authorization = req.headers.authorization
  if (authorization?.startsWith('Bearer ')) return authorization.slice(7).trim()
  return null
}

export function requireAdmin(req: VercelRequest): { sub: string; email: string } {
  const token = getTokenFromRequest(req)
  const session = token ? verifyToken(token) : null
  if (!session) throw new HttpError(401, 'Session administrateur invalide ou expirée.')
  return session
}

export function setAuthCookie(res: VercelResponse, token: string) {
  const isProduction = process.env.VERCEL_ENV === 'production'
  const attributes = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${TOKEN_TTL_SECONDS}`,
    'SameSite=Lax',
  ]
  if (isProduction) attributes.push('Secure')
  res.setHeader('Set-Cookie', attributes.join('; '))
}

export function clearAuthCookie(res: VercelResponse) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`
  )
}
