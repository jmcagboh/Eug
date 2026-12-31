import type { VercelRequest, VercelResponse } from '@vercel/node'
import { fail, ok } from '../_lib/http'
import { requireAdmin } from '../_lib/auth'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const session = requireAdmin(req)
    return ok(res, { user: { id: session.sub, email: session.email } })
  } catch (error) {
    return fail(res, error)
  }
}
