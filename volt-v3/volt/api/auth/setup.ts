import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, requireMethod } from '../_lib/http'
import { hashPassword, setAuthCookie, signToken } from '../_lib/auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db()
    const countRows = await sql`select count(*)::int as n from admin_users`
    const adminCount = Number(countRows[0]?.n ?? 0)

    if (req.method === 'GET') {
      return ok(res, { needsSetup: adminCount === 0 })
    }

    requireMethod(req, 'POST')
    if (adminCount > 0) {
      throw new HttpError(403, 'Un compte administrateur existe déjà. Connecte-toi.')
    }

    const { email, password } = body<{ email?: string; password?: string }>(req)
    const cleanEmail = String(email ?? '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new HttpError(400, 'Adresse email invalide.')
    }
    if (!password || String(password).length < 8) {
      throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères.')
    }

    const passwordHash = hashPassword(String(password))
    const inserted = await sql`
      insert into admin_users (email, password_hash)
      values (${cleanEmail}, ${passwordHash})
      returning id, email
    `
    const user = inserted[0]
    const token = signToken({ sub: user.id, email: user.email })
    setAuthCookie(res, token)
    return ok(res, { user: { id: user.id, email: user.email } }, 201)
  } catch (error) {
    return fail(res, error)
  }
}
