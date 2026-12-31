import type { VercelRequest, VercelResponse } from '@vercel/node'
import { clearAuthCookie } from '../_lib/auth'
import { ok } from '../_lib/http'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  clearAuthCookie(res)
  return ok(res, { loggedOut: true })
}
