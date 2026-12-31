import type { VercelRequest, VercelResponse } from '@vercel/node'
import { db, HttpError } from '../_lib/db'
import { body, fail, ok, requireMethod } from '../_lib/http'
import { setAuthCookie, signToken, verifyPassword } from '../_lib/auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    requireMethod(req, 'POST')
    const sql = db()
    const { email, password } = body<{ email?: string; password?: string }>(req)
    const cleanEmail = String(email ?? '').trim().toLowerCase()

    if (!cleanEmail || !password) {
      throw new HttpError(400, 'Email et mot de passe requis.')
    }

    const rows = await sql`
      select id, email, password_hash from admin_users where email = ${cleanEmail} limit 1
    `
    const admin = rows[0]
    // Message volontairement identique pour éviter de révéler si l'email existe.
    if (!admin || !verifyPassword(String(password), admin.password_hash)) {
      throw new HttpError(401, 'Email ou mot de passe incorrect.')
    }

    const token = signToken({ sub: admin.id, email: admin.email })
    setAuthCookie(res, token)
    return ok(res, { user: { id: admin.id, email: admin.email } })
  } catch (error) {
    return fail(res, error)
  }
}
